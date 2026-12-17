import { Link } from 'react-router-dom';

/**
 * The mark: a platform edge with two people on it, the second in cobalt.
 * Drawn on a 24 grid so it stays on whole pixels at 24px, which is the size
 * that decided it.
 */
export function Mark({ size = 26 }: { size?: number }) {
  return (
    <svg
      className="mark"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      role="img"
      aria-label="Caravan"
    >
      <path className="mark__edge" d="M2 18h20" />
      <circle className="mark__one" cx="9" cy="13" r="3" />
      <circle className="mark__two" cx="17" cy="13" r="3" />
    </svg>
  );
}

export function Wordmark({ to = '/' }: { to?: string }) {
  return (
    <Link className="nav__mark" to={to}>
      <Mark />
      <span>Caravan</span>
    </Link>
  );
}
