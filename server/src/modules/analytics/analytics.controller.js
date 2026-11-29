import { sendData } from '../../utils/respond.js';
import * as analyticsService from './analytics.service.js';

export async function getSkillDemand(_req, res) {
  const rows = await analyticsService.getSkillDemand();
  sendData(res, rows);
}
