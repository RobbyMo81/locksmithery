import * as argon2 from 'argon2';
import * as crypto from 'crypto';

/**
 * Derives a 256-bit (32-byte) encryption key from a password and salt using Argon2id.
 *
 * Recommended parameters for 2024+:
 * - Memory: 64MB (65536 KB)
 * - Time: 3 iterations
 * - Parallelism: 4 threads
 */
export async function deriveKey(
  password: string,
  salt: Buffer
): Promise<Buffer> {
  const hash = await argon2.hash(password, {
    salt,
    type: argon2.argon2id,
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 4,
    hashLength: 32,
    raw: true,
  });

  return hash;
}

/**
 * Generates a random 16-byte salt for Argon2.
 */
export function generateSalt(): Buffer {
  return crypto.randomBytes(16);
}

/**
 * Encrypts a string using AES-256-GCM.
 */
export function encrypt(
  plaintext: string,
  key: Buffer
): { encrypted: string; iv: string; authTag: string } {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);

  let encrypted = cipher.update(plaintext, 'utf8', 'base64');
  encrypted += cipher.final('base64');

  const authTag = cipher.getAuthTag().toString('base64');

  return {
    encrypted,
    iv: iv.toString('base64'),
    authTag,
  };
}

/**
 * Decrypts data using AES-256-GCM.
 */
export function decrypt(
  encrypted: string,
  key: Buffer,
  iv: string,
  authTag: string
): string {
  const decipher = crypto.createDecipheriv(
    'aes-256-gcm',
    key,
    Buffer.from(iv, 'base64')
  );

  decipher.setAuthTag(Buffer.from(authTag, 'base64'));

  let decrypted = decipher.update(encrypted, 'base64', 'utf8');
  decrypted += decipher.final('utf8');

  return decrypted;
}
