import type { Feeling } from '@/features/check-in/feelings';
import { apiRequest } from '@/lib/api/client';

/** Mirrors `CheckIn` in server/src/services/check-in-service.ts. */
export type CheckIn = { day: string; feelings: Feeling[]; updatedAt: string };

/** The phone's own calendar date, e.g. "2026-10-12" (not UTC). */
export function localDay(at = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}`;
}

export async function fetchCheckIns(days = 14): Promise<CheckIn[]> {
  const { checkIns } = await apiRequest<{ checkIns: CheckIn[] }>(`/check-ins?days=${days}`);
  return checkIns;
}

export function saveCheckIn(day: string, feelings: Feeling[]): Promise<CheckIn> {
  return apiRequest<CheckIn>('/check-ins', { method: 'PUT', body: { day, feelings } });
}
