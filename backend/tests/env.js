// Runs before the test framework is installed. Provides fallback env vars so
// the test suite never depends on a real .env file (or the real Atlas URI).
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-do-not-use-in-prod';
process.env.JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1h';
