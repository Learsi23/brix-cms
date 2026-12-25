// Test environment setup — runs before every test file
process.env.DATABASE_URL = 'file:./test.db';
// Fixed test-only signing secret so session tokens created via
// signSessionToken() in tests verify deterministically.
process.env.SESSION_SECRET = 'test-session-secret-not-for-production-use-only-in-vitest';
// Fixed test-only encryption key for src/lib/encryption.ts (AES-256-GCM at-rest encryption).
process.env.ENCRYPTION_KEY = 'test-encryption-key-not-for-production-use-only-in-vitest';
// NODE_ENV is typed read-only by @types/node, so assign via defineProperty (not `=`).
// The descriptor must be complete (incl. `enumerable`) — Node's process.env setter
// rejects partial descriptors with "only accepts a configurable, writable, and
// enumerable data descriptor" on newer Node versions.
Object.defineProperty(process.env, 'NODE_ENV', { value: 'test', writable: true, configurable: true, enumerable: true });
