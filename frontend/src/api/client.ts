import { BookingItem, EventItem, EventPayload, EventSearchFilters, User } from '../types';

const API_BASE = import.meta.env.VITE_API_URL ?? '/api';
const TOKEN_KEY = 'stagepass_token';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new ApiError(
      data.error || `Request failed with status ${res.status}`,
      res.status,
      data.code
    );
  }

  return data as T;
}

export const api = {
  auth: {
    register: (payload: { name: string; email: string; password: string }) =>
      request<{ user: User; token: string }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),

    login: (payload: { email: string; password: string }) =>
      request<{ user: User; token: string }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),

    me: () => request<{ user: User }>('/auth/me'),
  },

  events: {
    listUpcoming: () => request<EventItem[]>('/events'),

    search: (filters: EventSearchFilters) => {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== '') {
          params.set(key, String(value));
        }
      });
      const query = params.toString();
      return request<EventItem[]>(query ? `/events/search?${query}` : '/events');
    },

    create: (payload: EventPayload) =>
      request<EventItem>('/events', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),

    update: (id: string, payload: Partial<EventPayload>) =>
      request<EventItem>(`/events/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      }),

    remove: (id: string) =>
      request<{ message: string }>(`/events/${id}`, {
        method: 'DELETE',
      }),

    addSeats: (id: string, seats: number) =>
      request<EventItem>(`/events/${id}/add-seats`, {
        method: 'POST',
        body: JSON.stringify({ seats }),
      }),

    book: (id: string, tickets: number) =>
      request<BookingItem>(`/events/${id}/book`, {
        method: 'POST',
        body: JSON.stringify({ tickets }),
      }),
  },

  bookings: {
    listMine: () => request<BookingItem[]>('/bookings/me'),

    cancel: (id: string) =>
      request<BookingItem>(`/bookings/${id}/cancel`, {
        method: 'POST',
      }),
  },
};
