import asyncHandler from '../../utils/asyncHandler.js';
import * as courseService from './course.service.js';
import * as enrollmentService from '../enrollments/enrollment.service.js';

export const create = asyncHandler(async (req, res) => {
    const course = await courseService.createCourse(req.body, req.file, req.user._id);
    res.status(201).json({ success: true, data: { course } });
});

export const listAll = asyncHandler(async (req, res) => {
    const courses = await courseService.listAllCourses();
    res.json({ success: true, count: courses.length, data: { courses } });
});

export const update = asyncHandler(async (req, res) => {
    const course = await courseService.updateCourse(req.params.id, req.body, req.file);
    res.json({ success: true, data: { course } });
});

export const setStatus = asyncHandler(async (req, res) => {
    const course = await courseService.setCourseStatus(req.params.id, req.body.isActive);
    res.json({ success: true, data: { course } });
});

export const remove = asyncHandler(async (req, res) => {
    await courseService.deleteCourse(req.params.id);
    res.json({ success: true, message: 'Course deleted' });
});

export const listActive = asyncHandler(async (req, res) => {
    const [courses, enrolledIds] = await Promise.all([
        courseService.listActiveCourses(),
        enrollmentService.getEnrolledCourseIds(req.user._id),
    ]);

    const enrolled = new Set(enrolledIds);
    const data = courses.map((c) => ({ ...c, isEnrolled: enrolled.has(c._id.toString()) }));

    res.json({ success: true, count: data.length, data: { courses: data } });
});

export const getOne = asyncHandler(async (req, res) => {
    const course = await courseService.getActiveCourse(req.params.id);
    const enrolledIds = await enrollmentService.getEnrolledCourseIds(req.user._id);

    res.json({
        success: true,
        data: { course: { ...course, isEnrolled: enrolledIds.includes(course._id.toString()) } },
    });
});