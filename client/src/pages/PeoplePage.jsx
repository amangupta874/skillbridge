import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getUsers } from '../api/users.js';
import { getSkills } from '../api/skills.js';
import Avatar from '../components/Avatar.jsx';
import Icon from '../components/Icon.jsx';
import Card from '../components/Card.jsx';
import SkillBadge from '../components/SkillBadge.jsx';
import Input from '../components/Input.jsx';
import Select from '../components/Select.jsx';
import Spinner from '../components/Spinner.jsx';
import ErrorBanner from '../components/ErrorBanner.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Pagination from '../components/Pagination.jsx';
import usePageTitle from '../utils/usePageTitle.js';
import PageHeader from '../components/PageHeader.jsx';

const PAGE_SIZE = 12;

export default function PeoplePage() {
  usePageTitle('People');
  const [query, setQuery] = useState('');
  const [skillId, setSkillId] = useState('');
  const [page, setPage] = useState(1);
  const filters = { ...(query.trim() && { query: query.trim() }), ...(skillId && { skillId }), page, limit: PAGE_SIZE };
  const usersQuery = useQuery({ queryKey: ['users', filters], queryFn: () => getUsers(filters) });
  const skillsQuery = useQuery({ queryKey: ['skills', 'people-filter'], queryFn: () => getSkills({ limit: 100 }) });

  function changeQuery(value) {
    setQuery(value);
    setPage(1);
  }

  function changeSkill(value) {
    setSkillId(value);
    setPage(1);
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Find people" description="Discover students by name or skill." icon="people" />
      <Card as="section" aria-label="People filters" className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input label="Search by name" type="search" name="query" value={query} onChange={(event) => changeQuery(event.target.value)} placeholder="Search students" />
        <Select label="Filter by skill" name="skillId" value={skillId} onChange={(event) => changeSkill(event.target.value)} disabled={skillsQuery.isLoading || Boolean(skillsQuery.error)}>
          <option value="">{skillsQuery.isSuccess && !skillsQuery.data.length ? 'No skills available' : 'All skills'}</option>
          {(skillsQuery.data ?? []).map((skill) => <option key={skill.id} value={skill.id}>{skill.name}</option>)}
        </Select>
      </Card>
      {skillsQuery.isLoading && <p role="status" className="text-sm text-slate-700">Loading skill filters…</p>}
      {skillsQuery.error && <ErrorBanner error={skillsQuery.error} onRetry={() => skillsQuery.refetch()} />}
      {usersQuery.isLoading && <div className="flex justify-center py-16"><Spinner size="lg" /></div>}
      {usersQuery.error && <ErrorBanner error={usersQuery.error} onRetry={() => usersQuery.refetch()} />}
      {usersQuery.data?.items?.length === 0 && <EmptyState title="No people found" description="Try another name or skill." />}
      {usersQuery.data?.items?.length > 0 && (
        <>
          <ul role="list" className="discovery-grid">
            {usersQuery.data.items.map((person) => (
              <Card as="li" key={person.id} className="person-card">
                <div className="person-card-heading">
                  <Avatar name={person.fullName} />
                  <div>
                    <h2>{person.fullName}</h2>
                    <p>{person.college?.name ?? 'College not listed'}</p>
                  </div>
                </div>
                {person.topSkills?.length ? (
                  <ul role="list" className="mt-4 flex flex-wrap gap-2">
                    {person.topSkills.map(({ skill, level }) => <li key={skill.id}><SkillBadge skill={skill} level={level} /></li>)}
                  </ul>
                ) : <p className="mt-4 text-sm text-slate-700">No skills listed</p>}
                <div className="person-card-footer">
                  <Link to={`/users/${person.id}`} className="text-link">View profile <Icon name="right" className="size-4" /></Link>
                </div>
              </Card>
            ))}
          </ul>
          <Pagination page={usersQuery.data.meta.page} totalPages={usersQuery.data.meta.totalPages} onPageChange={setPage} label="People pages" />
        </>
      )}
    </div>
  );
}
