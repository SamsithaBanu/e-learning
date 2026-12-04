import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import supertest from 'supertest';
import mongoose from 'mongoose';
import {
    auth,
    clearDatabase,
    createActiveTest,
    createAdmin,
    createCourse,
    createStudent,
    setupApp,
    teardownApp,
} from './helpers.js';

const QUESTIONS = [
    { text: '2 + 2 = ?', options: ['3', '4', '5'], correct: 1 },
    { text: 'typeof null', options: ['object', 'null'], correct: 0 },
    { text: 'JS is a…', options: ['snake', 'language'], correct: 1 },
];

let request;
let admin;
let student;
let course;

before(async () => {
    request = supertest(await setupApp());
});
after(teardownApp);
beforeEach(async () => {
    await clearDatabase();
    admin = await createAdmin(request);
    student = await createStudent(request);
    course = await createCourse(request, admin);
});

const enroll = () => request.post(`/api/courses/${course._id}/enroll`).set(auth(student));
const correctId = (q) => q.options.find((o) => o.isCorrect)._id;
const wrongId = (q) => q.options.find((o) => !o.isCorrect)._id;

describe('Online tests (admin)', () => {
    it('creates a test inactive by default and refuses activation with no questions', async () => {
        const res = await request
            .post('/api/admin/tests')
            .set(auth(admin))
            .send({ course: course._id, title: 'Quiz', durationMinutes: 15 });
        assert.equal(res.status, 201);
        assert.equal(res.body.data.test.isActive, false);
        assert.equal(res.body.data.test.durationMinutes, 15);

        const activate = await request
            .patch(`/api/admin/tests/${res.body.data.test._id}/status`)
            .set(auth(admin))
            .send({ isActive: true });
        assert.equal(activate.status, 400);
    });

    it('validates duration between 1 and 300 minutes', async () => {
        for (const durationMinutes of [0, 301, 'abc']) {
            const res = await request
                .post('/api/admin/tests')
                .set(auth(admin))
                .send({ course: course._id, title: 'Quiz', durationMinutes });
            assert.equal(res.status, 400, `duration ${durationMinutes}`);
        }
    });

    it('requires exactly one correct option and 2–6 options per question', async () => {
        const test = await createActiveTest(request, admin, course._id, QUESTIONS.slice(0, 1));
        const add = (options) =>
            request.post(`/api/admin/tests/${test._id}/questions`).set(auth(admin)).send({ questionText: 'Q?', options });

        assert.equal((await add([{ optionText: 'a', isCorrect: true }, { optionText: 'b', isCorrect: true }])).status, 400);
        assert.equal((await add([{ optionText: 'a' }, { optionText: 'b' }])).status, 400);
        assert.equal((await add([{ optionText: 'only', isCorrect: true }])).status, 400);
        assert.equal(
            (await add([{ optionText: 'a', isCorrect: true }, { optionText: 'b' }, { optionText: 'c' }])).status,
            201
        );
    });

    it('activates, deactivates, edits and deletes questions', async () => {
        const test = await createActiveTest(request, admin, course._id, QUESTIONS);
        assert.equal(test.questions.length, 3);

        const q = test.questions[0];
        let res = await request
            .put(`/api/admin/tests/${test._id}/questions/${q._id}`)
            .set(auth(admin))
            .send({ questionText: 'Edited', options: [{ optionText: 'x', isCorrect: true }, { optionText: 'y' }] });
        assert.equal(res.body.data.test.questions[0].questionText, 'Edited');

        res = await request.delete(`/api/admin/tests/${test._id}/questions/${q._id}`).set(auth(admin));
        assert.equal(res.body.data.test.questions.length, 2);

        res = await request.patch(`/api/admin/tests/${test._id}/status`).set(auth(admin)).send({ isActive: false });
        assert.equal(res.body.data.test.isActive, false);
    });
});

describe('Online tests (student) and business rules', () => {
    it('only enrolled students can see and attend a course test', async () => {
        const test = await createActiveTest(request, admin, course._id, QUESTIONS);

        assert.equal((await request.get('/api/tests').set(auth(student))).body.count, 0);
        assert.equal((await request.post(`/api/tests/${test._id}/start`).set(auth(student))).status, 403);

        await enroll();
        assert.equal((await request.get('/api/tests').set(auth(student))).body.count, 1);
        assert.equal((await request.post(`/api/tests/${test._id}/start`).set(auth(student))).status, 200);
    });

    it('hides inactive tests from students', async () => {
        const test = await createActiveTest(request, admin, course._id, QUESTIONS);
        await enroll();
        await request.patch(`/api/admin/tests/${test._id}/status`).set(auth(admin)).send({ isActive: false });
        assert.equal((await request.get('/api/tests').set(auth(student))).body.count, 0);
        assert.equal((await request.post(`/api/tests/${test._id}/start`).set(auth(student))).status, 404);
    });

    it('never sends correct answers to the student', async () => {
        const test = await createActiveTest(request, admin, course._id, QUESTIONS);
        await enroll();
        const res = await request.post(`/api/tests/${test._id}/start`).set(auth(student));
        assert.equal(res.body.data.questions.length, 3);
        assert.ok(!JSON.stringify(res.body).includes('isCorrect'));
    });

    it('calculates the score on the backend (ignores any score sent by the client)', async () => {
        const test = await createActiveTest(request, admin, course._id, QUESTIONS);
        await enroll();
        await request.post(`/api/tests/${test._id}/start`).set(auth(student));

        const [q1, q2] = test.questions;
        const res = await request
            .post(`/api/tests/${test._id}/submit`)
            .set(auth(student))
            .send({
                score: 999, // must be ignored
                answers: [
                    { questionId: q1._id, selectedOptionId: correctId(q1) },
                    { questionId: q2._id, selectedOptionId: wrongId(q2) },
                    // third question left unanswered
                ],
            });

        assert.equal(res.status, 200);
        assert.equal(res.body.data.result.score, 1);
        assert.equal(res.body.data.result.total, 3);
        assert.equal(res.body.data.result.percentage, 33);
    });

    it('does not allow submitting the same test twice', async () => {
        const test = await createActiveTest(request, admin, course._id, QUESTIONS);
        await enroll();
        await request.post(`/api/tests/${test._id}/start`).set(auth(student));
        const body = { answers: [] };

        assert.equal((await request.post(`/api/tests/${test._id}/submit`).set(auth(student)).send(body)).status, 200);
        assert.equal((await request.post(`/api/tests/${test._id}/submit`).set(auth(student)).send(body)).status, 409);
        assert.equal((await request.post(`/api/tests/${test._id}/start`).set(auth(student))).status, 409);
    });

    it('handles two simultaneous submissions: exactly one succeeds', async () => {
        const test = await createActiveTest(request, admin, course._id, QUESTIONS);
        await enroll();
        await request.post(`/api/tests/${test._id}/start`).set(auth(student));
        const submit = () => request.post(`/api/tests/${test._id}/submit`).set(auth(student)).send({ answers: [] });

        const statuses = (await Promise.all([submit(), submit(), submit()])).map((r) => r.status).sort();
        assert.deepEqual(statuses, [200, 409, 409]);
    });

    it('rejects answers with an option from a different question', async () => {
        const test = await createActiveTest(request, admin, course._id, QUESTIONS);
        await enroll();
        await request.post(`/api/tests/${test._id}/start`).set(auth(student));
        const [q1, q2] = test.questions;
        const res = await request
            .post(`/api/tests/${test._id}/submit`)
            .set(auth(student))
            .send({ answers: [{ questionId: q1._id, selectedOptionId: correctId(q2) }] });
        assert.equal(res.status, 400);
    });

    it('requires starting the test before submitting', async () => {
        const test = await createActiveTest(request, admin, course._id, QUESTIONS);
        await enroll();
        const res = await request.post(`/api/tests/${test._id}/submit`).set(auth(student)).send({ answers: [] });
        assert.equal(res.status, 400);
    });

    it('closes the attempt with 0 when submitted after the time limit', async () => {
        const test = await createActiveTest(request, admin, course._id, QUESTIONS, { durationMinutes: 1 });
        await enroll();
        await request.post(`/api/tests/${test._id}/start`).set(auth(student));

        // Pretend the attempt started 10 minutes ago.
        await mongoose.connection
            .collection('attempts')
            .updateOne({ test: new mongoose.Types.ObjectId(test._id) }, { $set: { startedAt: new Date(Date.now() - 10 * 60 * 1000) } });

        const [q1] = test.questions;
        const res = await request
            .post(`/api/tests/${test._id}/submit`)
            .set(auth(student))
            .send({ answers: [{ questionId: q1._id, selectedOptionId: correctId(q1) }] });
        assert.equal(res.status, 400);

        const results = await request.get('/api/me/results').set(auth(student));
        assert.equal(results.body.data.results[0].status, 'expired');
        assert.equal(results.body.data.results[0].score, 0);
    });

    it('shows test history and updates learning progress', async () => {
        const test = await createActiveTest(request, admin, course._id, QUESTIONS);
        await enroll();
        await request.post(`/api/tests/${test._id}/start`).set(auth(student));
        const q = test.questions[0];
        await request
            .post(`/api/tests/${test._id}/submit`)
            .set(auth(student))
            .send({ answers: [{ questionId: q._id, selectedOptionId: correctId(q) }] });

        const history = await request.get('/api/me/results').set(auth(student));
        assert.equal(history.body.count, 1);
        assert.equal(history.body.data.results[0].score, 1);

        const one = await request.get(`/api/me/results/${test._id}`).set(auth(student));
        assert.equal(one.status, 200);

        const dashboard = await request.get('/api/me/dashboard').set(auth(student));
        assert.equal(dashboard.body.data.stats.enrolledCourses, 1);
        assert.equal(dashboard.body.data.courses[0].progressPercent, 100); // 1 of 1 tests done
        assert.equal(dashboard.body.data.recentResults.length, 1);
    });

    it('blocks editing or deleting a test after students attempted it', async () => {
        const test = await createActiveTest(request, admin, course._id, QUESTIONS);
        await enroll();
        await request.post(`/api/tests/${test._id}/start`).set(auth(student));

        const q = test.questions[0];
        const edit = await request
            .put(`/api/admin/tests/${test._id}/questions/${q._id}`)
            .set(auth(admin))
            .send({ questionText: 'x', options: [{ optionText: 'a', isCorrect: true }, { optionText: 'b' }] });
        assert.equal(edit.status, 409);
        assert.equal((await request.delete(`/api/admin/tests/${test._id}`).set(auth(admin))).status, 409);
    });
});
