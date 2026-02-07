import { describe, it, expect } from 'vitest';
import { deriveKey, encrypt, decrypt, generateSalt } from '../src/crypto.js';

describe('Crypto Engine', () => {
  it('should generate unique salts', () => {
    const salt1 = generateSalt();
    const salt2 = generateSalt();
    expect(salt1).not.toEqual(salt2);
    expect(salt1.length).toBe(16);
  });

  it('should derive keys deterministically', async () => {
    const password = 'test-password';
    const salt = generateSalt();
    const key1 = await deriveKey(password, salt);
    const key2 = await deriveKey(password, salt);
    expect(key1).toEqual(key2);
    expect(key1.length).toBe(32);
  });

  it('should derive different keys for different salts', async () => {
    const password = 'test-password';
    const salt1 = generateSalt();
    const salt2 = generateSalt();
    const key1 = await deriveKey(password, salt1);
    const key2 = await deriveKey(password, salt2);
    expect(key1).not.toEqual(key2);
  });

  it('should encrypt and decrypt correctly', async () => {
    const password = 'master-password';
    const salt = generateSalt();
    const key = await deriveKey(password, salt);
    const plaintext = 'Secret data to be hidden';

    const { encrypted, iv, authTag } = encrypt(plaintext, key);
    expect(encrypted).not.toBe(plaintext);

    const decrypted = decrypt(encrypted, key, iv, authTag);
    expect(decrypted).toBe(plaintext);
  });

  it('should fail decryption with wrong key', async () => {
    const salt = generateSalt();
    const key1 = await deriveKey('pass1', salt);
    const key2 = await deriveKey('pass2', salt);
    const plaintext = 'secret';

    const { encrypted, iv, authTag } = encrypt(plaintext, key1);

    expect(() => decrypt(encrypted, key2, iv, authTag)).toThrow();
  });

  it('should fail decryption if data is tampered', async () => {
    const salt = generateSalt();
    const key = await deriveKey('password', salt);
    const { encrypted, iv, authTag } = encrypt('secret', key);

    // Tamper with encrypted data (flip a character)
    const tamperedEncrypted = encrypted.substring(0, 5) + (encrypted[5] === 'a' ? 'b' : 'a') + encrypted.substring(6);

    expect(() => decrypt(tamperedEncrypted, key, iv, authTag)).toThrow();
  });
});
