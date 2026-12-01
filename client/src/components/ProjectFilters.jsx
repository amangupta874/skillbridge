import { useId } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getLookups } from '../api/lookups.js';
import { getSkills } from '../api/skills.js';
import Button from './Button.jsx';
import Card from './Card.jsx';
import ErrorBanner from './ErrorBanner.jsx';
import Icon from './Icon.jsx';
import Input from './Input.jsx';
import Select from './Select.jsx';
import { formatLabel } from '../utils/labels.js';

export default function ProjectFilters({ filters, onChange, onClear }) {
  const id = useId();
  const { data: lookups, isLoading: lookupsLoading, error: lookupsError, refetch: retryLookups } = useQuery({
    queryKey: ['lookups'],
    queryFn: getLookups,
  });
  const { data: skills, isLoading: skillsLoading, error: skillsError, refetch: retrySkills } = useQuery({
    queryKey: ['skills', ''],
    queryFn: () => getSkills({ limit: 100 }),
  });
  const selectedSkillIds = (filters.skillIds || '').split(',').filter(Boolean);
  const categories = lookups?.projectCategories ?? [];
  const advancedCount = [filters.categoryId, filters.difficulty, filters.hasOpenSeats, filters.sort === 'oldest' || filters.sort === 'seats'].filter(Boolean).length + selectedSkillIds.length;
  const hasFilters = Boolean(advancedCount || filters.query || (filters.status && filters.status !== 'OPEN'));

  function setFilter(name, value) {
    onChange({ ...filters, [name]: value, page: 1 });
  }

  function toggleSkill(skillId, checked) {
    const next = checked ? [...selectedSkillIds, skillId] : selectedSkillIds.filter((id) => id !== skillId);
    setFilter('skillIds', next.join(','));
  }

  return (
    <Card as="section" aria-label="Project filters" className="project-filters">
      <div className="project-filter-search">
        <div className="search-control">
          <Input label="Search projects" type="search" className="pl-9" maxLength={100} value={filters.query || ''} onChange={(event) => setFilter('query', event.target.value)} placeholder="Search by title or description" />
          <Icon name="search" className="size-4" />
        </div>
        <Select label="Status" value={filters.status || 'OPEN'} onChange={(event) => setFilter('status', event.target.value)}>
          <option value="OPEN">Open</option>
          <option value="IN_PROGRESS">In progress</option>
          <option value="COMPLETED">Completed</option>
        </Select>
      </div>
      <details className="project-filter-details">
        <summary>
          <Icon name="filter" className="size-4" />
          More filters {advancedCount > 0 && <span className="filter-count">{advancedCount}<span className="sr-only"> active</span></span>}
          <Icon name="chevron" className="filter-chevron size-4" />
        </summary>
        <div className="project-filter-options">
          <div className="project-filter-fields">
            <Select label="Category" disabled={!categories.length} value={filters.categoryId || ''} onChange={(event) => setFilter('categoryId', event.target.value)}>
              <option value="">{lookupsLoading ? 'Loading categories…' : categories.length ? 'All categories' : 'No categories available'}</option>
              {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
            </Select>
            <Select label="Difficulty" value={filters.difficulty || ''} onChange={(event) => setFilter('difficulty', event.target.value)}>
              <option value="">Any difficulty</option>
              {['BEGINNER', 'INTERMEDIATE', 'ADVANCED'].map((level) => <option key={level} value={level}>{formatLabel(level)}</option>)}
            </Select>
            <Select label="Sort by" value={filters.sort || 'newest'} onChange={(event) => setFilter('sort', event.target.value)}>
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
              <option value="seats">Fewest seats left</option>
            </Select>
          </div>
          {lookupsError && <ErrorBanner error={lookupsError} onRetry={() => retryLookups()} />}
          <fieldset className="min-w-0">
            <legend className="text-sm font-semibold text-slate-800">Required skills</legend>
            {skillsError && <ErrorBanner error={skillsError} onRetry={() => retrySkills()} />}
            {skillsLoading && <p role="status" className="text-sm text-slate-700">Loading skills…</p>}
            {skills?.length === 0 && <p className="text-sm text-slate-700">No skills available.</p>}
            {skills?.length > 0 && (
              <div className="project-filter-skills">
                {skills.map((skill) => {
                  const skillId = String(skill.id);
                  return (
                    <label key={skillId} className="filter-skill">
                      <input type="checkbox" checked={selectedSkillIds.includes(skillId)} onChange={(event) => toggleSkill(skillId, event.target.checked)} />
                      {skill.name}
                    </label>
                  );
                })}
              </div>
            )}
          </fieldset>
          <label htmlFor={id} className="filter-skill w-fit">
            <input id={id} type="checkbox" checked={filters.hasOpenSeats === 'true'} onChange={(event) => setFilter('hasOpenSeats', event.target.checked ? 'true' : '')} />
            Only projects with open seats
          </label>
        </div>
      </details>
      {hasFilters && <Button size="sm" variant="secondary" onClick={onClear} className="w-fit">Clear filters</Button>}
    </Card>
  );
}
