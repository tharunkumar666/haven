/**
 * The shape of what is coming, while it is coming.
 *
 * These replaced a line of text ("Opening the board for this route.") that
 * told you to wait without telling you what for. A skeleton holds the space
 * the real rows will take, so the page does not jump when they arrive, and
 * it reads as a list that is nearly here rather than a page that is empty.
 *
 * Every one of these is `aria-hidden`: a screen reader is told once, by the
 * live region in `Loading`, rather than read a dozen meaningless bars. The
 * shimmer is a background animation, so `prefers-reduced-motion` leaves a
 * flat block, which is still the right shape.
 */

/** One bar. `w` is any CSS width, so a column can vary its line lengths. */
export function Bar({ w = '100%', h = '1em' }: { w?: string; h?: string }) {
  return <span className="skel" style={{ width: w, height: h }} aria-hidden="true" />;
}

/**
 * Wraps a skeleton and says, once, what is happening. The text is for screen
 * readers; the bars are for everyone else.
 */
export function Loading({ what, children }: { what: string; children: React.ReactNode }) {
  return (
    <div className="skel__wrap">
      <p className="visually-hidden" role="status">
        {what}
      </p>
      {children}
    </div>
  );
}

/** Rows for a board or a trip list. Matches the real table's columns. */
export function RowsSkeleton({ rows = 3, cols = 3 }: { rows?: number; cols?: number }) {
  // Varied widths, because a grid of identical bars reads as a pattern
  // rather than as text that has not arrived.
  const widths = ['70%', '85%', '55%', '78%', '62%', '90%'];
  return (
    <div className="skel__rows" aria-hidden="true">
      {Array.from({ length: rows }, (_, r) => (
        <div className="skel__row" key={r} style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
          {Array.from({ length: cols }, (_, c) => (
            <div className="skel__cell" key={c}>
              <Bar w={widths[(r * cols + c) % widths.length]} />
              {c === 1 ? <Bar w="45%" h="0.8em" /> : null}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

/** The trip page, which is a heading, a reading and a block of detail. */
export function TripSkeleton() {
  return (
    <div className="skel__trip" aria-hidden="true">
      <Bar w="52%" h="2.2em" />
      <Bar w="34%" h="1em" />
      <div className="skel__card">
        <Bar w="28%" h="1.4em" />
        <Bar w="88%" />
        <Bar w="64%" />
      </div>
    </div>
  );
}
