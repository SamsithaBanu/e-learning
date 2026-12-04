import Test from './test.model.js';
import Course from '../courses/course.model.js';
import ApiError from '../../utils/apiError.js';
import Attempt from '../attempts/attempt.model.js';

const findTestOrThrow = async (id) => {
    const test = await Test.findById(id);
    if (!test) throw ApiError.notFound('Test not found');
    return test;
};

const assertNoAttempts = async (testId, action) => {
    const count = await Attempt.countDocuments({ test: testId });
    if (count > 0) {
        throw ApiError.conflict(
            `Cannot ${action}: ${count} student attempt(s) exist. Deactivate this test and create a new one instead.`
        );
    }
};

const cleanOptions = (options) =>
    options.map((o) => ({ optionText: o.optionText, isCorrect: o.isCorrect === true }));

export const createTest = async ({ course, title, durationMinutes }, userId) => {
    const courseExists = await Course.exists({ _id: course });
    if (!courseExists) throw ApiError.notFound('Course not found');

    return Test.create({ course, title, durationMinutes, isActive: false, createdBy: userId });
};

export const listTests = async (courseId) => {
    const filter = courseId ? { course: courseId } : {};
    const tests = await Test.find(filter)
        .populate('course', 'title')
        .sort({ createdAt: -1 })
        .lean();

    return tests.map(({ questions, ...rest }) => ({
        ...rest,
        questionCount: questions.length,
    }));
};

export const getTest = async (id) => {
    const test = await Test.findById(id).populate('course', 'title');
    if (!test) throw ApiError.notFound('Test not found');
    return test;
};

export const updateTest = async (id, { title, durationMinutes }) => {
    const test = await findTestOrThrow(id);

    if (durationMinutes !== undefined && durationMinutes !== test.durationMinutes) {
        await assertNoAttempts(test._id, 'change the duration');
    }

    if (title !== undefined) test.title = title;
    if (durationMinutes !== undefined) test.durationMinutes = durationMinutes;

    await test.save();
    return test;
};

export const deleteTest = async (id) => {
    const test = await findTestOrThrow(id);
    await assertNoAttempts(test._id, 'delete this test');
    await test.deleteOne();
};

export const addQuestion = async (id, { questionText, options }) => {
    const test = await findTestOrThrow(id);
    await assertNoAttempts(test._id, 'add a question');

    test.questions.push({ questionText, options: cleanOptions(options) });
    await test.save();
    return test;
};

export const updateQuestion = async (id, questionId, { questionText, options }) => {
    const test = await findTestOrThrow(id);
    await assertNoAttempts(test._id, 'edit a question');

    const question = test.questions.id(questionId);
    if (!question) throw ApiError.notFound('Question not found');

    question.questionText = questionText;
    question.options = cleanOptions(options);

    await test.save();
    return test;
};

export const deleteQuestion = async (id, questionId) => {
    const test = await findTestOrThrow(id);
    await assertNoAttempts(test._id, 'remove a question');

    if (!test.questions.id(questionId)) throw ApiError.notFound('Question not found');

    if (test.isActive && test.questions.length === 1) {
        throw ApiError.conflict(
            'Cannot remove the last question of an active test. Deactivate the test first.'
        );
    }

    test.questions.pull(questionId);
    await test.save();
    return test;
};

export const setTestStatus = async (id, isActive) => {
    const test = await findTestOrThrow(id);

    if (isActive && test.questions.length === 0) {
        throw ApiError.badRequest('Add at least one question before activating this test');
    }

    test.isActive = isActive;
    await test.save();
    return test;
};
