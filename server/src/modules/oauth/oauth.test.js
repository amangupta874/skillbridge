import { afterAll, beforeEach, describe, expect, test, vi } from 'vitest';
import request from 'supertest';
import { app } from '../../app.js';
import { env } from '../../config/env.js';
import { prisma } from '../../config/prisma.js';
import { resetDatabase } from '../../../tests/helpers.js';
import { createState, isStateValid } from './oauth.state.js';

const originalClientId = env.OAUTH_GITHUB_CLIENT_ID;
const originalClientSecret = env.OAUTH_GITHUB_CLIENT_SECRET;

function enableGitHub() {
  env.OAUTH_GITHUB_CLIENT_ID = 'fake-client-id';
  env.OAUTH_GITHUB_CLIENT_SECRET = 'fake-client-secret';
}

function stubGitHub({ email = 'github@example.test', id = 4821, failToken = false } = {}) {
  const responses = [];
  if (failToken) {
    responses.push({ ok: false, json: async () => ({ error: 'bad_verification_code' }) });
  } else {
    responses.push({ ok: true, json: async () => ({ access_token: 'fake-access-token' }) });
    responses.push({ ok: true, json: async () => ({ id, login: 'github-student', name: 'GitHub Student' }) });
    responses.push({
      ok: true,
      json: async () => (email ? [{ email, primary: true, verified: true }] : []),
    });
  }
  const fetchMock = vi.fn(async () => responses.shift());
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

async function startOAuth(agent = request.agent(app)) {
  const started = await agent.get('/api/auth/oauth/github');
  const authorizeUrl = new URL(started.headers.location);
  return { agent, started, authorizeUrl, state: authorizeUrl.searchParams.get('state') };
}

async function finishOAuth({ agent, state, code = 'fake-code' }) {
  const stateQuery = state === undefined ? '' : `&state=${state}`;
  return agent.get(`/api/auth/oauth/github/callback?code=${code}${stateQuery}`);
}

beforeEach(async () => {
  vi.unstubAllGlobals();
  env.OAUTH_GITHUB_CLIENT_ID = undefined;
  env.OAUTH_GITHUB_CLIENT_SECRET = undefined;
  await resetDatabase();
});

afterAll(async () => {
  env.OAUTH_GITHUB_CLIENT_ID = originalClientId;
  env.OAUTH_GITHUB_CLIENT_SECRET = originalClientSecret;
  await prisma.$disconnect();
});

describe('OAuth state', () => {
  test('creates 32 random bytes as 64 hexadecimal characters', () => {
    const state = createState();
    expect(state).toMatch(/^[0-9a-f]{64}$/);
  });

  test('checks matching state and safely rejects missing or different lengths', () => {
    expect(isStateValid('same-state', 'same-state')).toBe(true);
    expect(isStateValid(undefined, 'same-state')).toBe(false);
    expect(isStateValid('short', 'a-much-longer-state')).toBe(false);
  });
});

describe('GitHub OAuth routes', () => {
  test('lists GitHub as disabled when its variables are unset', async () => {
    const response = await request(app).get('/api/auth/oauth/providers');
    expect(response.body).toEqual({ data: { github: false } });
  });

  test('lists GitHub as enabled when both variables are set', async () => {
    enableGitHub();
    const response = await request(app).get('/api/auth/oauth/providers');
    expect(response.body).toEqual({ data: { github: true } });
  });

  test('start returns 404 when OAuth is disabled', async () => {
    const response = await request(app).get('/api/auth/oauth/github');
    expect(response.status).toBe(404);
  });

  test('callback returns 404 when OAuth is disabled and clears a previous state cookie', async () => {
    enableGitHub();
    const { agent } = await startOAuth();
    env.OAUTH_GITHUB_CLIENT_SECRET = undefined;
    const response = await agent.get('/api/auth/oauth/github/callback?code=fake-code&state=state');
    expect(response.status).toBe(404);
    expect(response.headers['set-cookie'].join(';')).toContain('oauth_state=;');
  });

  test('start redirects with the requested GitHub authorization fields and state cookie', async () => {
    enableGitHub();
    const { started, authorizeUrl, state } = await startOAuth();
    expect(started.status).toBe(302);
    expect(authorizeUrl.origin + authorizeUrl.pathname).toBe('https://github.com/login/oauth/authorize');
    expect(authorizeUrl.searchParams.get('client_id')).toBe('fake-client-id');
    expect(authorizeUrl.searchParams.get('redirect_uri')).toBe('http://localhost:5173/api/auth/oauth/github/callback');
    expect(authorizeUrl.searchParams.get('scope')).toBe('read:user user:email');
    expect(authorizeUrl.searchParams.get('response_type')).toBe('code');
    expect(state).toMatch(/^[0-9a-f]{64}$/);
    expect(started.headers['set-cookie'][0]).toContain('oauth_state=');
    expect(started.headers['set-cookie'][0]).toContain('Path=/api/auth/oauth');
    expect(started.headers['set-cookie'][0]).toContain('HttpOnly');
    expect(started.headers['set-cookie'][0]).toContain('SameSite=Lax');
    expect(started.headers['set-cookie'][0]).toContain('Max-Age=600');
  });

  test.each([
    ['wrong', 'wrong-state'],
    ['missing', undefined],
  ])('callback with a %s state redirects without creating a session', async (_label, callbackState) => {
    enableGitHub();
    const { agent } = await startOAuth();
    const before = await prisma.session.count();
    const response = await finishOAuth({ agent, state: callbackState });
    expect(response.status).toBe(302);
    expect(response.headers.location).toBe('http://localhost:5173/login?oauth_error=invalid_state');
    expect(await prisma.session.count()).toBe(before);
    expect(response.headers['set-cookie'].join(';')).toContain('oauth_state=;');
  });

  test('callback handles access denied and clears the state cookie', async () => {
    enableGitHub();
    const { agent } = await startOAuth();
    const response = await agent.get('/api/auth/oauth/github/callback?error=access_denied');
    expect(response.status).toBe(302);
    expect(response.headers.location).toBe('http://localhost:5173/login?oauth_error=access_denied');
    expect(response.headers['set-cookie'].join(';')).toContain('oauth_state=;');
  });

  test('successful callback creates an account and session used by /me', async () => {
    enableGitHub();
    const fetchMock = stubGitHub();
    const { agent, state } = await startOAuth();
    const response = await finishOAuth({ agent, state });
    expect(response.status).toBe(302);
    expect(response.headers.location).toBe('http://localhost:5173/');
    expect(response.headers['set-cookie'].join(';')).toContain('sid=');
    expect(response.headers['set-cookie'].join(';')).toContain('oauth_state=;');
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock.mock.calls[0][0]).toBe('https://github.com/login/oauth/access_token');
    expect(fetchMock.mock.calls[0][1].headers.Accept).toBe('application/json');
    expect(fetchMock.mock.calls[1][0]).toBe('https://api.github.com/user');
    expect(fetchMock.mock.calls[1][1].headers.Authorization).toBe('Bearer fake-access-token');
    expect(fetchMock.mock.calls[2][0]).toBe('https://api.github.com/user/emails');

    const user = await prisma.user.findUnique({ where: { email: 'github@example.test' } });
    expect(user.fullName).toBe('GitHub Student');
    expect(await prisma.oAuthAccount.count()).toBe(1);
    expect(await prisma.session.count({ where: { userId: user.id } })).toBe(1);
    const me = await agent.get('/api/auth/me');
    expect(me.body.data).toMatchObject({ id: user.id, email: user.email });
  });

  test('second login for the same GitHub account reuses the user', async () => {
    enableGitHub();
    stubGitHub({ id: 777 });
    const first = await startOAuth();
    await finishOAuth(first);
    stubGitHub({ id: 777 });
    const second = await startOAuth();
    const response = await finishOAuth(second);
    const linkedAccount = await prisma.oAuthAccount.findUnique({
      where: { provider_providerAccountId: { provider: 'github', providerAccountId: '777' } },
    });
    expect(response.status).toBe(302);
    expect(await prisma.user.count()).toBe(1);
    expect(await prisma.oAuthAccount.count()).toBe(1);
    expect(await prisma.session.count({ where: { userId: linkedAccount.userId } })).toBe(2);
  });

  test('links a matching verified email and preserves password login', async () => {
    const registration = await request(app).post('/api/auth/register').send({
      fullName: 'Existing Student',
      email: 'github@example.test',
      password: 'ExistingPass123',
    });
    const originalId = registration.body.data.id;
    enableGitHub();
    stubGitHub({ email: 'GITHUB@example.test', id: 992 });
    const { agent, state } = await startOAuth();
    await finishOAuth({ agent, state });
    const account = await prisma.oAuthAccount.findUnique({
      where: { provider_providerAccountId: { provider: 'github', providerAccountId: '992' } },
    });
    expect(account.userId).toBe(originalId);
    expect(await prisma.user.count()).toBe(1);

    const login = await request(app).post('/api/auth/login').send({ email: 'github@example.test', password: 'ExistingPass123' });
    expect(login.status).toBe(200);
    expect(login.body.data.id).toBe(originalId);
  });

  test('missing verified email redirects and creates no account, link, or session', async () => {
    enableGitHub();
    stubGitHub({ email: null });
    const { agent, state } = await startOAuth();
    const response = await finishOAuth({ agent, state });
    expect(response.headers.location).toBe('http://localhost:5173/login?oauth_error=no_verified_email');
    expect(await prisma.user.count()).toBe(0);
    expect(await prisma.oAuthAccount.count()).toBe(0);
    expect(await prisma.session.count()).toBe(0);
  });

  test('provider failure redirects without exposing provider text', async () => {
    enableGitHub();
    stubGitHub({ failToken: true });
    const { agent, state } = await startOAuth();
    const response = await finishOAuth({ agent, state });
    expect(response.headers.location).toBe('http://localhost:5173/login?oauth_error=provider_error');
    expect(response.headers.location).not.toContain('bad_verification_code');
    expect(await prisma.session.count()).toBe(0);
  });

  test('unknown provider is not found', async () => {
    enableGitHub();
    const response = await request(app).get('/api/auth/oauth/google');
    expect(response.status).toBe(404);
  });
});
