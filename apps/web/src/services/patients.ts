import { api } from './api';

export interface Patient {
  id: string;
  documentId?: string | null;
  firstName: string;
  lastName: string;
  birthDate?: string | null;
  phoneNumber?: string | null;
  email?: string | null;
}

interface CreatePatientPayload {
  documentId?: string;
  firstName: string;
  lastName: string;
  birthDate?: string;
  phoneNumber?: string;
  email?: string;
}

export const createPatient = async (payload: CreatePatientPayload): Promise<Patient> => {
  const { data } = await api.post<{ patient: Patient }>('/patients', payload);
  return data.patient;
};

export const fetchPatients = async (search?: string): Promise<Patient[]> => {
  const { data } = await api.get<{ patients: Patient[] }>('/patients', {
    params: search ? { search } : undefined
  });
  return data.patients;
};
