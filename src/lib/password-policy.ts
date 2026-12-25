// Shared by the API, and safe to import anywhere (no Node or database imports).
export const MIN_PASSWORD_LENGTH = 8;

// "admin123" was the public default login of every Brix release up to 2.4.0.
const KNOWN_PASSWORDS = new Set(['admin123', 'password', 'password1', 'password123', '12345678', '123456789', '1234567890', 'qwerty123']);

export function isKnownPassword(password: string): boolean {
  return KNOWN_PASSWORDS.has(password.toLowerCase());
}

/** Returns why a new password is not acceptable, or null when it is fine. */
export function passwordProblem(password: unknown): string | null {
  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters`;
  }
  // bcrypt ignores everything after 72 bytes.
  if (new TextEncoder().encode(password).length > 72) return 'Password must be at most 72 bytes';
  if (isKnownPassword(password)) return 'That password is publicly known. Choose another one';
  return null;
}
