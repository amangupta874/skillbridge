import { api } from './client.js';

export async function getSkillDemand() {
  const response = await api.get('/analytics/skill-demand');
  return response.data.data;
}
