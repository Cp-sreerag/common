/**
 * COMMON — REAL Firebase Emulator Suite Security Rules Tests
 *
 * Executes actual Firestore and Storage security rules inside the offline
 * Firebase Emulator Suite (project ID: `demo-common` — zero billing, zero cloud).
 *
 * Run via:
 *   cd tests/emulator && npm install
 *   cd ../.. && firebase emulators:exec --project demo-common --only firestore,storage "npm --prefix tests/emulator test"
 */

import test, { before, after, beforeEach } from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  arrayRemove,
  arrayUnion,
  doc,
  getDoc,
  increment,
  setDoc,
  updateDoc,
  writeBatch,
  deleteDoc,
} from 'firebase/firestore';
import {
  getBytes,
  ref as storageRef,
  uploadString,
} from 'firebase/storage';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '../..');

const PROJECT_ID = 'demo-common';
let testEnv;

const sortedPair = (a, b) => (a < b ? [a, b] : [b, a]);
const convIdOf = (a, b) => sortedPair(a, b).join('__');

before(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules: fs.readFileSync(path.join(root, 'firestore.rules'), 'utf8'),
      host: '127.0.0.1',
      port: 8080,
    },
    storage: {
      rules: fs.readFileSync(path.join(root, 'storage.rules'), 'utf8'),
      host: '127.0.0.1',
      port: 9199,
    },
  });
});

after(async () => {
  await testEnv?.cleanup();
});

beforeEach(async () => {
  await testEnv.clearFirestore();
  await testEnv.clearStorage();
});

async function seedUsers() {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'users/alice'), {
      name: 'Alice Maker',
      username: 'alice',
      commonId: 'CMN-ALICE1',
      followerCount: 0,
      followingCount: 0,
      postsCount: 0,
      contributionsCount: 0,
      profileViewsCount: 0,
      privacy: { profileVisibility: 'public', allowMessageRequests: true },
    });
    await setDoc(doc(db, 'users/bob'), {
      name: 'Bob Creator',
      username: 'bob',
      commonId: 'CMN-BOB001',
      followerCount: 0,
      followingCount: 0,
      postsCount: 0,
      contributionsCount: 0,
      profileViewsCount: 0,
      privacy: { profileVisibility: 'public', allowMessageRequests: true },
    });
    await setDoc(doc(db, 'users/carol'), {
      name: 'Carol Private',
      username: 'carol',
      commonId: 'CMN-CAROL1',
      followerCount: 0,
      followingCount: 0,
      postsCount: 0,
      contributionsCount: 0,
      profileViewsCount: 0,
      privacy: { profileVisibility: 'public', allowMessageRequests: false },
    });
    await setDoc(doc(db, 'posts/p1'), {
      authorId: 'bob',
      caption: 'First post',
      likesCount: 0,
      commentsCount: 0,
      savesCount: 0,
      sharesCount: 0,
      viewsCount: 0,
    });
    await setDoc(doc(db, 'events/e1'), {
      organizerId: 'bob',
      title: 'Kochi Workshop',
      capacity: 1,
      participantCount: 1,
    });
  });
}

// =============================================================================
// 1. Messaging Lifecycle & Security
// =============================================================================

test('Messaging: full pending -> 1 initial message -> accept -> chat -> reply -> read receipts', async () => {
  await seedUsers();
  const aliceDb = testEnv.authenticatedContext('alice').firestore();
  const bobDb = testEnv.authenticatedContext('bob').firestore();
  const cid = convIdOf('alice', 'bob');
  const now = Date.now();

  // Alice creates pending conversation
  await assertSucceeds(
    setDoc(doc(aliceDb, `conversations/${cid}`), {
      participantIds: sortedPair('alice', 'bob'),
      initiatorId: 'alice',
      status: 'pending',
      requestMessageSent: false,
      lastMessageText: '',
      lastMessageAtMs: now,
      unreadBy: { alice: 0, bob: 0 },
      readAtBy: { alice: now, bob: 0 },
    })
  );

  // Alice sends the single permitted initial message in an atomic batch
  const batch1 = writeBatch(aliceDb);
  batch1.set(doc(aliceDb, `conversations/${cid}/messages/initial_request`), {
    conversationId: cid,
    senderId: 'alice',
    text: 'Hi Bob, loved your origami workshop!',
    createdAtMs: now + 10,
    readBy: ['alice'],
  });
  batch1.update(doc(aliceDb, `conversations/${cid}`), {
    lastMessageText: 'Hi Bob, loved your origami workshop!',
    lastMessageId: 'initial_request',
    lastMessageSenderId: 'alice',
    lastMessageAtMs: now + 10,
    updatedAtMs: now + 10,
    'unreadBy.bob': increment(1),
    'readAtBy.alice': now + 10,
    requestMessageSent: true,
  });
  await assertSucceeds(batch1.commit());

  // NEGATIVE: Alice CANNOT send a second message while pending (random ID)
  await assertFails(
    setDoc(doc(aliceDb, `conversations/${cid}/messages/second_msg`), {
      conversationId: cid,
      senderId: 'alice',
      text: 'Spam ping',
      createdAtMs: now + 20,
      readBy: ['alice'],
    })
  );

  // NEGATIVE: Alice CANNOT self-accept her own request
  await assertFails(
    updateDoc(doc(aliceDb, `conversations/${cid}`), {
      status: 'accepted',
      updatedAtMs: now + 25,
    })
  );

  // NEGATIVE: Bob CANNOT reply before accepting
  await assertFails(
    setDoc(doc(bobDb, `conversations/${cid}/messages/bob_early`), {
      conversationId: cid,
      senderId: 'bob',
      text: 'Replying before accept',
      createdAtMs: now + 30,
      readBy: ['bob'],
    })
  );

  // Bob accepts the request
  await assertSucceeds(
    updateDoc(doc(bobDb, `conversations/${cid}`), {
      status: 'accepted',
      updatedAtMs: now + 40,
    })
  );

  // Bob marks conversation read (own unreadBy & readAtBy only)
  await assertSucceeds(
    updateDoc(doc(bobDb, `conversations/${cid}`), {
      'unreadBy.bob': 0,
      'readAtBy.bob': now + 45,
      updatedAtMs: now + 45,
    })
  );

  // Alice sends normal message after acceptance
  const batch2 = writeBatch(aliceDb);
  batch2.set(doc(aliceDb, `conversations/${cid}/messages/m2`), {
    conversationId: cid,
    senderId: 'alice',
    text: 'Thanks for accepting!',
    createdAtMs: now + 50,
    readBy: ['alice'],
  });
  batch2.update(doc(aliceDb, `conversations/${cid}`), {
    lastMessageText: 'Thanks for accepting!',
    lastMessageId: 'm2',
    lastMessageSenderId: 'alice',
    lastMessageAtMs: now + 50,
    updatedAtMs: now + 50,
    'unreadBy.bob': increment(1),
    'readAtBy.alice': now + 50,
  });
  await assertSucceeds(batch2.commit());

  // Bob replies
  const batch3 = writeBatch(bobDb);
  batch3.set(doc(bobDb, `conversations/${cid}/messages/m3`), {
    conversationId: cid,
    senderId: 'bob',
    text: 'Happy to connect!',
    createdAtMs: now + 60,
    readBy: ['bob'],
  });
  batch3.update(doc(bobDb, `conversations/${cid}`), {
    lastMessageText: 'Happy to connect!',
    lastMessageId: 'm3',
    lastMessageSenderId: 'bob',
    lastMessageAtMs: now + 60,
    updatedAtMs: now + 60,
    'unreadBy.alice': increment(1),
    'readAtBy.bob': now + 60,
  });
  await assertSucceeds(batch3.commit());

  // Bob appends own UID to readBy -> ALLOWED
  await assertSucceeds(
    updateDoc(doc(bobDb, `conversations/${cid}/messages/m2`), {
      readBy: arrayUnion('bob'),
    })
  );

  // NEGATIVE: Bob CANNOT remove Alice's read receipt
  await assertFails(
    updateDoc(doc(bobDb, `conversations/${cid}/messages/m2`), {
      readBy: arrayRemove('alice'),
    })
  );

  // NEGATIVE: Alice CANNOT spoof Bob's sender identity on metadata
  await assertFails(
    updateDoc(doc(aliceDb, `conversations/${cid}`), {
      lastMessageSenderId: 'bob',
      lastMessageText: 'Fake preview',
      lastMessageAtMs: now + 70,
    })
  );

  // NEGATIVE: Alice CANNOT clear Bob's unread count
  await assertFails(
    updateDoc(doc(aliceDb, `conversations/${cid}`), {
      'unreadBy.bob': 0,
      'readAtBy.bob': now + 80,
      updatedAtMs: now + 80,
    })
  );
});

test('Messaging negative: duplicate IDs, non-participants, declined, blocked, 1-way follow, allowMessageRequests', async () => {
  await seedUsers();
  const aliceDb = testEnv.authenticatedContext('alice').firestore();
  const bobDb = testEnv.authenticatedContext('bob').firestore();
  const carolDb = testEnv.authenticatedContext('carol').firestore();
  const now = Date.now();

  // NEGATIVE: non-canonical random conversation ID
  await assertFails(
    setDoc(doc(aliceDb, 'conversations/random_dup_id'), {
      participantIds: ['alice', 'bob'],
      initiatorId: 'alice',
      status: 'pending',
      requestMessageSent: false,
      unreadBy: { alice: 0, bob: 0 },
      readAtBy: { alice: now, bob: 0 },
    })
  );

  // NEGATIVE: disabled allowMessageRequests blocks pending request from non-mutual user
  await assertFails(
    setDoc(doc(aliceDb, `conversations/${convIdOf('alice', 'carol')}`), {
      participantIds: sortedPair('alice', 'carol'),
      initiatorId: 'alice',
      status: 'pending',
      requestMessageSent: false,
      unreadBy: { alice: 0, carol: 0 },
      readAtBy: { alice: now, carol: 0 },
    })
  );

  // Seed one-way follow (alice -> carol)
  await assertSucceeds(
    setDoc(doc(aliceDb, 'follows/alice_carol'), { followerId: 'alice', followingId: 'carol', createdAtMs: now })
  );

  // NEGATIVE: one-way follow CANNOT auto-accept
  await assertFails(
    setDoc(doc(aliceDb, `conversations/${convIdOf('alice', 'carol')}`), {
      participantIds: sortedPair('alice', 'carol'),
      initiatorId: 'alice',
      status: 'accepted',
      requestMessageSent: false,
      unreadBy: { alice: 0, carol: 0 },
      readAtBy: { alice: now, carol: 0 },
    })
  );

  // Carol follows Alice back -> mutual follow allows accepted chat even with allowMessageRequests: false
  await assertSucceeds(
    setDoc(doc(carolDb, 'follows/carol_alice'), { followerId: 'carol', followingId: 'alice', createdAtMs: now })
  );
  await assertSucceeds(
    setDoc(doc(aliceDb, `conversations/${convIdOf('alice', 'carol')}`), {
      participantIds: sortedPair('alice', 'carol'),
      initiatorId: 'alice',
      status: 'accepted',
      requestMessageSent: false,
      unreadBy: { alice: 0, carol: 0 },
      readAtBy: { alice: now, carol: 0 },
    })
  );

  // NEGATIVE: duplicate create denied
  await assertFails(
    setDoc(doc(carolDb, `conversations/${convIdOf('alice', 'carol')}`), {
      participantIds: sortedPair('alice', 'carol'),
      initiatorId: 'carol',
      status: 'accepted',
      requestMessageSent: false,
      unreadBy: { alice: 0, carol: 0 },
      readAtBy: { alice: now, carol: 0 },
    })
  );

  // NEGATIVE: non-participant (bob) cannot read alice__carol messages
  await assertFails(getDoc(doc(bobDb, `conversations/${convIdOf('alice', 'carol')}`)));
  await assertFails(
    setDoc(doc(bobDb, `conversations/${convIdOf('alice', 'carol')}/messages/sneak`), {
      conversationId: convIdOf('alice', 'carol'),
      senderId: 'bob',
      text: 'Hijack',
      createdAtMs: now,
      readBy: ['bob'],
    })
  );

  // Declined request cannot be reopened or messaged
  const abCid = convIdOf('alice', 'bob');
  await assertSucceeds(
    setDoc(doc(aliceDb, `conversations/${abCid}`), {
      participantIds: sortedPair('alice', 'bob'),
      initiatorId: 'alice',
      status: 'pending',
      requestMessageSent: false,
      unreadBy: { alice: 0, bob: 0 },
      readAtBy: { alice: now, bob: 0 },
    })
  );
  await assertSucceeds(updateDoc(doc(bobDb, `conversations/${abCid}`), { status: 'declined', updatedAtMs: now + 5 }));
  await assertFails(updateDoc(doc(bobDb, `conversations/${abCid}`), { status: 'accepted', updatedAtMs: now + 10 }));
  await assertFails(
    setDoc(doc(aliceDb, `conversations/${abCid}/messages/initial_request`), {
      conversationId: abCid,
      senderId: 'alice',
      text: 'After decline',
      createdAtMs: now + 15,
      readBy: ['alice'],
    })
  );

  // Blocked user cannot send message into existing accepted conversation
  await assertSucceeds(
    setDoc(doc(carolDb, 'blocks/carol_alice'), { blockerId: 'carol', blockedUserId: 'alice', createdAtMs: now })
  );
  await assertFails(
    setDoc(doc(aliceDb, `conversations/${convIdOf('alice', 'carol')}/messages/blocked_msg`), {
      conversationId: convIdOf('alice', 'carol'),
      senderId: 'alice',
      text: 'Blocked!',
      createdAtMs: now + 20,
      readBy: ['alice'],
    })
  );
});

// =============================================================================
// 2. Storage Rules (Private Chat Media)
// =============================================================================

test('Storage: participant-only read, blocked/declined/pending upload restrictions', async () => {
  await seedUsers();
  const aliceDb = testEnv.authenticatedContext('alice').firestore();
  const bobDb = testEnv.authenticatedContext('bob').firestore();
  const cid = convIdOf('alice', 'bob');
  const now = Date.now();

  await assertSucceeds(
    setDoc(doc(aliceDb, `conversations/${cid}`), {
      participantIds: sortedPair('alice', 'bob'),
      initiatorId: 'alice',
      status: 'pending',
      requestMessageSent: false,
      unreadBy: { alice: 0, bob: 0 },
      readAtBy: { alice: now, bob: 0 },
    })
  );

  const aliceStorage = testEnv.authenticatedContext('alice').storage();
  const bobStorage = testEnv.authenticatedContext('bob').storage();
  const carolStorage = testEnv.authenticatedContext('carol').storage();

  // Alice (initiator, requestMessageSent: false) can upload image
  await assertSucceeds(
    uploadString(storageRef(aliceStorage, `messages/${cid}/alice/first.jpg`), 'fakejpeg', 'raw', {
      contentType: 'image/jpeg',
    })
  );

  // Bob (participant) can read; Carol (non-participant) CANNOT read or write
  await assertSucceeds(getBytes(storageRef(bobStorage, `messages/${cid}/alice/first.jpg`)));
  await assertFails(getBytes(storageRef(carolStorage, `messages/${cid}/alice/first.jpg`)));
  await assertFails(
    uploadString(storageRef(carolStorage, `messages/${cid}/carol/evil.jpg`), 'x', 'raw', {
      contentType: 'image/jpeg',
    })
  );

  // Once Bob blocks Alice, Alice CANNOT upload any more chat images
  await assertSucceeds(
    setDoc(doc(bobDb, 'blocks/bob_alice'), { blockerId: 'bob', blockedUserId: 'alice', createdAtMs: now })
  );
  await assertFails(
    uploadString(storageRef(aliceStorage, `messages/${cid}/alice/blocked.jpg`), 'x', 'raw', {
      contentType: 'image/jpeg',
    })
  );
});

// =============================================================================
// 3. Counters & Analytics Integrity
// =============================================================================

test('Counters & Analytics: block standalone increments, owner inflation, capacity overflow, and fabricated events', async () => {
  await seedUsers();
  const aliceDb = testEnv.authenticatedContext('alice').firestore();
  const bobDb = testEnv.authenticatedContext('bob').firestore();
  const now = Date.now();

  // NEGATIVE: standalone +1 without reaction doc
  await assertFails(updateDoc(doc(aliceDb, 'posts/p1'), { likesCount: increment(1) }));

  // NEGATIVE: owner (bob) directly overwriting likesCount
  await assertFails(updateDoc(doc(bobDb, 'posts/p1'), { likesCount: 99999 }));

  // POSITIVE: atomic reaction + likesCount + analytics event in one batch
  const okBatch = writeBatch(aliceDb);
  okBatch.set(doc(aliceDb, 'reactions/alice_p1'), {
    userId: 'alice',
    targetId: 'p1',
    targetCollection: 'posts',
    createdAtMs: now,
  });
  okBatch.update(doc(aliceDb, 'posts/p1'), { likesCount: increment(1), updatedAtMs: now });
  okBatch.set(doc(aliceDb, 'analytics_events/alice_post_like_p1'), {
    ownerId: 'bob',
    actorId: 'alice',
    kind: 'post_like',
    targetId: 'p1',
    createdAtMs: now,
  });
  await assertSucceeds(okBatch.commit());

  // NEGATIVE: event capacity overflow (capacity is 1, participantCount is already 1)
  const evBatch = writeBatch(aliceDb);
  evBatch.set(doc(aliceDb, 'event_registrations/e1_alice'), { eventId: 'e1', userId: 'alice', status: 'registered', createdAtMs: now });
  evBatch.update(doc(aliceDb, 'events/e1'), { participantCount: increment(1), updatedAtMs: now });
  await assertFails(evBatch.commit());

  // NEGATIVE: fabricated analytics event (self-event)
  await assertFails(
    setDoc(doc(bobDb, 'analytics_events/bob_post_view_p1'), {
      ownerId: 'bob',
      actorId: 'bob',
      kind: 'post_view',
      targetId: 'p1',
      createdAtMs: now,
    })
  );

  // NEGATIVE: fabricated analytics event (spoofed ownerId)
  await assertFails(
    setDoc(doc(aliceDb, 'analytics_events/alice_post_view_p1'), {
      ownerId: 'carol',
      actorId: 'alice',
      kind: 'post_view',
      targetId: 'p1',
      createdAtMs: now,
    })
  );

  // NEGATIVE: random non-deterministic analytics event ID
  await assertFails(
    setDoc(doc(aliceDb, 'analytics_events/fake_random_id'), {
      ownerId: 'bob',
      actorId: 'alice',
      kind: 'post_view',
      targetId: 'p1',
      createdAtMs: now,
    })
  );
});
