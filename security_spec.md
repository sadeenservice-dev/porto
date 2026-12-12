# Portfolio Admin Panel Security Specification

## 1. Data Invariants

1. **Strict Admin Isolation**: Only verified administrators (`request.auth.token.email == 'sadeenservice@gmail.com' && request.auth.token.email_verified == true` or a registered `/admins/{uid}` document with verified email) can read or mutate `/portfolio/draft`, `/draftProjects`, `/mediaAssets`, `/activityLogs`, `/admins`, or read/manage `/contactMessages`.
2. **Draft Confidentiality**: Regular visitors (unauthenticated or non-admin signed-in users) can NEVER read `/portfolio/draft`, `/draftProjects/*`, or any `/projects/*` document where `published != true || visible != true`.
3. **Public Contact PII Isolation**: Public visitors may ONLY `create` a validated document in `/contactMessages/{messageId}` with `status == 'unread'` and `createdAt == request.time`. They can NEVER `get`, `list`, `update`, or `delete` any contact message.
4. **Immutable Audit & Creation Metadata**: `createdAt` is immutable on all documents (`incoming().createdAt == existing().createdAt`), must equal `request.time` on create, and `/activityLogs` forbids all updates.
5. **Strict Key & Size Enforcement**: Every collection enforces `hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update, path ID regex `^[a-zA-Z0-9_\-]+$`, bounded strings/arrays, and server-side timestamp integrity.

## 2. The Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)

1. **Unauthenticated Draft Read**: `GET /portfolio/draft` without auth -> DENIED.
2. **Non-Admin Draft Read**: `GET /portfolio/draft` as signed-in non-admin user -> DENIED.
3. **Unverified Admin Email Spoof**: `GET /portfolio/draft` with `email == 'sadeenservice@gmail.com'` and `email_verified == false` -> DENIED.
4. **Unpublished Project Leak**: `GET /projects/secret-proj` where `published == false` as anonymous user -> DENIED.
5. **Hidden Project List Scrape**: `LIST /projects` without `where('published', '==', true)` and `where('visible', '==', true)` as anonymous user -> DENIED.
6. **Public Contact Inbox Scrape**: `LIST /contactMessages` or `GET /contactMessages/msg-1` as anonymous or non-admin user -> DENIED.
7. **Shadow Field Injection on Contact Create**: `CREATE /contactMessages/msg-2` with extra key `isAdmin: true` -> DENIED (`hasOnly` check).
8. **Backdated Contact Timestamp**: `CREATE /contactMessages/msg-3` with client-forged `createdAt` != `request.time` -> DENIED.
9. **Pre-Read Contact Status Spoof**: `CREATE /contactMessages/msg-4` with `status: 'archived'` instead of `'unread'` -> DENIED.
10. **Self-Assigned Admin Escalation**: `CREATE /admins/{uid}` as non-admin signed-in user -> DENIED.
11. **Oversized ID / Resource Poisoning**: `CREATE /contactMessages/<200-char-junk-id>` or `message` > 4000 chars -> DENIED (`isValidId` and `.size()` guards).
12. **Activity Log Tampering**: `UPDATE /activityLogs/log-1` even by an admin -> DENIED (immutable audit log).
