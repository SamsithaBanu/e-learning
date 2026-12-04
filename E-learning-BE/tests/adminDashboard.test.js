import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import supertest from 'supertest';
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

let request;
before(async () => {
    request = supertest(await setupApp());
});
after(teardownApp);
beforeEach(clearDatabase);

describe('Admin dashboard', () => {
    it('returns zeros on an empty platform', async () => {
        const admin = await createAdmin(request);
        const res = await request.get('/api/admin/dashboard').set(auth(admin));
        assert.equal(res.status, 200);
        assert.deepEqual(res.body.data.stats, { totalStudents: 0, totalCourses: 0, totalTests: 0, totalAttempts: 0 });
        assert.deepEqual(res.body.data.recentEnrollments, []);
        assert.deepEqual(res.body.data.recentSubmissions, []);
    });

    it('counts students, courses, tests and submitted attempts, and lists recent activity', async () => {
        const admin = await createAdmin(request);
        const s1 = await createStudent(request, { name: 'Ann', email: 'ann@test.local' });
        await createStudent(request, { name: 'Bob', email: 'bob@test.local' });
        const course = await createCourse(request, admin);
        await createCourse(request, admin, { title: 'Second' });
        const test = await createActiveTest(request, admin, course._id, [
            { text: 'Q', options: ['a', 'b'], correct: 0 },
        ]);

        await request.post(`/api/courses/${course._id}/enroll`).set(auth(s1));
        await request.post(`/api/tests/${test._id}/start`).set(auth(s1));
        const q = test.questions[0];
        await request
            .post(`/api/tests/${test._id}/submit`)
            .set(auth(s1))
            .send({ answers: [{ questionId: q._id, selectedOptionId: q.options[0]._id }] });

        const res = await request.get('/api/admin/dashboard').set(auth(admin));
        const { stats, recentEnrollments, recentSubmissions } = res.body.data;

        assert.deepEqual(stats, { totalStudents: 2, totalCourses: 2, totalTests: 1, totalAttempts: 1 });
        assert.equal(recentEnrollments.length, 1);
        assert.equal(recentEnrollments[0].student.name, 'Ann');
        assert.equal(recentSubmissions.length, 1);
        assert.equal(recentSubmissions[0].score, 1);
        assert.equal(recentSubmissions[0].percentage, 100);
    });
});
