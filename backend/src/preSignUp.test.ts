import { test } from 'vitest';
import assert from 'node:assert/strict';
import { isCollegeEmail } from './preSignUp.js';

/**
 * The gate on who can hold an account. This rule is deliberately narrow and
 * is known to turn away real colleges whose domain is not academic, which is
 * written up in the handover. These tests record what it does today so that
 * widening it later is a deliberate act with a failing test behind it, not a
 * quiet drift.
 */

test('academic domains are let in', () => {
  for (const address of [
    'a@iiitd.ac.in',
    'a@iitp.ac.in',
    'a@pes.edu',
    'a@srmist.edu.in',
    'a@ernet.ernet.in',
    'A.Student@IIITD.AC.IN',
  ]) {
    assert.equal(isCollegeEmail(address), true, address);
  }
});

test('public mailboxes are refused', () => {
  for (const address of [
    'a@gmail.com',
    'a@yahoo.co.in',
    'a@outlook.com',
    'a@icloud.com',
    'a@protonmail.com',
  ]) {
    assert.equal(isCollegeEmail(address), false, address);
  }
});

test('a plain company domain is refused', () => {
  assert.equal(isCollegeEmail('a@example.com'), false);
  assert.equal(isCollegeEmail('a@somestartup.io'), false);
});

test('rubbish is refused rather than throwing', () => {
  for (const address of ['', 'a', 'a@', '@b.ac.in', 'a@b@c.ac.in', 'a@nodot']) {
    assert.equal(isCollegeEmail(address), false, JSON.stringify(address));
  }
});

test('KNOWN GAP: a real college on a non academic domain is turned away', () => {
  // Nagarjuna College of Engineering and Technology uses ncet.com, and plenty
  // of private colleges sit on a plain .com or .in. The rule refuses them
  // today. This test asserts the current behaviour on purpose: when the
  // allowlist lands, this is the test that must change, and changing it is
  // the moment to check nothing else loosened with it.
  assert.equal(isCollegeEmail('student@ncet.com'), false);
  assert.equal(isCollegeEmail('student@nmamit.in'), false);
});
