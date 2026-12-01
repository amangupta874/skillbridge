import { formatLabel } from '../utils/labels.js';

export default function SkillBadge({
  skill,
  level,
  className = '',
}) {
  const skillName = typeof skill === 'string' ? skill : skill?.name || 'Skill';
  const levelDots = { BEGINNER: 1, INTERMEDIATE: 2, ADVANCED: 3, EXPERT: 4 }[level?.toUpperCase()] ?? 0;

  return (
    <div
      className={`inline-flex items-center gap-1 rounded border border-line bg-paper-muted px-2 py-1 text-xs text-ink-muted ${className}`}
    >
      <span className="font-medium text-ink">{skillName}</span>
      {level && (
        <span className="inline-flex items-center gap-1 text-ink-muted">
          {formatLabel(level)}
          <span aria-hidden="true" className="tracking-widest text-teal-strong">{'●'.repeat(levelDots)}<span className="text-line">{'●'.repeat(4 - levelDots)}</span></span>
        </span>
      )}
    </div>
  );
}

