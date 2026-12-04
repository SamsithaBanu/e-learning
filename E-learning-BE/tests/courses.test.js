import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import supertest from 'supertest';
import {
    auth,
    clearDatabase,
    createAdmin,
    createCourse,
    createStudent,
    setupApp,
    teardownApp,
} from './helpers.js';
import deleteUploadedFile from '../src/utils/deleteFile.js';

// 1x1 PNG
const PNG = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    'base64'
);

let request;
let admin;
let student;
const uploadedFiles = [];

before(async () => {
    request = supertest(await setupApp());
});
after(async () => {
    await Promise.all(uploadedFiles.map(deleteUploadedFile)); // remove thumbnails created by tests
    await teardownApp();
});
beforeEach(async () => {
    await clearDatabase();
    admin = await createAdmin(request);
    student = await createStudent(request);
});

describe('Course management (admin)', () => {
    it('creates a course with title, description, thumbnail and status', async () => {
        const res = await request
            .post('/api/courses')
            .set(auth(admin))
            .field('title', 'React')
            .field('description', 'Hooks and components')
            .field('isActive', 'false')
            .attach('thumbnail', PNG, { filename: 'thumb.png', contentType: 'image/png' });

        assert.equal(res.status, 201);
        const { course } = res.body.data;
        uploadedFiles.push(course.thumbnail);
        assert.equal(course.title, 'React');
        assert.equal(course.isActive, false);
        assert.match(course.thumbnail, /^\/uploads\/.+\.png$/);
    });

    it('rejects a non-image thumbnail', async () => {
        const res = await request
            .post('/api/courses')
            .set(auth(admin))
            .field('title', 'Bad')
            .field('description', 'Bad file')
            .attach('thumbnail', Buffer.from('hello'), { filename: 'a.txt', contentType: 'text/plain' });
        assert.equal(res.status, 400);
    });

    it('validates required fields', async () => {
        const res = await request.post('/api/courses').set(auth(admin)).field('title', '');
        assert.equal(res.status, 400);
        const fields = res.body.details.map((d) => d.field);
        assert.ok(fields.includes('title'));
        assert.ok(fields.includes('description'));
    });

    it('edits a course', async () => {
        const course = await createCourse(request, admin);
        const res = await request
            .put(`/api/courses/${course._id}`)
            .set(auth(admin))
            .field('title', 'Renamed')
            .field('description', 'New description');
        assert.equal(res.status, 200);
        assert.equal(res.body.data.course.title, 'Renamed');
    });

    it('enables and disables a course', async () => {
        const course = await createCourse(request, admin);
        let res = await request.patch(`/api/courses/${course._id}/status`).set(auth(admin)).send({ isActive: false });
        assert.equal(res.body.data.course.isActive, false);
        res = await request.patch(`/api/courses/${course._id}/status`).set(auth(admin)).send({ isActive: true });
        assert.equal(res.body.data.course.isActive, true);
    });

    it('lists all courses, including inactive ones, for the admin', async () => {
        await createCourse(request, admin, { title: 'A' });
        await createCourse(request, admin, { title: 'B', isActive: false });
        const res = await request.get('/api/courses/admin').set(auth(admin));
        assert.equal(res.body.count, 2);
    });

    it('deletes a course without students but refuses one with students', async () => {
        const empty = await createCourse(request, admin, { title: 'Empty' });
        assert.equal((await request.delete(`/api/courses/${empty._id}`).set(auth(admin))).status, 200);

        const full = await createCourse(request, admin, { title: 'Full' });
        await request.post(`/api/courses/${full._id}/enroll`).set(auth(student));
        assert.equal((await request.delete(`/api/courses/${full._id}`).set(auth(admin))).status, 409);
    });

    it('shows enrolled students for a course', async () => {
        const course = await createCourse(request, admin);
        await request.post(`/api/courses/${course._id}/enroll`).set(auth(student));
        const res = await request.get(`/api/courses/${course._id}/students`).set(auth(admin));
        assert.equal(res.status, 200);
        assert.equal(res.body.data.students.length, 1);
        assert.equal(res.body.data.students[0].email, 'student@test.local');
    });
});

describe('Courses (student)', () => {
    it('only shows active courses, with enrollment flag', async () => {
        const active = await createCourse(request, admin, { title: 'Active' });
        await createCourse(request, admin, { title: 'Hidden', isActive: false });

        let res = await request.get('/api/courses').set(auth(student));
        assert.equal(res.body.count, 1);
        assert.equal(res.body.data.courses[0].isEnrolled, false);

        await request.post(`/api/courses/${active._id}/enroll`).set(auth(student));
        res = await request.get('/api/courses').set(auth(student));
        assert.equal(res.body.data.courses[0].isEnrolled, true);
    });

    it('shows course details only for active courses', async () => {
        const active = await createCourse(request, admin);
        const hidden = await createCourse(request, admin, { title: 'Hidden', isActive: false });
        assert.equal((await request.get(`/api/courses/${active._id}`).set(auth(student))).status, 200);
        assert.equal((await request.get(`/api/courses/${hidden._id}`).set(auth(student))).status, 404);
    });

    it('enrolls once; a second enroll is a 409; inactive courses cannot be joined', async () => {
        const course = await createCourse(request, admin);
        const hidden = await createCourse(request, admin, { title: 'Hidden', isActive: false });

        assert.equal((await request.post(`/api/courses/${course._id}/enroll`).set(auth(student))).status, 201);
        assert.equal((await request.post(`/api/courses/${course._id}/enroll`).set(auth(student))).status, 409);
        assert.equal((await request.post(`/api/courses/${hidden._id}/enroll`).set(auth(student))).status, 404);
    });

    it('lists enrolled courses with progress', async () => {
        const course = await createCourse(request, admin);
        await request.post(`/api/courses/${course._id}/enroll`).set(auth(student));
        const res = await request.get('/api/me/courses').set(auth(student));
        assert.equal(res.body.count, 1);
        assert.equal(res.body.data.courses[0].progressPercent, 0);
    });

    it('returns 400 for a malformed course id', async () => {
        const res = await request.get('/api/courses/not-an-id').set(auth(student));
        assert.equal(res.status, 400);
    });
});
