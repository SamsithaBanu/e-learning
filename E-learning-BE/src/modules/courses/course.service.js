import Course from './course.model.js';
import ApiError from '../../utils/apiError.js';
import deleteUploadedFile from '../../utils/deleteFile.js';
import Enrollment from '../enrollments/enrollment.model.js';

const toPublicPath = (file) => (file ? `/uploads/${file.filename}` : null);

export const createCourse = async ({ title, description, isActive }, file, userId) => {
    return Course.create({
        title,
        description,
        isActive,
        thumbnail: toPublicPath(file),
        createdBy: userId,
    });
};

export const listAllCourses = async () => {
    return Course.find().sort({ createdAt: -1 });
};

export const updateCourse = async (id, { title, description, isActive }, file) => {
    const course = await Course.findById(id);
    if (!course) {
        if (file) await deleteUploadedFile(toPublicPath(file));
        throw ApiError.notFound('Course not found');
    }

    if (title !== undefined) course.title = title;
    if (description !== undefined) course.description = description;
    if (isActive !== undefined) course.isActive = isActive;

    let oldThumbnail = null;
    if (file) {
        oldThumbnail = course.thumbnail;
        course.thumbnail = toPublicPath(file);
    }

    await course.save();
    await deleteUploadedFile(oldThumbnail); // remove the replaced image
    return course;
};

export const setCourseStatus = async (id, isActive) => {
    const course = await Course.findByIdAndUpdate(id, { isActive }, { returnDocument: 'after' });
    if (!course) throw ApiError.notFound('Course not found');
    return course;
};

export const deleteCourse = async (id) => {
    const course = await Course.findById(id);
    if (!course) throw ApiError.notFound('Course not found');

    const enrolledCount = await Enrollment.countDocuments({ course: id });
    if (enrolledCount > 0) {
        throw ApiError.conflict(
            `Cannot delete: ${enrolledCount} student(s) are enrolled. Disable the course instead.`
        );
    }

    await course.deleteOne();
    await deleteUploadedFile(course.thumbnail);
};

export const listActiveCourses = async () => {
    return Course.find({ isActive: true }).sort({ createdAt: -1 }).lean();
};

export const getActiveCourse = async (id) => {
    const course = await Course.findOne({ _id: id, isActive: true }).lean();
    if (!course) throw ApiError.notFound('Course not found');
    return course;
};