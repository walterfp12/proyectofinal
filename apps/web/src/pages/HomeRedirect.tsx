import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export const HomeRedirect = (): JSX.Element => {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const roleRoute: Record<string, string> = {
    ADMIN: '/recepcion',
    TRIAGE: '/recepcion',
    MEDIC: '/medico',
    DISPLAY: '/display'
  };

  return <Navigate to={roleRoute[user.role] ?? '/recepcion'} replace />;
};
