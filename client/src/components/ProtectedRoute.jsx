import { Navigate, useLocation, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import SessionCheckState from './SessionCheckState.jsx';

export default function ProtectedRoute({ children }) {
  const { user, isLoading, isWakingServer, sessionError, sessionExpired, refetchUser } = useAuth();
  const location = useLocation();

  if (isLoading || (!user && sessionError)) {
    return (
      <SessionCheckState
        isLoading={isLoading}
        isWakingServer={isWakingServer}
        sessionError={sessionError}
        onRetry={refetchUser}
      />
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location, message: sessionExpired ? 'Your session expired. Sign in again.' : undefined }} replace />;
  }

  return children || <Outlet />;
}

