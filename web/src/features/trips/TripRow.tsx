import { Link } from 'react-router-dom';
import { ConditionLine, type ConditionDisplay } from '@/components/ConditionLine';

/**
 * A row on the board.
 *
 * Structured as a list item with one link stretched over it, rather than an
 * anchor wrapping the whole row. A row needs an action button on it later, and
 * a button inside an anchor is invalid and unusable with a keyboard.
 */
export interface TripRowProps {
  to: string;
  /** Start of the departure window. Window overlap is what the matching runs on. */
  departStart: string;
  departEnd: string;
  title: string;
  meta: string;
  aside?: string;
  condition?: { level: ConditionDisplay; sentence: string };
}

export function TripRow({
  to,
  departStart,
  departEnd,
  title,
  meta,
  aside,
  condition,
}: TripRowProps) {
  return (
    <li className="trip settle">
      <div>
        <div className="trip__time">{departStart}</div>
        <div className="trip__date">to {departEnd}</div>
      </div>
      <div>
        <div className="trip__route">
          <Link className="trip__link" to={to}>
            {title}
          </Link>
        </div>
        <div className="trip__meta">{meta}</div>
        {condition ? (
          <ConditionLine level={condition.level} sentence={condition.sentence} />
        ) : null}
      </div>
      {aside ? <div className="trip__who">{aside}</div> : null}
    </li>
  );
}

export function TripRowSkeleton() {
  return (
    <li className="trip trip--skeleton" aria-hidden="true">
      <div>
        <div className="skel skel--time" />
        <div className="skel skel--date" />
      </div>
      <div>
        <div className="skel skel--title" />
        <div className="skel skel--meta" />
      </div>
    </li>
  );
}
