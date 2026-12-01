import { useQuery } from '@tanstack/react-query';
import { getProjects } from '../api/projects.js';
import { getUserById } from '../api/users.js';
import DashboardSection, { DashboardResults } from './DashboardSection.jsx';
import ProjectCard from './ProjectCard.jsx';

export default function RecommendedProjects({ userId }) {
  const profileQuery = useQuery({
    queryKey: ['user', userId],
    queryFn: () => getUserById(userId),
  });
  const skillIds = profileQuery.data?.skills.map(({ skill }) => skill.id).join(',');
  const filters = { skillIds, hasOpenSeats: true, limit: 3 };
  const projectsQuery = useQuery({
    queryKey: ['projects', filters],
    queryFn: () => getProjects(filters),
    enabled: Boolean(skillIds),
  });

  const query = profileQuery.isLoading || profileQuery.error ? profileQuery : projectsQuery;

  return (
    <DashboardSection
      title="Recommended projects"
      description="Open teams looking for skills you have"
      to="/projects"
      linkLabel="View all projects"
    >
      <DashboardResults
        query={query}
        emptyTitle={
          skillIds
            ? 'No open projects match your skills yet'
            : 'Add skills to your profile to see projects that fit you'
        }
        emptyTo={skillIds ? '/projects' : '/profile/edit'}
        emptyLink={skillIds ? 'Browse projects' : 'Edit profile'}
      >
        {(projects) => (
          <ul role="list" className="dashboard-projects">
            {projects.map((project) => (
              <li key={project.id}>
                <ProjectCard project={project} heading="h3" />
              </li>
            ))}
          </ul>
        )}
      </DashboardResults>
    </DashboardSection>
  );
}
