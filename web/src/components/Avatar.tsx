import { initials } from '@/lib/format';

/** Initials on a tile. No photo is the normal case, so it is not a fallback. */
export function Avatar({ name, src, size = 34 }: { name: string; src?: string; size?: number }) {
  return (
    <span className="av" style={{ width: size, height: size }} aria-hidden="true">
      {src ? <img src={src} alt="" /> : initials(name)}
    </span>
  );
}
