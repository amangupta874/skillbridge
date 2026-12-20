import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth, isTransientSessionError } from './AuthContext.jsx';
import * as authApi from '../api/auth.js';
import { ApiError } from '../api/client.js';

vi.mock('../api/auth.js', () => ({
  getCurrentUser: vi.fn(),
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
}));

function SessionProbe() {
  const { user, isLoading, sessionError } = useAuth();
  if (isLoading) return <div>loading</div>;
  if (sessionError) return <div>error:{sessionError.message}</div>;
  return <div>user:{user ? user.email : 'none'}</div>;
}

describe('AuthContext cold-start retries', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('treats network (0) and 5xx errors as transient cold-start errors', () => {
    expect(isTransientSessionError(new ApiError({ status: 0, code: 'NETWORK_ERROR', message: 'timeout' }))).toBe(true);
    expect(isTransientSessionError(new ApiError({ status: 504, code: 'GATEWAY_TIMEOUT', message: 'timeout' }))).toBe(true);
    expect(isTransientSessionError(new ApiError({ status: 403, code: 'FORBIDDEN', message: 'forbidden' }))).toBe(false);
  });

  it('retries transient session failures and recovers once the backend wakes up', async () => {
    authApi.getCurrentUser
      .mockRejectedValueOnce(new ApiError({ status: 0, code: 'NETWORK_ERROR', message: 'Cannot reach the server' }))
      .mockRejectedValueOnce(new ApiError({ status: 504, code: 'GATEWAY_TIMEOUT', message: 'Gateway timeout' }))
      .mockResolvedValueOnce(null);

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <AuthProvider sessionRetryDelay={0}>
          <SessionProbe />
        </AuthProvider>
      </QueryClientProvider>,
    );

    await waitFor(() => expect(screen.getByText('user:none')).toBeInTheDocument());
    expect(authApi.getCurrentUser).toHaveBeenCalledTimes(3);
  });
});
