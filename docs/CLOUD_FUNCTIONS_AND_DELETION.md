# Cloud Functions, Billing Plan Implications & Account Deletion Strategy

This document explains:
1. Why the live app currently uses a **Spark-compatible (free)** security model.
2. What **Blaze-plan Cloud Functions** unlock (opt-in code ready in `functions/`).
3. The exact **limitations** of the interim Spark model (honest assessment).
4. The complete **Account Deletion & Data-Retention Strategy**.

---

## 1. Firebase Billing Plan Check (Spark vs. Blaze)

| Capability | Spark (Free Plan — Current) | Blaze (Pay-as-you-go, free tier included) |
| :--- | :--- | :--- |
| Cloud Firestore + Security Rules | ✅ Included (daily quotas) | ✅ Included |
| Firebase Auth (Email/Password, Google) | ✅ Included | ✅ Included |
| Firebase Storage (cross-service rules) | ⚠️ Varies by project region/creation date | ✅ Included |
| **Cloud Functions (Admin SDK)** | ❌ **Not available on Spark** | ✅ **Required** (2M free invocations/month) |
| Server-side recursive account deletion | ❌ Not possible | ✅ Supported (`functions/deleteMyAccount`) |
| Fully trusted counters & analytics | ❌ Limited by client-rules model | ✅ Supported (`onDocumentCreated/Deleted`) |

> **Billing rule:** We did **NOT** enable Blaze, deploy `functions/`, or add `functions` to `firebase.json`. Nothing in this repository silently incurs charges.

---

## 2. Spark-Compatible Interim Security Model & Honest Limitations

What **IS** strongly enforced right now in `firestore.rules` + `storage.rules` + transactional `firestoreService.ts`:
- **Messaging:**
  - Deterministic canonical conversation IDs (`sorted(uidA)__sorted(uidB)`) — duplicates impossible.
  - Exactly **1** initial message (`messages/initial_request`) while `status == 'pending'`; `allow delete: if false` prevents delete+recreate spam.
  - Mutual-follow required for auto-accepted conversations (one-way follow cannot bypass requests).
  - `privacy.allowMessageRequests` enforced in Firestore rules on `create`.
  - Bidirectional block enforcement on conversation `create`, conversation `update` (message send & accept), `messages` `create`, and `storage.rules` uploads.
  - Conversation metadata updates bound to a genuine message created in the same transaction (`getAfter` + `lastMessageId`); sender can only increment peer's `unreadBy` by `+1` and update own `readAtBy`.
  - `readBy` receipts on messages are strictly append-only (`hasAll` + `difference.hasOnly([auth.uid])`).
- **Counters coupled via `exists()` / `existsAfter()` / `getAfter()`:**
  - `followerCount` ↔ `follows/{uid}_{target}`
  - `likesCount` ↔ `reactions/{uid}_{target}` (verified `targetCollection`)
  - `savesCount` ↔ `bookmarks/{uid}_{post}`
  - `memberCount` ↔ `community_members/{comm}_{uid}`
  - `contributorCount` ↔ `project_members/{proj}_{uid}`
  - `participantCount` ↔ `event_registrations/{ev}_{uid}` (plus `capacity` cap)
  - `participantsCount` ↔ `challenge_participants/{ch}_{uid}`
  - `viewsCount` / `profileViewsCount` / `sharesCount` ↔ deduplicated `analytics_events/{uid}_{kind}_{target}`
  - Owner update branches **cannot** directly write counter fields.
- **Analytics events:**
  - Deterministic doc IDs prevent duplicate `post_view`, `profile_view`, `post_share`, `post_like`, `post_save`, `follow`, and `post_comment` spam.
  - Owner IDs verified against actual target documents and `createdAtMs` bounded to `±5 min` of server `request.time`.

### Remaining Spark Limitations (NOT fully abuse-proof)
1. **`commentsCount`, `postsCount`, `contributionsCount`, `submissionsCount`:** Still bounded only by `±1` (`isDeltaOne`) because comment/post/submission IDs are auto-generated. Full server-side coupling requires the Blaze Cloud Functions in `functions/`.
2. **Sybil accounts & repeat views:** Deterministic IDs stop repeat spam from *one* account, not multiple fake accounts (mitigate later with Firebase App Check + phone/email verification).
3. **Unique vs. total views:** Deduplicated `post_view`/`profile_view` events mean Spark tracks unique authenticated views rather than repeat total views.
4. **Chat image download URLs:** Firebase `getDownloadURL()` returns a capability token URL. Storage rules protect direct SDK/API reads, but a forwarded token URL remains readable until revoked or replaced by short-lived signed URLs from a Blaze Cloud Function.
5. **Cross-service Storage reads:** `storage.rules` calls `firestore.get()` / `firestore.exists()`, which requires cross-service access enabled in Firebase Console and consumes Firestore read quota.
6. **Client-side account deletion:** Without Blaze Cloud Functions, the browser client safely re-authenticates first and deletes `users/{uid}`, `user_private/{uid}`, `usernames/{usernameLower}`, and Firebase Auth — it does **not** recursively purge all historical posts, messages, or Storage folders.

---

## 3. Account Deletion & Data-Retention Strategy

| Data / Collection | Policy | Spark (Current Client) | Blaze (`functions/deleteMyAccount`) |
| :--- | :--- | :--- | :--- |
| Firebase Auth account | **Hard delete** (after recent re-auth!) | ✅ Deleted *last*, after re-auth | ✅ Deleted *last* via Admin SDK |
| `users/{uid}`, `user_private/{uid}`, `usernames/{lower}` | **Hard delete** | ✅ Atomic `writeBatch` | ✅ Atomic `batch` |
| `bookmarks`, `blocks`, `follows`, `reactions` | **Hard delete** | ⏳ Deferred to Cloud Function | ✅ Recursive batch delete |
| `notifications` (sent & received) | **Hard delete** | ⏳ Deferred to Cloud Function | ✅ Recursive batch delete |
| `community_members`, `project_members`, `event_registrations`, `challenge_participants` | **Hard delete** | ⏳ Deferred to Cloud Function | ✅ Recursive batch delete |
| `posts`, `challenge_submissions` | **Hard delete** (user-owned content) | ⏳ Deferred to Cloud Function | ✅ Recursive batch delete |
| `comments` | **Anonymize** (keep thread continuity) | ⏳ Deferred to Cloud Function | ✅ `authorId: 'deleted_user'`, text scrubbed |
| `conversations/*/messages` | **Anonymize** (preserve peer history) | ⏳ Deferred to Cloud Function | ✅ Sender & text scrubbed; user image deleted |
| `communities`, `projects`, `events`, `challenges` | **Transfer / Archive** | ⏳ Deferred to Cloud Function | ✅ Owner set to `'deleted_user'` (recommend transfer UI before deletion) |
| `analytics_events` (`ownerId == uid`) | **Hard delete** | ⏳ Deferred to Cloud Function | ✅ Recursive batch delete |
| `reports` | **Retain** (minimum safety/legal record) | Retained (moderator-only access) | Retained with restricted access; purge after legal retention window |
| Storage `avatars/{uid}/*`, `media/{uid}/*`, `messages/*/{uid}/*` | **Hard delete** | ⏳ Deferred to Cloud Function | ✅ `bucket.deleteFiles({ prefix })` |

---

## 4. Safe Opt-In Deployment Checklist (When Upgrading to Blaze)

1. Confirm billing budget alerts in Google Cloud Console for `common-india`.
2. Add `"functions": [{ "source": "functions", "codebase": "default" }]` to `firebase.json`.
3. Install & build: `cd functions && npm install && npm run build`.
4. Deploy functions: `firebase deploy --only functions`.
5. Lock down `firestore.rules` so counter fields and `analytics_events` writes are strictly `allow write: if false;` (server-only via Admin SDK).
6. Update `src/store/AppContext.tsx` `deleteAccount()` to call `httpsCallable(functions, 'deleteMyAccount')` after re-authentication.
7. Enable **Firebase App Check** (reCAPTCHA Enterprise / Play Integrity for Android).
