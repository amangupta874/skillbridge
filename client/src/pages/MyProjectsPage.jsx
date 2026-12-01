import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { getProjects } from '../api/projects.js';
import Button from '../components/Button.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorBanner from '../components/ErrorBanner.jsx';
import Pagination from '../components/Pagination.jsx';
import ProjectCard from '../components/ProjectCard.jsx';
import Spinner from '../components/Spinner.jsx';
import usePageTitle from '../utils/usePageTitle.js';
import FilterTabs from '../components/FilterTabs.jsx';
import PageHeader from '../components/PageHeader.jsx';

const projectTabs = [{ value: 'owned', label: 'Owned' }, { value: 'joined', label: 'Joined' }];

export default function MyProjectsPage() {
  usePageTitle('My projects');
  const [tab, setTab] = useState('owned');
  const [page, setPage] = useState(1);
  const navigate = useNavigate();
  const filters = { mine: tab === 'owned' ? 'owned' : 'member', page };
  const query = useQuery({
    queryKey: ['projects', filters],
    queryFn: () => getProjects(filters),
  });

  function changeTab(nextTab) {
    if (nextTab === tab) return;
    setTab(nextTab);
    setPage(1);
  }

  return (
    <div className="space-y-6">
      <PageHeader title="My projects" description="Manage the projects you own and see the teams you’ve joined." icon="folder" />
      <FilterTabs label="My projects" options={projectTabs} selected={tab} onChange={changeTab}>
        {query.isLoading ? (
          <div className="flex flex-col items-center gap-3 py-16"><Spinner size="lg" /><p className="text-sm text-slate-700">Loading projects...</p></div>
        ) : query.error ? (
          <ErrorBanner error={query.error} onRetry={() => query.refetch()} />
        ) : page > query.data.meta.totalPages ? (
          <EmptyState title="This page is empty" actionLabel="Back to first page" onAction={() => setPage(1)} />
        ) : query.data.items.length === 0 ? (
          tab === 'owned' ? (
            <div className="space-y-4">
              <EmptyState title="You have not created any projects yet" />
              <div className="text-center"><Button onClick={() => navigate('/projects/new')}>Create project</Button></div>
            </div>
          ) : (
            <div className="space-y-4">
              <EmptyState title="You have not joined any projects yet" />
              <p className="text-center"><Link to="/projects" className="text-sm font-medium text-indigo-700 underline hover:text-indigo-900">Browse projects</Link></p>
            </div>
          )
        ) : (
          <>
            <ul role="list" className="discovery-grid">
              {query.data.items.map((project) => <li key={project.id}><ProjectCard project={project} /></li>)}
            </ul>
            <Pagination
              label="My projects pages"
              page={query.data.meta.page}
              totalPages={query.data.meta.totalPages}
              onPageChange={setPage}
            />
          </>
        )}
      </FilterTabs>
    </div>
  );
}
