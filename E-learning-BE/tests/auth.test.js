import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import supertest from 'supertest';
import { auth, clearDatabase, createAdmin, createStudent, setupApp, teardownApp } from './helpers.js';

let request;
before(async () => {
    request = supertest(await setupApp());
});
after(teardownApp);
beforeEach(clearDatabase);

describe('Authentication', () => {
    it('registers a student and returns a JWT without the password', async () => {
        const res = await request
            .post('/api/auth/register')
            .send({ name: 'Jane', email: 'jane@test.local', password: 'password123' });

        assert.equal(res.status, 201);
        assert.equal(res.body.data.user.role, 'student');
        assert.ok(res.body.data.token);
        assert.equal(res.body.data.user.password, undefined);
    });

    it('stores the password hashed, never in plain text', async () => {
        await createStudent(request, { email: 'hash@test.local', password: 'password123' });
        const { default: User } = await import('../src/modules/auth/user.model.js');
        const user = await User.findOne({ email: 'hash@test.local' }).select('+password');
        assert.notEqual(user.password, 'password123');
        assert.match(user.password, /^\$2[aby]\$/); // bcrypt hash
    });

    it('ignores a role sent by the client (cannot self-register as admin)', async () => {
        const res = await request
            .post('/api/auth/register')
            .send({ name: 'Eve', email: 'eve@test.local', password: 'password123', role: 'admin' });
        assert.equal(res.body.data.user.role, 'student');
    });

    it('rejects a duplicate email with 409', async () => {
        await createStudent(request, { email: 'dup@test.local' });
        const res = await request
            .post('/api/auth/register')
            .send({ name: 'Dup', email: 'dup@test.local', password: 'password123' });
        assert.equal(res.status, 409);
    });

    it('validates register input with field errors', async () => {
        const res = await request.post('/api/auth/register').send({ name: '', email: 'bad', password: '123' });
        assert.equal(res.status, 400);
        const fields = res.body.details.map((d) => d.field).sort();
        assert.deepEqual(fields, ['email', 'name', 'password']);
    });

    it('logs in with correct credentials and rejects wrong ones', async () => {
        await createStudent(request, { email: 'login@test.local', password: 'password123' });

        const ok = await request.post('/api/auth/login').send({ email: 'login@test.local', password: 'password123' });
        assert.equal(ok.status, 200);
        assert.ok(ok.body.data.token);

        const bad = await request.post('/api/auth/login').send({ email: 'login@test.local', password: 'wrongpass' });
        assert.equal(bad.status, 401);
        assert.equal(bad.body.message, 'Invalid email or password');
    });

    it('returns the current user from /me with a valid token', async () => {
        const token = await createStudent(request, { email: 'me@test.local' });
        const res = await request.get('/api/auth/me').set(auth(token));
        assert.equal(res.status, 200);
        assert.equal(res.body.data.user.email, 'me@test.local');
    });

    it('returns 401 for a missing or invalid token', async () => {
        assert.equal((await request.get('/api/auth/me')).status, 401);
        assert.equal((await request.get('/api/auth/me').set(auth('not-a-jwt'))).status, 401);
    });
});

describe('Role-based authorization', () => {
    it('blocks students from admin endpoints with 403', async () => {
        const student = await createStudent(request);
        for (const path of ['/api/admin/dashboard', '/api/courses/admin', '/api/admin/tests']) {
            const res = await request.get(path).set(auth(student));
            assert.equal(res.status, 403, path);
        }
    });

    it('blocks admins from student endpoints with 403', async () => {
        const admin = await createAdmin(request);
        for (const path of ['/api/me/dashboard', '/api/me/courses', '/api/tests', '/api/courses']) {
            const res = await request.get(path).set(auth(admin));
            assert.equal(res.status, 403, path);
        }
    });
});
