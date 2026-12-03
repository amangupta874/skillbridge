import express from 'express';
import { z } from 'zod';
import { env } from '../../config/env.js';
import { authLimiter } from '../../middleware/rateLimiters.js';
import { notFound } from '../../utils/errors.js';
import * as oauthController from './oauth.controller.js';

export const oauthRoutes = express.Router();

const providerSchema = z.enum(['github']);
const callbackQuerySchema = z.object({
  error: z.string().optional(),
  code: z.string().optional(),
  state: z.string().optional(),
});

function requireEnabledGitHub(req, res, next) {
  if (!providerSchema.safeParse(req.params.provider).success) return next(notFound('OAuth provider not found'));
  if (!env.OAUTH_GITHUB_CLIENT_ID || !env.OAUTH_GITHUB_CLIENT_SECRET) return next(notFound('OAuth provider not found'));
  return next();
}

oauthRoutes.get('/providers', oauthController.providers);
oauthRoutes.get('/:provider', authLimiter, requireEnabledGitHub, oauthController.start);
oauthRoutes.get('/:provider/callback', oauthController.clearOAuthState, authLimiter, requireEnabledGitHub, (req, res, next) => {
  if (!callbackQuerySchema.safeParse(req.query).success) {
    return res.redirect(302, new URL('/login?oauth_error=provider_error', env.CLIENT_ORIGIN).toString());
  }
  return next();
}, oauthController.callback);
