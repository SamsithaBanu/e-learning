import Attempt from './attempt.model.js';
import Test from '../tests/test.model.js';
import Enrollment from '../enrollments/enrollment.model.js';
import ApiError from '../../utils/apiError.js';

const GRACE_MS = 30 * 1000;

const deadlineOf = (attempt, durationMinutes) =>
    attempt.startedAt.getTime() + durationMinutes * 60 * 1000;

const percentage = (score, total) => (total ? Math.round((score / total) * 100) : 0);

const toStudentQuestions = (test) =>
    test.questions.map((q) => ({
        _id: q._id,
        questionText: q.questionText,
        options: q.options.map((o) => ({ _id: o._id, optionText: o.optionText })),
    }));

const expireAttempt = (attemptId) =>
    Attempt.findOneAndUpdate(
        { _id: attemptId, status: 'in_progress' },
        { $set: { status: 'expired', score: 0, submittedAt: new Date() } },
        { returnDocument: 'after' }
    );

const assertEnrolled = async (userId, courseId) => {
    const enrolled = await Enrollment.exists({ user: userId, course: courseId });
    if (!enrolled) throw ApiError.forbidden('You must be enrolled in this course to take its tests');
};

const toResult = (attempt) => ({
    testId: attempt.test._id,
    title: attempt.test.title,
    course: attempt.test.course?.title ?? null,
    status: attempt.status,
    score: attempt.score,
    total: attempt.total,
    percentage: percentage(attempt.score, attempt.total),
    startedAt: attempt.startedAt,
    submittedAt: attempt.submittedAt,
});

export const listAvailableTests = async (userId) => {
    const enrollments = await Enrollment.find({ user: userId }).select('course').lean();
    const courseIds = enrollments.map((e) => e.course);

    const tests = await Test.find({ course: { $in: courseIds }, isActive: true })
        .select('course title durationMinutes questions._id')
        .populate('course', 'title isActive')
        .sort({ createdAt: -1 })
        .lean();

    const attempts = await Attempt.find({
        user: userId,
        test: { $in: tests.map((t) => t._id) },
    })
        .select('test status score total')
        .lean();
    const attemptByTest = new Map(attempts.map((a) => [a.test.toString(), a]));

    return tests
        .filter((t) => t.course && t.course.isActive) // hide tests of disabled courses
        .map((t) => {
            const attempt = attemptByTest.get(t._id.toString());
            const done = attempt && attempt.status !== 'in_progress';
            return {
                _id: t._id,
                title: t.title,
                course: { _id: t.course._id, title: t.course.title },
                durationMinutes: t.durationMinutes,
                questionCount: t.questions.length,
                status: attempt ? attempt.status : 'not_started',
                score: done ? attempt.score : null,
                total: done ? attempt.total : null,
            };
        });
};

export const startTest = async (userId, testId) => {
    const test = await Test.findById(testId).populate('course', 'isActive');
    if (!test || !test.isActive || !test.course?.isActive) {
        throw ApiError.notFound('Test not available');
    }
    await assertEnrolled(userId, test.course._id);

    const findOrCreate = () =>
        Attempt.findOneAndUpdate(
            { user: userId, test: test._id },
            { $setOnInsert: { startedAt: new Date(), status: 'in_progress', total: test.questions.length } },
            { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
        );

    let attempt;
    try {
        attempt = await findOrCreate();
    } catch (err) {
        if (err.code !== 11000) throw err;
        attempt = await Attempt.findOne({ user: userId, test: test._id });
    }

    if (attempt.status !== 'in_progress') {
        throw ApiError.conflict('You have already taken this test');
    }

    const deadline = deadlineOf(attempt, test.durationMinutes);
    if (Date.now() > deadline + GRACE_MS) {
        await expireAttempt(attempt._id);
        throw ApiError.conflict('The time limit has passed. This attempt was closed with a score of 0');
    }

    return {
        attemptId: attempt._id,
        test: { _id: test._id, title: test.title, durationMinutes: test.durationMinutes },
        startedAt: attempt.startedAt,
        expiresAt: new Date(deadline),
        remainingSeconds: Math.max(0, Math.round((deadline - Date.now()) / 1000)),
        questions: toStudentQuestions(test),
    };
};

export const submitTest = async (userId, testId, answers) => {
    const test = await Test.findById(testId);
    if (!test) throw ApiError.notFound('Test not found');
    await assertEnrolled(userId, test.course);

    const attempt = await Attempt.findOne({ user: userId, test: test._id });
    if (!attempt) throw ApiError.badRequest('Start the test before submitting');
    if (attempt.status !== 'in_progress') {
        throw ApiError.conflict('You have already submitted this test');
    }

    const deadline = deadlineOf(attempt, test.durationMinutes);
    if (Date.now() > deadline + GRACE_MS) {
        await expireAttempt(attempt._id);
        throw ApiError.badRequest('Time limit exceeded. This attempt was closed with a score of 0');
    }

    const questions = new Map(test.questions.map((q) => [q._id.toString(), q]));
    const answered = new Set();
    const cleanAnswers = [];
    let score = 0;

    for (const { questionId, selectedOptionId } of answers) {
        const question = questions.get(questionId);
        if (!question) throw ApiError.badRequest('Answers contain a question that is not in this test');
        if (answered.has(questionId)) throw ApiError.badRequest('Duplicate answer for a question');

        const option = question.options.id(selectedOptionId);
        if (!option) throw ApiError.badRequest('Answers contain an option that does not belong to its question');

        answered.add(questionId);
        cleanAnswers.push({ question: question._id, selectedOption: option._id });
        if (option.isCorrect) score += 1;
    }

    const saved = await Attempt.findOneAndUpdate(
        { _id: attempt._id, status: 'in_progress' },
        {
            $set: {
                answers: cleanAnswers,
                score,
                total: test.questions.length,
                status: 'submitted',
                submittedAt: new Date(),
            },
        },
        { returnDocument: 'after' }
    );
    if (!saved) throw ApiError.conflict('You have already submitted this test');

    return {
        testId: test._id,
        title: test.title,
        status: saved.status,
        score: saved.score,
        total: saved.total,
        percentage: percentage(saved.score, saved.total),
        submittedAt: saved.submittedAt,
    };
};

const populateTest = { path: 'test', select: 'title course', populate: { path: 'course', select: 'title' } };

export const listMyResults = async (userId) => {
    const attempts = await Attempt.find({ user: userId, status: { $in: ['submitted', 'expired'] } })
        .populate(populateTest)
        .sort({ submittedAt: -1 })
        .lean();

    return attempts.filter((a) => a.test).map(toResult);
};

export const getMyResult = async (userId, testId) => {
    const attempt = await Attempt.findOne({
        user: userId,
        test: testId,
        status: { $in: ['submitted', 'expired'] },
    })
        .populate(populateTest)
        .lean();

    if (!attempt || !attempt.test) throw ApiError.notFound('No result found for this test');
    return toResult(attempt);
};