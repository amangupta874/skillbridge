import { api } from './client.js';

export async function getOAuthProviders() {
  const res = await api.get('/auth/oauth/providers');
  return res.data.data;
}
