/**
 * COMMON — Opt-In Blaze-Plan Cloud Functions (Admin SDK)
 *
 * IMPORTANT:
 *  - Cloud Functions require the Firebase Blaze (pay-as-you-go) plan.
 *  - This package is NOT wired into firebase.json and NOT deployed automatically.
 *  - When you upgrade to Blaze and deploy these functions, you MUST simultaneously
 *    lock down direct client counter updates & analytics_events creates to
 *    `allow update/create: if false;` in `firestore.rules`.
 *
 * See `docs/CLOUD_FUNCTIONS_AND_DELETION.md` for full billing & deployment notes.
 */

import * as admin from 'firebase-admin';
import { onDocumentCreated, onDocumentDeleted } from 'firebase-functions/v2/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';

admin.initializeApp();
const db = admin.firestore();
const bucket = admin.storage().bucket();

const REGION = 'asia-south1'; // Matches COMMON Firestore region (Mumbai)
const inc = admin.firestore.FieldValue.increment;

// -----------------------------------------------------------------------------
// 1. Trusted Server-Side Counter Triggers (Admin SDK)
// -----------------------------------------------------------------------------

export const onFollowCreated = onDocumentCreated(
  { document: 'follows/{followId}', region: REGION },
  async (event) => {
    const data = event.data?.data();
    if (!data?.followerId || !data?.followingId) return;
    const batch = db.batch();
    batch.update(db.doc(`users/${data.followerId}`), { followingCount: inc(1) });
    batch.update(db.doc(`users/${data.followingId}`), { followerCount: inc(1) });
    await batch.commit();
  }
);

export const onFollowDeleted = onDocumentDeleted(
  { document: 'follows/{followId}', region: REGION },
  async (event) => {
    const data = event.data?.data();
    if (!data?.followerId || !data?.followingId) return;
    const batch = db.batch();
    batch.update(db.doc(`users/${data.followerId}`), { followingCount: inc(-1) });
    batch.update(db.doc(`users/${data.followingId}`), { followerCount: inc(-1) });
    await batch.commit();
  }
);

export const onReactionCreated = onDocumentCreated(
  { document: 'reactions/{reactionId}', region: REGION },
  async (event) => {
    const data = event.data?.data();
    const allowed = ['posts', 'projects', 'challenge_submissions', 'comments'];
    if (!data?.targetId || !allowed.includes(data.targetCollection)) return;
    await db.doc(`${data.targetCollection}/${data.targetId}`).update({ likesCount: inc(1) });
  }
);

export const onReactionDeleted = onDocumentDeleted(
  { document: 'reactions/{reactionId}', region: REGION },
  async (event) => {
    const data = event.data?.data();
    const allowed = ['posts', 'projects', 'challenge_submissions', 'comments'];
    if (!data?.targetId || !allowed.includes(data.targetCollection)) return;
    await db.doc(`${data.targetCollection}/${data.targetId}`).update({ likesCount: inc(-1) });
  }
);

export const onCommentCreated = onDocumentCreated(
  { document: 'comments/{commentId}', region: REGION },
  async (event) => {
    const data = event.data?.data();
    if (!data?.targetId || !data?.targetType) return;
    const collMap: Record<string, string> = {
      post: 'posts',
      project: 'projects',
      challenge_submission: 'challenge_submissions',
    };
    const coll = collMap[data.targetType];
    if (!coll) return;
    await db.doc(`${coll}/${data.targetId}`).update({ commentsCount: inc(1) });
  }
);

export const onCommentDeleted = onDocumentDeleted(
  { document: 'comments/{commentId}', region: REGION },
  async (event) => {
    const data = event.data?.data();
    if (!data?.targetId || !data?.targetType) return;
    const collMap: Record<string, string> = {
      post: 'posts',
      project: 'projects',
      challenge_submission: 'challenge_submissions',
    };
    const coll = collMap[data.targetType];
    if (!coll) return;
    await db.doc(`${coll}/${data.targetId}`).update({ commentsCount: inc(-1) });
  }
);

// -----------------------------------------------------------------------------
// 2. Trusted Recursive Account Deletion & Anonymization Callable
// -----------------------------------------------------------------------------

async function deleteQueryInBatches(query: admin.firestore.Query, batchSize = 400): Promise<void> {
  while (true) {
    const snap = await query.limit(batchSize).get();
    if (snap.empty) break;
    const batch = db.batch();
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
    if (snap.size < batchSize) break;
  }
}

export const deleteMyAccount = onCall({ region: REGION }, async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'You must be signed in to delete your account.');
  }

  // Enforce recent authentication (within 5 minutes)
  const authTimeSec = Number(request.auth.token.auth_time || 0);
  const ageSec = Math.floor(Date.now() / 1000) - authTimeSec;
  if (!authTimeSec || ageSec > 300) {
    throw new HttpsError(
      'failed-precondition',
      'Recent re-authentication is required before deleting your account.'
    );
  }

  const uid = request.auth.uid;
  const userDocRef = db.doc(`users/${uid}`);
  const userSnap = await userDocRef.get();
  const usernameLower = userSnap.data()?.usernameLower as string | undefined;

  // 1. Delete private & ephemeral records
  await Promise.all([
    deleteQueryInBatches(db.collection('bookmarks').where('userId', '==', uid)),
    deleteQueryInBatches(db.collection('notifications').where('recipientId', '==', uid)),
    deleteQueryInBatches(db.collection('notifications').where('actorId', '==', uid)),
    deleteQueryInBatches(db.collection('blocks').where('blockerId', '==', uid)),
    deleteQueryInBatches(db.collection('blocks').where('blockedUserId', '==', uid)),
    deleteQueryInBatches(db.collection('follows').where('followerId', '==', uid)),
    deleteQueryInBatches(db.collection('follows').where('followingId', '==', uid)),
    deleteQueryInBatches(db.collection('reactions').where('userId', '==', uid)),
    deleteQueryInBatches(db.collection('community_members').where('userId', '==', uid)),
    deleteQueryInBatches(db.collection('project_members').where('userId', '==', uid)),
    deleteQueryInBatches(db.collection('event_registrations').where('userId', '==', uid)),
    deleteQueryInBatches(db.collection('challenge_participants').where('userId', '==', uid)),
    deleteQueryInBatches(db.collection('analytics_events').where('ownerId', '==', uid)),
  ]);

  // 2. Delete user-authored public content
  await Promise.all([
    deleteQueryInBatches(db.collection('posts').where('authorId', '==', uid)),
    deleteQueryInBatches(db.collection('challenge_submissions').where('authorId', '==', uid)),
  ]);

  // 3. Anonymize comments & messages so peer thread/conversation history stays intact
  const commentSnap = await db.collection('comments').where('authorId', '==', uid).get();
  for (let i = 0; i < commentSnap.docs.length; i += 400) {
    const batch = db.batch();
    commentSnap.docs.slice(i, i + 400).forEach((d) =>
      batch.update(d.ref, { authorId: 'deleted_user', text: '[Comment deleted]' })
    );
    await batch.commit();
  }

  const convSnap = await db
    .collection('conversations')
    .where('participantIds', 'array-contains', uid)
    .get();
  for (const convDoc of convSnap.docs) {
    const msgsSnap = await convDoc.ref.collection('messages').where('senderId', '==', uid).get();
    for (let i = 0; i < msgsSnap.docs.length; i += 400) {
      const batch = db.batch();
      msgsSnap.docs.slice(i, i + 400).forEach((d) =>
        batch.update(d.ref, {
          senderId: 'deleted_user',
          text: '[Message from deleted account]',
          imageUrl: admin.firestore.FieldValue.delete(),
        })
      );
      await batch.commit();
    }
    // Remove chat images uploaded by this user
    await bucket.deleteFiles({ prefix: `messages/${convDoc.id}/${uid}/` }).catch(() => undefined);
  }

  // 4. Archive / mark owned communities, projects, events, challenges as ownerless
  const ownedColls: Array<[string, string]> = [
    ['communities', 'adminId'],
    ['projects', 'creatorId'],
    ['events', 'organizerId'],
    ['challenges', 'organizerId'],
  ];
  for (const [collName, ownerField] of ownedColls) {
    const snap = await db.collection(collName).where(ownerField, '==', uid).get();
    for (let i = 0; i < snap.docs.length; i += 400) {
      const batch = db.batch();
      snap.docs.slice(i, i + 400).forEach((d) =>
        batch.update(d.ref, { [ownerField]: 'deleted_user', updatedAtMs: Date.now() })
      );
      await batch.commit();
    }
  }

  // 5. Delete Storage uploads owned by user (avatar + public media)
  await Promise.all([
    bucket.deleteFiles({ prefix: `avatars/${uid}/` }).catch(() => undefined),
    bucket.deleteFiles({ prefix: `media/${uid}/` }).catch(() => undefined),
  ]);

  // 6. Delete core identity documents
  const identityBatch = db.batch();
  identityBatch.delete(userDocRef);
  identityBatch.delete(db.doc(`user_private/${uid}`));
  if (usernameLower) identityBatch.delete(db.doc(`usernames/${usernameLower}`));
  await identityBatch.commit();

  // 7. Finally, delete Firebase Auth account
  await admin.auth().deleteUser(uid);

  return { deleted: true };
});
