import { getCity, type Trip, type TripAlert, type TripMode } from '@saath-home/shared';
import type { ConditionDisplay } from '@/components/ConditionLine';

/** "Tue 22 Dec". Dates are always shown with the weekday: people plan by it. */
export function formatDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
}

export function cityName(slug: string): string {
  return getCity(slug)?.name ?? slug;
}

export function routeLabel(trip: Pick<Trip, 'fromCity' | 'toCity'>): string {
  return `${cityName(trip.fromCity)} to ${cityName(trip.toCity)}`;
}

const MODE_WORD: Record<TripMode, string> = {
  cab: 'Cab',
  train: 'Train',
  bus: 'Bus',
  flight: 'Flight',
};

export const modeWord = (mode: TripMode): string => MODE_WORD[mode];

/** "2 seats left", or the honest version when there are none. */
export function seatsLabel(seatsLeft: number): string {
  if (seatsLeft <= 0) return 'No seats left';
  return seatsLeft === 1 ? '1 seat left' : `${seatsLeft} seats left`;
}

/** The first name only. Surnames stay off the public board. */
export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  const a = parts[0]?.[0] ?? '';
  const b = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '';
  return (a + b).toUpperCase();
}

/**
 * An alert, as the condition line wants it.
 *
 * No reading is the normal case, not a failure: the check runs about three
 * hours before departure, so anything further out is pending on purpose.
 */
export function conditionOf(alert: TripAlert | undefined): {
  level: ConditionDisplay;
  sentence: string;
} {
  if (!alert) {
    return { level: 'pending', sentence: 'conditions are read about three hours before you leave' };
  }
  return { level: alert.level, sentence: alert.message };
}

/** "4:12 pm" for a chat bubble. */
export function clockTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
}

/** "2 h ago" for a chat list. Short, because it sits in a narrow column. */
export function timeAgo(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return '';
  const mins = Math.round((Date.now() - then) / 60_000);
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins} min`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h`;
  return `${Math.round(hours / 24)} d`;
}
