import Enrollment from './enrollment.model.js';
import Course from '../courses/course.model.js';
import ApiError from '../../utils/apiError.js';
import Attempt from '../attempts/attempt.model.js';
import Test from '../tests/test.model.js';

export const enroll = async (userId, courseId) => {
    const course = await Course.findOne({ _id: courseId, isActive: true });
    if (!course) throw ApiError.notFound('Course not found or not available');

    try {
        return await Enrollment.create({ user: userId, course: courseId });
    } catch (err) {
        if (err.code === 11000) {
            throw ApiError.conflict('You are already enrolled in this course');
        }
        throw err;
    }
};

export const getEnrolledCourseIds = async (userId) => {
    const rows = await Enrollment.find({ user: userId }).select('course').lean();
    return rows.map((row) => row.course.toString());
};

/**
 * Progress for one user in one course = finished tests / active tests of that course.
 * Returns a Map keyed by courseId -> { completedTests, totalTests, progressPercent }.
 */
const getProgressByCourse = async (userId, courseIds) => {
    const tests = await Test.find({ course: { $in: courseIds }, isActive: true })
        .select('_id course')
        .lean();

    const finished = await Attempt.find({
        user: userId,
        test: { $in: tests.map((t) => t._id) },
        status: { $in: ['submitted', 'expired'] },
    })
        .select('test')
        .lean();
    const finishedIds = new Set(finished.map((a) => a.test.toString()));

    const progress = new Map(
        courseIds.map((id) => [id.toString(), { completedTests: 0, totalTests: 0, progressPercent: 0 }])
    );
    for (const t of tests) {
        const p = progress.get(t.course.toString());
        p.totalTests += 1;
        if (finishedIds.has(t._id.toString())) p.completedTests += 1;
    }
    for (const p of progress.values()) {
        p.progressPercent = p.totalTests ? Math.round((p.completedTests / p.totalTests) * 100) : 0;
    }
    return progress;
};

export const getMyCourses = async (userId) => {
    const enrollments = await Enrollment.find({ user: userId })
        .populate('course')
        .sort({ createdAt: -1 })
        .lean();

    const valid = enrollments.filter((e) => e.course);
    const progress = await getProgressByCourse(
        userId,
        valid.map((e) => e.course._id)
    );

    return valid.map((e) => ({
        enrollmentId: e._id,
        enrolledAt: e.createdAt,
        ...progress.get(e.course._id.toString()),
        course: e.course,
    }));
};

export const getDashboard = async (userId) => {
    const courses = await getMyCourses(userId);

    const total = courses.length;
    const completed = courses.filter((c) => c.progressPercent >= 100).length;
    const averageProgress = total
        ? Math.round(courses.reduce((sum, c) => sum + c.progressPercent, 0) / total)
        : 0;

    const attempts = await Attempt.find({
        user: userId,
        status: { $in: ['submitted', 'expired'] },
    })
        .populate('test', 'title')
        .sort({ submittedAt: -1 })
        .limit(5)
        .lean();

    const recentResults = attempts
        .filter((a) => a.test)
        .map((a) => ({
            testId: a.test._id,
            title: a.test.title,
            score: a.score,
            total: a.total,
            percentage: a.total ? Math.round((a.score / a.total) * 100) : 0,
            submittedAt: a.submittedAt,
        }));

    return {
        stats: { enrolledCourses: total, completedCourses: completed, averageProgress },
        courses,
        recentResults,
    };
};

export const getCourseStudents = async (courseId) => {
    const course = await Course.findById(courseId).select('title');
    if (!course) throw ApiError.notFound('Course not found');

    const enrollments = await Enrollment.find({ course: courseId })
        .populate('user', 'name email')
        .sort({ createdAt: -1 })
        .lean();

    const valid = enrollments.filter((e) => e.user);
    const students = await Promise.all(
        valid.map(async (e) => {
            const progress = await getProgressByCourse(e.user._id, [course._id]);
            return {
                id: e.user._id,
                name: e.user.name,
                email: e.user.email,
                ...progress.get(course._id.toString()),
                enrolledAt: e.createdAt,
            };
        })
    );

    return { course, students };
};