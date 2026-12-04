import asyncHandler from '../../utils/asyncHandler.js';
import * as enrollmentService from './enrollment.service.js';

export const enroll = asyncHandler(async (req, res) => {
    const enrollment = await enrollmentService.enroll(req.user._id, req.params.id);
    res.status(201).json({ success: true, data: { enrollment } });
});

export const myCourses = asyncHandler(async (req, res) => {
    const courses = await enrollmentService.getMyCourses(req.user._id);
    res.json({ success: true, count: courses.length, data: { courses } });
});

export const dashboard = asyncHandler(async (req, res) => {
    const data = await enrollmentService.getDashboard(req.user._id);
    res.json({ success: true, data });
});

export const courseStudents = asyncHandler(async (req, res) => {
    const data = await enrollmentService.getCourseStudents(req.params.id);
    res.json({ success: true, count: data.students.length, data });
});