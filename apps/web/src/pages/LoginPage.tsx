import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { useAuth } from '../hooks/useAuth';
import { connectSocket } from '../services/socket';
import { login as loginService } from '../services/auth';
import axios from 'axios';

export const LoginPage = (): JSX.Element => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const navigate = useNavigate();
  const { setAuth } = useAuth();

  const { mutateAsync, isPending } = useMutation({
    mutationFn: loginService
  });

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    try {
      const data = await mutateAsync({ email, password });

      setAuth({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        user: data.user
      });

      connectSocket(data.accessToken);

      switch (data.user.role) {
        case 'TRIAGE':
          navigate('/recepcion');
          break;
        case 'MEDIC':
          navigate('/medico');
          break;
        case 'DISPLAY':
          navigate('/display');
          break;
        default:
          navigate('/');
      }
    } catch (error) {
      if (axios.isAxiosError(error)) {
        setErrorMessage(error.response?.data?.message ?? 'No fue posible iniciar sesión.');
      } else {
        setErrorMessage('No fue posible iniciar sesión.');
      }
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-sky-100 to-slate-200">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-xl bg-white p-10 shadow-xl space-y-6"
      >
        <header className="text-center space-y-2">
          <h1 className="text-2xl font-semibold text-slate-800">
            Sistema de Turnos Hospitalarios
          </h1>
          <p className="text-sm text-slate-500">
            Ingresa tus credenciales para continuar.
          </p>
        </header>

        <div className="space-y-4">
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-600">Correo institucional</span>
            <input
              type="email"
              name="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              className="w-full rounded-lg border border-slate-200 px-4 py-2 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-100"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-600">Contraseña</span>
            <input
              type="password"
              name="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              className="w-full rounded-lg border border-slate-200 px-4 py-2 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-100"
            />
          </label>
        </div>

        {errorMessage != null && (
          <p className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-600">
            {errorMessage}
          </p>
        )}

        <button
          type="submit"
          disabled={isPending}
          className="w-full rounded-lg bg-sky-500 px-4 py-2 font-semibold text-white shadow hover:bg-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-300 disabled:cursor-not-allowed disabled:opacity-75"
        >
          {isPending ? 'Ingresando...' : 'Ingresar'}
        </button>
      </form>
    </div>
  );
};
