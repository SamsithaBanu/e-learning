// Client-side validation that mirrors the backend rules.
// Each validator returns an object of { field: message }; empty object = valid.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const THUMBNAIL_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const THUMBNAIL_MAX_BYTES = 2 * 1024 * 1024;

export const validateLogin = ({ email, password }) => {
    const e = {};
    if (!email.trim()) e.email = 'Email is required';
    else if (!EMAIL_RE.test(email.trim())) e.email = 'Enter a valid email address';
    if (!password) e.password = 'Password is required';
    return e;
};

export const validateRegister = ({ name, email, password, confirmPassword }) => {
    const e = {};
    if (!name.trim()) e.name = 'Name is required';
    else if (name.trim().length > 100) e.name = 'Name must be 100 characters or fewer';
    if (!email.trim()) e.email = 'Email is required';
    else if (!EMAIL_RE.test(email.trim())) e.email = 'Enter a valid email address';
    if (!password) e.password = 'Password is required';
    else if (password.length < 8) e.password = 'Password must be at least 8 characters';
    if (confirmPassword !== password) e.confirmPassword = 'Passwords do not match';
    return e;
};

export const validateCourse = ({ title, description }, file) => {
    const e = {};
    if (!title.trim()) e.title = 'Title is required';
    else if (title.trim().length > 150) e.title = 'Title must be 150 characters or fewer';
    if (!description.trim()) e.description = 'Description is required';
    else if (description.trim().length > 5000) e.description = 'Description must be 5000 characters or fewer';
    if (file) {
        if (!THUMBNAIL_TYPES.includes(file.type)) e.thumbnail = 'Thumbnail must be a JPG, PNG or WEBP image';
        else if (file.size > THUMBNAIL_MAX_BYTES) e.thumbnail = 'Thumbnail must be 2 MB or smaller';
    }
    return e;
};

export const validateTest = ({ course, title, durationMinutes }, { requireCourse = true } = {}) => {
    const e = {};
    if (requireCourse && !course) e.course = 'Select a course';
    if (!title.trim()) e.title = 'Title is required';
    else if (title.trim().length > 150) e.title = 'Title must be 150 characters or fewer';
    const d = Number(durationMinutes);
    if (durationMinutes === '' || !Number.isInteger(d) || d < 1 || d > 300) {
        e.durationMinutes = 'Duration must be a whole number between 1 and 300';
    }
    return e;
};

export const validateQuestion = ({ questionText, options }) => {
    const e = {};
    if (!questionText.trim()) e.questionText = 'Question text is required';
    else if (questionText.trim().length > 1000) e.questionText = 'Question must be 1000 characters or fewer';
    if (options.length < 2 || options.length > 6) e.options = 'Provide between 2 and 6 options';
    else if (options.some((o) => !o.optionText.trim())) e.options = 'Option text cannot be empty';
    else if (options.some((o) => o.optionText.trim().length > 500)) e.options = 'Options must be 500 characters or fewer';
    else if (options.filter((o) => o.isCorrect).length !== 1) e.options = 'Mark exactly one option as correct';
    return e;
};

export const hasErrors = (errors) => Object.keys(errors).length > 0;
