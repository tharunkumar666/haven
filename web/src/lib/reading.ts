import type { TripAlert } from '@saath-home/shared';

/**
 * One alert, as the Furrow reading wants it.
 *
 * Three tones, each a position on a scale rather than a severity badge. No
 * reading yet is the normal case, not a failure: the check runs about three
 * hours before departure, so anything further out is pending on purpose.
 */
export interface Reading {
  tone: 'clear' | 'heads' | 'poor' | 'pending';
  /** The state, on the pill. */
  word: string;
  /** A few words, set at display size. Never a whole sentence. */
  headline: string;
  /** The rest of it, at reading size under the headline. */
  sentence: string;
  /** Metres, when the alert carries a visibility figure. */
  metres?: number;
}

/**
 * The short form, because the verdict is set at display size and a full
 * sentence there wraps to four lines and stops being a verdict.
 */
function headlineFor(alert: Omit<TripAlert, 'tripId'>): string {
  if (alert.kind === 'cold') {
    return alert.tempC !== undefined ? `Near ${alert.tempC} C at departure` : 'Cold at departure';
  }
  if (alert.kind === 'clear') return 'Nothing to plan around';
  if (alert.visibilityM === undefined) return 'Fog on the route';
  return alert.visibilityM < 200
    ? 'Visibility under 200 m'
    : `Patchy fog, about ${alert.visibilityM} m`;
}

const WORD = {
  info: 'Clear',
  warning: 'Heads up',
  severe: 'Poor',
} as const;

const TONE = {
  info: 'clear',
  warning: 'heads',
  severe: 'poor',
} as const;

// The trip id is not asked for, because the reading is read the same way
// wherever it comes from, and the parent link's copy deliberately has none.
export function stateOf(alert: Omit<TripAlert, 'tripId'> | undefined): Reading {
  if (!alert) {
    return {
      tone: 'pending',
      word: 'Not yet',
      headline: 'Read before you leave',
      sentence: 'Fog and cold are checked on the route about three hours before departure.',
    };
  }
  const out: Reading = {
    tone: TONE[alert.level],
    word: WORD[alert.level],
    headline: headlineFor(alert),
    sentence: alert.message,
  };
  if (alert.visibilityM !== undefined) out.metres = alert.visibilityM;
  return out;
}
