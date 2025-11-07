import { Routes, Route } from 'react-router-dom';
import { LoginPage } from '../pages/LoginPage';
import { ReceptionDashboard } from '../pages/ReceptionDashboard';
import { MedicalDashboard } from '../pages/MedicalDashboard';
import { DisplayScreen } from '../pages/DisplayScreen';
import { NotFoundPage } from '../pages/NotFoundPage';
import { ProtectedRoute } from './ProtectedRoute';
import { PublicRoute } from './PublicRoute';
import { HomeRedirect } from '../pages/HomeRedirect';

export const AppRoutes = (): JSX.Element => (
  <Routes>
    <Route path="/" element={<HomeRedirect />} />

    <Route element={<PublicRoute />}>
      <Route path="/login" element={<LoginPage />} />
    </Route>

    <Route element={<ProtectedRoute allowedRoles={['TRIAGE', 'ADMIN']} />}>
      <Route path="/recepcion" element={<ReceptionDashboard />} />
    </Route>

    <Route element={<ProtectedRoute allowedRoles={['MEDIC', 'ADMIN']} />}>
      <Route path="/medico" element={<MedicalDashboard />} />
    </Route>

    <Route element={<ProtectedRoute allowedRoles={['DISPLAY', 'ADMIN']} />}>
      <Route path="/display" element={<DisplayScreen />} />
    </Route>

    <Route path="*" element={<NotFoundPage />} />
  </Routes>
);
