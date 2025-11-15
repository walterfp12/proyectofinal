import { api } from './api';
import type { Patient } from './patients';

export type QueueStatus =
  | 'WAITING'
  | 'CALLED'
  | 'IN_CONSULTATION'
  | 'COMPLETED'
  | 'NO_SHOW'
  | 'REASSIGNED';

export interface QueueEntry {
  id: string;
  clinicId: string;
  patientId: string;
  triageUserId?: string | null;
  triageNotes?: string | null;
  priority: number;
  status: QueueStatus;
  calledAt?: string | null;
  attendedAt?: string | null;
  finishedAt?: string | null;
  reassignedAt?: string | null;
  reassignmentReason?: string | null;
  createdAt: string;
  patient: Patient;
}

export const fetchQueue = async (clinicId: string): Promise<QueueEntry[]> => {
  const { data } = await api.get<{ queue: QueueEntry[] }>(`/queues/${clinicId}`);
  return data.queue;
};

export const enqueuePatient = async (payload: {
  clinicId: string;
  patientId: string;
  priority: number;
  triageNotes?: string;
}): Promise<QueueEntry> => {
  const { data } = await api.post<{ queueEntry: QueueEntry }>('/queues/enqueue', payload);
  return data.queueEntry;
};

export const callNextPatient = async (clinicId: string): Promise<QueueEntry> => {
  const { data } = await api.post<{ queueEntry: QueueEntry }>(`/queues/${clinicId}/next`);
  return data.queueEntry;
};

export const updateQueueStatus = async (
  queueEntryId: string,
  payload: { status: QueueStatus; notes?: string }
): Promise<QueueEntry> => {
  const { data } = await api.post<{ queueEntry: QueueEntry }>(
    `/queues/${queueEntryId}/status`,
    payload
  );
  return data.queueEntry;
};

export const reassignQueueEntry = async (
  queueEntryId: string,
  payload: { clinicId: string; reason: string }
): Promise<QueueEntry> => {
  const { data } = await api.post<{ queueEntry: QueueEntry }>(
    `/queues/${queueEntryId}/reassign`,
    payload
  );
  return data.queueEntry;
};
