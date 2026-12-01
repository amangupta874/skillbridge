import { useId } from 'react';
import { Link } from 'react-router-dom';
import Card from './Card.jsx';
import EmptyState from './EmptyState.jsx';
import ErrorBanner from './ErrorBanner.jsx';
import Icon from './Icon.jsx';

export default function DashboardSection({ title, description, to, linkLabel, children }) {
  const titleId = useId();

  return (
    <section aria-labelledby={titleId}>
      <div className="section-header">
        <div>
          <h2 id={titleId}>{title}</h2>
          {description && <p>{description}</p>}
        </div>
        <Link to={to} className="text-link">
          {linkLabel} <Icon name="right" className="size-4" />
        </Link>
      </div>
      {children}
    </section>
  );
}

export function DashboardResults({ query, emptyTitle, emptyTo, emptyLink, children }) {
  if (query.isLoading) {
    return (
      <Card role="status" aria-label="Loading" className="space-y-3">
        <div className="h-3 w-3/5 rounded-full bg-slate-100 motion-safe:animate-pulse" aria-hidden="true" />
        <div className="h-3 w-2/5 rounded-full bg-slate-100 motion-safe:animate-pulse" aria-hidden="true" />
      </Card>
    );
  }

  if (query.error) return <ErrorBanner error={query.error} onRetry={() => query.refetch()} />;

  if (!query.data?.items.length) {
    return (
      <EmptyState
        heading="h3"
        title={emptyTitle}
        actionTo={emptyTo}
        actionLabel={emptyLink}
        className="dashboard-empty"
      />
    );
  }

  return children(query.data.items);
}
