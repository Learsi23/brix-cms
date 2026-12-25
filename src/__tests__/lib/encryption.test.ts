import { describe, it, expect } from 'vitest';
import { encrypt, decrypt, isEncrypted, maskKey } from '@/lib/encryption';

describe('encrypt/decrypt', () => {
  it('round-trips plaintext through encrypt then decrypt', () => {
    const plaintext = 'sk-super-secret-gemini-key-12345';
    expect(decrypt(encrypt(plaintext))).toBe(plaintext);
  });

  it('produces a different ciphertext each time (random IV)', () => {
    const plaintext = 'same-input-every-time';
    expect(encrypt(plaintext)).not.toBe(encrypt(plaintext));
  });

  it('output matches the iv:authTag:ciphertext hex format', () => {
    const out = encrypt('anything');
    expect(out).toMatch(/^[0-9a-f]{24}:[0-9a-f]{32}:[0-9a-f]*$/);
  });

  it('throws when the ciphertext or auth tag has been tampered with', () => {
    const out = encrypt('tamper-test');
    const [iv, tag, ciphertext] = out.split(':');
    const flippedCiphertext = ciphertext.slice(0, -2) + (ciphertext.slice(-2) === '00' ? '01' : '00');
    expect(() => decrypt(`${iv}:${tag}:${flippedCiphertext}`)).toThrow();
  });
});

describe('isEncrypted', () => {
  it('recognizes encrypt() output as encrypted', () => {
    expect(isEncrypted(encrypt('anything'))).toBe(true);
  });

  it('treats legacy plaintext keys as not encrypted', () => {
    expect(isEncrypted('sk-plain-legacy-key')).toBe(false);
  });
});

describe('maskKey', () => {
  it('masks a long key to first/last 4 chars', () => {
    expect(maskKey('sk-1234567890abcdef')).toBe('sk-1...cdef');
  });

  it('fully masks short keys', () => {
    expect(maskKey('short')).toBe('****');
  });
});
