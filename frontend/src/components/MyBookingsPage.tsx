import { useCallback, useEffect, useState } from 'react';
import { Calendar, CheckCircle2, MapPin, Ticket, XCircle } from 'lucide-react';
import { api, ApiError } from '../api/client';
import { BookingItem } from '../types';
import { formatCurrency, formatEventDate, isEventPast } from '../utils/format';

interface MyBookingsPageProps {
  onNotify: (message: string, type?: 'success' | 'error') => void;
}

export function MyBookingsPage({ onNotify }: MyBookingsPageProps) {
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.bookings.listMine();
      setBookings(data);
    } catch (err) {
      onNotify(
        err instanceof ApiError ? err.message : 'Failed to load your bookings',
        'error'
      );
    } finally {
      setLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleCancel = async (bookingId: string) => {
    setCancellingId(bookingId);
    try {
      await api.bookings.cancel(bookingId);
      onNotify('Booking cancelled and seats returned.', 'success');
      await loadBookings();
    } catch (err) {
      onNotify(
        err instanceof ApiError ? err.message : 'Unable to cancel booking',
        'error'
      );
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            My Bookings
          </h1>
          <p className="text-sm text-slate-500">
            Review your confirmed tickets and manage upcoming reservations.
          </p>
        </div>
        <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-indigo-50 px-3.5 py-1.5 text-xs font-semibold text-indigo-700">
          <Ticket className="h-3.5 w-3.5" />
          {bookings.length} total booking{bookings.length === 1 ? '' : 's'}
        </span>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
            />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Ticket className="mx-auto h-10 w-10 text-slate-300" />
          <h2 className="mt-3 text-base font-semibold text-slate-800">No bookings yet</h2>
          <p className="mt-1 text-sm text-slate-500">
            Head over to Explore Events to reserve tickets for upcoming shows.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const eventPassed = isEventPast(booking.event.dateTime);
            const canCancel = booking.status === 'confirmed' && !eventPassed;

            return (
              <article
                key={booking.id}
                className="flex flex-col justify-between gap-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md sm:flex-row sm:items-center"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                        booking.status === 'confirmed'
                          ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                          : 'bg-slate-100 text-slate-600 ring-1 ring-slate-200'
                      }`}
                    >
                      {booking.status === 'confirmed' ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5" />
                      )}
                      {booking.status}
                    </span>
                    <span className="font-mono text-xs text-slate-400">
                      {booking.event.eventCode}
                    </span>
                    <span className="text-xs text-slate-400">
                      Booked {formatEventDate(booking.bookedAt)}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-slate-900">
                    {booking.event.name}
                  </h3>

                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-4 w-4 text-slate-400" />
                      {booking.event.venue}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 text-slate-400" />
                      {formatEventDate(booking.event.dateTime)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-5 border-t border-slate-100 pt-4 sm:border-t-0 sm:pt-0">
                  <div className="text-left sm:text-right">
                    <p className="text-xs font-medium text-slate-400">
                      {booking.tickets} ticket{booking.tickets > 1 ? 's' : ''}
                    </p>
                    <p className="text-xl font-extrabold text-slate-900">
                      {formatCurrency(booking.totalPrice)}
                    </p>
                  </div>

                  {canCancel && (
                    <button
                      type="button"
                      disabled={cancellingId === booking.id}
                      onClick={() => handleCancel(booking.id)}
                      className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-600 hover:text-white disabled:opacity-60"
                    >
                      {cancellingId === booking.id ? 'Cancelling...' : 'Cancel Booking'}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
