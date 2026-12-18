import { Link } from 'react-router-dom';

/**
 * The Haven mark: a surveyed plot with its gate left open.
 *
 * Two contours inside the boundary, the plot edged in the accent, the gate a
 * break in the line drawn in ink. It is the theme's own material, a survey
 * drawing, rather than a symbol borrowed from transport.
 */
export function Mark({ size = 30 }: { size?: number }) {
  return (
    <svg
      className="mark"
      viewBox="0 0 30 30"
      width={size}
      height={size}
      role="img"
      aria-label="The Haven mark, a surveyed plot with its gate left open"
    >
      <path className="mark__ct" d="M8 19.5C11 15.8 18.4 15.4 22 19.2" />
      <path className="mark__ct" d="M10.8 14.2C13.2 11.6 17.2 11.6 19.6 14.2" />
      <path className="mark__plot" d="M17.6 26.2 25.6 23.1 27 11.2 15 4.2 3 11.2 4.4 23.1 12.4 26.2" />
      <path className="mark__gate" d="M13.2 26.6 17 24.4" />
    </svg>
  );
}

export function Wordmark({ to = '/' }: { to?: string }) {
  return (
    <Link className="wordmark" to={to} aria-label="Haven, home">
      <Mark />
      Haven
    </Link>
  );
}
