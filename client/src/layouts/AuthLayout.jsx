import { Outlet, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import campusPhoto from '../assets/campus-studio.jpg';
import Brand from '../components/Brand.jsx';
import ErrorBanner from '../components/ErrorBanner.jsx';
import PageState from '../components/PageState.jsx';
import Spinner from '../components/Spinner.jsx';

export default function AuthLayout() {
  const { user, isLoading, sessionError, refetchUser } = useAuth();
  const location = useLocation();

  if (isLoading || (!user && sessionError)) {
    return (
      <main className="auth-session">
        <PageState title="Checking your session">
          {isLoading ? <Spinner size="lg" /> : <ErrorBanner error={sessionError} onRetry={refetchUser} />}
        </PageState>
      </main>
    );
  }

  if (user) {
    const from = location.state?.from || '/';
    return <Navigate to={from} replace />;
  }

  return (
    <main className="auth-layout">
      <div className="auth-main">
        <Brand />
        <div className="auth-form"><Outlet /></div>
      </div>
      <div className="auth-photo">
        <img src={campusPhoto} width="1024" height="1280" alt="" />
        <div className="auth-photo-copy">
          <p>Find your people.<br />Build something together.</p>
          <span>A campus workspace for projects and skill sharing.</span>
        </div>
      </div>
    </main>
  );
}
