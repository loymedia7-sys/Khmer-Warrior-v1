import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rulesContent = fs.readFileSync('firestore.rules', 'utf8');

test('Dirty Dozen security gates exist in production firestore.rules', () => {
  // 1. Default-deny safety net
  assert.match(rulesContent, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);

  // 2. PII isolation on users (no blanket isSignedIn read/list)
  assert.match(rulesContent, /match \/users\/\{userId\}[\s\S]*allow get: if isValidId\(userId\) && \(isOwner\(userId\) \|\| isAdmin\(\)\);/);
  assert.match(rulesContent, /match \/users\/\{userId\}[\s\S]*allow list: if isAdmin\(\);/);

  // 3. No self-assigned admin role on create
  assert.match(rulesContent, /incoming\(\)\.role == 'player'/);
  assert.match(rulesContent, /incoming\(\)\.suspended == false/);

  // 4. Verified email required for admin email bootstrap (blocks Email Spoofing)
  assert.match(rulesContent, /request\.auth\.token\.email_verified == true/);

  // 5. Validation blueprint called on every create & update
  assert.match(rulesContent, /isValidUserAccount\(incoming\(\), userId\)/);
  assert.match(rulesContent, /isValidPlayerProfile\(incoming\(\), userId\)/);
  assert.match(rulesContent, /isValidLeaderboardEntry\(incoming\(\)\)/);
  assert.match(rulesContent, /isValidGameConfig\(incoming\(\)\)/);
  assert.match(rulesContent, /isValidAnnouncement\(incoming\(\)\)/);

  // 6. Strict path ID hardening & server timestamp enforcement
  assert.match(rulesContent, /function isValidId\(id\)/);
  assert.match(rulesContent, /incoming\(\)\.createdAt == request\.time/);
  assert.match(rulesContent, /incoming\(\)\.updatedAt == request\.time/);

  // 7. Secure list queries on public collections (no blanket allow list: if isSignedIn())
  assert.match(rulesContent, /allow list: if resource\.data\.isPublic == true \|\| isAdmin\(\);/);
  assert.match(rulesContent, /allow list: if resource\.data\.active == true \|\| isAdmin\(\);/);

  // 8. Action-based affectedKeys().hasOnly() on updates
  assert.match(rulesContent, /incoming\(\)\.diff\(existing\(\)\)\.affectedKeys\(\)\.hasOnly/);
});
