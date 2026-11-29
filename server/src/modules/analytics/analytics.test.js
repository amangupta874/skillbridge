import { afterAll, beforeEach, describe, expect, test } from 'vitest';
import { prisma } from '../../config/prisma.js';
import { createProjectCategory, createSkill, registerUser, resetDatabase } from '../../../tests/helpers.js';

beforeEach(resetDatabase);
afterAll(() => prisma.$disconnect());

describe('GET /api/analytics/skill-demand', () => {
  test('returns the top 20 skills by open project demand with numeric counts', async () => {
    const owner = await registerUser();
    const category = await createProjectCategory();
    const skills = [];
    for (let index = 1; index <= 22; index += 1) {
      skills.push(await createSkill(`Analytics Skill ${String(index).padStart(2, '0')}`));
    }
    for (const skill of skills.slice(0, 2)) {
      await prisma.project.create({
        data: {
          ownerId: owner.user.id,
          categoryId: category.id,
          title: `Project needing ${skill.name}`,
          description: 'A project with enough detail for the database record.',
          difficulty: 'BEGINNER',
          status: 'OPEN',
          maxTeamSize: 3,
          skills: { create: { skillId: skill.id, minLevel: 'BEGINNER' } },
        },
      });
    }
    await prisma.userSkill.create({ data: { userId: owner.user.id, skillId: skills[0].id, level: 'ADVANCED' } });
    await prisma.userLearningGoal.create({ data: { userId: owner.user.id, skillId: skills[1].id } });

    const response = await owner.agent.get('/api/analytics/skill-demand');

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(20);
    expect(response.body.data.slice(0, 2)).toEqual([
      { id: skills[0].id, name: skills[0].name, openProjectsNeedingIt: 1, studentsWhoKnowIt: 1, studentsWhoWantIt: 0 },
      { id: skills[1].id, name: skills[1].name, openProjectsNeedingIt: 1, studentsWhoKnowIt: 0, studentsWhoWantIt: 1 },
    ]);
    expect(response.body.data.every((row) => Object.values(row).every((value) => Number.isInteger(value) || typeof value === 'string'))).toBe(true);
  });

});
