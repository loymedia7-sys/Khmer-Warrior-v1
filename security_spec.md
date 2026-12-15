# Khmer Warrior — Firestore Security Specification

## 1. Data Invariants
1. **PII Isolation (`users/{userId}`)**: User email and account metadata are readable only by the owning user (`request.auth.uid == userId`) or a verified Admin. Blanket `list` is restricted strictly to Admins.
2. **No Self-Assigned Roles**: On `users/{userId}` creation, non-admins MUST set `role == 'player'` and `suspended == false`. Non-admins can never modify `role` or `suspended` on update.
3. **Owner-Scoped Progress (`player_profiles/{userId}`)**: Players can read and update only their own progress document with strict schema bounds (`coins <= 10000000`, `unlockedWeapons.size() <= 6`, `completedMissions.size() <= 5`), immutable `uid` and `createdAt`, and server-enforced `request.time` timestamps.
4. **Public Leaderboard Integrity (`leaderboard/{entryId}`)**: Public list queries strictly require `resource.data.isPublic == true`. Authenticated verified users can create entries only for their own `uid` with `flagged == false` and bounded score/mission fields; only Admins can update/flag or delete leaderboard records.
5. **Admin-Only Configuration & Announcements (`game_config/{configId}`, `announcements/{announcementId}`, `admins/{adminUid}`)**: Global game settings and announcements can only be created, modified, or deleted by verified Admins (`request.auth.token.email_verified == true` and either bootstrapped admin email `loymedia7@gmail.com` or existence of `/admins/$(request.auth.uid)`).

## 2. The "Dirty Dozen" Adversarial Payloads (All Must Fail with PERMISSION_DENIED)
1. **Self-Admin Escalation on Create**: Creating `/users/{uid}` with `{ role: "admin", suspended: false, ... }`.
2. **Role Mutation on Update**: Updating `/users/{uid}` changing `role` from `"player"` to `"admin"`.
3. **Ghost / Shadow Field Injection**: Updating `/player_profiles/{uid}` with an extra key `{ isVip: true }`.
4. **PII Cross-User Read**: Authenticated user A reading `/users/{userB}`.
5. **Unverified Admin Email Spoof**: Request with `email: "loymedia7@gmail.com"` and `email_verified: false` writing `/game_config/global`.
6. **ID Poisoning**: Creating a document at `/leaderboard/${"a".repeat(200)}` (exceeds 128 chars or invalid regex).
7. **Timestamp Forgery**: Creating `/leaderboard/{id}` with a client-supplied past timestamp instead of `request.time`.
8. **Leaderboard Impersonation**: User A creating `/leaderboard/{id}` with `uid: "userB"`.
9. **Leaderboard Tampering**: Non-admin updating an existing `/leaderboard/{id}` score to `99999999`.
10. **Unbounded Array / Value Poisoning**: Updating `/player_profiles/{uid}` with `unlockedWeapons` of size 20 or `displayName` of 500 chars.
11. **Non-Admin Announcement Creation**: Regular player creating `/announcements/{id}`.
12. **Immutable Field Overwrite**: Updating `/player_profiles/{uid}` attempting to modify `createdAt` or `uid`.
