import { prisma } from '../../config/prisma.js';

export async function getSkillDemand() {
  const rows = await prisma.$queryRaw`
    SELECT id, name,
      open_projects_needing_it AS "openProjectsNeedingIt",
      students_who_know_it AS "studentsWhoKnowIt",
      students_who_want_it AS "studentsWhoWantIt"
    FROM skill_demand_supply
    ORDER BY open_projects_needing_it DESC, name ASC, id ASC
    LIMIT 20
  `;

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    openProjectsNeedingIt: Number(row.openProjectsNeedingIt),
    studentsWhoKnowIt: Number(row.studentsWhoKnowIt),
    studentsWhoWantIt: Number(row.studentsWhoWantIt),
  }));
}
