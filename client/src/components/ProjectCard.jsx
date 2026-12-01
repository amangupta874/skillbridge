import { Link } from 'react-router-dom';
import Avatar from './Avatar.jsx';
import Badge from './Badge.jsx';
import Card from './Card.jsx';
import Icon from './Icon.jsx';
import SkillBadge from './SkillBadge.jsx';
import { formatLabel } from '../utils/labels.js';

export default function ProjectCard({ project, heading: Heading = 'h2' }) {
  return (
    <Card as="article" className="project-card">
      <div className="project-card-top">
        <div className="project-category">
          <span className="project-icon"><Icon name="folder" className="size-4.5" /></span>
          <span>{project.category.name}</span>
        </div>
        <Badge variant={project.status}>{formatLabel(project.status)}</Badge>
      </div>
      <Heading className="project-card-title">
        <Link to={`/projects/${project.id}`}>
          {project.title}
        </Link>
      </Heading>
      <p className="project-summary">{project.summary}</p>
      <div className="project-card-meta">
        <Badge variant={project.difficulty}>{formatLabel(project.difficulty)}</Badge>
        <span className="inline-flex items-center gap-1.5">
          <Icon name="people" className="size-4 shrink-0" />
          {project.seatsLeft} {project.seatsLeft === 1 ? 'seat' : 'seats'} left
        </span>
      </div>
      {project.skills.length > 0 && (
        <ul role="list" aria-label="Required skills" className="project-card-skills">
          {project.skills.map((skill) => (
            <li key={skill.id}><SkillBadge skill={skill} level={skill.minLevel} /></li>
          ))}
        </ul>
      )}
      <div className="project-card-footer">
        <Avatar name={project.owner.fullName} />
        <div className="min-w-0"><span className="sr-only">Project owner </span>{project.owner.fullName}</div>
        <Icon name="external" className="ml-auto size-4 shrink-0" />
      </div>
    </Card>
  );
}
