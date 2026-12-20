import ErrorBanner from './ErrorBanner.jsx';
import PageState from './PageState.jsx';
import Spinner from './Spinner.jsx';

export default function SessionCheckState({ isLoading, isWakingServer, sessionError, onRetry }) {
  const title = isWakingServer ? 'Waking up the server' : 'Checking your session';

  return (
    <PageState title={title}>
      {isLoading ? (
        <div className="space-y-3">
          <Spinner size="lg" />
          {isWakingServer && (
            <p className="text-sm text-slate-600" role="status">
              The backend server is waking up from sleep. This usually takes 30–60 seconds.
            </p>
          )}
        </div>
      ) : (
        <ErrorBanner error={sessionError} onRetry={onRetry} />
      )}
    </PageState>
  );
}
