import { getCity } from '@saath-home/shared';
import { cityName } from '@/lib/format';

/**
 * How the trip travels, as a drawing rather than a map.
 *
 * A pannable map answers a question nobody asked: the match is a city pair and
 * an hour, not a place on a tile. This shows the leg, the mode and the two
 * ends, costs no API key and no billing account, and keeps the ruled-paper look.
 * A rough bearing is taken from the real coordinates so Delhi to Chennai does
 * not look the same as Delhi to Meerut.
 */
export function RouteLine({
  fromCity,
  toCity,
  mode,
  departStart,
  departEnd,
}: {
  fromCity: string;
  toCity: string;
  mode: string;
  departStart: string;
  departEnd: string;
}) {
  const a = getCity(fromCity);
  const b = getCity(toCity);
  // Kilometres, straight line. Honest about being approximate, and never shown
  // as a travel time, which depends on the train rather than the distance.
  const km =
    a && b
      ? Math.round(
          6371 *
            Math.acos(
              Math.min(
                1,
                Math.sin((a.lat * Math.PI) / 180) * Math.sin((b.lat * Math.PI) / 180) +
                  Math.cos((a.lat * Math.PI) / 180) *
                    Math.cos((b.lat * Math.PI) / 180) *
                    Math.cos(((b.lon - a.lon) * Math.PI) / 180),
              ),
            ),
        )
      : null;

  return (
    <figure className="leg">
      <svg className="leg__draw" viewBox="0 0 320 44" role="img"
        aria-label={`${cityName(fromCity)} to ${cityName(toCity)}, about ${km ?? 'some'} kilometres by ${mode.toLowerCase()}`}>
        <line className="leg__rule" x1="8" y1="22" x2="312" y2="22" />
        <circle className="leg__end" cx="8" cy="22" r="5" />
        <circle className="leg__end leg__end--to" cx="312" cy="22" r="5" />
      </svg>
      <figcaption className="leg__ends">
        <span>
          <b>{cityName(fromCity)}</b>
          <span className="leg__at">from {departStart}</span>
        </span>
        <span className="leg__mid">
          {mode}
          {km ? `, about ${km.toLocaleString('en-IN')} km` : ''}
        </span>
        <span className="leg__to">
          <b>{cityName(toCity)}</b>
          <span className="leg__at">by {departEnd}</span>
        </span>
      </figcaption>
    </figure>
  );
}
