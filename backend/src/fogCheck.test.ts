import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readingFor } from './fogCheck.js';

/**
 * The reading is the judgement the whole product rests on, so it is the one
 * piece of logic worth pinning down. These are the boundaries, because a
 * boundary is where a rule like this goes wrong: a trip at exactly 200 m
 * must not be graded the same as one at 199 m.
 */

test('dense fog is severe', () => {
  assert.equal(readingFor(150, 12).level, 'severe');
  assert.equal(readingFor(150, 12).kind, 'fog');
  assert.equal(readingFor(199, 12).level, 'severe');
});

test('200 m is not severe, it is the top of the warning band', () => {
  const r = readingFor(200, 12);
  assert.equal(r.level, 'warning');
  assert.equal(r.kind, 'fog');
});

test('patchy fog is a warning, and says the distance', () => {
  const r = readingFor(800, 12);
  assert.equal(r.level, 'warning');
  assert.match(r.message, /800 m/);
});

test('1000 m is clear, not patchy', () => {
  assert.equal(readingFor(1000, 12).level, 'info');
  assert.equal(readingFor(1000, 12).kind, 'clear');
});

test('cold alone is a warning, even in clear air', () => {
  const r = readingFor(5000, 3);
  assert.equal(r.level, 'warning');
  assert.equal(r.kind, 'cold');
  assert.match(r.message, /warm/);
});

test('5 degrees is cold, 6 is not', () => {
  assert.equal(readingFor(5000, 5).level, 'warning');
  assert.equal(readingFor(5000, 6).level, 'info');
});

test('fog outranks cold, because fog is what strands you', () => {
  const r = readingFor(150, -2);
  assert.equal(r.kind, 'fog');
  assert.equal(r.level, 'severe');
});

test('a missing reading is never invented', () => {
  // Open-Meteo can return nulls. Silence must read as clear, not as danger,
  // and never as a number nobody measured.
  const r = readingFor(null, null);
  assert.equal(r.level, 'info');
  assert.equal(r.kind, 'clear');
  assert.doesNotMatch(r.message, /\d/);
});

test('one missing value does not hide the other', () => {
  assert.equal(readingFor(null, 2).kind, 'cold');
  assert.equal(readingFor(150, null).kind, 'fog');
});

test('freezing is still only a warning, because cold is survivable', () => {
  // Deliberate: you can dress for cold. You cannot see through fog.
  assert.equal(readingFor(5000, -10).level, 'warning');
});
