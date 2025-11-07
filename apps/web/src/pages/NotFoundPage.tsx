import { Link } from 'react-router-dom';

export const NotFoundPage = (): JSX.Element => (
  <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 text-center">
    <h1 className="text-7xl font-black text-slate-900">404</h1>
    <p className="mt-4 max-w-lg text-lg text-slate-600">
      La página que buscas no existe o cambió de ubicación. Regresa al panel principal.
    </p>
    <Link
      to="/"
      className="mt-6 rounded-lg bg-sky-500 px-4 py-2 font-semibold text-white hover:bg-sky-600"
    >
      Volver al inicio
    </Link>
  </div>
);
