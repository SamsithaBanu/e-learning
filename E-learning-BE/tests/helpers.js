// Shared setup for API tests.
// Each test file gets its own throw-away in-memory MongoDB, so tests never touch real data.
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';

let mongo;

export async function setupApp() {
    mongo = await MongoMemoryServer.create();

    // Must be set BEFORE the app is imported (config/env.js reads them on load).
    // dotenv does not override variables that are already set.
    process.env.MONGODB_URI = mongo.getUri();
    process.env.JWT_SECRET = 'test-secret';
    process.env.NODE_ENV = 'test';

    const { default: app } = await import('../src/app.js');
    await mongoose.connect(mongo.getUri());
    return app;
}

export async function teardownApp() {
    await mongoose.disconnect();
    if (mongo) await mongo.stop();
}

export async function clearDatabase() {
    const collections = await mongoose.connection.db.collections();
    await Promise.all(collections.map((c) => c.deleteMany({})));
}

// Creates an admin directly in the DB (registration only creates students) and logs in.
export async function createAdmin(request, { email = 'admin@test.local', password = 'adminpass123' } = {}) {
    const { default: User } = await import('../src/modules/auth/user.model.js');
    await User.create({ name: 'Admin', email, password, role: 'admin' });
    const res = await request.post('/api/auth/login').send({ email, password });
    return res.body.data.token;
}

export async function createStudent(request, { name = 'Student', email = 'student@test.local', password = 'password123' } = {}) {
    const res = await request.post('/api/auth/register').send({ name, email, password });
    return res.body.data.token;
}

export const auth = (token) => ({ Authorization: `Bearer ${token}` });

// Creates an active course (JSON fields via multipart, as the frontend sends them).
export async function createCourse(request, adminToken, { title = 'JS Basics', isActive = true } = {}) {
    const res = await request
        .post('/api/courses')
        .set(auth(adminToken))
        .field('title', title)
        .field('description', 'A test course')
        .field('isActive', String(isActive));
    return res.body.data.course;
}

// Creates an active test with the given questions. Each question: { text, options: [..], correct: index }.
export async function createActiveTest(request, adminToken, courseId, questions, { durationMinutes = 10 } = {}) {
    let res = await request
        .post('/api/admin/tests')
        .set(auth(adminToken))
        .send({ course: courseId, title: 'Quiz', durationMinutes });
    const testId = res.body.data.test._id;

    for (const q of questions) {
        res = await request
            .post(`/api/admin/tests/${testId}/questions`)
            .set(auth(adminToken))
            .send({
                questionText: q.text,
                options: q.options.map((optionText, i) => ({ optionText, isCorrect: i === q.correct })),
            });
    }
    await request.patch(`/api/admin/tests/${testId}/status`).set(auth(adminToken)).send({ isActive: true });
    return res.body.data.test; // full test incl. correct answers (admin view)
}
