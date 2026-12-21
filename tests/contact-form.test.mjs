import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const require = createRequire(import.meta.url);
const { validate, isClarityId, isSuccess, classifyLink } = require('../js/form-logic.js');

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
  assert.equal(isSuccess(204, undefined), false);
  assert.equal(isSuccess(204, null), false);
  assert.equal(isSuccess(429, { success: true }), false);
  assert.equal(isSuccess(200, { success: 1 }), false);
  assert.equal(isSuccess(200, []), false);
  assert.equal(isSuccess(200, [{ success: true }]), false);
});

test('validate: name 80 vs 81 chars', () => {
  const ok = validate({ name: 'a'.repeat(80), email: 'a@example.com', message: 'Hello there, testing.' });
  assert.equal(ok.ok, true);
  assert.equal(ok.errors.name, undefined);

  const long = validate({ name: 'a'.repeat(81), email: 'a@example.com', message: 'Hello there, testing.' });
  assert.equal(long.ok, false);
  assert.equal(long.errors.name, 'Please enter your name.');
});

test('validate: email of 121 chars fails', () => {
  const email120 = 'a'.repeat(108) + '@example.com';
  const email121 = 'a'.repeat(109) + '@example.com';
  assert.equal(email120.length, 120);
  assert.equal(email121.length, 121);

  assert.equal(validate({ name: 'Jayant', email: email120, message: 'Hello there, testing.' }).ok, true);
  const bad = validate({ name: 'Jayant', email: email121, message: 'Hello there, testing.' });
  assert.equal(bad.ok, false);
  assert.equal(bad.errors.email, 'Please enter a valid email address.');
});

test('validate: unicode names pass', () => {
  for (const name of ['Zoë', 'राज']) {
    const res = validate({ name, email: 'a@example.com', message: 'Hello there, testing.' });
    assert.equal(res.ok, true, `expected valid unicode name: ${name}`);
  }
});

test('validate: null and undefined input fail cleanly', () => {
  for (const input of [null, undefined]) {
    const res = validate(input);
    assert.equal(res.ok, false);
    assert.equal(res.errors.name, 'Please enter your name.');
    assert.equal(res.errors.email, 'Please enter a valid email address.');
    assert.equal(res.errors.message, 'Please write at least 10 characters.');
  }
});

test('isClarityId: rejects leading/trailing whitespace and trailing newline', () => {
  assert.equal(isClarityId(' abc123'), false);
  assert.equal(isClarityId('abc123 '), false);
  assert.equal(isClarityId('abc123\n'), false);
});

test('classifyLink: classifies each branch in priority order', () => {
  assert.equal(
    classifyLink({
      href: 'https://github.com/iamjayantjha/repo',
      hostname: 'github.com',
      pathname: '/iamjayantjha/repo',
      protocol: 'https:',
      inPanel: true,
      targetBlank: true
    }),
    'click_case_link'
  );
  assert.equal(
    classifyLink({
      href: './Jayant_Anand_Jha_Resume.pdf',
      hostname: 'iamjayantjha.github.io',
      pathname: '/Jayant_Anand_Jha_Resume.pdf',
      protocol: 'https:',
      inPanel: false,
      targetBlank: true
    }),
    'click_resume'
  );
  assert.equal(
    classifyLink({
      href: 'https://www.linkedin.com/in/iamjayantjha/',
      hostname: 'www.linkedin.com',
      pathname: '/in/iamjayantjha/',
      protocol: 'https:',
      inPanel: false,
      targetBlank: true
    }),
    'click_linkedin'
  );
  assert.equal(
    classifyLink({
      href: 'https://linkedin.com/in/iamjayantjha/',
      hostname: 'LINKEDIN.COM',
      pathname: '/in/iamjayantjha/',
      protocol: 'https:',
      inPanel: false,
      targetBlank: true
    }),
    'click_linkedin'
  );
  assert.equal(
    classifyLink({
      href: 'https://github.com/iamjayantjha',
      hostname: 'github.com',
      pathname: '/iamjayantjha',
      protocol: 'https:',
      inPanel: false,
      targetBlank: true
    }),
    'click_github'
  );
  assert.equal(
    classifyLink({
      href: 'mailto:jayantanandjha4186@gmail.com',
      hostname: '',
      pathname: 'jayantanandjha4186@gmail.com',
      protocol: 'mailto:',
      inPanel: false,
      targetBlank: false
    }),
    'click_email'
  );
  assert.equal(
    classifyLink({
      href: 'https://notgithub.com/repo',
      hostname: 'notgithub.com',
      pathname: '/repo',
      protocol: 'https:',
      inPanel: false,
      targetBlank: true
    }),
    ''
  );
  assert.equal(
    classifyLink({
      href: 'https://evil.com/?x=linkedin.com',
      hostname: 'evil.com',
      pathname: '/',
      protocol: 'https:',
      inPanel: false,
      targetBlank: true
    }),
    ''
  );
  assert.equal(
    classifyLink({
      href: 'https://www.github.com/iamjayantjha',
      hostname: 'www.github.com',
      pathname: '/iamjayantjha',
      protocol: 'https:',
      inPanel: false,
      targetBlank: true
    }),
    'click_github'
  );
  assert.equal(
    classifyLink({
      href: 'https://GitHub.com./iamjayantjha',
      hostname: 'GitHub.com.',
      pathname: '/iamjayantjha',
      protocol: 'https:',
      inPanel: false,
      targetBlank: true
    }),
    'click_github'
  );
  assert.equal(
    classifyLink({
      href: 'https://gist.github.com/iamjayantjha/123',
      hostname: 'gist.github.com',
      pathname: '/iamjayantjha/123',
      protocol: 'https:',
      inPanel: false,
      targetBlank: true
    }),
    ''
  );
  assert.equal(
    classifyLink({
      href: 'https://in.linkedin.com/in/iamjayantjha/',
      hostname: 'in.linkedin.com',
      pathname: '/in/iamjayantjha/',
      protocol: 'https:',
      inPanel: false,
      targetBlank: true
    }),
    'click_linkedin'
  );
  assert.equal(
    classifyLink({
      href: 'mailto:jayant@example.com/resume.pdf',
      hostname: '',
      pathname: 'jayant@example.com/resume.pdf',
      protocol: 'mailto:',
      inPanel: false,
      targetBlank: false
    }),
    'click_email'
  );
  assert.equal(
    classifyLink({
      href: './Jayant_Anand_Jha_Resume.pdf',
      hostname: '',
      pathname: '',
      protocol: '',
      inPanel: false,
      targetBlank: false
    }),
    'click_resume'
  );
  assert.equal(
    classifyLink({
      href: 'https://github.com/iamjayantjha/repo',
      hostname: 'github.com',
      pathname: '/iamjayantjha/repo',
      protocol: 'https:',
      inPanel: true,
      targetBlank: false
    }),
    'click_github'
  );
});

test('global tracker name does not collide with #track element', () => {
  const mainJs = readFileSync(resolve(rootDir, 'js/main.js'), 'utf8');
  const analyticsJs = readFileSync(resolve(rootDir, 'js/analytics.js'), 'utf8');
  const indexHtml = readFileSync(resolve(rootDir, 'index.html'), 'utf8');

  for (const [name, src] of [['js/main.js', mainJs], ['js/analytics.js', analyticsJs]]) {
    assert.equal(src.includes('window.track('), false, `${name} must not contain window.track(`);
    assert.equal(src.includes('window.track ='), false, `${name} must not contain window.track =`);
    assert.equal(src.includes('window.track)'), false, `${name} must not contain window.track)`);
  }
  assert.equal(indexHtml.includes('id="portfolioTrack"'), false, 'index.html must not have id="portfolioTrack"');
});
