import type { AlertLevel } from '@saath-home/shared';

/**
 * One condition reading, as a dot, a level word and a sentence.
 *
 * Deliberately NOT typed as a TripAlert. The marketing page, the search board
 * and a trip all render this, and features do not import from each other, so it
 * takes plain props and the caller maps its own data onto them.
 *
 * `pending` is the normal state, not an edge case: the weather check runs about
 * three hours before departure, so most rows on a real board have no reading.
 */
export type ConditionDisplay = AlertLevel | 'pending';

const LEVEL_WORD: Record<ConditionDisplay, string> = {
  info: 'Clear',
  warning: 'Heads up',
  severe: 'Poor',
  pending: '',
};

const LEVEL_CLASS: Record<ConditionDisplay, string> = {
  info: 'cond--clear',
  warning: 'cond--watch',
  severe: 'cond--poor',
  pending: 'cond--pending',
};

export interface ConditionLineProps {
  level: ConditionDisplay;
  /** The sentence after the level word. Never starts with a capital. */
  sentence: string;
}

export function ConditionLine({ level, sentence }: ConditionLineProps) {
  const word = LEVEL_WORD[level];
  return (
    <div className={`cond ${LEVEL_CLASS[level]}`}>
      <span className="cond__pip" aria-hidden="true" />
      {word ? <span className="cond__level">{word}</span> : null}
      <span className="cond__text">{sentence}</span>
    </div>
  );
}
