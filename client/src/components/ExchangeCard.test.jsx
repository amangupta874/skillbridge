import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ExchangeCard from './ExchangeCard.jsx';

const exchange = {
  id: 'exchange-id',
  sender: { id: 'sender-id', fullName: 'Alex Sender' },
  recipient: { id: 'recipient-id', fullName: 'Riley Recipient' },
  offeredSkill: { id: 1, name: 'React' },
  requestedSkill: { id: 2, name: 'Design' },
  message: 'I can help you learn React.',
  status: 'PENDING',
  createdAt: '2026-11-17T08:00:00.000Z',
  allowedTransitions: ['ACCEPTED', 'REJECTED'],
};

describe('ExchangeCard', () => {
  it('shows only actions allowed for the current user', () => {
    render(
      <MemoryRouter>
        <ExchangeCard currentUserId="recipient-id" onStatusChange={vi.fn()} exchange={exchange} />
      </MemoryRouter>,
    );

    expect(screen.getByRole('button', { name: 'Accept' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reject' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cancel exchange' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Mark completed' })).not.toBeInTheDocument();
  });

  it('distinguishes dismissing the prompt from cancelling the exchange', async () => {
    const changeStatus = vi.fn().mockResolvedValue(undefined);
    render(
      <MemoryRouter>
        <ExchangeCard
          currentUserId="sender-id"
          onStatusChange={changeStatus}
          exchange={{ ...exchange, allowedTransitions: ['CANCELLED'] }}
        />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Cancel exchange' }));
    fireEvent.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Cancel', exact: true }),
    );
    expect(changeStatus).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel exchange' }));
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Cancel exchange' }));
    expect(changeStatus).toHaveBeenCalledWith('exchange-id', 'CANCELLED');
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
  });
});
