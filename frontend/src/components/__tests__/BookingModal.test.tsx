import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { BookingModal } from '../BookingModal';
import { EventItem } from '../../types';

const sampleEvent: EventItem = {
  id: 'ev-2',
  eventCode: 'CONF-02',
  name: 'Cloud Summit',
  venue: 'Tech Center',
  category: 'conference',
  dateTime: new Date(Date.now() + 86400000 * 10).toISOString(),
  ticketPrice: 120,
  seatsAvailable: 3,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

describe('BookingModal', () => {
  it('calculates total price live, respects max seats, and submits chosen tickets', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    const onClose = vi.fn();

    render(
      <BookingModal event={sampleEvent} onClose={onClose} onConfirm={onConfirm} />
    );

    expect(screen.getByText('$120.00')).toBeInTheDocument();

    const incBtn = screen.getByRole('button', { name: /increase tickets/i });
    await user.click(incBtn);
    await user.click(incBtn);

    expect(screen.getByText('$360.00')).toBeInTheDocument();
    expect(incBtn).toBeDisabled(); // Capped at 3 available seats

    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(onConfirm).toHaveBeenCalledWith('ev-2', 3);
    expect(onClose).toHaveBeenCalled();
  });
});
