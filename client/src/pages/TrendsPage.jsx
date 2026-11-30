import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { getSkillDemand } from '../api/analytics.js';
import Card from '../components/Card.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorBanner from '../components/ErrorBanner.jsx';
import Spinner from '../components/Spinner.jsx';
import usePageTitle from '../utils/usePageTitle.js';

const metrics = [
  { key: 'openProjectsNeedingIt', label: 'Open projects needing it' },
  { key: 'studentsWhoKnowIt', label: 'Students who know it' },
  { key: 'studentsWhoWantIt', label: 'Students who want to learn it' },
];

function SkillDemandResults({ skills }) {
  return (
    <Card>
      <table className="hidden w-full text-left text-sm md:table">
        <caption className="sr-only">Skills ranked by open project demand</caption>
        <thead className="border-b border-slate-200 text-slate-700">
          <tr>
            <th scope="col" className="pb-3 pr-4 font-semibold">
              Skill
            </th>
            {metrics.map(({ key, label }) => (
              <th key={key} scope="col" className="w-1/5 pb-3 pl-4 text-right font-semibold">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          {skills.map((skill) => (
            <tr key={skill.id}>
              <th scope="row" className="py-3 pr-4 font-medium text-slate-900">
                {skill.name}
              </th>
              {metrics.map(({ key }) => (
                <td key={key} className="py-3 pl-4 text-right tabular-nums text-slate-800">
                  {skill[key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <ul role="list" className="divide-y divide-slate-200 md:hidden">
        {skills.map((skill) => (
          <li key={skill.id} className="py-4 first:pt-0 last:pb-0">
            <h2 className="font-semibold text-slate-900">{skill.name}</h2>
            <dl className="mt-2 space-y-1 text-sm">
              {metrics.map(({ key, label }) => (
                <div key={key} className="flex justify-between gap-3">
                  <dt className="text-slate-700">{label}</dt>
                  <dd className="font-medium tabular-nums text-slate-900">{skill[key]}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export default function TrendsPage() {
  usePageTitle('Skill trends');
  const navigate = useNavigate();
  const skillDemandQuery = useQuery({
    queryKey: ['analytics', 'skill-demand'],
    queryFn: getSkillDemand,
  });

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Skill trends</h1>
        <p className="mt-1 text-sm text-slate-700">
          Up to 20 skills, ranked by how many open projects need them. Student counts come from profiles.
        </p>
      </header>
      {skillDemandQuery.isPending && <Spinner />}
      {skillDemandQuery.isError && (
        <ErrorBanner error={skillDemandQuery.error} onRetry={() => skillDemandQuery.refetch()} />
      )}
      {skillDemandQuery.isSuccess &&
        (skillDemandQuery.data.length ? (
          <SkillDemandResults skills={skillDemandQuery.data} />
        ) : (
          <EmptyState
            title="No skill trends yet"
            description="Skill trends will appear when the skill catalogue has entries."
            actionLabel="Browse projects"
            onAction={() => navigate('/projects')}
          />
        ))}
    </div>
  );
}
