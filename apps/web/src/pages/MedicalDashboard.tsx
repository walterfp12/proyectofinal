import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchClinics, type Clinic } from '../services/clinics';
import {
  callNextPatient,
  fetchQueue,
  updateQueueStatus,
  type QueueEntry,
  type QueueStatus
} from '../services/queues';
import { connectSocket, getSocket } from '../services/socket';
import axios from 'axios';
import { logout as logoutService } from '../services/auth';

const statusLabels: Record<QueueStatus, string> = {
  WAITING: 'En espera',
  CALLED: 'Llamado',
  IN_CONSULTATION: 'En consulta',
  COMPLETED: 'Atendido',
  NO_SHOW: 'Ausente',
  REASSIGNED: 'Reasignado'
};

export const MedicalDashboard = (): JSX.Element => {
  const { user, accessToken, refreshToken, logout } = useAuth();
  const queryClient = useQueryClient();
  const { data: clinics = [] } = useQuery({ queryKey: ['clinics'], queryFn: fetchClinics });
  const [selectedClinicId, setSelectedClinicId] = useState<string | undefined>();
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedClinicId && clinics.length > 0) {
      setSelectedClinicId(clinics[0].id);
    }
  }, [clinics, selectedClinicId]);

  useEffect(() => {
    if (accessToken) {
      connectSocket(accessToken);
    }
  }, [accessToken]);

  const queueQuery = useQuery({
    queryKey: ['queue', selectedClinicId],
    queryFn: () => fetchQueue(selectedClinicId as string),
    enabled: Boolean(selectedClinicId)
  });

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const handler = (payload: { clinicId: string; queue: QueueEntry[] }) => {
      if (payload.clinicId === selectedClinicId) {
        queryClient.setQueryData(['queue', payload.clinicId], payload.queue);
      }
    };

    socket.on('queue:update', handler);
    return () => {
      socket.off('queue:update', handler);
    };
  }, [queryClient, selectedClinicId]);

  const callNext = useMutation({
    mutationFn: callNextPatient,
    onSuccess: (_, clinicId) => {
      queryClient.invalidateQueries({ queryKey: ['queue', clinicId] });
    }
  });

  const updateStatus = useMutation({
    mutationFn: ({ queueEntryId, status }: { queueEntryId: string; status: QueueStatus }) =>
      updateQueueStatus(queueEntryId, { status }),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['queue', data.clinicId] });
    }
  });

  const logoutMutation = useMutation({
    mutationFn: () => (refreshToken ? logoutService(refreshToken) : Promise.resolve()),
    onSettled: () => logout()
  });

  const selectedClinic = useMemo<Clinic | undefined>(
    () => clinics.find((clinic) => clinic.id === selectedClinicId),
    [clinics, selectedClinicId]
  );

  const queue = queueQuery.data ?? [];
  const waiting = queue.filter((entry) => entry.status === 'WAITING');
  const called = queue.filter((entry) => entry.status === 'CALLED');
  const inConsultation = queue.filter((entry) => entry.status === 'IN_CONSULTATION');

  const handleCallNext = async () => {
    if (!selectedClinicId) return;
    setActionError(null);
    try {
      await callNext.mutateAsync(selectedClinicId);
    } catch (error) {
      if (axios.isAxiosError(error)) {
        setActionError(error.response?.data?.message ?? 'No hay pacientes disponibles.');
      } else {
        setActionError('No hay pacientes disponibles.');
      }
    }
  };

  const handleStatusChange = async (queueEntryId: string, status: QueueStatus) => {
    setActionError(null);
    try {
      await updateStatus.mutateAsync({ queueEntryId, status });
    } catch (error) {
      if (axios.isAxiosError(error)) {
        setActionError(error.response?.data?.message ?? 'No se pudo actualizar el turno.');
      } else {
        setActionError('No se pudo actualizar el turno.');
      }
    }
  };

  const renderEntry = (entry: QueueEntry) => (
    <article key={entry.id} className="rounded-xl border border-slate-800 bg-slate-900 p-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-semibold text-white">
            {entry.patient.firstName} {entry.patient.lastName}
          </p>
          <p className="text-xs uppercase tracking-wide text-slate-400">
            Prioridad {entry.priority}
          </p>
        </div>
        <span className="text-xs font-semibold uppercase tracking-wide text-sky-300">
          {statusLabels[entry.status]}
        </span>
      </header>
      {entry.triageNotes && (
        <p className="mt-2 text-sm text-slate-400">Notas: {entry.triageNotes}</p>
      )}
      <footer className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
        <span>Registro: {new Date(entry.createdAt).toLocaleTimeString()}</span>
        {entry.calledAt && <span>Llamado: {new Date(entry.calledAt).toLocaleTimeString()}</span>}
      </footer>
      <div className="mt-4 flex flex-wrap gap-2">
        {entry.status === 'CALLED' && (
          <>
            <button
              type="button"
              onClick={() => handleStatusChange(entry.id, 'IN_CONSULTATION')}
              className="rounded-lg border border-sky-500 px-3 py-2 text-xs font-semibold text-sky-300 hover:border-sky-400"
            >
              Pasar a consulta
            </button>
            <button
              type="button"
              onClick={() => handleStatusChange(entry.id, 'NO_SHOW')}
              className="rounded-lg border border-rose-500 px-3 py-2 text-xs font-semibold text-rose-300 hover:border-rose-400"
            >
              Marcar ausencia
            </button>
          </>
        )}
        {entry.status === 'IN_CONSULTATION' && (
          <button
            type="button"
            onClick={() => handleStatusChange(entry.id, 'COMPLETED')}
            className="rounded-lg border border-emerald-500 px-3 py-2 text-xs font-semibold text-emerald-300 hover:border-emerald-400"
          >
            Finalizar consulta
          </button>
        )}
      </div>
    </article>
  );

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <header className="border-b border-slate-800 bg-slate-900">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <div>
            <h1 className="text-xl font-semibold">Panel Médico</h1>
            <p className="text-sm text-slate-400">
              Dr(a). {user?.fullName ?? 'Sesión pendiente'} — Gestiona tus pacientes en cola
            </p>
          </div>
          <button
            type="button"
            onClick={() => logoutMutation.mutate()}
            className="rounded-lg border border-slate-700 px-3 py-1 text-xs font-medium text-slate-300 hover:border-sky-400 hover:text-sky-200"
          >
            {logoutMutation.isPending ? 'Cerrando...' : 'Cerrar sesión'}
          </button>
        </div>
      </header>

      <main className="mx-auto grid max-w-5xl gap-6 px-6 py-8 md:grid-cols-[2fr_1fr]">
        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-xl">
          <header className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-lg font-semibold">Pacientes en {selectedClinic?.name ?? '...'}</h2>
              <p className="text-sm text-slate-400">
                Llama al siguiente paciente o actualiza el estado de la consulta.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <select
                value={selectedClinicId}
                onChange={(event) => setSelectedClinicId(event.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm"
              >
                {clinics.map((clinic) => (
                  <option key={clinic.id} value={clinic.id}>
                    {clinic.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleCallNext}
                disabled={callNext.isPending || !selectedClinicId}
                className="rounded-lg bg-sky-500 px-4 py-2 text-sm font-medium text-white hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-75"
              >
                {callNext.isPending ? 'Llamando...' : 'Llamar siguiente'}
              </button>
            </div>
          </header>

          {actionError != null && (
            <p className="mb-4 rounded-lg bg-rose-500/10 px-4 py-2 text-sm text-rose-200">
              {actionError}
            </p>
          )}

          {queueQuery.isLoading ? (
            <p className="text-sm text-slate-400">Cargando cola...</p>
          ) : queue.length === 0 ? (
            <p className="text-sm text-slate-400">No hay pacientes asignados a este consultorio.</p>
          ) : (
            <div className="space-y-4">
              {called.length > 0 && (
                <div>
                  <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-sky-300">
                    Llamados
                  </h3>
                  <div className="space-y-3">{called.map(renderEntry)}</div>
                </div>
              )}

              {inConsultation.length > 0 && (
                <div>
                  <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-emerald-300">
                    En consulta
                  </h3>
                  <div className="space-y-3">{inConsultation.map(renderEntry)}</div>
                </div>
              )}

              {waiting.length > 0 && (
                <div>
                  <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-400">
                    En espera
                  </h3>
                  <div className="space-y-3">{waiting.map(renderEntry)}</div>
                </div>
              )}
            </div>
          )}
        </section>

        <aside className="space-y-6">
          <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
            <h2 className="text-lg font-semibold">Resumen rápido</h2>
            <ul className="mt-4 space-y-2 text-sm text-slate-300">
              <li>
                En espera: <strong>{waiting.length}</strong>
              </li>
              <li>
                Llamados: <strong>{called.length}</strong>
              </li>
              <li>
                En consulta: <strong>{inConsultation.length}</strong>
              </li>
            </ul>
          </section>

          <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6 text-sm text-slate-400">
            <h2 className="text-lg font-semibold text-white">Acciones disponibles</h2>
            <p className="mt-3">
              • <span className="text-sky-300">Llamar siguiente</span> toma al paciente con mayor
              prioridad y lo marca como <em>llamado</em>.
            </p>
            <p className="mt-2">
              • Dentro de cada tarjeta puedes pasar a <em>consulta</em>, finalizar o marcar ausencia.
            </p>
          </section>
        </aside>
      </main>
    </div>
  );
};
