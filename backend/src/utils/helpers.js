/**
 * Format date to relative time string
 * @param {Date} date - Date to format
 * @returns {string} Relative time string
 */
const formatRelativeTime = (date) => {
    const now = new Date();
    const diff = now - new Date(date);

    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (seconds < 60) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;

    return new Date(date).toLocaleDateString();
};

/**
 * Sanitize user input
 * @param {string} input - User input to sanitize
 * @returns {string} Sanitized input
 */
const sanitizeInput = (input) => {
    if (typeof input !== 'string') return input;

    return input
        .replace(/[<>]/g, '') // Remove < and >
        .trim();
};

/**
 * Generate a random avatar URL
 * @param {string} name - User name
 * @returns {string} Avatar URL
 */
const generateDefaultAvatar = (name) => {
    const initials = name
        .split(' ')
        .map(n => n[0])
        .join('')
        .toUpperCase()
        .substring(0, 2);

    // Using UI Avatars service
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=random&color=fff&size=200`;
};

/**
 * Paginate results
 * @param {number} page - Current page
 * @param {number} limit - Items per page
 * @returns {Object} Skip and limit values
 */
const paginate = (page = 1, limit = 20) => {
    const skip = (Math.max(1, page) - 1) * Math.min(100, limit);
    return { skip, limit: Math.min(100, limit) };
};

/**
 * Check if a string is a valid MongoDB ObjectId
 * @param {string} id - String to check
 * @returns {boolean} Is valid ObjectId
 */
const isValidObjectId = (id) => {
    return /^[a-fA-F0-9]{24}$/.test(id);
};

module.exports = {
    formatRelativeTime,
    sanitizeInput,
    generateDefaultAvatar,
    paginate,
    isValidObjectId
};
