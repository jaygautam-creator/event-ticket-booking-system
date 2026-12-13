import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EventCard } from '../EventCard';
import { EventItem } from '../../types';

const baseEvent: EventItem = {
  id: 'ev-1',
  eventCode: 'CONC-01',
  name: 'Neon Nights Concert',
  venue: 'City Arena',
  category: 'concert',
  dateTime: new Date(Date.now() + 86400000 * 5).toISOString(),
  ticketPrice: 75,
  seatsAvailable: 40,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

describe('EventCard', () => {
  it('renders event details and allows booking when seats are available', async () => {
    const user = userEvent.setup();
    const onBookClick = vi.fn();

    render(<EventCard event={baseEvent} onBookClick={onBookClick} />);

    expect(screen.getByText('Neon Nights Concert')).toBeInTheDocument();
    expect(screen.getByText('City Arena')).toBeInTheDocument();
    expect(screen.getByText('40 seats left')).toBeInTheDocument();

    const button = screen.getByRole('button', { name: /book tickets/i });
    expect(button).toBeEnabled();
    await user.click(button);
    expect(onBookClick).toHaveBeenCalledWith(baseEvent);
  });

  it('disables the Book button when the event is sold out', () => {
    render(
      <EventCard
        event={{ ...baseEvent, seatsAvailable: 0 }}
        onBookClick={vi.fn()}
      />
    );

    const button = screen.getByRole('button', { name: /sold out/i });
    expect(button).toBeDisabled();
  });

  it('disables the Book button when the event has already started', () => {
    render(
      <EventCard
        event={{
          ...baseEvent,
          dateTime: new Date(Date.now() - 3600000).toISOString(),
        }}
        onBookClick={vi.fn()}
      />
    );

    const button = screen.getByRole('button', { name: /event started/i });
    expect(button).toBeDisabled();
  });
});
