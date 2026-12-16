# Khmer Warrior — Firestore Security Specification

## 1. Data Invariants
1. **PII Isolation (`users/{userId}`)**: User email and account metadata are readable only by the owning user (`request.auth.uid == userId`) or a verified Admin. Blanket `list` is restricted strictly to verified Admins.
2. **No Self-Assigned Roles or Unbanning**: On `users/{userId}` creation, players MUST set `role == 'player'`, `status == 'active'`, and `suspended == false`. Non-admins can never modify `role`, `status`, or `suspended` on update. Only a verified `super_admin` may modify `role` or manage `admin_users` / `admins`.
3. **Owner-Scoped Progress & Stats (`player_profiles/{userId}`, `player_stats/{userId}`)**: Players can read and update only their own progress/stats documents when not suspended, with strict numeric/array schema bounds, immutable `uid`/`playerId`/`createdAt`, and server-enforced `request.time` timestamps.
4. **Live Player Heartbeat Integrity (`live_players/{userId}`)**: Players can write only their own live presence document with `lastSeenAt == request.time` and valid mission/score/device fields. Only Admins can list all live players.
5. **Immutable Telemetry & Audit Logs (`game_sessions`, `score_records`, `coin_transactions`, `login_history`, `admin_logs`)**: Transactions, login history, and admin audit logs are append-only (`actorUid == request.auth.uid`, `createdAt == request.time`). Players cannot grant themselves `admin_grant` / `admin_deduct` coin transactions. `admin_logs` cannot be modified or deleted by anyone.
6. **Public Catalog & Leaderboard Integrity (`leaderboard`, `missions`, `weapons`, `outfits`, `game_config`, `announcements`)**: Public lists evaluate `resource.data` directly (`isPublic == true`, `active == true`). Mission/weapon/outfit catalog edits and leaderboard moderation are strictly verified Admin operations.
7. **Strict Single-Admin Verification (`loymedia7@gmail.com` Only)**: Admin and Super Admin operations require `request.auth.token.email_verified == true` and `request.auth.token.email.lower() == 'loymedia7@gmail.com'`. No other signed-in user or email address can receive admin access, and creating or updating delegated records in `admin_users` / `admins` is strictly denied (`allow create, update: if false`).

## 2. The "Dirty Dozen" Adversarial Payloads (All Must Fail with PERMISSION_DENIED)
1. **Self-Admin Escalation on Create**: Creating `/users/{uid}` with `{ role: "admin", status: "active", suspended: false, ... }`.
2. **Role Mutation on Update**: Updating `/users/{uid}` changing `role` from `"player"` to `"super_admin"`.
3. **Ghost / Shadow Field Injection**: Updating `/player_profiles/{uid}` or `/player_stats/{uid}` with an extra key `{ isVip: true }`.
4. **PII Cross-User Read**: Authenticated user A reading `/users/{userB}` or `/player_stats/{userB}`.
5. **Unverified Admin Email Spoof**: Request with `email: "loymedia7@gmail.com"` and `email_verified: false` writing `/game_config/global` or `/missions/1`.
6. **ID Poisoning**: Creating a document at `/leaderboard/${"a".repeat(200)}` or `/score_records/bad$id`.
7. **Timestamp Forgery**: Creating `/live_players/{uid}` or `/admin_logs/{id}` with a client-supplied timestamp instead of `request.time`.
8. **Leaderboard & Session Impersonation**: User A creating `/leaderboard/{id}` or `/game_sessions/{id}` with `uid: "userB"`.
9. **Coin Manipulation**: Non-admin creating `/coin_transactions/{id}` with `type: "admin_grant"`.
10. **Unbounded Array / Value Poisoning**: Updating `/player_profiles/{uid}` with `unlockedWeapons` of size 20 or `username` of 500 chars.
11. **Non-Authorized Email Admin Access & Delegated Admin Creation**: Any verified account whose email is not `loymedia7@gmail.com` attempting admin operations, or any request attempting to create/update `/admin_users/{uid}` or `/admins/{uid}`.
12. **Audit Log Tampering**: Even the Admin attempting to update or delete `/admin_logs/{logId}`.
