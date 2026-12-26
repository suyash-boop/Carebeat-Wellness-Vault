import { apiRequest } from '@/lib/api/client';

/** Mirrors server/src/contracts/actions.ts. */
export type ReminderMedicine = {
  id: string;
  clientId: string;
  displayName: string;
  doseLabel?: string;
};

export type ServerReminder = {
  id: string;
  medicine: ReminderMedicine;
  time: string;
  timezone: string;
  repeat: 'daily';
  enabled: boolean;
};

export type PreparedAction = {
  actionId: string;
  type: 'medicine_reminder';
  summary: string;
  confirmationToken: string;
  expiresAt: string;
  details: { medicine: ReminderMedicine; time: string; timezone: string; repeat: 'daily' };
};

export type ConfirmedAction = {
  status: 'saved';
  alreadyConfirmed: boolean;
  reminder: ServerReminder;
};

export function confirmAction(action: PreparedAction): Promise<ConfirmedAction> {
  return apiRequest<ConfirmedAction>(`/actions/${action.actionId}/confirm`, {
    method: 'POST',
    body: { confirmationToken: action.confirmationToken },
  });
}

export function cancelAction(actionId: string): Promise<{ status: 'cancelled' }> {
  return apiRequest(`/actions/${actionId}/cancel`, { method: 'POST' });
}

export function deleteServerReminder(id: string): Promise<void> {
  return apiRequest(`/reminders/${id}`, { method: 'DELETE' });
}
