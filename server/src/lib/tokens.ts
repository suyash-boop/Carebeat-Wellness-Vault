import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

const TOKEN_PREFIX = 'cbt_';

/** 256-bit random bearer token. The prefix makes leaked tokens easy to spot and scan for. */
export function generateDeviceToken(): string {
  return `${TOKEN_PREFIX}${randomBytes(32).toString('base64url')}`;
}

/**
 * Tokens are high-entropy random values, so a fast unsalted hash is sufficient
 * (unlike passwords). Only this hash is stored.
 */
export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/** One-use secret for confirming a prepared action. */
export function generateConfirmationToken(): string {
  return randomBytes(24).toString('base64url');
}

/** Constant-time comparison of two hex digests. */
export function hashesEqual(a: string, b: string): boolean {
  const left = Buffer.from(a, 'hex');
  const right = Buffer.from(b, 'hex');
  return left.length === right.length && timingSafeEqual(left, right);
}

export function looksLikeDeviceToken(value: string): boolean {
  return value.startsWith(TOKEN_PREFIX) && value.length > TOKEN_PREFIX.length + 40;
}
