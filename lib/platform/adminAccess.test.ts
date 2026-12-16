import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AUTHORIZED_ADMIN_EMAIL,
  evaluateAdminAccess,
  isAuthorizedAdminEmail,
} from './adminAccess';

test('grants admin access exclusively to verified loymedia7@gmail.com', () => {
  assert.equal(AUTHORIZED_ADMIN_EMAIL, 'loymedia7@gmail.com');
  assert.equal(isAuthorizedAdminEmail('loymedia7@gmail.com', true), true);
  assert.equal(isAuthorizedAdminEmail('LOYMEDIA7@GMAIL.COM', true), true);
  assert.equal(isAuthorizedAdminEmail('  loymedia7@gmail.com  ', true), true);

  const access = evaluateAdminAccess({ email: 'loymedia7@gmail.com', emailVerified: true });
  assert.deepEqual(access, {
    isAdmin: true,
    isSuperAdmin: true,
    role: 'super_admin',
  });
});

test('blocks unverified loymedia7@gmail.com to prevent email spoofing', () => {
  assert.equal(isAuthorizedAdminEmail('loymedia7@gmail.com', false), false);
  assert.equal(isAuthorizedAdminEmail('loymedia7@gmail.com', undefined), false);
  assert.deepEqual(
    evaluateAdminAccess({ email: 'loymedia7@gmail.com', emailVerified: false }),
    { isAdmin: false, isSuperAdmin: false, role: 'player' }
  );
});

test('denies admin access to all other player emails even when emailVerified is true', () => {
  const nonAdminEmails = [
    'player@gmail.com',
    'other@example.com',
    'admin@khmerwarrior.com',
    'loymedia7@gmail.com.evil.com',
    'fake.loymedia7@gmail.com',
    'loymedia7+alias@gmail.com',
    '',
    null,
    undefined,
  ];

  for (const email of nonAdminEmails) {
    assert.equal(
      isAuthorizedAdminEmail(email, true),
      false,
      `Expected ${String(email)} to have no admin access`
    );
    assert.deepEqual(evaluateAdminAccess({ email, emailVerified: true }), {
      isAdmin: false,
      isSuperAdmin: false,
      role: 'player',
    });
  }

  assert.deepEqual(evaluateAdminAccess(null), {
    isAdmin: false,
    isSuperAdmin: false,
    role: 'player',
  });
});
