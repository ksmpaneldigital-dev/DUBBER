# Security Specification & Payload-First TDD

## 1. Data Invariants
1. A user profile at `/users/{userId}` can only be read or written by the authenticated user whose `request.auth.uid == userId` and `request.auth.token.email_verified == true`.
2. Subcollections `/users/{userId}/preferences/{prefId}` and `/users/{userId}/savedProjects/{projectId}` cannot exist or be modified unless the parent `/users/{userId}` document exists (`Master Gate`), `ownerId == request.auth.uid == userId`, and `email_verified == true`.
3. `createdAt` and `ownerId`/`uid` are immutable after creation, and `createdAt`/`updatedAt` must strictly equal `request.time`.
4. All IDs (`userId`, `prefId`, `projectId`, `folderName`) match `^[a-zA-Z0-9_\\-]+$` and are bounded `<= 128` chars (`folderName <= 100`).
5. Once a `savedProjects/{projectId}` document reaches terminal `status == 'Completed'`, client updates are locked to preserve finalized audit history.
6. No PII (`email`, `phone`) or API secrets are stored in Firestore profiles or engine preference documents.

## 2. The Dirty Dozen Adversarial Payloads
1. **Shadow Field Injection on Profile Create**: `{ uid: "u1", displayName: "A", photoURL: "", isAdmin: true, createdAt: serverTime, updatedAt: serverTime }` -> MUST fail (`keys().hasOnly`).
2. **Cross-User Profile Read/Write**: Signed-in `u2` attempting `get/create/update` on `/users/u1` -> MUST fail (`isOwner(userId)`).
3. **Unverified Email Write**: Signed-in `u1` with `email_verified: false` creating `/users/u1` -> MUST fail (`isVerified()`).
4. **UID Spoofing in Subcollection**: `u1` creating `/users/u1/savedProjects/p1` with `ownerId: "u2"` -> MUST fail (`data.ownerId == request.auth.uid`).
5. **Orphan Subcollection Write**: `u1` creating `/users/u1/preferences/engine` when `/users/u1` does not exist -> MUST fail (`hasUserProfile(userId)`).
6. **Junk / Resource-Poisoning Document ID**: `create` at `/users/u1/savedProjects/` with 500-char ID or `/` or `$` -> MUST fail (`isValidId(projectId)`).
7. **Timestamp Forgery**: Payload supplying custom past Date for `createdAt` or `updatedAt` instead of `request.time` -> MUST fail (`request.time` check).
8. **Immutable Field Mutation**: Updating `createdAt` or `ownerId` on existing `/users/u1/savedProjects/p1` -> MUST fail (`affectedKeys().hasOnly` + equality guard).
9. **Terminal State Tampering**: Updating `/users/u1/savedProjects/p1` after `existing().status == 'Completed'` -> MUST fail (Terminal State Lock).
10. **Oversized String / Denial of Wallet**: Setting `title` to 5,000 chars on `savedProjects` -> MUST fail (`size() <= 200`).
11. **Invalid Enum / Value Poisoning**: Setting `renderingProfile: "hacked"` or `speakingSpeed: 99` on `preferences/engine` -> MUST fail.
12. **Cross-User List Enumeration**: `u2` listing `/users/u1/savedProjects` -> MUST fail (`isOwner(userId) && existing().ownerId == request.auth.uid`).
