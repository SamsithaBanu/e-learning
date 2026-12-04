import User from '../auth/user.model.js';
import Course from '../courses/course.model.js';
import Test from '../tests/test.model.js';
import Attempt from '../attempts/attempt.model.js';
import Enrollment from '../enrollments/enrollment.model.js';

const RECENT_LIMIT = 5;

export const getDashboardStats = async () => {
    const [
        totalStudents,
        totalCourses,
        totalTests,
        totalAttempts,
        recentEnrollments,
        recentSubmissions,
    ] = await Promise.all([
        User.countDocuments({ role: 'student' }),
        Course.countDocuments(),
        Test.countDocuments(),
        Attempt.countDocuments({ status: { $in: ['submitted', 'expired'] } }),
        Enrollment.find()
            .populate('user', 'name email')
            .populate('course', 'title')
            .sort({ createdAt: -1 })
            .limit(RECENT_LIMIT)
            .lean(),
        Attempt.find({ status: { $in: ['submitted', 'expired'] } })
            .populate('user', 'name email')
            .populate({ path: 'test', select: 'title course', populate: { path: 'course', select: 'title' } })
            .sort({ submittedAt: -1 })
            .limit(RECENT_LIMIT)
            .lean(),
    ]);

    return {
        stats: { totalStudents, totalCourses, totalTests, totalAttempts },
        recentEnrollments: recentEnrollments
            .filter((e) => e.user && e.course)
            .map((e) => ({
                id: e._id,
                student: { id: e.user._id, name: e.user.name, email: e.user.email },
                course: { id: e.course._id, title: e.course.title },
                enrolledAt: e.createdAt,
            })),
        recentSubmissions: recentSubmissions
            .filter((a) => a.user && a.test)
            .map((a) => ({
                id: a._id,
                student: { id: a.user._id, name: a.user.name, email: a.user.email },
                test: { id: a.test._id, title: a.test.title },
                course: a.test.course?.title ?? null,
                status: a.status,
                score: a.score,
                total: a.total,
                percentage: a.total ? Math.round((a.score / a.total) * 100) : 0,
                submittedAt: a.submittedAt,
            })),
    };
};
