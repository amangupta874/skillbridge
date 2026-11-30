import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { QueryClientProvider } from '@tanstack/react-query';
import { createQueryClient } from '../App.jsx';
import { getSkillDemand } from '../api/analytics.js';
import TrendsPage from './TrendsPage.jsx';

vi.mock('../api/analytics.js', () => ({ getSkillDemand: vi.fn() }));

beforeEach(() => {
  getSkillDemand.mockReset();
});

function renderTrends() {
  render(
    <QueryClientProvider client={createQueryClient()}>
      <MemoryRouter
        initialEntries={['/trends']}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <Routes>
          <Route path="/trends" element={<TrendsPage />} />
          <Route path="/projects" element={<h1>Projects</h1>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

it('shows loading while the analytics request is pending', () => {
  getSkillDemand.mockReturnValue(new Promise(() => {}));
  renderTrends();

  expect(screen.getByRole('heading', { name: 'Skill trends' })).toBeInTheDocument();
  expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument();
});

it('keeps the API ranking and displays all three counts including zero', async () => {
  getSkillDemand.mockResolvedValue([
    { id: 4, name: 'React', openProjectsNeedingIt: 5, studentsWhoKnowIt: 7, studentsWhoWantIt: 0 },
    { id: 2, name: 'Python', openProjectsNeedingIt: 2, studentsWhoKnowIt: 0, studentsWhoWantIt: 6 },
  ]);
  renderTrends();

  const table = await screen.findByRole('table');
  expect(
    within(table)
      .getAllByRole('rowheader')
      .map((heading) => heading.textContent),
  ).toEqual(['React', 'Python']);
  const reactRow = within(table).getByRole('row', { name: 'React 5 7 0' });
  expect(within(reactRow).getByRole('cell', { name: '0' })).toBeInTheDocument();
});

it('offers project discovery when the analytics response is empty', async () => {
  getSkillDemand.mockResolvedValue([]);
  renderTrends();

  expect(await screen.findByText('No skill trends yet')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Browse projects' }));
  expect(screen.getByRole('heading', { name: 'Projects' })).toBeInTheDocument();
});

it('shows the API error and can retry the request', async () => {
  getSkillDemand.mockRejectedValueOnce(new Error('Analytics is unavailable')).mockResolvedValueOnce([]);
  renderTrends();

  expect(await screen.findByRole('alert')).toHaveTextContent('Analytics is unavailable');
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
  expect(await screen.findByText('No skill trends yet')).toBeInTheDocument();
});
