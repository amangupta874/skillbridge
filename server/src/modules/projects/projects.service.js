import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma.js';
import { badRequest, conflict, forbidden, notFound } from '../../utils/errors.js';
import { getAllowedTransitions, PROJECT_TRANSITIONS } from './transitions.js';

const projectListInclude = {
  category: { select: { id: true, name: true } },
  owner: { select: { id: true, fullName: true } },
  skills: { select: { skillId: true, minLevel: true, skill: { select: { id: true, name: true } } }, orderBy: { skillId: 'asc' } },
  _count: { select: { members: true } },
};

const projectInclude = {
  ...projectListInclude,
  members: { select: { userId: true, joinedAt: true, user: { select: { fullName: true } } }, orderBy: { joinedAt: 'asc' } },
};

function toProjectListItem(project) {
  const seatsTaken = 1 + project._count.members;
  return {
    id: project.id,
    title: project.title,
    summary: project.description.slice(0, 200),
    category: project.category,
    difficulty: project.difficulty,
    status: project.status,
    maxTeamSize: project.maxTeamSize,
    seatsTaken,
    seatsLeft: project.maxTeamSize - seatsTaken,
    isFull: seatsTaken >= project.maxTeamSize,
    skills: project.skills.map(({ skill, minLevel }) => ({ ...skill, minLevel })),
    owner: project.owner,
    createdAt: project.createdAt,
  };
}

function toProjectDetail(project, callerId, myApplication) {
  return {
    ...toProjectListItem(project),
    description: project.description,
    hoursPerWeek: project.hoursPerWeek,
    deadline: project.deadline,
    githubUrl: project.githubUrl,
    demoUrl: project.demoUrl,
    members: project.members.map(({ userId, joinedAt, user }) => ({ id: userId, fullName: user.fullName, joinedAt })),
    myRole: project.ownerId === callerId ? 'OWNER' : project.members.some(({ userId }) => userId === callerId) ? 'MEMBER' : 'NONE',
    myApplication: myApplication ? { id: myApplication.id, status: myApplication.status } : null,
  };
}

async function getProjectDetail(project, callerId, client = prisma) {
  const myApplication = await client.projectApplication.findUnique({
    where: { projectId_applicantId: { projectId: project.id, applicantId: callerId } },
    select: { id: true, status: true },
  });
  return toProjectDetail(project, callerId, myApplication);
}

async function validateProjectSkills(skills, client) {
  const skillIds = skills.map(({ skillId }) => skillId);
  const foundSkills = await client.skill.findMany({ where: { id: { in: skillIds } }, select: { id: true } });
  const foundIds = new Set(foundSkills.map(({ id }) => id));
  const unknownIds = skillIds.filter((id) => !foundIds.has(id));
  if (unknownIds.length) throw badRequest('One or more skills do not exist', { skillIds: unknownIds });
}

export async function createProject(ownerId, input) {
  await validateProjectSkills(input.skills, prisma);
  const { skills, ...fields } = input;
  const project = await prisma.$transaction(async (tx) => {
    const created = await tx.project.create({
      data: { ...fields, ownerId, status: input.status ?? 'DRAFT' },
    });
    await tx.projectSkill.createMany({ data: skills.map((skill) => ({ ...skill, projectId: created.id })) });
    return tx.project.findUnique({ where: { id: created.id }, include: projectInclude });
  });
  return getProjectDetail(project, ownerId);
}

export async function getProject(projectId, callerId) {
  const project = await prisma.project.findUnique({ where: { id: projectId }, include: projectInclude });
  if (!project || (project.status === 'DRAFT' && project.ownerId !== callerId)) throw notFound('Project not found');
  return getProjectDetail(project, callerId);
}

export async function updateProject(projectId, callerId, input) {
  const current = await prisma.project.findUnique({
    where: { id: projectId },
    include: { ...projectInclude, _count: { select: { members: true } } },
  });
  if (!current) throw notFound('Project not found');
  if (current.ownerId !== callerId) throw forbidden('Only the project owner can edit this project');

  const { skills, status, ...fields } = input;
  const hasFields = Object.keys(fields).length > 0 || skills !== undefined;
  if (['COMPLETED', 'ARCHIVED'].includes(current.status) && hasFields) {
    throw conflict('This project can only be archived');
  }
  if (status !== undefined && !getAllowedTransitions(PROJECT_TRANSITIONS, current.status).includes(status)) {
    throw conflict('This project status change is not allowed');
  }
  if (fields.maxTeamSize !== undefined && fields.maxTeamSize < 1 + current._count.members) {
    throw conflict('Maximum team size cannot be smaller than the current team');
  }

  const project = await prisma.$transaction(async (tx) => {
    if (skills) await validateProjectSkills(skills, tx);
    await tx.project.update({ where: { id: projectId }, data: { ...fields, ...(status !== undefined && { status }) } });
    if (skills) {
      await tx.projectSkill.deleteMany({ where: { projectId } });
      await tx.projectSkill.createMany({ data: skills.map((skill) => ({ ...skill, projectId })) });
    }
    return tx.project.findUnique({ where: { id: projectId }, include: projectInclude });
  });
  return getProjectDetail(project, callerId);
}

function projectFilters(callerId, input) {
  const filters = [];
  const memberStatuses = ['OPEN', 'IN_PROGRESS', 'COMPLETED'];
  const defaultStatuses = input.mine === 'owned' ? [] : input.mine === 'member' ? memberStatuses : ['OPEN'];
  const statuses = input.status ? [input.status] : defaultStatuses;

  if (statuses.length) {
    filters.push(Prisma.sql`p.status IN (${Prisma.join(statuses.map((status) => Prisma.sql`${status}::"ProjectStatus"`))})`);
  }
  if (input.mine === 'owned') filters.push(Prisma.sql`p.owner_id = ${callerId}`);
  if (input.mine === 'member') {
    filters.push(Prisma.sql`EXISTS (
      SELECT 1 FROM project_members pm WHERE pm.project_id = p.id AND pm.user_id = ${callerId}
    )`);
  }
  if (input.categoryId) filters.push(Prisma.sql`p.category_id = ${input.categoryId}`);
  if (input.difficulty) filters.push(Prisma.sql`p.difficulty = ${input.difficulty}::"Level"`);
  if (input.query) {
    const pattern = `%${input.query}%`;
    filters.push(Prisma.sql`(p.title ILIKE ${pattern} OR p.description ILIKE ${pattern})`);
  }
  if (input.skillIds) {
    const skillIds = input.skillIds.split(',').map(Number);
    filters.push(Prisma.sql`EXISTS (
      SELECT 1 FROM project_skills ps WHERE ps.project_id = p.id AND ps.skill_id IN (${Prisma.join(skillIds)})
    )`);
  }
  return filters.length ? Prisma.sql`WHERE ${Prisma.join(filters, ' AND ')}` : Prisma.empty;
}

export async function listProjects(callerId, input) {
  const { page, limit } = input;
  const offset = BigInt(page - 1) * BigInt(limit);
  const filters = projectFilters(callerId, input);
  const order = {
    newest: Prisma.sql`created_at DESC, id ASC`,
    oldest: Prisma.sql`created_at ASC, id ASC`,
    seats: Prisma.sql`seats_left ASC, id ASC`,
  }[input.sort];
  const countSeats = input.hasOpenSeats || input.sort === 'seats';
  const seats = countSeats
    ? Prisma.sql`, p.max_team_size - 1 - (
        SELECT COUNT(*) FROM project_members pm WHERE pm.project_id = p.id
      ) AS seats_left`
    : Prisma.empty;
  const openSeats = input.hasOpenSeats ? Prisma.sql`WHERE seats_left > 0` : Prisma.empty;

  // Read the page, total and hydrated cards from the same database snapshot.
  return prisma.$transaction(async (tx) => {
    const [projectPage] = await tx.$queryRaw`
      WITH candidates AS (
        SELECT p.id, p.created_at ${seats}
        FROM projects p
        ${filters}
      ), matching AS (
        SELECT * FROM candidates ${openSeats}
      )
      SELECT
        ARRAY(SELECT id FROM matching ORDER BY ${order} LIMIT ${limit} OFFSET ${offset}) AS ids,
        (SELECT COUNT(*) FROM matching) AS total
    `;
    const projects = await tx.project.findMany({
      where: { id: { in: projectPage.ids } },
      include: projectListInclude,
    });
    const projectsById = new Map(projects.map((project) => [project.id, project]));
    return {
      projects: projectPage.ids.map((id) => toProjectListItem(projectsById.get(id))),
      page,
      limit,
      total: Number(projectPage.total),
    };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });
}
