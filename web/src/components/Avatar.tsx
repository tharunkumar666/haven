import { initials } from '@/lib/format';

/**
 * Initials on a tile. No photo is the normal case, so it is not a fallback.
 *
 * The tile says who someone is in two letters, which is only useful if you
 * can find out whose letters they are. On the chat list the names are not
 * written anywhere near it, so "DS" was a thing the page showed and never
 * explained. It now carries the full name as a tooltip and as its accessible
 * name.
 *
 * Pass `decorative` where the name is already written beside the tile, such
 * as the blocked list and your own profile. There the tile repeats what is
 * on screen, so a screen reader is better off skipping it than saying the
 * name twice in a row.
 */
export function Avatar({
  name,
  src,
  size = 34,
  decorative = false,
}: {
  name: string;
  src?: string;
  size?: number;
  decorative?: boolean;
}) {
  const inside = src ? <img src={src} alt="" /> : initials(name);
  const style = { width: size, height: size };

  if (decorative) {
    return (
      <span className="av" style={style} aria-hidden="true">
        {inside}
      </span>
    );
  }

  return (
    <span className="av" style={style} role="img" aria-label={name} title={name}>
      {inside}
    </span>
  );
}
