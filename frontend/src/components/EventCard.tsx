import { Calendar, MapPin, Ticket, Users } from 'lucide-react';
import { EventItem } from '../types';
import {
  formatCurrency,
  formatEventDate,
  getCategoryStyle,
  isEventPast,
} from '../utils/format';

interface EventCardProps {
  event: EventItem;
  onBookClick: (event: EventItem) => void;
}

export function EventCard({ event, onBookClick }: EventCardProps) {
  const soldOut = event.seatsAvailable <= 0;
  const past = isEventPast(event.dateTime);
  const disabled = soldOut || past;
  const style = getCategoryStyle(event.category);

  const seatStatusColor = soldOut
    ? 'text-rose-600 bg-rose-50 border-rose-200'
    : event.seatsAvailable <= 20
      ? 'text-amber-700 bg-amber-50 border-amber-200'
      : 'text-emerald-700 bg-emerald-50 border-emerald-200';

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-slate-200/70">
      <div className={`h-2 w-full bg-gradient-to-r ${style.accent}`} />

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${style.badge}`}
          >
            {event.category}
          </span>
          <span className="font-mono text-xs font-medium text-slate-400">
            {event.eventCode}
          </span>
        </div>

        <h3 className="mt-3 text-lg font-bold leading-snug text-slate-900 group-hover:text-indigo-700">
          {event.name}
        </h3>

        <div className="mt-4 space-y-2 text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
            <span className="truncate">{event.venue}</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-slate-400" />
            <span>{formatEventDate(event.dateTime)}</span>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Per Ticket
            </p>
            <p className="text-xl font-extrabold text-slate-900">
              {formatCurrency(event.ticketPrice)}
            </p>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${seatStatusColor}`}
          >
            <Users className="h-3.5 w-3.5" />
            {soldOut ? 'Sold Out' : `${event.seatsAvailable} seats left`}
          </span>
        </div>

        <button
          type="button"
          disabled={disabled}
          onClick={() => onBookClick(event)}
          className={`mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
            disabled
              ? 'cursor-not-allowed bg-slate-100 text-slate-400'
              : 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/20 hover:bg-indigo-700'
          }`}
        >
          <Ticket className="h-4 w-4" />
          <span>{past ? 'Event Started' : soldOut ? 'Sold Out' : 'Book Tickets'}</span>
        </button>
      </div>
    </article>
  );
}
