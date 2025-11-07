import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchClinics, type Clinic } from '../services/clinics';
import { fetchQueue, type QueueEntry } from '../services/queues';
import { connectSocket, getSocket } from '../services/socket';

const statusLabels: Record<QueueEntry['status'], string> = {
  WAITING: 'En espera',
  CALLED: 'Llamado',
  IN_CONSULTATION: 'En consulta',
  COMPLETED: 'Atendido',
  NO_SHOW: 'Ausente',
  REASSIGNED: 'Reasignado'
};

export const DisplayScreen = (): JSX.Element => {
  const { accessToken } = useAuth();
  const queryClient = useQueryClient();
  const { data: clinics = [] } = useQuery({ queryKey: ['clinics'], queryFn: fetchClinics });
  const [selectedClinicId, setSelectedClinicId] = useState<string | undefined>();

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

  const queueQuery = useQuery<QueueEntry[]>({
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
  }, [accessToken, queryClient, selectedClinicId]);

  const selectedClinic = useMemo<Clinic | undefined>(
    () => clinics.find((clinic) => clinic.id === selectedClinicId),
    [clinics, selectedClinicId]
  );

  const queue = queueQuery.data ?? [];
  const current =
    queue.find((entry) => ['CALLED', 'IN_CONSULTATION'].includes(entry.status)) ?? queue[0];
  const upcoming = queue
    .filter((entry) => entry.id !== current?.id && entry.status === 'WAITING')
    .slice(0, 5);

  return (
    <div className="flex min-h-screen flex-col bg-slate-900 text-white">
      <header className="bg-sky-500 py-6 text-center text-3xl font-semibold shadow-lg">
        Turnos en Atención — {selectedClinic?.name ?? 'Sin clínica'}
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-evenly px-6 py-10">
        <section className="rounded-3xl bg-slate-800 p-8 shadow-2xl">
          <h2 className="text-2xl font-semibold text-sky-300">Llamando ahora</h2>
          <div className="mt-6 flex items-center justify-between rounded-2xl bg-slate-900 px-6 py-8">
            <div>
              <p className="text-sm text-slate-400">Paciente</p>
              <p className="text-4xl font-bold tracking-wide text-sky-400">
                {current ? `${current.patient.firstName} ${current.patient.lastName}` : '---'}
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm text-slate-400">Estado</p>
              <p className="text-xl font-semibold">
                {current ? statusLabels[current.status] : 'Sin datos'}
              </p>
              <p className="text-sm text-slate-500">
                Registro: {current ? new Date(current.createdAt).toLocaleTimeString() : '--'}
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-3xl bg-slate-800 p-8 shadow-2xl">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-semibold text-sky-300">Próximos turnos</h2>
            <div className="flex gap-3">
              {clinics.map((clinic) => (
                <button
                  key={clinic.id}
                  type="button"
                  onClick={() => setSelectedClinicId(clinic.id)}
                  className={`rounded-full px-4 py-1 text-sm transition ${
                    clinic.id === selectedClinicId
                      ? 'bg-sky-500 text-white'
                      : 'bg-slate-900 text-slate-400'
                  }`}
                >
                  {clinic.name}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {upcoming.length === 0 ? (
              <p className="col-span-full text-center text-slate-400">
                Sin pacientes adicionales en cola.
              </p>
            ) : (
              upcoming.map((entry) => (
                <article key={entry.id} className="rounded-2xl bg-slate-900 p-6 text-center">
                  <p className="text-sm text-slate-500">En espera</p>
                  <p className="mt-2 text-2xl font-bold text-sky-400">
                    {entry.patient.firstName} {entry.patient.lastName}
                  </p>
                  <p className="text-sm text-slate-500">Prioridad {entry.priority}</p>
                </article>
              ))
            )}
          </div>
        </section>
      </main>

      <footer className="bg-slate-950 py-4 text-center text-xs text-slate-500">
        Información actualizada en tiempo real — Sistema Visual de Turnos
      </footer>
    </div>
  );
};
