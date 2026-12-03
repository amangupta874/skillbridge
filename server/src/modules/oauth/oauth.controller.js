import { env } from '../../config/env.js';
import { SESSION_COOKIE } from '../../middleware/requireAuth.js';
import { sendData } from '../../utils/respond.js';
import { sessionCookieOptions } from '../auth/auth.service.js';
import * as githubProvider from './github.provider.js';
import { createState, isStateValid } from './oauth.state.js';
import { loginWithOAuthProfile, OAuthServiceError } from './oauth.service.js';

const STATE_COOKIE = 'oauth_state';

function stateCookieOptions() {
  return {
    httpOnly: true,
    secure: env.NODE_ENV === 'production' || env.COOKIE_SAMESITE === 'none',
    sameSite: 'lax',
    path: '/api/auth/oauth',
    maxAge: 10 * 60 * 1000,
  };
}

function clearStateCookie(res) {
  const options = { ...stateCookieOptions() };
  delete options.maxAge;
  res.clearCookie(STATE_COOKIE, options);
}

export function clearOAuthState(req, res, next) {
  clearStateCookie(res);
  next();
}

function loginErrorUrl(code) {
  const url = new URL('/login', env.CLIENT_ORIGIN);
  url.searchParams.set('oauth_error', code);
  return url.toString();
}

function redirectToLogin(res, code) {
  res.redirect(302, loginErrorUrl(code));
}

export async function providers(req, res) {
  sendData(res, {
    github: Boolean(env.OAUTH_GITHUB_CLIENT_ID && env.OAUTH_GITHUB_CLIENT_SECRET),
  });
}

export function start(req, res) {
  const state = createState();
  res.cookie(STATE_COOKIE, state, stateCookieOptions());
  res.redirect(302, githubProvider.buildAuthorizeUrl(state));
}

export async function callback(req, res) {
  if (req.query.error === 'access_denied') {
    redirectToLogin(res, 'access_denied');
    return;
  }

  if (!isStateValid(req.query.state, req.cookies[STATE_COOKIE])) {
    redirectToLogin(res, 'invalid_state');
    return;
  }

  if (typeof req.query.code !== 'string' || !req.query.code) {
    redirectToLogin(res, 'provider_error');
    return;
  }

  try {
    const accessToken = await githubProvider.exchangeCodeForToken(req.query.code);
    const profile = await githubProvider.fetchProfile(accessToken);
    const { rawToken } = await loginWithOAuthProfile({ provider: 'github', ...profile });
    res.cookie(SESSION_COOKIE, rawToken, sessionCookieOptions());
    res.redirect(302, new URL('/', env.CLIENT_ORIGIN).toString());
  } catch (error) {
    redirectToLogin(res, error instanceof OAuthServiceError && error.code === 'no_verified_email'
      ? 'no_verified_email'
      : 'provider_error');
  }
}
