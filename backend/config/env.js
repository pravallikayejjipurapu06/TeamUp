/**
 * Validate critical environment variables at startup and provide safe accessors.
 * Never falls back to hardcoded JWT secrets or volatile in-memory DB in production.
 */
const PLACEHOLDER_SECRETS = new Set([
  'teamup_super_secret_jwt_key_change_in_production',
  'teamup_dev_secret_jwt_key_2026',
  'changeme',
  'secret',
]);

const isProduction = () => process.env.NODE_ENV === 'production';

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret || !secret.trim()) {
    throw new Error('JWT_SECRET environment variable is required.');
  }
  if (isProduction()) {
    if (secret.length < 32 || PLACEHOLDER_SECRETS.has(secret)) {
      throw new Error(
        'JWT_SECRET must be at least 32 characters and not a default placeholder in production.'
      );
    }
  }
  return secret;
};

const getAllowedOrigins = () => {
  const raw = process.env.CLIENT_URL || '';
  return raw
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
};

const validateEnv = () => {
  getJwtSecret();
  if (isProduction()) {
    if (!process.env.MONGO_URI || !process.env.MONGO_URI.trim()) {
      throw new Error('MONGO_URI environment variable is required in production.');
    }
    if (getAllowedOrigins().length === 0) {
      throw new Error('CLIENT_URL environment variable is required in production for CORS.');
    }
  }
};

module.exports = { isProduction, getJwtSecret, getAllowedOrigins, validateEnv };
