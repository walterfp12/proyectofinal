import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useMemo, useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchClinics, type Clinic } from '../services/clinics';
import {
  createPatient,
  fetchPatients,
  type Patient
} from '../services/patients';
import {
  callNextPatient,
  enqueuePatient,
  fetchQueue,
  reassignQueueEntry,
  type QueueEntry
} from '../services/queues';
import { getSocket, connectSocket } from '../services/socket';
import axios from 'axios';
import { logout as logoutService } from '../services/auth';

interface PatientFormState {
  documentId?: string;
  firstName: string;
  lastName: string;
  phoneNumber?: string;
  email?: string;
}

const defaultPatientForm: PatientFormState = {
  firstName: '',
  lastName: ''
};

export const ReceptionDashboard = (): JSX.Element => {
  const { user, accessToken, refreshToken, logout } = useAuth();
  const queryClient = useQueryClient();

  const { data: clinics = [], isLoading: loadingClinics } = useQuery({
    queryKey: ['clinics'],
    queryFn: fetchClinics
  });

  const [selectedClinicId, setSelectedClinicId] = useState<string | undefined>();
  const [patientForm, setPatientForm] = useState<PatientFormState>(defaultPatientForm);
  const [patientSearch, setPatientSearch] = useState('');
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [priority, setPriority] = useState(3);
  const [triageNotes, setTriageNotes] = useState('');
  const [enqueueError, setEnqueueError] = useState<string | null>(null);
  const [searchResults, setSearchResults] = useState<Patient[]>([]);
  const [reassignTarget, setReassignTarget] = useState<QueueEntry | null>(null);
  const [reassignClinicId, setReassignClinicId] = useState('');
  const [reassignReason, setReassignReason] = useState('');
  const [reassignError, setReassignError] = useState<string | null>(null);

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

  useEffect(() => {
    if (!reassignTarget) {
      setReassignClinicId('');
      setReassignReason('');
      setReassignError(null);
      return;
    }

    const nextClinic = clinics.find((clinic) => clinic.id !== reassignTarget.clinicId);
    setReassignClinicId(nextClinic?.id ?? '');
    setReassignReason('');
    setReassignError(null);
  }, [reassignTarget, clinics]);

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

  const createPatientMutation = useMutation({
    mutationFn: createPatient,
    onSuccess: (patient) => {
      setSelectedPatientId(patient.id);
      setPatientForm(defaultPatientForm);
      setSearchResults((prev) => [patient, ...prev.filter((item) => item.id !== patient.id)]);
    }
  });

  const searchPatientsMutation = useMutation({
    mutationFn: fetchPatients,
    onSuccess: setSearchResults
  });

  const enqueueMutation = useMutation({
    mutationFn: enqueuePatient,
    onSuccess: () => {
      if (selectedClinicId) {
        queryClient.invalidateQueries({ queryKey: ['queue', selectedClinicId] });
      }
      setTriageNotes('');
      setSelectedPatientId(null);
    }
  });

  const callNextMutation = useMutation({
    mutationFn: callNextPatient,
    onSuccess: (_, clinicId) => {
      queryClient.invalidateQueries({ queryKey: ['queue', clinicId] });
    }
  });

  const reassignMutation = useMutation({
    mutationFn: ({ queueEntryId, clinicId, reason }: {
      queueEntryId: string;
      clinicId: string;
      reason: string;
    }) => reassignQueueEntry(queueEntryId, { clinicId, reason })
  });

  const logoutMutation = useMutation({
    mutationFn: () => (refreshToken ? logoutService(refreshToken) : Promise.resolve()),
    onSettled: () => {
      logout();
    }
  });

  const handlePatientFormChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target;
    setPatientForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleCreatePatient = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await createPatientMutation.mutateAsync(patientForm);
  };

  const handleSearchPatients = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await searchPatientsMutation.mutateAsync(patientSearch);
  };

  const handleEnqueue = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setEnqueueError(null);

    if (!selectedClinicId || !selectedPatientId) {
      setEnqueueError('Selecciona paciente y clínica para continuar.');
      return;
    }

    try {
      await enqueueMutation.mutateAsync({
        clinicId: selectedClinicId,
        patientId: selectedPatientId,
        priority,
        triageNotes: triageNotes || undefined
      });
    } catch (error) {
      if (axios.isAxiosError(error)) {
        setEnqueueError(error.response?.data?.message ?? 'No fue posible encolar al paciente.');
      } else {
        setEnqueueError('No fue posible encolar al paciente.');
      }
    }
  };

  const handleOpenReassign = (entry: QueueEntry) => {
    setReassignTarget(entry);
  };

  const closeReassignModal = () => {
    setReassignTarget(null);
    setReassignClinicId('');
    setReassignReason('');
    setReassignError(null);
  };

  const handleReassignSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!reassignTarget || !reassignClinicId) {
      setReassignError('Selecciona una clínica de destino.');
      return;
    }

    if (!reassignReason.trim()) {
      setReassignError('El motivo de la reasignación es obligatorio.');
      return;
    }

    try {
      const targetEntry = reassignTarget;
      const newClinicId = reassignClinicId;
      await reassignMutation.mutateAsync({
        queueEntryId: targetEntry.id,
        clinicId: newClinicId,
        reason: reassignReason.trim()
      });

      queryClient.invalidateQueries({ queryKey: ['queue', targetEntry.clinicId] });
      queryClient.invalidateQueries({ queryKey: ['queue', newClinicId] });
      closeReassignModal();
    } catch (error) {
      if (axios.isAxiosError(error)) {
        setReassignError(error.response?.data?.message ?? 'No se pudo reasignar el turno.');
      } else {
        setReassignError('No se pudo reasignar el turno.');
      }
    }
  };

  const selectedClinic = useMemo<Clinic | undefined>(
    () => clinics.find((clinic) => clinic.id === selectedClinicId),
    [clinics, selectedClinicId]
  );

  const availableClinicsForReassign = useMemo(() => {
    if (!reassignTarget) {
      return [];
    }
    return clinics.filter((clinic) => clinic.id !== reassignTarget.clinicId);
  }, [clinics, reassignTarget]);

  const queue = queueQuery.data ?? [];

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="bg-white shadow">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div>
            <h1 className="text-xl font-semibold text-slate-800">Módulo de Preclasificación</h1>
            <p className="text-sm text-slate-500">
              Bienvenido{user != null ? `, ${user.fullName}` : ''}. Gestiona pacientes y colas.
            </p>
          </div>
          <nav className="flex items-center gap-4 text-sm text-slate-500">
            <Link to="/medico" className="hover:text-slate-800">
              Panel Médico
            </Link>
            <Link to="/display" className="hover:text-slate-800">
              Display
            </Link>
            <button
              type="button"
              onClick={() => logoutMutation.mutate()}
              className="rounded-lg border border-slate-200 px-3 py-1 text-sm text-slate-600 hover:border-slate-400 hover:text-slate-800"
            >
              {logoutMutation.isPending ? 'Cerrando...' : 'Cerrar sesión'}
            </button>
          </nav>
        </div>
      </header>

      <main className="mx-auto flex max-w-6xl flex-col gap-6 px-6 py-8">
        <section className="rounded-xl bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-700">Clínicas disponibles</h2>
          {loadingClinics ? (
            <p className="mt-3 text-sm text-slate-500">Cargando clínicas...</p>
          ) : (
            <div className="mt-4 flex flex-wrap gap-3">
              {clinics.map((clinic) => (
                <button
                  key={clinic.id}
                  type="button"
                  onClick={() => setSelectedClinicId(clinic.id)}
                  className={`rounded-lg border px-4 py-2 text-sm transition ${
                    clinic.id === selectedClinicId
                      ? 'border-sky-500 bg-sky-50 text-sky-600'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {clinic.name}
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="grid gap-6 md:grid-cols-2">
          <article className="rounded-xl bg-white p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-slate-700">Registro rápido de paciente</h3>
            <p className="mb-4 text-sm text-slate-500">
              Captura los datos básicos. El paciente quedará disponible para ser asignado.
            </p>
            <form onSubmit={handleCreatePatient} className="space-y-3">
              <input
                name="documentId"
                value={patientForm.documentId ?? ''}
                onChange={handlePatientFormChange}
                className="field"
                placeholder="Documento de identificación"
              />
              <div className="grid gap-3 md:grid-cols-2">
                <input
                  name="firstName"
                  value={patientForm.firstName}
                  onChange={handlePatientFormChange}
                  className="field"
                  placeholder="Nombre"
                  required
                />
                <input
                  name="lastName"
                  value={patientForm.lastName}
                  onChange={handlePatientFormChange}
                  className="field"
                  placeholder="Apellido"
                  required
                />
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <input
                  name="phoneNumber"
                  value={patientForm.phoneNumber ?? ''}
                  onChange={handlePatientFormChange}
                  className="field"
                  placeholder="Teléfono"
                />
                <input
                  name="email"
                  type="email"
                  value={patientForm.email ?? ''}
                  onChange={handlePatientFormChange}
                  className="field"
                  placeholder="Correo"
                />
              </div>
              <button
                type="submit"
                disabled={createPatientMutation.isPending}
                className="rounded-lg bg-sky-500 px-4 py-2 font-medium text-white hover:bg-sky-600 disabled:cursor-not-allowed disabled:opacity-75"
              >
                {createPatientMutation.isPending ? 'Registrando...' : 'Registrar paciente'}
              </button>
            </form>
          </article>

          <article className="rounded-xl bg-white p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-slate-700">Buscar paciente</h3>
            <p className="mb-4 text-sm text-slate-500">
              Busca pacientes existentes para asignarlos rápidamente a una clínica.
            </p>
            <form onSubmit={handleSearchPatients} className="space-y-3">
              <div className="flex gap-3">
                <input
                  value={patientSearch}
                  onChange={(event) => setPatientSearch(event.target.value)}
                  className="field"
                  placeholder="Nombre, apellido o documento"
                />
                <button
                  type="submit"
                  disabled={searchPatientsMutation.isPending}
                  className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-75"
                >
                  {searchPatientsMutation.isPending ? 'Buscando...' : 'Buscar'}
                </button>
              </div>
            </form>
            <ul className="mt-4 space-y-2">
              {searchResults.map((patient) => {
                const isSelected = patient.id === selectedPatientId;
                return (
                  <li key={patient.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedPatientId(patient.id)}
                      className={`w-full rounded-lg border px-4 py-2 text-left text-sm transition ${
                        isSelected
                          ? 'border-sky-500 bg-sky-50 text-sky-600'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <span className="font-medium">{patient.firstName} {patient.lastName}</span>
                      {patient.documentId && (
                        <span className="block text-xs text-slate-500">{patient.documentId}</span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </article>
        </section>

        <section className="rounded-xl bg-white p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-700">Asignar paciente a una clínica</h3>
          <p className="mb-4 text-sm text-slate-500">
            Selecciona un paciente de la lista, define prioridad y añade notas de triage.
          </p>
          <form onSubmit={handleEnqueue} className="grid gap-4 md:grid-cols-2">
            <div className="space-y-3">
              <label className="block text-sm font-medium text-slate-600">Paciente seleccionado</label>
              <div className="rounded-lg border border-dashed border-slate-300 px-4 py-3 text-sm text-slate-600">
                {selectedPatientId
                  ? (() => {
                      const patient = searchResults.find((item) => item.id === selectedPatientId);
                      return patient ? (
                        <div>
                          <p className="font-medium">{patient.firstName} {patient.lastName}</p>
                          {patient.documentId && (
                            <p className="text-xs text-slate-500">Documento: {patient.documentId}</p>
                          )}
                        </div>
                      ) : (
                        <p>Paciente listo para asignar.</p>
                      );
                    })()
                  : 'Selecciona un paciente para continuar.'}
              </div>
            </div>

            <div className="space-y-3">
              <label className="block text-sm font-medium text-slate-600">Prioridad</label>
              <select
                value={priority}
                onChange={(event) => setPriority(Number(event.target.value))}
                className="field"
              >
                <option value={1}>1 - Atención inmediata</option>
                <option value={2}>2 - Urgente</option>
                <option value={3}>3 - Control</option>
                <option value={4}>4 - Programado</option>
                <option value={5}>5 - Seguimiento</option>
              </select>

              <label className="block text-sm font-medium text-slate-600">Notas de triage</label>
              <textarea
                value={triageNotes}
                onChange={(event) => setTriageNotes(event.target.value)}
                className="field min-h-[120px]"
                placeholder="Observaciones sobre el estado del paciente"
              />
            </div>

            <div className="col-span-full">
              {enqueueError != null && (
                <p className="mb-3 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-600">
                  {enqueueError}
                </p>
              )}
              <button
                type="submit"
                disabled={enqueueMutation.isPending}
                className="w-full rounded-lg bg-sky-500 px-4 py-2 font-semibold text-white hover:bg-sky-600 disabled:cursor-not-allowed disabled:opacity-75"
              >
                {enqueueMutation.isPending ? 'Asignando...' : 'Encolar paciente'}
              </button>
            </div>
          </form>
        </section>

        <section className="rounded-xl bg-white p-6 shadow-sm">
          <header className="mb-4 flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <div>
              <h3 className="text-lg font-semibold text-slate-700">
                Turnos en {selectedClinic?.name ?? '...'}
              </h3>
              <p className="text-sm text-slate-500">
                Monitorea el estado de cada paciente en la cola.
              </p>
            </div>
            <button
              type="button"
              onClick={() => selectedClinicId && callNextMutation.mutateAsync(selectedClinicId)}
              disabled={callNextMutation.isPending || !selectedClinicId}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:border-sky-400 hover:text-sky-500 disabled:cursor-not-allowed disabled:opacity-75"
            >
              {callNextMutation.isPending ? 'Llamando...' : 'Llamar siguiente'}
            </button>
          </header>

          {queueQuery.isLoading ? (
            <p className="text-sm text-slate-500">Cargando turnos...</p>
          ) : queue.length === 0 ? (
            <p className="text-sm text-slate-500">Aún no hay pacientes en la cola.</p>
          ) : (
            <div className="space-y-3">
              {queue.map((entry) => {
                const hasAlternativeClinic = clinics.some((clinic) => clinic.id !== entry.clinicId);
                return (
                  <article key={entry.id} className="rounded-lg border border-slate-200 p-4">
                    <header className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold text-slate-800">
                          {entry.patient.firstName} {entry.patient.lastName}
                        </p>
                        <p className="text-xs uppercase tracking-wide text-slate-400">
                          Prioridad {entry.priority}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                          {entry.status.replace('_', ' ')}
                        </span>
                        {hasAlternativeClinic && (
                          <button
                            type="button"
                            onClick={() => handleOpenReassign(entry)}
                            className="text-xs font-semibold text-sky-600 hover:text-sky-500"
                          >
                            Reasignar
                          </button>
                        )}
                      </div>
                    </header>
                    {entry.triageNotes && (
                      <p className="mt-2 text-sm text-slate-500">
                        Notas: {entry.triageNotes}
                      </p>
                    )}
                    {entry.reassignmentReason && (
                      <p className="mt-2 text-xs text-amber-600">
                        Reasignado{entry.reassignedAt ? ` el ${new Date(entry.reassignedAt).toLocaleString()}` : ''}: {entry.reassignmentReason}
                      </p>
                    )}
                    <footer className="mt-3 text-xs text-slate-400">
                      Registrado {new Date(entry.createdAt).toLocaleString()}
                    </footer>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      {reassignTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 px-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h4 className="text-lg font-semibold text-slate-800">Reasignar turno</h4>
            <p className="mt-1 text-sm text-slate-500">
              {reassignTarget.patient.firstName} {reassignTarget.patient.lastName}
            </p>
            {availableClinicsForReassign.length === 0 ? (
              <div className="mt-4 space-y-4">
                <p className="text-sm text-slate-600">
                  No hay otras clínicas activas para mover este turno.
                </p>
                <button
                  type="button"
                  onClick={closeReassignModal}
                  className="w-full rounded-lg bg-slate-800 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700"
                >
                  Cerrar
                </button>
              </div>
            ) : (
              <form onSubmit={handleReassignSubmit} className="mt-4 space-y-4">
                <div>
                  <label className="text-sm font-medium text-slate-600">Nueva clínica</label>
                  <select
                    value={reassignClinicId}
                    onChange={(event) => setReassignClinicId(event.target.value)}
                    className="field mt-1"
                  >
                    <option value="">Selecciona una clínica</option>
                    {availableClinicsForReassign.map((clinic) => (
                      <option key={clinic.id} value={clinic.id}>
                        {clinic.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-600">Motivo del cambio</label>
                  <textarea
                    value={reassignReason}
                    onChange={(event) => setReassignReason(event.target.value)}
                    className="field mt-1 min-h-[120px]"
                    placeholder="Describe la razón del traslado"
                    required
                  />
                </div>
                {reassignError && (
                  <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{reassignError}</p>
                )}
                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={closeReassignModal}
                    className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:border-slate-400"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={reassignMutation.isPending || !reassignClinicId}
                    className="rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-600 disabled:cursor-not-allowed disabled:opacity-75"
                  >
                    {reassignMutation.isPending ? 'Guardando...' : 'Confirmar'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      </main>
    </div>
  );
};
