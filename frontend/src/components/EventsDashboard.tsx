import React, { useCallback, useEffect, useState } from 'react';
import { Filter, RotateCcw, Search, Sparkles } from 'lucide-react';
import { api, ApiError } from '../api/client';
import { EventItem, EventSearchFilters } from '../types';
import { EventCard } from './EventCard';
import { BookingModal } from './BookingModal';

interface EventsDashboardProps {
  onNotify: (message: string, type?: 'success' | 'error') => void;
}

const CATEGORIES = ['all', 'concert', 'conference', 'sports', 'theatre'];

export function EventsDashboard({ onNotify }: EventsDashboardProps) {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const [filters, setFilters] = useState<EventSearchFilters>({
    name: '',
    venue: '',
    category: '',
    startDate: '',
    endDate: '',
    minPrice: '',
    maxPrice: '',
  });

  const hasActiveFilters = Object.values(filters).some((v) => v && v.trim() !== '');

  const fetchEvents = useCallback(async (activeFilters: EventSearchFilters) => {
    setLoading(true);
    try {
      const hasAny = Object.values(activeFilters).some((v) => v && v.trim() !== '');
      const data = hasAny
        ? await api.events.search(activeFilters)
        : await api.events.listUpcoming();
      setEvents(data);
    } catch (err) {
      onNotify(
        err instanceof ApiError ? err.message : 'Failed to load events',
        'error'
      );
    } finally {
      setLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    fetchEvents(filters);
  }, [fetchEvents]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchEvents(filters);
  };

  const handleCategoryClick = (category: string) => {
    const nextFilters = {
      ...filters,
      category: category === 'all' ? '' : category,
    };
    setFilters(nextFilters);
    fetchEvents(nextFilters);
  };

  const handleReset = () => {
    const empty: EventSearchFilters = {
      name: '',
      venue: '',
      category: '',
      startDate: '',
      endDate: '',
      minPrice: '',
      maxPrice: '',
    };
    setFilters(empty);
    fetchEvents(empty);
  };

  const handleBookConfirm = async (eventId: string, tickets: number) => {
    await api.events.book(eventId, tickets);
    onNotify(`Successfully booked ${tickets} ticket${tickets > 1 ? 's' : ''}!`, 'success');
    await fetchEvents(filters);
  };

  const totalSeats = events.reduce((acc, ev) => acc + ev.seatsAvailable, 0);

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-violet-950 p-6 text-white shadow-lg sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="relative z-10 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-indigo-200">
              <Sparkles className="h-3.5 w-3.5" />
              Upcoming Live Experiences
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
              Explore Upcoming Events
            </h1>
            <p className="mt-1.5 max-w-xl text-sm text-indigo-200/80">
              Search by event name, venue, category, date range, or ticket price and reserve your seats instantly.
            </p>
          </div>

          <div className="flex gap-4">
            <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-center backdrop-blur-sm">
              <p className="text-2xl font-extrabold">{events.length}</p>
              <p className="text-xs text-indigo-200/70">Events</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-center backdrop-blur-sm">
              <p className="text-2xl font-extrabold">{totalSeats}</p>
              <p className="text-xs text-indigo-200/70">Seats Open</p>
            </div>
          </div>
        </div>
      </section>

      {/* Search & Filter Controls */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <form onSubmit={handleSearchSubmit} className="space-y-4">
          <div className="flex flex-col gap-3 md:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search by event name..."
                value={filters.name ?? ''}
                onChange={(e) => setFilters({ ...filters, name: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <input
              type="text"
              placeholder="Filter by venue..."
              value={filters.venue ?? ''}
              onChange={(e) => setFilters({ ...filters, venue: e.target.value })}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 md:w-56"
            />

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowAdvanced((s) => !s)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-sm font-medium transition ${
                  showAdvanced
                    ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                    : 'border-slate-300 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Filter className="h-4 w-4" />
                <span>Filters</span>
              </button>

              <button
                type="submit"
                className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
              >
                Search
              </button>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleReset}
                  title="Reset filters"
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* Category Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {CATEGORIES.map((cat) => {
              const active =
                (cat === 'all' && !filters.category) || filters.category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleCategoryClick(cat)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                    active
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {cat === 'all' ? 'All Categories' : cat}
                </button>
              );
            })}
          </div>

          {/* Advanced Date & Price Range Filters */}
          {showAdvanced && (
            <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="block text-xs font-medium text-slate-500">From Date</label>
                <input
                  type="date"
                  value={filters.startDate ?? ''}
                  onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500">To Date</label>
                <input
                  type="date"
                  value={filters.endDate ?? ''}
                  onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500">Min Price ($)</label>
                <input
                  type="number"
                  min={0}
                  step="1"
                  placeholder="0"
                  value={filters.minPrice ?? ''}
                  onChange={(e) => setFilters({ ...filters, minPrice: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500">Max Price ($)</label>
                <input
                  type="number"
                  min={0}
                  step="1"
                  placeholder="500"
                  value={filters.maxPrice ?? ''}
                  onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                />
              </div>
            </div>
          )}
        </form>
      </section>

      {/* Events Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
            >
              <div className="h-4 w-24 rounded bg-slate-200" />
              <div className="mt-4 h-6 w-3/4 rounded bg-slate-200" />
              <div className="mt-6 space-y-2">
                <div className="h-4 w-1/2 rounded bg-slate-100" />
                <div className="h-4 w-2/3 rounded bg-slate-100" />
              </div>
            </div>
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-base font-semibold text-slate-800">No matching events found</p>
          <p className="mt-1 text-sm text-slate-500">
            Try broadening your search criteria or clearing active filters.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleReset}
              className="mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Clear All Filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              onBookClick={(ev) => setSelectedEvent(ev)}
            />
          ))}
        </div>
      )}

      {selectedEvent && (
        <BookingModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onConfirm={handleBookConfirm}
        />
      )}
    </div>
  );
}
