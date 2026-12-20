import { test } from 'vitest';
import assert from 'node:assert/strict';
import { localPath } from './localPath.js';

/**
 * Sign in sends you on to `?next=`, which anybody can write. Every case here
 * is a way of making a browser read a path as another origin, so each one is
 * a phishing link that would otherwise wear Haven's own domain.
 */

test('an ordinary path is kept', () => {
  assert.equal(localPath('/search?from=delhi&to=lucknow'), '/search?from=delhi&to=lucknow');
  assert.equal(localPath('/trips/abc123'), '/trips/abc123');
});

test('nothing at all falls back', () => {
  assert.equal(localPath(null), '/trips');
  assert.equal(localPath(undefined), '/trips');
  assert.equal(localPath(''), '/trips');
});

test('another origin is refused', () => {
  for (const bad of [
    'https://evil.example',
    '//evil.example',
    '///evil.example',
    'http:/evil.example',
  ]) {
    assert.equal(localPath(bad), '/trips', bad);
  }
});

test('a backslash does not get round it', () => {
  // Browsers fold a backslash to a slash before deciding the origin, which
  // is how the published bypass worked.
  for (const bad of ['\\\\evil.example', '/\\evil.example', '\\/evil.example']) {
    assert.equal(localPath(bad), '/trips', JSON.stringify(bad));
  }
});

test('a scheme hidden in the first segment is refused', () => {
  assert.equal(localPath('/javascript:alert(1)'), '/trips');
  assert.equal(localPath('/data:text/html,hi'), '/trips');
});

test('a control character or tab is refused', () => {
  assert.equal(localPath('/\tevil'), '/trips');
  assert.equal(localPath('/\u0000evil'), '/trips');
});

test('a colon later in the path is fine', () => {
  // Only the first segment can carry a scheme.
  assert.equal(localPath('/trips/a:b'), '/trips/a:b');
});
