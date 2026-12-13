export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
}

export function formatEventDate(iso: string): string {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(iso));
}

export function isEventPast(iso: string): boolean {
  return new Date(iso).getTime() <= Date.now();
}

export function toLocalDateTimeInput(iso: string): string {
  const date = new Date(iso);
  const offsetMs = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

export const CATEGORY_STYLES: Record<string, { badge: string; accent: string }> = {
  concert: {
    badge: 'bg-violet-100 text-violet-800 border-violet-200',
    accent: 'from-violet-600 to-indigo-600',
  },
  conference: {
    badge: 'bg-sky-100 text-sky-800 border-sky-200',
    accent: 'from-sky-600 to-cyan-600',
  },
  sports: {
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    accent: 'from-emerald-600 to-teal-600',
  },
  theatre: {
    badge: 'bg-amber-100 text-amber-800 border-amber-200',
    accent: 'from-amber-600 to-orange-600',
  },
};

export function getCategoryStyle(category: string) {
  return (
    CATEGORY_STYLES[category.toLowerCase()] ?? {
      badge: 'bg-slate-100 text-slate-800 border-slate-200',
      accent: 'from-indigo-600 to-blue-600',
    }
  );
}
