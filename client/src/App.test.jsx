import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import App, { createQueryClient } from './App.jsx';
import * as authApi from './api/auth.js';
import { getNotifications } from './api/notifications.js';
import { getSkillDemand } from './api/analytics.js';

vi.mock('./api/auth.js', () => ({
  getCurrentUser: vi.fn(),
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
}));

vi.mock('./api/notifications.js', () => ({
  getUnreadCount: vi.fn().mockResolvedValue({ count: 0 }),
  getNotifications: vi.fn(),
  markNotificationRead: vi.fn(),
}));

vi.mock('./api/applications.js', () => ({ getMyApplications: vi.fn().mockResolvedValue({ items: [] }) }));
vi.mock('./api/exchanges.js', () => ({ getExchanges: vi.fn().mockResolvedValue({ items: [] }) }));
vi.mock('./api/projects.js', () => ({ getProjects: vi.fn().mockResolvedValue({ items: [] }) }));
vi.mock('./api/users.js', () => ({ getUserById: vi.fn().mockResolvedValue({ skills: [] }) }));

vi.mock('./api/analytics.js', () => ({ getSkillDemand: vi.fn() }));

describe('App Root and Navigation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.history.pushState({}, '', '/');
  });

  it('redirects anonymous user to /login and displays branding', async () => {
    vi.spyOn(authApi, 'getCurrentUser').mockResolvedValue(null);

    render(<App client={createQueryClient()} />);

    // Shows loading spinner first
    expect(screen.getByRole('status', { name: /loading/i })).toBeInTheDocument();

    // After resolving, redirects to /login and shows auth layout
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /sign in to your account/i })).toBeInTheDocument();
    });

    expect(screen.getByRole('link', { name: 'SkillBridge' })).toBeInTheDocument();
  });

  it('renders navbar and dashboard when user is logged in', async () => {
    vi.spyOn(authApi, 'getCurrentUser').mockResolvedValue({
      id: 1,
      fullName: 'Alice Student',
      email: 'alice@example.com',
    });

    getNotifications.mockResolvedValue({
      items: [{
        id: 'notification-1',
        message: 'Jordan applied to Campus garden app',
        createdAt: '2026-11-18T08:00:00Z',
        isRead: false,
        link: '/projects/project-1/applications',
      }],
      meta: { page: 1, limit: 5, total: 1, totalPages: 1 },
    });
    render(<App client={createQueryClient()} />);

    await waitFor(() => {
      expect(screen.getByRole('link', { name: 'SkillBridge' })).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Dashboard' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /log out/i })).toBeInTheDocument();
    });
    expect(await screen.findByRole('link', { name: /Jordan applied/ })).toHaveAttribute('href', '/projects/project-1/applications');
    expect(getNotifications).toHaveBeenCalledWith({ page: 1, limit: 5 });
  });

  it('clears signed-in data and returns to the full protected URL after signing in', async () => {
    const user = { id: 'student', fullName: 'Alice Student', email: 'alice@example.com' };
    authApi.getCurrentUser.mockResolvedValue(null);
    authApi.login.mockResolvedValue(user);
    authApi.logout.mockResolvedValue(undefined);
    getSkillDemand.mockResolvedValue([]);
    window.history.replaceState({}, '', '/trends?source=demo#counts');
    const queryClient = createQueryClient();
    render(<App client={queryClient} />);

    await screen.findByRole('heading', { name: 'Sign in to your account' });
    fireEvent.change(screen.getByLabelText(/email address/i), { target: { value: user.email } });
    fireEvent.change(screen.getByLabelText(/password/i), { target: { value: 'MyPassword1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('heading', { name: 'No skill trends yet' })).toBeInTheDocument();
    expect(window.location.pathname + window.location.search + window.location.hash).toBe('/trends?source=demo#counts');
    expect(queryClient.getQueryData(['analytics', 'skill-demand'])).toEqual([]);

    fireEvent.click(screen.getByRole('button', { name: 'Log out' }));

    expect(await screen.findByRole('heading', { name: 'Sign in to your account' })).toBeInTheDocument();
    expect(queryClient.getQueryData(['me'])).toBeNull();
    expect(queryClient.getQueryData(['analytics', 'skill-demand'])).toBeUndefined();
  });

  it('expands and collapses mobile navigation', async () => {
    authApi.getCurrentUser.mockResolvedValue({ id: 'student', fullName: 'Alice Student' });
    render(<App client={createQueryClient()} />);

    const menu = await screen.findByRole('button', { name: 'Toggle navigation menu' });
    expect(menu).toHaveAttribute('aria-expanded', 'false');
    const sidebar = document.getElementById(menu.getAttribute('aria-controls'));
    expect(sidebar).toHaveAttribute('data-open', 'false');

    fireEvent.click(menu);
    expect(menu).toHaveAttribute('aria-expanded', 'true');
    expect(sidebar).toHaveAttribute('data-open', 'true');
    const navigation = within(sidebar).getByRole('navigation', { name: 'Main navigation' });
    expect(within(navigation).getByRole('link', { name: 'Dashboard' })).toBeInTheDocument();

    fireEvent.keyDown(navigation, { key: 'Escape' });
    expect(menu).toHaveAttribute('aria-expanded', 'false');
    expect(menu).toHaveFocus();
  });

  it.each([
    ['/login', 'Sign in to your account', 'Sign in'],
    ['/register', 'Create an account', 'Register'],
    ['/unknown', '404 · Page not found', 'Page not found'],
  ])('sets the document title for %s', async (path, heading, title) => {
    authApi.getCurrentUser.mockResolvedValue(null);
    window.history.replaceState({}, '', path);
    render(<App client={createQueryClient()} />);

    expect(await screen.findByRole('heading', { name: heading, level: 1 })).toBeInTheDocument();
    expect(document.title).toBe(`${title} | SkillBridge`);
  });
});
