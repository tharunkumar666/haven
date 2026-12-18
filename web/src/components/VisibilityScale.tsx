/**
 * Visibility drawn as a measurement on a scale that ends at one kilometre.
 *
 * This is why the worst reading does not read as an alarm: 200 m is a position
 * on a ruler, not a red badge. The filled band is how far you can see, and the
 * accent rule sits at 200 m, where a reading turns poor.
 */
const W = 520;
const MAX_M = 1000;
const POOR_M = 200;
const x = (metres: number) => Math.max(0, Math.min(W, (metres / MAX_M) * W));

export function VisibilityScale({ metres }: { metres: number }) {
  const seen = x(metres);
  const poor = x(POOR_M);
  return (
    <svg
      className="vis"
      viewBox={`0 0 ${W} 86`}
      role="img"
      aria-label={`Chart of visibility on the route: about ${metres} m on a scale that ends at one kilometre, with the poor threshold at ${POOR_M} m`}
    >
      <rect className="vis__band" x="0" y="18" width={W} height="34" />
      <rect className="vis__band vis__band--near" x="0" y="18" width={seen} height="34" />
      <line className="vis__mark" x1={poor} y1="12" x2={poor} y2="58" />
      <line className="vis__rule" x1="0" y1="58" x2={W} y2="58" />
      <line className="vis__rule" x1="0" y1="58" x2="0" y2="66" />
      <line className="vis__rule" x1={W / 2} y1="58" x2={W / 2} y2="66" />
      <line className="vis__rule" x1={W - 1} y1="58" x2={W - 1} y2="66" />
      <text className="vis__text" x="0" y="82">0</text>
      <text className="vis__text" x={W / 2 - 22} y="82">500 m</text>
      <text className="vis__text" x={W - 50} y="82">1 km</text>
    </svg>
  );
}
