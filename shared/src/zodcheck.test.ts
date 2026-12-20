import { test } from 'vitest';
import assert from 'node:assert/strict';
import { createTripSchema, profileSchema } from './schemas.js';

/**
 * Pins the error shape the forms read. Both screens map zod issues onto
 * fields by `issue.path[0]` and print `issue.message` under the control, so
 * an upgrade that changed either would blank every validation message
 * without failing a type check.
 */
test('a bad trip reports per field messages the forms can place', () => {
  const r = createTripSchema.safeParse({
    fromCity: 'delhi',
    toCity: 'delhi',
    date: 'nope',
    departStart: '99:99',
    departEnd: '',
    mode: 'rocket',
    seatsTotal: 99,
  });
  assert.equal(r.success, false);
  if (r.success) return;
  assert.ok(r.error.issues.length > 0, 'there must be issues');
  for (const issue of r.error.issues) {
    assert.ok(typeof issue.message === 'string' && issue.message.length > 0, 'every issue needs a message');
    assert.ok(issue.path.length > 0, 'every issue needs a field to attach to');
  }
});

test('a good profile still parses', () => {
  const r = profileSchema.safeParse({
    name: 'A Student',
    college: 'IIIT Delhi',
    homeCity: 'lucknow',
    gender: 'woman',
    emailAlerts: true,
  });
  assert.equal(r.success, true);
});
