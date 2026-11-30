/**
 * Escape special regular-expression characters in user-supplied search strings
 * to prevent ReDoS and invalid-pattern runtime errors.
 */
const escapeRegex = (value = '') => String(value).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

module.exports = { escapeRegex };
