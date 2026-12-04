// Turns any axios / network error into a user-facing message.
export const getErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
    if (!error) return fallback;
    if (error.response) {
        const { status, data } = error.response;
        if (data?.message) return data.message;
        if (status === 401) return 'Your session has expired. Please log in again.';
        if (status === 403) return 'You do not have permission to do this.';
        if (status === 404) return 'The requested resource was not found.';
        if (status >= 500) return 'The server ran into a problem. Please try again later.';
    }
    if (error.code === 'ECONNABORTED') return 'The request timed out. Please try again.';
    if (error.request) return 'Cannot reach the server. Check your connection.';
    return error.message || fallback;
};

// Backend validation errors come as details: [{ field, message }].
// Returns { fieldName: message } so forms can show them next to the inputs.
export const getFieldErrors = (error) => {
    const details = error?.response?.data?.details;
    if (!Array.isArray(details)) return {};
    return details.reduce((acc, d) => {
        if (d && typeof d === 'object' && d.field && !acc[d.field]) acc[d.field] = d.message;
        return acc;
    }, {});
};
