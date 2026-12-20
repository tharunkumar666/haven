import { test } from 'vitest';
import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
import { Avatar } from './Avatar';

/**
 * The tile shows two letters. Those are only useful if a person can find out
 * whose letters they are, which is what the tooltip and the accessible name
 * are for. This pins both, because losing either turns the tile back into a
 * thing the page shows and never explains.
 */

test('a named tile carries the full name, for hover and for a screen reader', () => {
  const html = renderToStaticMarkup(<Avatar name="Demo Student" />);
  assert.match(html, /title="Demo Student"/);
  assert.match(html, /aria-label="Demo Student"/);
  assert.match(html, /role="img"/);
  assert.doesNotMatch(html, /aria-hidden/);
  assert.match(html, />DS</);
});

test('one word gives one letter, two give two', () => {
  assert.match(renderToStaticMarkup(<Avatar name="tharun" />), />T</);
  assert.match(renderToStaticMarkup(<Avatar name="Demo Student" />), />DS</);
  // A middle name must not become a third letter.
  assert.match(renderToStaticMarkup(<Avatar name="A B C" />), />AC</);
});

test('a decorative tile stays silent, because the name is already beside it', () => {
  const html = renderToStaticMarkup(<Avatar name="Demo Student" decorative />);
  assert.match(html, /aria-hidden="true"/);
  assert.doesNotMatch(html, /aria-label/);
  assert.doesNotMatch(html, /title=/);
});

test('a photo replaces the letters and is never announced twice', () => {
  const html = renderToStaticMarkup(
    <Avatar name="Demo Student" src="https://example.test/a.jpg" />,
  );
  // The tile already carries the name, so the img itself stays empty.
  assert.match(html, /alt=""/);
  assert.match(html, /aria-label="Demo Student"/);
});
