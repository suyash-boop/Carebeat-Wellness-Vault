import { db } from '../lib/db.js';
import { generateDeviceToken, hashToken } from '../lib/tokens.js';

/** How stale `lastUsedAt` may get before we write it again (avoids a write per request). */
const LAST_USED_WRITE_INTERVAL_MS = 60 * 60 * 1000;

export type AuthContext = {
  userId: string;
  tokenId: string;
};

/**
 * Creates an anonymous user and a device token for a fresh app install.
 * The raw token is returned exactly once and never stored.
 */
export async function registerDevice(): Promise<{ userId: string; token: string }> {
  const token = generateDeviceToken();
  const user = await db.user.create({
    data: { deviceTokens: { create: { tokenHash: hashToken(token) } } },
    select: { id: true },
  });
  return { userId: user.id, token };
}

/** Resolves a bearer token to its owner, or `null` if unknown or revoked. */
export async function authenticateToken(token: string): Promise<AuthContext | null> {
  const record = await db.deviceToken.findUnique({
    where: { tokenHash: hashToken(token) },
    select: { id: true, userId: true, revokedAt: true, lastUsedAt: true },
  });
  if (!record || record.revokedAt) return null;

  if (Date.now() - record.lastUsedAt.getTime() > LAST_USED_WRITE_INTERVAL_MS) {
    await db.deviceToken.update({ where: { id: record.id }, data: { lastUsedAt: new Date() } });
  }

  return { userId: record.userId, tokenId: record.id };
}
