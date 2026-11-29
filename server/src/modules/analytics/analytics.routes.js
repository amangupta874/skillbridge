import express from 'express';
import { requireAuth } from '../../middleware/requireAuth.js';
import { validate } from '../../middleware/validate.js';
import * as analyticsController from './analytics.controller.js';
import { skillDemandSchema } from './analytics.schema.js';

export const analyticsRoutes = express.Router();

analyticsRoutes.get('/skill-demand', requireAuth, validate(skillDemandSchema), analyticsController.getSkillDemand);
