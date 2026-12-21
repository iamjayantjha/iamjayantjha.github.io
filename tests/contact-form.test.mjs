import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { validate, isClarityId, isSuccess } = require('../js/form-logic.js');

test('validate: empty fields fail with all three errors', () => {
  const res = validate({ name: '', email: '', message: '' });
  assert.equal(res.ok, false);
  assert.equal(res.errors.name, 'Please enter your name.');
  assert.equal(res.errors.email, 'Please enter a valid email address.');
  assert.equal(res.errors.message, 'Please write at least 10 characters.');
});

test('validate: whitespace-only input fails', () => {
  const res = validate({ name: '   ', email: '   ', message: '          ' });
  assert.equal(res.ok, false);
  assert.ok(res.errors.name);
  assert.ok(res.errors.email);
  assert.ok(res.errors.message);
});

test('validate: 1-char name fails, 2-char name passes', () => {
  const bad = validate({ name: 'A', email: 'a@example.com', message: 'Hello there, testing.' });
  assert.equal(bad.ok, false);
  assert.equal(bad.errors.name, 'Please enter your name.');

  const good = validate({ name: 'Al', email: 'a@example.com', message: 'Hello there, testing.' });
  assert.equal(good.ok, true);
  assert.equal(good.errors.name, undefined);
});

test('validate: bad emails fail (no @, no dot, spaces)', () => {
  for (const email of ['plainaddress', 'user@localhost', 'user name@example.com', 'a@b.c']) {
    const res = validate({ name: 'Jayant', email, message: 'Ten chars!' });
    assert.equal(res.ok, false, `expected invalid email: ${email}`);
    assert.equal(res.errors.email, 'Please enter a valid email address.');
  }
});

test('validate: 9 vs 10 char message', () => {
  const shortRes = validate({ name: 'Jayant', email: 'a@example.com', message: '123456789' });
  assert.equal(shortRes.ok, false);
  assert.equal(shortRes.errors.message, 'Please write at least 10 characters.');

  const okRes = validate({ name: 'Jayant', email: 'a@example.com', message: '1234567890' });
  assert.equal(okRes.ok, true);
  assert.equal(okRes.errors.message, undefined);
});

test('validate: 2000 vs 2001 char message', () => {
  const okRes = validate({ name: 'Jayant', email: 'a@example.com', message: 'x'.repeat(2000) });
  assert.equal(okRes.ok, true);

  const longRes = validate({ name: 'Jayant', email: 'a@example.com', message: 'x'.repeat(2001) });
  assert.equal(longRes.ok, false);
  assert.ok(longRes.errors.message);
});

test('validate: valid input passes with trimming', () => {
  const res = validate({
    name: '  Jayant Jha  ',
    email: '  jayant@example.com  ',
    message: '  Interested in building a product from zero to one.  '
  });
  assert.equal(res.ok, true);
  assert.deepEqual(res.errors, {});
});

test('isClarityId: empty, too short, symbols, valid', () => {
  assert.equal(isClarityId(''), false);
  assert.equal(isClarityId('abc12'), false);
  assert.equal(isClarityId('abc_1234'), false);
  assert.equal(isClarityId('abc-1234'), false);
  assert.equal(isClarityId('a'.repeat(21)), false);
  assert.equal(isClarityId('abc123'), true);
  assert.equal(isClarityId('abCD1234ef56'), true);
});

test('isSuccess: HTTP status and body.success combinations', () => {
  assert.equal(isSuccess(200, { success: 'true' }), true);
  assert.equal(isSuccess(200, { success: true }), true);
  assert.equal(isSuccess(200, { success: 'false' }), false);
  assert.equal(isSuccess(500, { success: 'true' }), false);
  assert.equal(isSuccess(200, null), false);
});
