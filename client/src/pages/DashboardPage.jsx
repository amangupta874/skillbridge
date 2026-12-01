import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { getMyApplications } from '../api/applications.js';
import { getExchanges } from '../api/exchanges.js';
import { getProjects } from '../api/projects.js';
import { getNotifications } from '../api/notifications.js';
import { useAuth } from '../context/AuthContext.jsx';
import Badge from '../components/Badge.jsx';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import DashboardSection, { DashboardResults } from '../components/DashboardSection.jsx';
import Icon from '../components/Icon.jsx';
import NotificationList from '../components/NotificationList.jsx';
import RecommendedProjects from '../components/RecommendedProjects.jsx';
import { formatLabel } from '../utils/labels.js';
import usePageTitle from '../utils/usePageTitle.js';

const applicationFilters = { status: 'PENDING', limit: 3 };
const exchangeFilters = { box: 'incoming', status: 'PENDING', limit: 3 };
const ownedFilters = { mine: 'owned', limit: 3 };
const notificationFilters = { page: 1, limit: 5 };

function DashboardMetric({ to, icon, label, query }) {
  const total = query.data?.meta?.total;
  const accessibleLabel = total === undefined ? `${label}, count unavailable` : `${label}, ${total}`;

  return (
    <li>
      <Link to={to} className="dashboard-metric" aria-label={accessibleLabel}>
        <span className="metric-icon"><Icon name={icon} /></span>
        <span className="metric-text">
          <strong>{total ?? '—'}</strong>
          <span>{label}</span>
        </span>
        <Icon name="external" className="ml-auto size-4 shrink-0" />
      </Link>
    </li>
  );
}

function ProjectActivity({ entries }) {
  return (
    <Card as="ul" role="list" className="activity-list">
      {entries.map(({ id, project, status }) => (
        <li key={id}>
          <Link to={`/projects/${project.id}`} className="text-link">{project.title}</Link>
          <Badge variant={status}>{formatLabel(status)}</Badge>
        </li>
      ))}
    </Card>
  );
}

export default function DashboardPage() {
  usePageTitle('Dashboard');
  const { user } = useAuth();
  const applicationsQuery = useQuery({
    queryKey: ['applications', 'mine', applicationFilters],
    queryFn: () => getMyApplications(applicationFilters),
  });
  const exchangesQuery = useQuery({
    queryKey: ['exchanges', exchangeFilters],
    queryFn: () => getExchanges(exchangeFilters),
  });
  const ownedQuery = useQuery({
    queryKey: ['projects', ownedFilters],
    queryFn: () => getProjects(ownedFilters),
  });
  const notificationsQuery = useQuery({
    queryKey: ['notifications', notificationFilters],
    queryFn: () => getNotifications(notificationFilters),
  });

  return (
    <div className="dashboard">
      <header className="dashboard-hero">
        <div className="dashboard-hero-art" aria-hidden="true">
          <div className="hero-arch"><span /></div>
          <div className="hero-arch"><span /></div>
          <div className="hero-arch"><span /></div>
        </div>
        <div className="dashboard-intro">
          <h1 className="dashboard-title" data-testid="dashboard-greeting">
            Welcome back, <span>{user.fullName || user.email || 'Student'}!</span>
          </h1>
          <p>Find a project, meet teammates, or share a skill with another student.</p>
          <div className="dashboard-actions">
            <Button to="/projects" variant="highlight" className="gap-2">
              Explore projects <Icon name="right" className="size-4" />
            </Button>
            <Button to="/people" variant="inverse">
              Find people
            </Button>
          </div>
        </div>
      </header>

      <ul role="list" aria-label="Workspace activity totals" className="dashboard-metrics">
        <DashboardMetric to="/my-projects" icon="folder" label="Projects you own" query={ownedQuery} />
        <DashboardMetric to="/applications" icon="file" label="Pending applications" query={applicationsQuery} />
        <DashboardMetric to="/exchanges" icon="exchange" label="Incoming exchanges" query={exchangesQuery} />
      </ul>

      <div className="dashboard-columns">
        <div className="dashboard-stack">
          <RecommendedProjects userId={user.id} />

          <DashboardSection title="My applications" to="/applications" linkLabel="View all">
            <DashboardResults query={applicationsQuery} emptyTitle="You have no pending applications">
              {(applications) => <ProjectActivity entries={applications} />}
            </DashboardResults>
          </DashboardSection>

          <DashboardSection title="My projects" to="/my-projects" linkLabel="View my projects">
            <DashboardResults query={ownedQuery} emptyTitle="You have not created any projects yet">
              {(projects) => <ProjectActivity entries={projects.map((project) => ({ id: project.id, project, status: project.status }))} />}
            </DashboardResults>
          </DashboardSection>
        </div>

        <div className="dashboard-stack">
          <DashboardSection title="Recent notifications" to="/notifications" linkLabel="View all notifications">
            <DashboardResults query={notificationsQuery} emptyTitle="You have no notifications yet">
              {(notifications) => <NotificationList notifications={notifications} />}
            </DashboardResults>
          </DashboardSection>

          <DashboardSection title="Incoming exchange requests" to="/exchanges" linkLabel="View all">
            <DashboardResults query={exchangesQuery} emptyTitle="You have no pending incoming exchange requests">
              {(exchanges) => (
                <Card as="ul" role="list" className="activity-list">
                  {exchanges.map((exchange) => (
                    <li key={exchange.id}>
                      <span>
                        <Link to={`/users/${exchange.sender.id}`} className="text-link">
                          {exchange.sender.fullName}
                        </Link>
                        {' offers '}{exchange.offeredSkill.name}{' for '}{exchange.requestedSkill.name}
                      </span>
                    </li>
                  ))}
                </Card>
              )}
            </DashboardResults>
          </DashboardSection>
        </div>
      </div>
    </div>
  );
}
