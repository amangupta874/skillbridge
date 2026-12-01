import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getProjects } from '../api/projects.js';
import MyProjectsPage from './MyProjectsPage.jsx';

vi.mock('../api/projects.js', () => ({
  createProject: vi.fn(),
  getProject: vi.fn(),
  getProjects: vi.fn(),
  updateProject: vi.fn(),
}));

describe('MyProjectsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getProjects.mockResolvedValue({ items: [], meta: { page: 1, limit: 12, total: 0, totalPages: 1 } });
  });

  function renderPage() {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter><MyProjectsPage /></MemoryRouter>
      </QueryClientProvider>,
    );
  }

  it('shows the empty message for each tab', async () => {
    renderPage();

    expect(await screen.findByText('You have not created any projects yet')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Create project' }).at(-1)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: 'Joined' }));
    expect(await screen.findByText('You have not joined any projects yet')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Browse projects' })).toHaveAttribute('href', '/projects');
  });

  it.each([['Owned', 'owned'], ['Joined', 'member']])('shows the next page of %s projects', async (tab, mine) => {
    getProjects.mockImplementation(async ({ mine: filter, page = 1 }) => ({
      items: [{
        id: filter + page,
        title: `Project on page ${page}`,
        summary: 'A campus project',
        category: { name: 'Campus' },
        status: 'OPEN',
        difficulty: 'BEGINNER',
        seatsLeft: 2,
        skills: [],
        owner: { fullName: 'Alice Student' },
      }],
      meta: { page, limit: 12, total: 13, totalPages: 2 },
    }));
    renderPage();

    if (tab === 'Joined') fireEvent.click(screen.getByRole('tab', { name: tab }));
    expect(await screen.findByText('Page 1 of 2')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));

    expect(await screen.findByRole('link', { name: 'Project on page 2' })).toBeInTheDocument();
    expect(getProjects).toHaveBeenLastCalledWith({ mine, page: 2 });

    fireEvent.click(screen.getByRole('tab', { name: tab === 'Owned' ? 'Joined' : 'Owned' }));
    expect(await screen.findByText('Page 1 of 2')).toBeInTheDocument();
  });
});
