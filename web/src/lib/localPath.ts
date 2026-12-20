/**
 * Narrows a `?next=` value to somewhere inside Haven.
 *
 * The sign in screen sends you on to wherever you were headed, and that
 * destination arrives in the query string, where anybody can put anything. A
 * link to `haven-d3h.pages.dev/signin?next=//evil.example` is a Haven link in
 * every visible way, and without this it would hand the visitor to another
 * site the moment they signed in. That is worth more to a phisher than an
 * ordinary fake page, because the password was typed on the real site.
 *
 * Only a single leading slash is allowed through. `//host` and `/\host` are
 * both read as another origin by browsers, a backslash is folded to a slash
 * before that decision, and a colon in the first segment can carry a scheme.
 */
export function localPath(raw: string | null | undefined, fallback = '/trips'): string {
  if (!raw) return fallback;

  // A browser treats these as the same character here, so compare on one form.
  const value = raw.replace(/\\/g, '/').trim();

  if (!value.startsWith('/')) return fallback;
  if (value.startsWith('//')) return fallback;
  // Control characters, including the tab that one of the bypasses used.
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f]/.test(value)) return fallback;

  const firstSegment = value.slice(1).split(/[/?#]/)[0] ?? '';
  if (firstSegment.includes(':')) return fallback;

  return value;
}
