import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rulesContent = fs.readFileSync('firestore.rules', 'utf8');

test('Dirty Dozen security gates exist in production firestore.rules', () => {
  // 1. Default-deny safety net
  assert.match(rulesContent, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);

  // 2. PII isolation on users & stats (no blanket isSignedIn read/list)
  assert.match(rulesContent, /match \/users\/\{userId\}[\s\S]*allow get: if isValidId\(userId\) && \(isOwner\(userId\) \|\| isAdmin\(\)\);/);
  assert.match(rulesContent, /match \/users\/\{userId\}[\s\S]*allow list: if isAdmin\(\);/);
  assert.match(rulesContent, /match \/player_stats\/\{userId\}[\s\S]*allow get: if isValidId\(userId\) && \(isOwner\(userId\) \|\| isAdmin\(\)\);/);
  assert.match(rulesContent, /match \/player_stats\/\{userId\}[\s\S]*allow list: if isAdmin\(\);/);

  // 3. No self-assigned admin role or self-unban on create
  assert.match(rulesContent, /incoming\(\)\.role == 'player'/);
  assert.match(rulesContent, /incoming\(\)\.status == 'active'/);
  assert.match(rulesContent, /incoming\(\)\.suspended == false/);

  // 4. Verified email required & exclusive single-admin lock (loymedia7@gmail.com only)
  assert.match(rulesContent, /function isBootstrappedSuperAdmin\(\)[\s\S]*isVerified\(\)[\s\S]*request\.auth\.token\.email\.lower\(\) == 'loymedia7@gmail\.com'/);
  assert.match(rulesContent, /function isAdmin\(\)\s*\{\s*return isBootstrappedSuperAdmin\(\);\s*\}/);
  assert.match(rulesContent, /function isSuperAdmin\(\)\s*\{\s*return isBootstrappedSuperAdmin\(\);\s*\}/);
  assert.match(rulesContent, /request\.auth\.token\.email_verified == true/);

  // 5. Validation blueprints called on every core collection
  assert.match(rulesContent, /isValidUserAccount\(incoming\(\), userId\)/);
  assert.match(rulesContent, /isValidPlayerProfile\(incoming\(\), userId\)/);
  assert.match(rulesContent, /isValidPlayerStats\(incoming\(\), userId\)/);
  assert.match(rulesContent, /isValidLivePlayer\(incoming\(\), userId\)/);
  assert.match(rulesContent, /isValidGameSession\(incoming\(\)\)/);
  assert.match(rulesContent, /isValidMissionProgress\(incoming\(\)\)/);
  assert.match(rulesContent, /isValidScoreRecord\(incoming\(\)\)/);
  assert.match(rulesContent, /isValidCoinTransaction\(incoming\(\)\)/);
  assert.match(rulesContent, /isValidLeaderboardEntry\(incoming\(\)\)/);
  assert.match(rulesContent, /isValidMissionConfig\(incoming\(\)\)/);
  assert.match(rulesContent, /isValidWeaponConfig\(incoming\(\)\)/);
  assert.match(rulesContent, /isValidOutfitConfig\(incoming\(\)\)/);
  assert.match(rulesContent, /isValidGameConfig\(incoming\(\)\)/);
  assert.match(rulesContent, /isValidAnnouncement\(incoming\(\)\)/);
  assert.match(rulesContent, /isValidAdminLog\(incoming\(\)\)/);

  // 6. Strict path ID hardening & server timestamp enforcement
  assert.match(rulesContent, /function isValidId\(id\)/);
  assert.match(rulesContent, /incoming\(\)\.createdAt == request\.time/);
  assert.match(rulesContent, /incoming\(\)\.updatedAt == request\.time/);
  assert.match(rulesContent, /incoming\(\)\.lastSeenAt == request\.time/);

  // 7. Secure list queries on public collections (no blanket allow list: if isSignedIn())
  assert.match(rulesContent, /allow list: if resource\.data\.isPublic == true \|\| isAdmin\(\);/);
  assert.match(rulesContent, /allow list: if resource\.data\.active == true \|\| isAdmin\(\);/);

  // 8. Coin manipulation prevention, locked delegated admin collections & immutable audit logs
  assert.match(rulesContent, /incoming\(\)\.type in \['mission_reward', 'pickup', 'armory_purchase', 'initial_bonus', 'progress_reset'\]/);
  assert.match(rulesContent, /match \/admin_users\/\{adminUid\}[\s\S]*allow create, update: if false;/);
  assert.match(rulesContent, /match \/admins\/\{adminUid\}[\s\S]*allow create, update: if false;/);
  assert.match(rulesContent, /match \/admin_logs\/\{logId\}[\s\S]*allow update, delete: if false;/);

  // 9. Action-based affectedKeys().hasOnly() on updates
  assert.match(rulesContent, /incoming\(\)\.diff\(existing\(\)\)\.affectedKeys\(\)\.hasOnly/);
});
