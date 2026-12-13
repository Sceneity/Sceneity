import dotenv from 'dotenv';

dotenv.config();

const IS_PRODUCTION = process.env.NODE_ENV === 'production';
const DEFAULT_DEV_JWT_SECRET = 'dev-only-change-me';

export const JWT_SECRET = process.env.JWT_SECRET || DEFAULT_DEV_JWT_SECRET;
export const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '30d';

if (IS_PRODUCTION && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET is required in production');
}

if (!IS_PRODUCTION && !process.env.JWT_SECRET) {
  console.warn('JWT_SECRET is not set; using a development-only fallback secret');
}
