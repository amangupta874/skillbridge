import { env } from '../../config/env.js';

export class GitHubProviderError extends Error {
  constructor() {
    super('GitHub OAuth request failed');
    this.name = 'GitHubProviderError';
  }
}

function redirectUri() {
  return `${env.CLIENT_ORIGIN.replace(/\/$/, '')}/api/auth/oauth/github/callback`;
}

export function buildAuthorizeUrl(state) {
  const url = new URL('https://github.com/login/oauth/authorize');
  url.searchParams.set('client_id', env.OAUTH_GITHUB_CLIENT_ID);
  url.searchParams.set('redirect_uri', redirectUri());
  url.searchParams.set('scope', 'read:user user:email');
  url.searchParams.set('state', state);
  url.searchParams.set('response_type', 'code');
  return url.toString();
}

export async function exchangeCodeForToken(code) {
  try {
    const body = new URLSearchParams({
      client_id: env.OAUTH_GITHUB_CLIENT_ID,
      client_secret: env.OAUTH_GITHUB_CLIENT_SECRET,
      code,
      redirect_uri: redirectUri(),
    });
    const response = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body,
    });
    if (!response.ok) throw new GitHubProviderError();
    const token = await response.json();
    if (typeof token.access_token !== 'string' || !token.access_token) throw new GitHubProviderError();
    return token.access_token;
  } catch {
    throw new GitHubProviderError();
  }
}

export async function fetchProfile(accessToken) {
  try {
    const headers = {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'SkillBridge',
    };
    const userResponse = await fetch('https://api.github.com/user', { headers });
    if (!userResponse.ok) throw new GitHubProviderError();
    const profile = await userResponse.json();
    if (!Number.isSafeInteger(profile.id) || typeof profile.login !== 'string') throw new GitHubProviderError();

    const emailResponse = await fetch('https://api.github.com/user/emails', { headers });
    if (!emailResponse.ok) throw new GitHubProviderError();
    const emails = await emailResponse.json();
    if (!Array.isArray(emails)) throw new GitHubProviderError();
    const primaryEmail = emails.find((email) => email.primary && email.verified && typeof email.email === 'string');

    return {
      providerAccountId: String(profile.id),
      name: typeof profile.name === 'string' && profile.name.trim() ? profile.name : profile.login,
      email: primaryEmail?.email ?? null,
    };
  } catch {
    throw new GitHubProviderError();
  }
}
