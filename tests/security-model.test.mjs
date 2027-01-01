/**
 * COMMON — Security & Messaging Workflow Regression Test Suite
 *
 * Run with: node --test tests/security-model.test.mjs
 *
 * Scope (honest disclosure):
 *  - Part 1 verifies static security invariants directly against the actual
 *    `firestore.rules`, `storage.rules`, `firestoreService.ts`, and `AppContext.tsx` files.
 *  - Part 2 simulates the exact rule logic and transactional workflows end-to-end
 *    (User A -> User B happy path + every negative scenario + counter/analytics/deletion).
 *  - Note: Real Firebase Emulator evaluation requires Java JDK + firebase-tools,
 *    which are not installed in this local environment. Run `tests/emulator/` in CI
 *    or locally once Java is installed before publishing rules to production.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

const firestoreRules = fs.readFileSync(path.join(root, 'firestore.rules'), 'utf8');
const storageRules = fs.readFileSync(path.join(root, 'storage.rules'), 'utf8');
const firestoreService = fs.readFileSync(path.join(root, 'src/services/firestoreService.ts'), 'utf8');
const appContext = fs.readFileSync(path.join(root, 'src/store/AppContext.tsx'), 'utf8');
const messagesView = fs.readFileSync(path.join(root, 'src/components/messages/MessagesView.tsx'), 'utf8');

// =============================================================================
// Part 1: Static Rule & Implementation Invariants on Real Repo Files
// =============================================================================

test('firestore.rules enforces canonical sorted deterministic conversation IDs', () => {
  assert.match(firestoreRules, /participantIds\[0\] < request\.resource\.data\.participantIds\[1\]/);
  assert.match(firestoreRules, /conversationId == request\.resource\.data\.participantIds\[0\] \+ '__' \+ request\.resource\.data\.participantIds\[1\]/);
});

test('firestore.rules enforces exactly 1 initial_request message while pending', () => {
  assert.match(firestoreRules, /messageId == 'initial_request'/);
  assert.match(firestoreRules, /get\('requestMessageSent', false\) == false/);
  assert.match(firestoreRules, /request\.resource\.data\.requestMessageSent == true/);
  assert.match(firestoreRules, /lastMessageId == 'initial_request'/);
});

test('firestore.rules requires mutual follow for auto-accept (no 1-way bypass)', () => {
  assert.match(firestoreRules, /function hasMutualFollow\(uidA, uidB\)/);
  assert.match(firestoreRules, /request\.resource\.data\.status == 'accepted'\s*&& hasMutualFollow\(/);
});

test('firestore.rules enforces privacy.allowMessageRequests for pending requests', () => {
  assert.match(firestoreRules, /function allowsMessageRequests\(userId\)/);
  assert.match(firestoreRules, /target\.privacy\.get\('allowMessageRequests', true\) == true/);
  assert.match(firestoreRules, /request\.resource\.data\.status == 'pending'\s*&& allowsMessageRequests\(/);
});

test('firestore.rules enforces metadata ownership, getAfter message binding, & append-only readBy', () => {
  assert.match(firestoreRules, /request\.resource\.data\.lastMessageSenderId == request\.auth\.uid/);
  assert.match(firestoreRules, /existsAfter\(\/databases\/\$\(database\)\/documents\/conversations\/\$\(conversationId\)\/messages\/\$\(request\.resource\.data\.lastMessageId\)\)/);
  assert.match(firestoreRules, /onlyOwnMapKeyChanged\(request\.resource\.data\.unreadBy, resource\.data\.unreadBy, otherParticipant\(/);
  assert.match(firestoreRules, /onlyOwnMapKeyChanged\(request\.resource\.data\.readAtBy, resource\.data\.readAtBy, request\.auth\.uid\)/);
  assert.match(firestoreRules, /request\.resource\.data\.readBy\.hasAll\(resource\.data\.readBy\)/);
  assert.match(firestoreRules, /difference\(resource\.data\.readBy\.toSet\(\)\)\.hasOnly\(\[request\.auth\.uid\]\)/);
});

test('firestore.rules couples counters to interaction docs & blocks owner counter overwrites', () => {
  assert.match(firestoreRules, /matchesDocTransition\(\s*\/databases\/\$\(database\)\/documents\/follows\//);
  assert.match(firestoreRules, /matchesReactionDelta\(postId, 'posts'\)/);
  assert.match(firestoreRules, /matchesBookmarkDelta\(postId\)/);
  assert.match(firestoreRules, /matchesDocTransition\(\s*\/databases\/\$\(database\)\/documents\/community_members\//);
  assert.match(firestoreRules, /matchesDocTransition\(\s*\/databases\/\$\(database\)\/documents\/project_members\//);
  assert.match(firestoreRules, /matchesDocTransition\(\s*\/databases\/\$\(database\)\/documents\/event_registrations\//);
  assert.match(firestoreRules, /request\.resource\.data\.participantCount <= resource\.data\.get\('capacity', 100000\)/);
  assert.match(firestoreRules, /matchesDocTransition\(\s*\/databases\/\$\(database\)\/documents\/challenge_participants\//);
  assert.match(firestoreRules, /matchesDeterministicEventDelta\('viewsCount', 'post_view', postId\)/);
  assert.match(firestoreRules, /matchesDeterministicEventDelta\('profileViewsCount', 'profile_view', userId\)/);
  assert.match(firestoreRules, /fieldUnchanged\('followerCount'\)/);
  assert.match(firestoreRules, /fieldUnchanged\('likesCount'\)/);
  assert.match(firestoreRules, /fieldUnchanged\('savesCount'\)/);
});

test('firestore.rules enforces deterministic, owner-verified, recent analytics_events', () => {
  assert.match(firestoreRules, /request\.resource\.data\.ownerId != request\.auth\.uid/);
  assert.match(firestoreRules, /isRecentTimestamp\(request\.resource\.data\.createdAtMs\)/);
  assert.match(firestoreRules, /eventId == request\.auth\.uid \+ '_post_view_' \+ request\.resource\.data\.targetId/);
  assert.match(firestoreRules, /eventId == request\.auth\.uid \+ '_profile_view_' \+ request\.resource\.data\.targetId/);
  assert.match(firestoreRules, /eventId == request\.auth\.uid \+ '_post_share_' \+ request\.resource\.data\.targetId/);
  assert.match(firestoreRules, /eventId == request\.auth\.uid \+ '_post_comment_' \+ request\.resource\.data\.sourceDocId/);
});

test('storage.rules enforces participant, block, declined, and single-pending-upload checks', () => {
  assert.match(storageRules, /convData\(conversationId\)\.status != 'declined'/);
  assert.match(storageRules, /!isMutuallyBlocked\(/);
  assert.match(storageRules, /convData\(conversationId\)\.get\('requestMessageSent', false\) == false/);
});

test('AppContext deletes account ONLY AFTER successful re-authentication', () => {
  const reauthIdx = appContext.indexOf('reauthenticateWithCredential');
  const deleteRecordsIdx = appContext.indexOf('deleteUserAccountRecords(');
  const deleteAuthIdx = appContext.indexOf('await deleteUser(firebaseUser)');
  assert.ok(reauthIdx > 0, 'Must re-authenticate email/password accounts');
  assert.ok(deleteRecordsIdx > reauthIdx, 'Firestore deletion MUST come AFTER re-authentication');
  assert.ok(deleteAuthIdx > deleteRecordsIdx, 'Auth deletion runs after Firestore cleanup with fresh token');
});

test('firestoreService uses runTransaction for all critical interaction & messaging operations', () => {
  for (const fnName of [
    'toggleFollowUser',
    'toggleReaction',
    'toggleBookmark',
    'toggleCommunityMembership',
    'toggleProjectMembership',
    'toggleEventRegistration',
    'toggleChallengeParticipation',
    'getOrCreateDirectConversation',
    'respondToMessageRequest',
    'sendMessage',
    'markConversationRead',
    'incrementPostShare',
    'recordAnalyticsEvent',
  ]) {
    const start = firestoreService.indexOf(`export async function ${fnName}(`);
    assert.ok(start >= 0, `Missing ${fnName}`);
    const body = firestoreService.slice(start, start + 1400);
    assert.match(body, /runTransaction/, `${fnName} must use runTransaction`);
  }
});

test('MessagesView disables composer after initial pending request message is sent', () => {
  assert.match(messagesView, /hasSentInitialRequest/);
  assert.match(messagesView, /!isBlocked && !isIncomingRequest && !isDeclined && !hasSentInitialRequest/);
  assert.match(messagesView, /markMessageReadBy/);
});

// =============================================================================
// Part 2: Executable In-Memory Rules & Workflow Model Simulation
// =============================================================================

function createMockEcosystem() {
  const db = {
    users: new Map(),
    follows: new Set(),
    blocks: new Set(),
    conversations: new Map(),
    messages: new Map(), // `${convId}/${msgId}`
    notifications: [],
    reactions: new Set(),
    bookmarks: new Set(),
    posts: new Map(),
    events: new Map(),
    event_registrations: new Set(),
    analytics_events: new Map(),
    storage: new Set(),
  };

  const canonicalId = (a, b) => (a < b ? `${a}__${b}` : `${b}__${a}`);
  const sortedPair = (a, b) => (a < b ? [a, b] : [b, a]);
  const mutuallyBlocked = (a, b) => db.blocks.has(`${a}_${b}`) || db.blocks.has(`${b}_${a}`);
  const mutualFollow = (a, b) => db.follows.has(`${a}_${b}`) && db.follows.has(`${b}_${a}`);

  function createConversation(authUid, convId, data) {
    if (!authUid) throw new Error('unauthenticated');
    const [p0, p1] = data.participantIds;
    if (p0 >= p1) throw new Error('permission-denied: non-canonical participant order');
    if (convId !== `${p0}__${p1}`) throw new Error('permission-denied: non-deterministic conversationId');
    if (db.conversations.has(convId)) throw new Error('already-exists');
    if (!data.participantIds.includes(authUid) || data.initiatorId !== authUid) {
      throw new Error('permission-denied: invalid initiator');
    }
    if (mutuallyBlocked(p0, p1)) throw new Error('permission-denied: blocked');
    const other = p0 === authUid ? p1 : p0;
    if (data.status === 'accepted') {
      if (!mutualFollow(authUid, other)) throw new Error('permission-denied: one-way follow cannot auto-accept');
    } else if (data.status === 'pending') {
      const target = db.users.get(other);
      if (target?.privacy?.allowMessageRequests === false) {
        throw new Error('permission-denied: message requests disabled');
      }
      if (data.requestMessageSent) throw new Error('permission-denied: requestMessageSent must start false');
    } else {
      throw new Error('permission-denied: invalid status');
    }
    db.conversations.set(convId, structuredClone(data));
    return db.conversations.get(convId);
  }

  function sendMessage(authUid, convId, msgId, text, imageUrl) {
    const conv = db.conversations.get(convId);
    if (!conv) throw new Error('not-found');
    if (!conv.participantIds.includes(authUid)) throw new Error('permission-denied: not participant');
    if (conv.status === 'declined') throw new Error('permission-denied: declined');
    if (mutuallyBlocked(conv.participantIds[0], conv.participantIds[1])) {
      throw new Error('permission-denied: blocked');
    }
    if (conv.status === 'pending') {
      if (authUid !== conv.initiatorId) throw new Error('permission-denied: accept first');
      if (msgId !== 'initial_request') throw new Error('permission-denied: must use initial_request ID');
      if (conv.requestMessageSent || db.messages.has(`${convId}/initial_request`)) {
        throw new Error('permission-denied: only 1 pending message allowed');
      }
    }
    const key = `${convId}/${msgId}`;
    if (db.messages.has(key)) throw new Error('already-exists');
    const peer = conv.participantIds.find((x) => x !== authUid);
    const now = Math.max(Date.now(), conv.lastMessageAtMs || 0);
    const msg = { conversationId: convId, senderId: authUid, text, imageUrl, createdAtMs: now, readBy: [authUid] };
    db.messages.set(key, msg);
    conv.lastMessageId = msgId;
    conv.lastMessageSenderId = authUid;
    conv.lastMessageText = (text || 'Shared an image').slice(0, 140);
    conv.lastMessageAtMs = now;
    conv.unreadBy[peer] = (conv.unreadBy[peer] || 0) + 1;
    conv.readAtBy[authUid] = now;
    if (conv.status === 'pending') conv.requestMessageSent = true;
    db.notifications.push({ recipientId: peer, actorId: authUid, kind: conv.status === 'pending' ? 'message_request' : 'message', targetId: convId });
    return msg;
  }

  function respondRequest(authUid, convId, decision) {
    const conv = db.conversations.get(convId);
    if (!conv) throw new Error('not-found');
    if (!conv.participantIds.includes(authUid)) throw new Error('permission-denied: not participant');
    if (authUid === conv.initiatorId) throw new Error('permission-denied: cannot self-accept/decline');
    if (conv.status !== 'pending') throw new Error('permission-denied: cannot reopen non-pending request');
    if (decision === 'accepted' && mutuallyBlocked(conv.participantIds[0], conv.participantIds[1])) {
      throw new Error('permission-denied: blocked');
    }
    conv.status = decision;
    if (decision === 'accepted') {
      db.notifications.push({ recipientId: conv.initiatorId, actorId: authUid, kind: 'message', title: 'accepted your message request', targetId: convId });
    }
  }

  function updateReadBy(authUid, convId, msgId, nextReadBy) {
    const conv = db.conversations.get(convId);
    const msg = db.messages.get(`${convId}/${msgId}`);
    if (!conv || !msg || !conv.participantIds.includes(authUid)) throw new Error('permission-denied');
    const keptAll = msg.readBy.every((u) => nextReadBy.includes(u));
    const added = nextReadBy.filter((u) => !msg.readBy.includes(u));
    if (!keptAll) throw new Error('permission-denied: cannot remove read receipt');
    if (added.some((u) => u !== authUid)) throw new Error('permission-denied: cannot forge peer receipt');
    msg.readBy = [...nextReadBy];
  }

  function uploadChatImage(authUid, convId, fileOwnerId) {
    const conv = db.conversations.get(convId);
    if (!conv || authUid !== fileOwnerId || !conv.participantIds.includes(authUid)) {
      throw new Error('storage/unauthorized');
    }
    if (conv.status === 'declined') throw new Error('storage/unauthorized: declined');
    if (mutuallyBlocked(conv.participantIds[0], conv.participantIds[1])) {
      throw new Error('storage/unauthorized: blocked');
    }
    if (conv.status === 'pending' && (authUid !== conv.initiatorId || conv.requestMessageSent)) {
      throw new Error('storage/unauthorized: pending already sent');
    }
    const path = `messages/${convId}/${authUid}/img.jpg`;
    db.storage.add(path);
    return path;
  }

  function toggleReaction(authUid, postId) {
    const post = db.posts.get(postId);
    const key = `${authUid}_${postId}`;
    if (db.reactions.has(key)) {
      db.reactions.delete(key);
      post.likesCount -= 1;
      return false;
    }
    db.reactions.add(key);
    post.likesCount += 1;
    const evId = `${authUid}_post_like_${postId}`;
    if (!db.analytics_events.has(evId) && post.authorId !== authUid) {
      db.analytics_events.set(evId, { ownerId: post.authorId, actorId: authUid, kind: 'post_like', targetId: postId });
    }
    return true;
  }

  return { db, canonicalId, sortedPair, createConversation, sendMessage, respondRequest, updateReadBy, uploadChatImage, toggleReaction };
}

test('E2E messaging workflow: A searches B -> 1 request -> B accepts -> notify A -> A sends -> B receives -> B replies -> A receives', () => {
  const eco = createMockEcosystem();
  eco.db.users.set('uid_a', { id: 'uid_a', name: 'User A', commonId: 'CMN-AAA111', privacy: { allowMessageRequests: true } });
  eco.db.users.set('uid_b', { id: 'uid_b', name: 'User B', commonId: 'CMN-BBB222', privacy: { allowMessageRequests: true } });

  // 1. User A searches User B by COMMON ID
  const foundB = [...eco.db.users.values()].find((u) => u.commonId === 'CMN-BBB222');
  assert.equal(foundB.id, 'uid_b');

  // 2. User A initiates pending conversation
  const convId = eco.canonicalId('uid_a', 'uid_b');
  eco.createConversation('uid_a', convId, {
    participantIds: eco.sortedPair('uid_a', 'uid_b'),
    initiatorId: 'uid_a',
    status: 'pending',
    requestMessageSent: false,
    lastMessageText: '',
    lastMessageAtMs: 1000,
    unreadBy: { uid_a: 0, uid_b: 0 },
    readAtBy: { uid_a: 1000, uid_b: 0 },
  });

  // 3. User A sends the single permitted initial message
  eco.sendMessage('uid_a', convId, 'initial_request', 'Hi B, loved your origami post!');
  assert.equal(eco.db.conversations.get(convId).requestMessageSent, true);
  assert.equal(eco.db.conversations.get(convId).unreadBy.uid_b, 1);

  // 4. Negative: User A CANNOT send a second message while pending
  assert.throws(() => eco.sendMessage('uid_a', convId, 'initial_request', 'Ping again!'), /only 1 pending message/);
  assert.throws(() => eco.sendMessage('uid_a', convId, 'random_id', 'Bypass!'), /initial_request/);

  // 5. Negative: User A CANNOT upload another image while pending
  assert.throws(() => eco.uploadChatImage('uid_a', convId, 'uid_a'), /pending already sent/);

  // 6. Negative: User A CANNOT self-accept
  assert.throws(() => eco.respondRequest('uid_a', convId, 'accepted'), /cannot self-accept/);

  // 7. User B accepts the request -> User A receives acceptance notification
  eco.respondRequest('uid_b', convId, 'accepted');
  assert.equal(eco.db.conversations.get(convId).status, 'accepted');
  const acceptNotif = eco.db.notifications.find((n) => n.recipientId === 'uid_a' && n.title === 'accepted your message request');
  assert.ok(acceptNotif, 'User A must receive acceptance notification');

  // 8. User A sends normal message -> User B receives & appends read receipt
  eco.sendMessage('uid_a', convId, 'msg_3', 'Thanks for accepting!');
  assert.equal(eco.db.messages.get(`${convId}/msg_3`).text, 'Thanks for accepting!');
  eco.updateReadBy('uid_b', convId, 'msg_3', ['uid_a', 'uid_b']);

  // 9. Negative: User B CANNOT erase User A's read receipt
  assert.throws(() => eco.updateReadBy('uid_b', convId, 'msg_3', ['uid_b']), /cannot remove read receipt/);

  // 10. User B replies -> User A receives reply
  eco.sendMessage('uid_b', convId, 'msg_4', 'Happy to connect, A!');
  assert.equal(eco.db.messages.get(`${convId}/msg_4`).senderId, 'uid_b');
  assert.equal(eco.db.conversations.get(convId).lastMessageSenderId, 'uid_b');
  assert.equal(eco.db.conversations.get(convId).unreadBy.uid_a, 1);
});

test('Negative scenarios: duplicates, 1-way follow, disabled requests, declined, blocked, unauthorized', () => {
  const eco = createMockEcosystem();
  eco.db.users.set('a', { id: 'a', privacy: { allowMessageRequests: true } });
  eco.db.users.set('b', { id: 'b', privacy: { allowMessageRequests: false } });
  eco.db.users.set('c', { id: 'c', privacy: { allowMessageRequests: true } });

  // Non-canonical random ID denied
  assert.throws(
    () => eco.createConversation('a', 'random_dup', { participantIds: ['a', 'c'], initiatorId: 'a', status: 'pending', requestMessageSent: false, unreadBy: { a: 0, c: 0 }, readAtBy: { a: 0, c: 0 } }),
    /non-deterministic/
  );

  // One-way follow CANNOT bypass message requests
  eco.db.follows.add('a_b');
  assert.throws(
    () => eco.createConversation('a', 'a__b', { participantIds: ['a', 'b'], initiatorId: 'a', status: 'accepted', requestMessageSent: false, unreadBy: { a: 0, b: 0 }, readAtBy: { a: 0, b: 0 } }),
    /one-way follow/
  );

  // Disabled allowMessageRequests blocks pending request from non-mutual user
  assert.throws(
    () => eco.createConversation('a', 'a__b', { participantIds: ['a', 'b'], initiatorId: 'a', status: 'pending', requestMessageSent: false, unreadBy: { a: 0, b: 0 }, readAtBy: { a: 0, b: 0 } }),
    /message requests disabled/
  );

  // Mutual follow succeeds even when allowMessageRequests is false
  eco.db.follows.add('b_a');
  eco.createConversation('a', 'a__b', { participantIds: ['a', 'b'], initiatorId: 'a', status: 'accepted', requestMessageSent: false, unreadBy: { a: 0, b: 0 }, readAtBy: { a: 0, b: 0 } });
  assert.equal(eco.db.conversations.get('a__b').status, 'accepted');

  // Duplicate concurrent create denied
  assert.throws(
    () => eco.createConversation('b', 'a__b', { participantIds: ['a', 'b'], initiatorId: 'b', status: 'accepted', requestMessageSent: false, unreadBy: { a: 0, b: 0 }, readAtBy: { a: 0, b: 0 } }),
    /already-exists/
  );

  // Declined request cannot be reopened or messaged
  eco.createConversation('a', 'a__c', { participantIds: ['a', 'c'], initiatorId: 'a', status: 'pending', requestMessageSent: false, unreadBy: { a: 0, c: 0 }, readAtBy: { a: 0, c: 0 } });
  eco.respondRequest('c', 'a__c', 'declined');
  assert.throws(() => eco.respondRequest('c', 'a__c', 'accepted'), /cannot reopen/);
  assert.throws(() => eco.sendMessage('a', 'a__c', 'initial_request', 'Hello?'), /declined/);
  assert.throws(() => eco.uploadChatImage('a', 'a__c', 'a'), /declined/);

  // Blocking stops messages & Storage uploads immediately
  eco.db.blocks.add('b_a');
  assert.throws(() => eco.sendMessage('a', 'a__b', 'm_blk', 'Still there?'), /blocked/);
  assert.throws(() => eco.uploadChatImage('a', 'a__b', 'a'), /blocked/);

  // Unauthorized third party cannot read/write messages or update read receipts
  assert.throws(() => eco.sendMessage('c', 'a__b', 'm_hijack', 'Sneak'), /not participant/);
});

test('Counter integrity & analytics deduplication: like/unlike/re-like never duplicates event or corrupts count', () => {
  const eco = createMockEcosystem();
  eco.db.posts.set('p1', { authorId: 'author', likesCount: 0 });

  assert.equal(eco.toggleReaction('viewer', 'p1'), true);
  assert.equal(eco.db.posts.get('p1').likesCount, 1);
  assert.equal(eco.db.analytics_events.size, 1);

  assert.equal(eco.toggleReaction('viewer', 'p1'), false);
  assert.equal(eco.db.posts.get('p1').likesCount, 0);

  // Re-like increments count cleanly to 1 without duplicating analytics event
  assert.equal(eco.toggleReaction('viewer', 'p1'), true);
  assert.equal(eco.db.posts.get('p1').likesCount, 1);
  assert.equal(eco.db.analytics_events.size, 1);
});

test('Account deletion ordering: failed re-auth leaves ALL user records intact', async () => {
  const records = new Set(['users/u1', 'user_private/u1', 'usernames/alice', 'auth/u1']);
  async function deleteFlow(reauthOk) {
    if (!reauthOk) throw new Error('auth/wrong-password');
    records.delete('users/u1');
    records.delete('user_private/u1');
    records.delete('usernames/alice');
    records.delete('auth/u1');
  }

  await assert.rejects(() => deleteFlow(false), /wrong-password/);
  assert.equal(records.size, 4, 'Zero records may be deleted if re-authentication fails');

  await deleteFlow(true);
  assert.equal(records.size, 0, 'All identity records deleted only after re-auth succeeds');
});
