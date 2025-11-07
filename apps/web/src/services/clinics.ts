import { api } from './api';

export interface Clinic {
  id: string;
  name: string;
  description?: string | null;
  priorityLevels: number;
  isActive: boolean;
}

export const fetchClinics = async (): Promise<Clinic[]> => {
  const { data } = await api.get<{ clinics: Clinic[] }>('/clinics');
  return data.clinics;
};
