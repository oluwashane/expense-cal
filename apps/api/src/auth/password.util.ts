import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'crypto';

const KEY_LENGTH = 64;

export function hashPassword(plain: string): string {
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(plain, salt, KEY_LENGTH).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(plain: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) {
    return false;
  }
  const derived = scryptSync(plain, salt, KEY_LENGTH);
  const storedKey = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedKey.length) {
    return false;
  }
  return timingSafeEqual(derived, storedKey);
}

export function sha256Hex(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}
