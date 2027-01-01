import {
  addDoc,
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  setDoc,
  startAfter,
  updateDoc,
  where,
  writeBatch,
  type DocumentSnapshot,
  type QueryConstraint,
  type Unsubscribe,
} from 'firebase/firestore';
import type {
  AnalyticsEvent,
  AnalyticsEventKind,
  Challenge,
  ChallengeSubmission,
  CommentItem,
  Community,
  CommunityAnnouncement,
  CommunityMember,
  Conversation,
  EventItem,
  MessageItem,
  NotificationItem,
  NotificationKind,
  PostItem,
  Project,
  SafetyReport,
  UserProfile,
} from '../types';
import { db } from './firebase';

function requireDb() {
  if (!db) throw new Error('Firebase Firestore is not configured.');
  return db;
}

// =============================================================================
// Identity & Unique COMMON ID Helpers
// =============================================================================

const ID_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateCommonId(): string {
  let code = '';
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  for (let i = 0; i < 6; i++) {
    code += ID_CHARS[bytes[i] % ID_CHARS.length];
  }
  return `CMN-${code}`;
}

export function normalizeUsername(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^@+/, '')
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 30);
}

export function makeAvatarColor(seed: string): string {
  const palette = ['#D9F36A', '#A99AF7', '#CFE8D5', '#F6D7C1', '#D8DCF2', '#F2E5C4', '#CBE3E8'];
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) % palette.length;
  return palette[Math.abs(hash) % palette.length];
}

export function makeInitials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .map((p) => p[0] || '')
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'CM'
  );
}

export async function isUsernameAvailable(rawUsername: string, currentUid?: string): Promise<boolean> {
  const firestore = requireDb();
  const clean = normalizeUsername(rawUsername);
  if (clean.length < 3) return false;
  const snap = await getDoc(doc(firestore, 'usernames', clean));
  if (!snap.exists()) return true;
  return Boolean(currentUid && snap.data().uid === currentUid);
}

export async function createOrClaimUserProfile(
  uid: string,
  payload: {
    name: string;
    username: string;
    location: string;
    bio?: string;
    roleLine?: string;
    interests: string[];
    skills?: string[];
    photoURL?: string;
  }
): Promise<UserProfile> {
  const firestore = requireDb();
  const cleanUsername = normalizeUsername(payload.username);
  if (cleanUsername.length < 3) {
    throw new Error('Username must be at least 3 characters (letters, numbers, or underscore).');
  }

  const usernameRef = doc(firestore, 'usernames', cleanUsername);
  const userRef = doc(firestore, 'users', uid);

  return runTransaction(firestore, async (tx) => {
    const [uSnap, existingSnap] = await Promise.all([tx.get(usernameRef), tx.get(userRef)]);
    if (uSnap.exists() && uSnap.data().uid !== uid) {
      throw new Error(`@${cleanUsername} is already taken. Please pick another username.`);
    }

    const now = Date.now();
    const existing = existingSnap.exists() ? (existingSnap.data() as Partial<UserProfile>) : null;

    if (existing?.usernameLower && existing.usernameLower !== cleanUsername) {
      tx.delete(doc(firestore, 'usernames', existing.usernameLower));
    }

    const commonId = existing?.commonId || generateCommonId();
    const profile: UserProfile = {
      id: uid,
      commonId,
      name: payload.name.trim(),
      nameLower: payload.name.trim().toLowerCase(),
      username: cleanUsername,
      usernameLower: cleanUsername,
      commonIdLower: commonId.toLowerCase(),
      photoURL: payload.photoURL || existing?.photoURL || '',
      avatarColor: existing?.avatarColor || makeAvatarColor(uid),
      avatarText: makeInitials(payload.name),
      location: payload.location || existing?.location || 'India',
      country: 'India',
      roleLine: payload.roleLine?.trim() || existing?.roleLine || '',
      bio: payload.bio?.trim() ?? existing?.bio ?? '',
      interests: payload.interests,
      skills: payload.skills ?? existing?.skills ?? [],
      languages: existing?.languages ?? ['English'],
      followerCount: existing?.followerCount ?? 0,
      followingCount: existing?.followingCount ?? 0,
      postsCount: existing?.postsCount ?? 0,
      contributionsCount: existing?.contributionsCount ?? 0,
      profileViewsCount: existing?.profileViewsCount ?? 0,
      isModerator: existing?.isModerator ?? false,
      privacy: existing?.privacy ?? {
        profileVisibility: 'public',
        allowMessageRequests: true,
        showActivityStatus: true,
      },
      notifPrefs: existing?.notifPrefs ?? {
        messages: true,
        commentsAndReplies: true,
        followers: true,
        communityUpdates: true,
        challenges: true,
        events: true,
        projects: true,
      },
      createdAtMs: existing?.createdAtMs ?? now,
      updatedAtMs: now,
    };

    tx.set(usernameRef, { uid, createdAtMs: now });
    tx.set(userRef, profile, { merge: true });
    return profile;
  });
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const firestore = requireDb();
  const snap = await getDoc(doc(firestore, 'users', uid));
  return snap.exists() ? ({ id: snap.id, ...snap.data() } as UserProfile) : null;
}

export async function getUsersByIds(uids: string[]): Promise<Record<string, UserProfile>> {
  const unique = Array.from(new Set(uids.filter(Boolean)));
  const out: Record<string, UserProfile> = {};
  if (unique.length === 0 || !db) return out;
  await Promise.all(
    unique.slice(0, 30).map(async (id) => {
      try {
        const u = await getUserProfile(id);
        if (u) out[id] = u;
      } catch {
        // Ignore inaccessible or deleted user profiles
      }
    })
  );
  return out;
}

export async function updateUserProfileFields(
  uid: string,
  patch: Partial<UserProfile>
): Promise<void> {
  const firestore = requireDb();
  const safePatch: Record<string, unknown> = { ...patch, updatedAtMs: Date.now() };
  if (typeof patch.name === 'string') {
    safePatch.nameLower = patch.name.trim().toLowerCase();
    safePatch.avatarText = makeInitials(patch.name);
  }
  // Never allow client to escalate moderator role or change immutable commonId
  delete safePatch.isModerator;
  delete safePatch.commonId;
  delete safePatch.commonIdLower;
  delete safePatch.id;
  await updateDoc(doc(firestore, 'users', uid), safePatch);
}

/**
 * Global indexed prefix search across Full Name, Username, and Unique COMMON ID.
 * Never downloads the whole `users` collection.
 */
export async function searchUsersGlobal(rawTerm: string, maxResults = 15): Promise<UserProfile[]> {
  const firestore = requireDb();
  const clean = rawTerm.trim().toLowerCase().replace(/^@+/, '');
  if (!clean) return [];
  const end = `${clean}\uf8ff`;
  const usersRef = collection(firestore, 'users');

  const queries = [
    query(usersRef, where('commonIdLower', '>=', clean), where('commonIdLower', '<=', end), limit(8)),
    query(usersRef, where('usernameLower', '>=', clean), where('usernameLower', '<=', end), limit(10)),
    query(usersRef, where('nameLower', '>=', clean), where('nameLower', '<=', end), limit(10)),
  ];

  const snaps = await Promise.all(queries.map((q) => getDocs(q)));
  const map = new Map<string, UserProfile>();
  snaps.forEach((s) =>
    s.docs.forEach((d) => {
      if (!map.has(d.id)) map.set(d.id, { id: d.id, ...d.data() } as UserProfile);
    })
  );
  return Array.from(map.values()).slice(0, maxResults);
}

export async function listRecentUsers(maxResults = 12): Promise<UserProfile[]> {
  const firestore = requireDb();
  const snap = await getDocs(
    query(collection(firestore, 'users'), orderBy('createdAtMs', 'desc'), limit(maxResults))
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as UserProfile));
}

export async function checkIsModerator(uid: string): Promise<boolean> {
  if (!db) return false;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function deleteUserAccountRecords(uid: string, usernameLower?: string): Promise<void> {
  const firestore = requireDb();
  const batch = writeBatch(firestore);
  batch.delete(doc(firestore, 'users', uid));
  batch.delete(doc(firestore, 'user_private', uid));
  if (usernameLower) batch.delete(doc(firestore, 'usernames', usernameLower));
  await batch.commit();
}

// =============================================================================
// Follows
// =============================================================================

export async function getFollowingIds(uid: string): Promise<string[]> {
  const firestore = requireDb();
  const snap = await getDocs(query(collection(firestore, 'follows'), where('followerId', '==', uid)));
  return snap.docs.map((d) => d.data().followingId as string);
}

export async function toggleFollowUser(
  follower: UserProfile,
  targetUserId: string,
  _currentlyFollowing?: boolean
): Promise<boolean> {
  const firestore = requireDb();
  if (follower.id === targetUserId) throw new Error('You cannot follow yourself.');
  const followRef = doc(firestore, 'follows', `${follower.id}_${targetUserId}`);
  const followerRef = doc(firestore, 'users', follower.id);
  const targetRef = doc(firestore, 'users', targetUserId);
  const evRef = doc(firestore, 'analytics_events', `${follower.id}_follow_${targetUserId}`);

  const nowFollowing = await runTransaction(firestore, async (tx) => {
    const [fSnap, evSnap] = await Promise.all([tx.get(followRef), tx.get(evRef)]);
    const now = Date.now();
    if (fSnap.exists()) {
      tx.delete(followRef);
      tx.update(followerRef, { followingCount: increment(-1), updatedAtMs: now });
      tx.update(targetRef, { followerCount: increment(-1), updatedAtMs: now });
      return false;
    } else {
      tx.set(followRef, {
        followerId: follower.id,
        followingId: targetUserId,
        createdAtMs: now,
      });
      tx.update(followerRef, { followingCount: increment(1), updatedAtMs: now });
      tx.update(targetRef, { followerCount: increment(1), updatedAtMs: now });
      if (!evSnap.exists()) {
        tx.set(evRef, {
          ownerId: targetUserId,
          actorId: follower.id,
          kind: 'follow',
          targetId: targetUserId,
          createdAtMs: now,
        });
      }
      return true;
    }
  });

  if (nowFollowing) {
    createNotification({
      recipientId: targetUserId,
      actorId: follower.id,
      kind: 'follow',
      title: `${follower.name} started following you`,
      body: `@${follower.username} · ${follower.commonId}`,
      targetRoute: 'user-profile',
      targetId: follower.id,
    }).catch(() => undefined);
  }
  return nowFollowing;
}

// =============================================================================
// Activity Feed Posts, Likes, Bookmarks, Comments
// =============================================================================

export async function fetchPostsPage(opts: {
  pageSize?: number;
  cursor?: DocumentSnapshot | null;
  topic?: string;
  communityId?: string;
  projectId?: string;
  authorId?: string;
}): Promise<{ items: PostItem[]; lastDoc: DocumentSnapshot | null; hasMore: boolean }> {
  const firestore = requireDb();
  const size = opts.pageSize ?? 12;
  const constraints: QueryConstraint[] = [];
  if (opts.topic && opts.topic !== 'All') constraints.push(where('topic', '==', opts.topic));
  if (opts.communityId) constraints.push(where('communityId', '==', opts.communityId));
  if (opts.projectId) constraints.push(where('projectId', '==', opts.projectId));
  if (opts.authorId) constraints.push(where('authorId', '==', opts.authorId));
  constraints.push(orderBy('createdAtMs', 'desc'));
  if (opts.cursor) constraints.push(startAfter(opts.cursor));
  constraints.push(limit(size));

  const snap = await getDocs(query(collection(firestore, 'posts'), ...constraints));
  return {
    items: snap.docs.map((d) => ({ id: d.id, ...d.data() } as PostItem)),
    lastDoc: snap.docs.length ? snap.docs[snap.docs.length - 1] : null,
    hasMore: snap.docs.length === size,
  };
}

export async function createPost(
  payload: Omit<
    PostItem,
    'id' | 'likesCount' | 'commentsCount' | 'savesCount' | 'sharesCount' | 'viewsCount' | 'createdAtMs' | 'updatedAtMs'
  >
): Promise<PostItem> {
  const firestore = requireDb();
  const now = Date.now();
  const docData = {
    ...payload,
    likesCount: 0,
    commentsCount: 0,
    savesCount: 0,
    sharesCount: 0,
    viewsCount: 0,
    createdAtMs: now,
    updatedAtMs: now,
  };
  const postRef = doc(collection(firestore, 'posts'));
  const batch = writeBatch(firestore);
  batch.set(postRef, docData);
  batch.update(doc(firestore, 'users', payload.authorId), {
    postsCount: increment(1),
    contributionsCount: increment(1),
    updatedAtMs: now,
  });
  if (payload.communityId) {
    batch.update(doc(firestore, 'communities', payload.communityId), {
      postsCount: increment(1),
      updatedAtMs: now,
    });
  }
  await batch.commit();
  return { id: postRef.id, ...docData };
}

export async function deletePost(post: PostItem): Promise<void> {
  const firestore = requireDb();
  const now = Date.now();
  const batch = writeBatch(firestore);
  batch.delete(doc(firestore, 'posts', post.id));
  batch.update(doc(firestore, 'users', post.authorId), {
    postsCount: increment(-1),
    updatedAtMs: now,
  });
  if (post.communityId) {
    batch.update(doc(firestore, 'communities', post.communityId), {
      postsCount: increment(-1),
      updatedAtMs: now,
    });
  }
  await batch.commit();
}

export async function getUserReactionIds(uid: string): Promise<string[]> {
  const firestore = requireDb();
  const snap = await getDocs(query(collection(firestore, 'reactions'), where('userId', '==', uid)));
  return snap.docs.map((d) => d.data().targetId as string);
}

export async function getUserBookmarkIds(uid: string): Promise<string[]> {
  const firestore = requireDb();
  const snap = await getDocs(query(collection(firestore, 'bookmarks'), where('userId', '==', uid)));
  return snap.docs.map((d) => d.data().targetId as string);
}

export async function toggleReaction(
  actor: UserProfile,
  targetCollection: 'posts' | 'projects' | 'challenge_submissions' | 'comments',
  targetId: string,
  ownerId: string,
  _currentlyLiked?: boolean
): Promise<boolean> {
  const firestore = requireDb();
  const reactRef = doc(firestore, 'reactions', `${actor.id}_${targetId}`);
  const targetRef = doc(firestore, targetCollection, targetId);
  const evRef =
    ownerId && ownerId !== actor.id
      ? doc(firestore, 'analytics_events', `${actor.id}_post_like_${targetId}`)
      : null;

  const nowLiked = await runTransaction(firestore, async (tx) => {
    const [rSnap, evSnap] = await Promise.all([
      tx.get(reactRef),
      evRef ? tx.get(evRef) : Promise.resolve(null),
    ]);
    const now = Date.now();
    if (rSnap.exists()) {
      tx.delete(reactRef);
      tx.update(targetRef, {
        likesCount: increment(-1),
        ...(targetCollection !== 'comments' ? { updatedAtMs: now } : {}),
      });
      return false;
    } else {
      tx.set(reactRef, { userId: actor.id, targetId, targetCollection, createdAtMs: now });
      tx.update(targetRef, {
        likesCount: increment(1),
        ...(targetCollection !== 'comments' ? { updatedAtMs: now } : {}),
      });
      if (evRef && evSnap && !evSnap.exists()) {
        tx.set(evRef, {
          ownerId,
          actorId: actor.id,
          kind: 'post_like',
          targetId,
          createdAtMs: now,
        });
      }
      return true;
    }
  });

  if (nowLiked && ownerId && ownerId !== actor.id) {
    createNotification({
      recipientId: ownerId,
      actorId: actor.id,
      kind: 'like',
      title: `${actor.name} appreciated your post`,
      body: `@${actor.username}`,
      targetRoute: 'home',
      targetId,
    }).catch(() => undefined);
  }
  return nowLiked;
}

export async function toggleBookmark(
  uid: string,
  postId: string,
  ownerId: string,
  _currentlySaved?: boolean
): Promise<boolean> {
  const firestore = requireDb();
  const bmRef = doc(firestore, 'bookmarks', `${uid}_${postId}`);
  const postRef = doc(firestore, 'posts', postId);
  const evRef =
    ownerId && ownerId !== uid
      ? doc(firestore, 'analytics_events', `${uid}_post_save_${postId}`)
      : null;

  return runTransaction(firestore, async (tx) => {
    const [bSnap, evSnap] = await Promise.all([
      tx.get(bmRef),
      evRef ? tx.get(evRef) : Promise.resolve(null),
    ]);
    const now = Date.now();
    if (bSnap.exists()) {
      tx.delete(bmRef);
      tx.update(postRef, { savesCount: increment(-1), updatedAtMs: now });
      return false;
    } else {
      tx.set(bmRef, { userId: uid, targetId: postId, createdAtMs: now });
      tx.update(postRef, { savesCount: increment(1), updatedAtMs: now });
      if (evRef && evSnap && !evSnap.exists()) {
        tx.set(evRef, {
          ownerId,
          actorId: uid,
          kind: 'post_save',
          targetId: postId,
          createdAtMs: now,
        });
      }
      return true;
    }
  });
}

export function subscribeComments(
  targetId: string,
  onChange: (items: CommentItem[]) => void
): Unsubscribe {
  const firestore = requireDb();
  const q = query(
    collection(firestore, 'comments'),
    where('targetId', '==', targetId),
    orderBy('createdAtMs', 'asc'),
    limit(100)
  );
  return onSnapshot(q, (snap) => {
    onChange(snap.docs.map((d) => ({ id: d.id, ...d.data() } as CommentItem)));
  });
}

export async function addComment(
  actor: UserProfile,
  payload: {
    targetType: CommentItem['targetType'];
    targetId: string;
    targetOwnerId: string;
    text: string;
    parentCommentId?: string;
  }
): Promise<CommentItem> {
  const firestore = requireDb();
  const now = Date.now();
  const commentRef = doc(collection(firestore, 'comments'));
  const data = {
    targetType: payload.targetType,
    targetId: payload.targetId,
    authorId: actor.id,
    text: payload.text.trim(),
    ...(payload.parentCommentId ? { parentCommentId: payload.parentCommentId } : {}),
    likesCount: 0,
    createdAtMs: now,
  };

  const coll =
    payload.targetType === 'post'
      ? 'posts'
      : payload.targetType === 'project'
      ? 'projects'
      : payload.targetType === 'challenge_submission'
      ? 'challenge_submissions'
      : null;

  const batch = writeBatch(firestore);
  batch.set(commentRef, data);
  if (coll) {
    batch.update(doc(firestore, coll, payload.targetId), {
      commentsCount: increment(1),
      updatedAtMs: now,
    });
  }
  if (payload.targetOwnerId && payload.targetOwnerId !== actor.id) {
    const evRef = doc(firestore, 'analytics_events', `${actor.id}_post_comment_${commentRef.id}`);
    batch.set(evRef, {
      ownerId: payload.targetOwnerId,
      actorId: actor.id,
      kind: 'post_comment',
      targetId: payload.targetId,
      sourceDocId: commentRef.id,
      createdAtMs: now,
    });
  }
  await batch.commit();

  if (payload.targetOwnerId && payload.targetOwnerId !== actor.id) {
    createNotification({
      recipientId: payload.targetOwnerId,
      actorId: actor.id,
      kind: payload.parentCommentId ? 'reply' : 'comment',
      title: `${actor.name} commented on your ${payload.targetType.replace('_', ' ')}`,
      body: payload.text.trim().slice(0, 120),
      targetRoute: 'home',
      targetId: payload.targetId,
    }).catch(() => undefined);
  }
  return { id: commentRef.id, ...data };
}

export async function deleteComment(comment: CommentItem): Promise<void> {
  const firestore = requireDb();
  const batch = writeBatch(firestore);
  batch.delete(doc(firestore, 'comments', comment.id));
  if (comment.targetType === 'post') {
    batch.update(doc(firestore, 'posts', comment.targetId), {
      commentsCount: increment(-1),
      updatedAtMs: Date.now(),
    });
  } else if (comment.targetType === 'project') {
    batch.update(doc(firestore, 'projects', comment.targetId), {
      commentsCount: increment(-1),
      updatedAtMs: Date.now(),
    });
  } else if (comment.targetType === 'challenge_submission') {
    batch.update(doc(firestore, 'challenge_submissions', comment.targetId), {
      commentsCount: increment(-1),
      updatedAtMs: Date.now(),
    });
  }
  await batch.commit();
}

export async function incrementPostShare(postId: string, ownerId: string, actorId: string): Promise<void> {
  if (!db || !ownerId || !actorId || ownerId === actorId) return;
  const evRef = doc(db, 'analytics_events', `${actorId}_post_share_${postId}`);
  const postRef = doc(db, 'posts', postId);
  await runTransaction(db, async (tx) => {
    const evSnap = await tx.get(evRef);
    if (evSnap.exists()) return;
    const now = Date.now();
    tx.set(evRef, {
      ownerId,
      actorId,
      kind: 'post_share',
      targetId: postId,
      createdAtMs: now,
    });
    tx.update(postRef, { sharesCount: increment(1), updatedAtMs: now });
  }).catch(() => undefined);
}

// =============================================================================
// Communities & Memberships
// =============================================================================

export async function listCommunities(maxResults = 40): Promise<Community[]> {
  const firestore = requireDb();
  const snap = await getDocs(
    query(collection(firestore, 'communities'), orderBy('createdAtMs', 'desc'), limit(maxResults))
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Community));
}

export async function getCommunity(communityId: string): Promise<Community | null> {
  const firestore = requireDb();
  const snap = await getDoc(doc(firestore, 'communities', communityId));
  return snap.exists() ? ({ id: snap.id, ...snap.data() } as Community) : null;
}

export async function getUserCommunityIds(uid: string): Promise<string[]> {
  const firestore = requireDb();
  const snap = await getDocs(
    query(collection(firestore, 'community_members'), where('userId', '==', uid))
  );
  return snap.docs.map((d) => d.data().communityId as string);
}

export async function createCommunity(
  creator: UserProfile,
  payload: {
    name: string;
    description: string;
    category: string;
    city: string;
    isPrivate: boolean;
    coverImage?: string;
    rules: string[];
    tags: string[];
  }
): Promise<Community> {
  const firestore = requireDb();
  const now = Date.now();
  const slug =
    payload.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || `community-${now}`;
  const data = {
    name: payload.name.trim(),
    nameLower: payload.name.trim().toLowerCase(),
    slug,
    coverImage: payload.coverImage || '',
    description: payload.description.trim(),
    category: payload.category,
    adminId: creator.id,
    moderatorIds: [],
    city: payload.city,
    isPrivate: payload.isPrivate,
    memberCount: 1,
    postsCount: 0,
    rules: payload.rules,
    tags: payload.tags,
    announcements: [],
    resources: [],
    createdAtMs: now,
    updatedAtMs: now,
  };
  const commRef = doc(collection(firestore, 'communities'));
  const batch = writeBatch(firestore);
  batch.set(commRef, data);
  batch.set(doc(firestore, 'community_members', `${commRef.id}_${creator.id}`), {
    communityId: commRef.id,
    userId: creator.id,
    role: 'admin',
    joinedAtMs: now,
  });
  await batch.commit();
  return { id: commRef.id, ...data };
}

export async function toggleCommunityMembership(
  communityId: string,
  uid: string,
  _currentlyJoined?: boolean
): Promise<boolean> {
  const firestore = requireDb();
  const memRef = doc(firestore, 'community_members', `${communityId}_${uid}`);
  const commRef = doc(firestore, 'communities', communityId);
  return runTransaction(firestore, async (tx) => {
    const snap = await tx.get(memRef);
    const now = Date.now();
    if (snap.exists()) {
      tx.delete(memRef);
      tx.update(commRef, { memberCount: increment(-1), updatedAtMs: now });
      return false;
    } else {
      tx.set(memRef, {
        communityId,
        userId: uid,
        role: 'member',
        joinedAtMs: now,
      });
      tx.update(commRef, { memberCount: increment(1), updatedAtMs: now });
      return true;
    }
  });
}

export async function listCommunityMembers(communityId: string): Promise<CommunityMember[]> {
  const firestore = requireDb();
  const snap = await getDocs(
    query(collection(firestore, 'community_members'), where('communityId', '==', communityId), limit(100))
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as CommunityMember));
}

export async function addCommunityAnnouncement(
  communityId: string,
  announcement: CommunityAnnouncement
): Promise<void> {
  const firestore = requireDb();
  await updateDoc(doc(firestore, 'communities', communityId), {
    announcements: arrayUnion(announcement),
    updatedAtMs: Date.now(),
  });
}

export async function updateCommunity(communityId: string, patch: Partial<Community>): Promise<void> {
  const firestore = requireDb();
  await updateDoc(doc(firestore, 'communities', communityId), {
    ...patch,
    updatedAtMs: Date.now(),
  });
}

export async function toggleCommunityModerator(
  communityId: string,
  userId: string,
  makeMod: boolean
): Promise<void> {
  const firestore = requireDb();
  const batch = writeBatch(firestore);
  batch.update(doc(firestore, 'communities', communityId), {
    moderatorIds: makeMod ? arrayUnion(userId) : arrayRemove(userId),
    updatedAtMs: Date.now(),
  });
  batch.update(doc(firestore, 'community_members', `${communityId}_${userId}`), {
    role: makeMod ? 'moderator' : 'member',
  });
  await batch.commit();
}

// =============================================================================
// Projects
// =============================================================================

export async function listProjects(maxResults = 30): Promise<Project[]> {
  const firestore = requireDb();
  const snap = await getDocs(
    query(collection(firestore, 'projects'), orderBy('createdAtMs', 'desc'), limit(maxResults))
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Project));
}

export async function getUserProjectIds(uid: string): Promise<string[]> {
  const firestore = requireDb();
  const snap = await getDocs(query(collection(firestore, 'project_members'), where('userId', '==', uid)));
  return snap.docs.map((d) => d.data().projectId as string);
}

export async function createProject(
  creator: UserProfile,
  payload: Omit<
    Project,
    'id' | 'titleLower' | 'creatorId' | 'contributorCount' | 'likesCount' | 'commentsCount' | 'createdAtMs' | 'updatedAtMs'
  >
): Promise<Project> {
  const firestore = requireDb();
  const now = Date.now();
  const data = {
    ...payload,
    titleLower: payload.title.trim().toLowerCase(),
    creatorId: creator.id,
    contributorCount: 1,
    likesCount: 0,
    commentsCount: 0,
    createdAtMs: now,
    updatedAtMs: now,
  };
  const projRef = doc(collection(firestore, 'projects'));
  const batch = writeBatch(firestore);
  batch.set(projRef, data);
  batch.set(doc(firestore, 'project_members', `${projRef.id}_${creator.id}`), {
    projectId: projRef.id,
    userId: creator.id,
    joinedAtMs: now,
  });
  await batch.commit();
  return { id: projRef.id, ...data };
}

export async function toggleProjectMembership(
  projectId: string,
  uid: string,
  _currentlyJoined?: boolean
): Promise<boolean> {
  const firestore = requireDb();
  const memRef = doc(firestore, 'project_members', `${projectId}_${uid}`);
  const projRef = doc(firestore, 'projects', projectId);
  return runTransaction(firestore, async (tx) => {
    const snap = await tx.get(memRef);
    const now = Date.now();
    if (snap.exists()) {
      tx.delete(memRef);
      tx.update(projRef, { contributorCount: increment(-1), updatedAtMs: now });
      return false;
    } else {
      tx.set(memRef, { projectId, userId: uid, joinedAtMs: now });
      tx.update(projRef, { contributorCount: increment(1), updatedAtMs: now });
      return true;
    }
  });
}

export async function addProjectUpdate(
  projectId: string,
  update: { id: string; text: string; authorId: string; imageUrl?: string; createdAtMs: number }
): Promise<void> {
  const firestore = requireDb();
  await updateDoc(doc(firestore, 'projects', projectId), {
    updates: arrayUnion(update),
    updatedAtMs: Date.now(),
  });
}

// =============================================================================
// Events
// =============================================================================

export async function listEvents(maxResults = 30): Promise<EventItem[]> {
  const firestore = requireDb();
  const snap = await getDocs(
    query(collection(firestore, 'events'), orderBy('createdAtMs', 'desc'), limit(maxResults))
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as EventItem));
}

export async function getUserEventIds(uid: string): Promise<string[]> {
  const firestore = requireDb();
  const snap = await getDocs(
    query(collection(firestore, 'event_registrations'), where('userId', '==', uid))
  );
  return snap.docs.map((d) => d.data().eventId as string);
}

export async function createEvent(
  organizer: UserProfile,
  payload: Omit<EventItem, 'id' | 'titleLower' | 'organizerId' | 'participantCount' | 'attendedIds' | 'createdAtMs' | 'updatedAtMs'>
): Promise<EventItem> {
  const firestore = requireDb();
  const now = Date.now();
  const data = {
    ...payload,
    titleLower: payload.title.trim().toLowerCase(),
    organizerId: organizer.id,
    participantCount: 1,
    attendedIds: [],
    createdAtMs: now,
    updatedAtMs: now,
  };
  const evRef = doc(collection(firestore, 'events'));
  const batch = writeBatch(firestore);
  batch.set(evRef, data);
  batch.set(doc(firestore, 'event_registrations', `${evRef.id}_${organizer.id}`), {
    eventId: evRef.id,
    userId: organizer.id,
    status: 'registered',
    createdAtMs: now,
  });
  await batch.commit();
  return { id: evRef.id, ...data };
}

export async function toggleEventRegistration(
  eventId: string,
  uid: string,
  _currentlyRegistered?: boolean
): Promise<boolean> {
  const firestore = requireDb();
  const regRef = doc(firestore, 'event_registrations', `${eventId}_${uid}`);
  const evRef = doc(firestore, 'events', eventId);
  return runTransaction(firestore, async (tx) => {
    const [regSnap, evSnap] = await Promise.all([tx.get(regRef), tx.get(evRef)]);
    if (!evSnap.exists()) throw new Error('Event not found.');
    const now = Date.now();
    if (regSnap.exists()) {
      tx.delete(regRef);
      tx.update(evRef, { participantCount: increment(-1), updatedAtMs: now });
      return false;
    } else {
      const ev = evSnap.data() as EventItem;
      if (typeof ev.capacity === 'number' && (ev.participantCount || 0) >= ev.capacity) {
        throw new Error('This event is at full capacity.');
      }
      tx.set(regRef, { eventId, userId: uid, status: 'registered', createdAtMs: now });
      tx.update(evRef, { participantCount: increment(1), updatedAtMs: now });
      return true;
    }
  });
}

// =============================================================================
// Creative Challenges
// =============================================================================

export async function listChallenges(maxResults = 30): Promise<Challenge[]> {
  const firestore = requireDb();
  const snap = await getDocs(
    query(collection(firestore, 'challenges'), orderBy('createdAtMs', 'desc'), limit(maxResults))
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Challenge));
}

export async function getChallenge(challengeId: string): Promise<Challenge | null> {
  const firestore = requireDb();
  const snap = await getDoc(doc(firestore, 'challenges', challengeId));
  return snap.exists() ? ({ id: snap.id, ...snap.data() } as Challenge) : null;
}

export async function getUserChallengeIds(uid: string): Promise<string[]> {
  const firestore = requireDb();
  const snap = await getDocs(
    query(collection(firestore, 'challenge_participants'), where('userId', '==', uid))
  );
  return snap.docs.map((d) => d.data().challengeId as string);
}

export async function createChallenge(
  organizer: UserProfile,
  payload: Omit<
    Challenge,
    'id' | 'titleLower' | 'organizerId' | 'participantsCount' | 'submissionsCount' | 'createdAtMs' | 'updatedAtMs'
  >
): Promise<Challenge> {
  const firestore = requireDb();
  const now = Date.now();
  const data = {
    ...payload,
    titleLower: payload.title.trim().toLowerCase(),
    organizerId: organizer.id,
    participantsCount: 1,
    submissionsCount: 0,
    createdAtMs: now,
    updatedAtMs: now,
  };
  const chRef = doc(collection(firestore, 'challenges'));
  const batch = writeBatch(firestore);
  batch.set(chRef, data);
  batch.set(doc(firestore, 'challenge_participants', `${chRef.id}_${organizer.id}`), {
    challengeId: chRef.id,
    userId: organizer.id,
    joinedAtMs: now,
  });
  await batch.commit();
  return { id: chRef.id, ...data };
}

export async function toggleChallengeParticipation(
  challengeId: string,
  uid: string,
  _currentlyJoined?: boolean
): Promise<boolean> {
  const firestore = requireDb();
  const partRef = doc(firestore, 'challenge_participants', `${challengeId}_${uid}`);
  const chRef = doc(firestore, 'challenges', challengeId);
  return runTransaction(firestore, async (tx) => {
    const snap = await tx.get(partRef);
    const now = Date.now();
    if (snap.exists()) {
      tx.delete(partRef);
      tx.update(chRef, { participantsCount: increment(-1), updatedAtMs: now });
      return false;
    } else {
      tx.set(partRef, { challengeId, userId: uid, joinedAtMs: now });
      tx.update(chRef, { participantsCount: increment(1), updatedAtMs: now });
      return true;
    }
  });
}

export function subscribeChallengeSubmissions(
  challengeId: string,
  onChange: (items: ChallengeSubmission[]) => void
): Unsubscribe {
  const firestore = requireDb();
  const q = query(
    collection(firestore, 'challenge_submissions'),
    where('challengeId', '==', challengeId),
    orderBy('createdAtMs', 'desc'),
    limit(50)
  );
  return onSnapshot(q, (snap) => {
    onChange(snap.docs.map((d) => ({ id: d.id, ...d.data() } as ChallengeSubmission)));
  });
}

export async function submitChallengeEntry(
  payload: Omit<ChallengeSubmission, 'id' | 'likesCount' | 'commentsCount' | 'createdAtMs'>
): Promise<ChallengeSubmission> {
  const firestore = requireDb();
  const now = Date.now();
  const data = { ...payload, likesCount: 0, commentsCount: 0, createdAtMs: now };
  const subRef = doc(collection(firestore, 'challenge_submissions'));
  const batch = writeBatch(firestore);
  batch.set(subRef, data);
  batch.update(doc(firestore, 'challenges', payload.challengeId), {
    submissionsCount: increment(1),
    updatedAtMs: now,
  });
  await batch.commit();
  return { id: subRef.id, ...data };
}

// =============================================================================
// Dedicated Real-Time Messaging & Message Requests
// =============================================================================

export function buildConversationId(uidA: string, uidB: string): string {
  return uidA < uidB ? `${uidA}__${uidB}` : `${uidB}__${uidA}`;
}

export function subscribeConversations(
  uid: string,
  onChange: (items: Conversation[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const firestore = requireDb();
  const q = query(
    collection(firestore, 'conversations'),
    where('participantIds', 'array-contains', uid),
    orderBy('lastMessageAtMs', 'desc'),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      onChange(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Conversation)));
    },
    (err) => onError?.(err)
  );
}

/**
 * Transactional, race-free direct conversation lookup / creation.
 * - Canonical sorted participantIds & deterministic document ID (no duplicates).
 * - Mutual-follow required to auto-accept (one-way follow NEVER bypasses request).
 * - Checks recipient's `privacy.allowMessageRequests` from Firestore inside tx.
 * - Checks bidirectional blocks inside tx.
 */
export async function getOrCreateDirectConversation(
  initiator: UserProfile,
  recipientId: string,
  _initiatorFollowsRecipient?: boolean,
  contextLabel?: string
): Promise<Conversation> {
  const firestore = requireDb();
  if (!recipientId || initiator.id === recipientId) {
    throw new Error('Cannot start a conversation with yourself.');
  }

  const participants = initiator.id < recipientId
    ? [initiator.id, recipientId]
    : [recipientId, initiator.id];
  const convId = `${participants[0]}__${participants[1]}`;
  const convRef = doc(firestore, 'conversations', convId);
  const recipientRef = doc(firestore, 'users', recipientId);
  const initFollowsRef = doc(firestore, 'follows', `${initiator.id}_${recipientId}`);
  const recFollowsRef = doc(firestore, 'follows', `${recipientId}_${initiator.id}`);
  const blockABRef = doc(firestore, 'blocks', `${initiator.id}_${recipientId}`);
  const blockBARef = doc(firestore, 'blocks', `${recipientId}_${initiator.id}`);

  return runTransaction(firestore, async (tx) => {
    const [existing, recSnap, initFollowSnap, recFollowSnap, blockAB, blockBA] = await Promise.all([
      tx.get(convRef),
      tx.get(recipientRef),
      tx.get(initFollowsRef),
      tx.get(recFollowsRef),
      tx.get(blockABRef),
      tx.get(blockBARef),
    ]);

    if (existing.exists()) {
      return { id: existing.id, ...existing.data() } as Conversation;
    }

    if (blockAB.exists() || blockBA.exists()) {
      throw new Error('Messaging is unavailable between these accounts.');
    }

    if (!recSnap.exists()) {
      throw new Error('Recipient profile not found.');
    }

    const recProfile = recSnap.data() as Partial<UserProfile>;
    const isMutualFollow = initFollowSnap.exists() && recFollowSnap.exists();

    if (!isMutualFollow && recProfile.privacy?.allowMessageRequests === false) {
      throw new Error('This member is not accepting message requests right now.');
    }

    const now = Date.now();
    const data: Omit<Conversation, 'id'> = {
      participantIds: participants,
      initiatorId: initiator.id,
      status: isMutualFollow ? 'accepted' : 'pending',
      requestMessageSent: false,
      contextType: 'direct',
      contextLabel: contextLabel || '',
      lastMessageText: '',
      lastMessageAtMs: now,
      unreadBy: { [participants[0]]: 0, [participants[1]]: 0 },
      readAtBy: { [initiator.id]: now, [recipientId]: 0 },
      createdAtMs: now,
      updatedAtMs: now,
    };
    tx.set(convRef, data);
    return { id: convId, ...data };
  });
}

export async function respondToMessageRequest(
  conversationId: string,
  responder: UserProfile,
  decision: 'accepted' | 'declined'
): Promise<void> {
  const firestore = requireDb();
  const convRef = doc(firestore, 'conversations', conversationId);
  const initiatorId = await runTransaction(firestore, async (tx) => {
    const snap = await tx.get(convRef);
    if (!snap.exists()) throw new Error('Message request not found.');
    const data = snap.data() as Conversation;
    if (!data.participantIds.includes(responder.id)) {
      throw new Error('You are not a participant in this request.');
    }
    if (data.initiatorId === responder.id) {
      throw new Error('You cannot accept or decline your own request.');
    }
    if (data.status !== 'pending') {
      throw new Error(`This request has already been ${data.status}.`);
    }
    tx.update(convRef, { status: decision, updatedAtMs: Date.now() });
    return data.initiatorId;
  });

  if (decision === 'accepted' && initiatorId && initiatorId !== responder.id) {
    createNotification({
      recipientId: initiatorId,
      actorId: responder.id,
      kind: 'message',
      title: `${responder.name} accepted your message request`,
      body: `@${responder.username} · You can now chat in real time.`,
      targetRoute: 'messages',
      targetId: conversationId,
    }).catch(() => undefined);
  }
}

export function subscribeMessages(
  conversationId: string,
  pageLimit: number,
  onChange: (items: MessageItem[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const firestore = requireDb();
  const q = query(
    collection(firestore, 'conversations', conversationId, 'messages'),
    orderBy('createdAtMs', 'asc'),
    limit(pageLimit)
  );
  return onSnapshot(
    q,
    (snap) => {
      onChange(snap.docs.map((d) => ({ id: d.id, ...d.data() } as MessageItem)));
    },
    (err) => onError?.(err)
  );
}

export async function sendMessage(
  conversation: Conversation,
  sender: UserProfile,
  payload: { text: string; imageUrl?: string }
): Promise<void> {
  const firestore = requireDb();
  const trimmed = payload.text.trim();
  if (!trimmed && !payload.imageUrl) {
    throw new Error('Cannot send an empty message.');
  }

  const convRef = doc(firestore, 'conversations', conversation.id);
  const { recipientId, wasPending, preview } = await runTransaction(firestore, async (tx) => {
    const convSnap = await tx.get(convRef);
    if (!convSnap.exists()) throw new Error('Conversation not found.');
    const fresh = convSnap.data() as Conversation;

    if (!fresh.participantIds.includes(sender.id)) {
      throw new Error('You are not a participant in this conversation.');
    }
    if (fresh.status === 'declined') {
      throw new Error('This message request was declined.');
    }

    const peerId = fresh.participantIds.find((id) => id !== sender.id);
    if (!peerId) throw new Error('Conversation recipient not found.');

    const [blockAB, blockBA] = await Promise.all([
      tx.get(doc(firestore, 'blocks', `${sender.id}_${peerId}`)),
      tx.get(doc(firestore, 'blocks', `${peerId}_${sender.id}`)),
    ]);
    if (blockAB.exists() || blockBA.exists()) {
      throw new Error('Messaging is unavailable between these accounts.');
    }

    const isPending = fresh.status === 'pending';
    let msgRef;
    if (isPending) {
      if (sender.id !== fresh.initiatorId) {
        throw new Error('Accept the message request before replying.');
      }
      msgRef = doc(firestore, 'conversations', conversation.id, 'messages', 'initial_request');
      const initSnap = await tx.get(msgRef);
      if (fresh.requestMessageSent || initSnap.exists()) {
        throw new Error(
          'You already sent your initial message request. Wait for acceptance before sending more messages.'
        );
      }
    } else {
      msgRef = doc(collection(firestore, 'conversations', conversation.id, 'messages'));
    }

    const now = Math.max(Date.now(), fresh.lastMessageAtMs || 0);
    const prevReadAt = fresh.readAtBy?.[sender.id] || 0;
    const msgData = {
      conversationId: conversation.id,
      senderId: sender.id,
      text: trimmed,
      ...(payload.imageUrl ? { imageUrl: payload.imageUrl } : {}),
      createdAtMs: now,
      readBy: [sender.id],
    };
    const msgPreview = (trimmed || 'Shared an image').slice(0, 140);

    tx.set(msgRef, msgData);
    tx.update(convRef, {
      lastMessageText: msgPreview,
      lastMessageId: msgRef.id,
      lastMessageSenderId: sender.id,
      lastMessageAtMs: now,
      updatedAtMs: now,
      [`unreadBy.${peerId}`]: increment(1),
      [`readAtBy.${sender.id}`]: Math.max(now, prevReadAt),
      ...(isPending ? { requestMessageSent: true } : {}),
    });

    return { recipientId: peerId, wasPending: isPending, preview: msgPreview };
  });

  createNotification({
    recipientId,
    actorId: sender.id,
    kind: wasPending ? 'message_request' : 'message',
    title: wasPending
      ? `Message request from ${sender.name}`
      : `New message from ${sender.name}`,
    body: preview.slice(0, 100),
    targetRoute: 'messages',
    targetId: conversation.id,
  }).catch(() => undefined);
}

export async function markConversationRead(conversationId: string, uid: string): Promise<void> {
  if (!db) return;
  const convRef = doc(db, 'conversations', conversationId);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(convRef);
    if (!snap.exists()) return;
    const data = snap.data() as Conversation;
    if (!data.participantIds.includes(uid)) return;
    const prevReadAt = data.readAtBy?.[uid] || 0;
    const nextReadAt = Math.max(Date.now(), prevReadAt);
    tx.update(convRef, {
      [`unreadBy.${uid}`]: 0,
      [`readAtBy.${uid}`]: nextReadAt,
      updatedAtMs: nextReadAt,
    });
  }).catch(() => undefined);
}

export async function markMessageReadBy(
  conversationId: string,
  messageId: string,
  uid: string
): Promise<void> {
  if (!db) return;
  await updateDoc(doc(db, 'conversations', conversationId, 'messages', messageId), {
    readBy: arrayUnion(uid),
  }).catch(() => undefined);
}

// =============================================================================
// Notifications
// =============================================================================

export function subscribeNotifications(
  uid: string,
  onChange: (items: NotificationItem[]) => void
): Unsubscribe {
  const firestore = requireDb();
  const q = query(
    collection(firestore, 'notifications'),
    where('recipientId', '==', uid),
    orderBy('createdAtMs', 'desc'),
    limit(60)
  );
  return onSnapshot(
    q,
    (snap) => {
      onChange(snap.docs.map((d) => ({ id: d.id, ...d.data() } as NotificationItem)));
    },
    () => onChange([])
  );
}

export async function createNotification(payload: {
  recipientId: string;
  actorId: string;
  kind: NotificationKind;
  title: string;
  body: string;
  targetRoute: NotificationItem['targetRoute'];
  targetId?: string;
}): Promise<void> {
  if (!db || payload.recipientId === payload.actorId) return;
  await addDoc(collection(db, 'notifications'), {
    ...payload,
    read: false,
    createdAtMs: Date.now(),
  });
}

export async function markNotificationRead(id: string): Promise<void> {
  if (!db) return;
  await updateDoc(doc(db, 'notifications', id), { read: true }).catch(() => undefined);
}

export async function markAllNotificationsRead(items: NotificationItem[]): Promise<void> {
  if (!db) return;
  const unread = items.filter((n) => !n.read);
  if (unread.length === 0) return;
  const batch = writeBatch(db);
  unread.forEach((n) => batch.update(doc(db!, 'notifications', n.id), { read: true }));
  await batch.commit();
}

// =============================================================================
// Genuine Creator Analytics (zero fabricated metrics)
// =============================================================================

export async function recordAnalyticsEvent(payload: {
  ownerId: string;
  actorId: string;
  kind: AnalyticsEventKind;
  targetId: string;
}): Promise<void> {
  if (!db || !payload.ownerId || !payload.actorId || payload.ownerId === payload.actorId) return;
  const evId = `${payload.actorId}_${payload.kind}_${payload.targetId}`;
  const evRef = doc(db, 'analytics_events', evId);

  await runTransaction(db, async (tx) => {
    const snap = await tx.get(evRef);
    if (snap.exists()) return; // Deduplicated: already recorded for this actor + target
    const now = Date.now();
    tx.set(evRef, {
      ...payload,
      createdAtMs: now,
    });
    if (payload.kind === 'post_view') {
      tx.update(doc(db!, 'posts', payload.targetId), {
        viewsCount: increment(1),
        updatedAtMs: now,
      });
    } else if (payload.kind === 'profile_view') {
      tx.update(doc(db!, 'users', payload.targetId), {
        profileViewsCount: increment(1),
        updatedAtMs: now,
      });
    }
  }).catch(() => undefined);
}

export async function fetchCreatorAnalyticsEvents(
  ownerId: string,
  days: 7 | 30 | 90
): Promise<AnalyticsEvent[]> {
  const firestore = requireDb();
  const since = Date.now() - days * 24 * 60 * 60 * 1000;
  const q = query(
    collection(firestore, 'analytics_events'),
    where('ownerId', '==', ownerId),
    where('createdAtMs', '>=', since),
    orderBy('createdAtMs', 'desc'),
    limit(1000)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as AnalyticsEvent));
}

// =============================================================================
// Safety, Blocking & Moderation
// =============================================================================

export async function getBlockedUserIds(uid: string): Promise<string[]> {
  const firestore = requireDb();
  const snap = await getDocs(query(collection(firestore, 'blocks'), where('blockerId', '==', uid)));
  return snap.docs.map((d) => d.data().blockedUserId as string);
}

export async function setUserBlock(
  blockerId: string,
  blockedUserId: string,
  blocked: boolean
): Promise<void> {
  const firestore = requireDb();
  const ref = doc(firestore, 'blocks', `${blockerId}_${blockedUserId}`);
  if (blocked) {
    await setDoc(ref, { blockerId, blockedUserId, createdAtMs: Date.now() });
  } else {
    await deleteDoc(ref);
  }
}

export async function createSafetyReport(payload: Omit<SafetyReport, 'id' | 'status' | 'createdAtMs'>): Promise<void> {
  const firestore = requireDb();
  await addDoc(collection(firestore, 'reports'), {
    ...payload,
    status: 'open',
    createdAtMs: Date.now(),
  });
}

export async function listModeratorReports(): Promise<SafetyReport[]> {
  const firestore = requireDb();
  const snap = await getDocs(
    query(collection(firestore, 'reports'), orderBy('createdAtMs', 'desc'), limit(100))
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as SafetyReport));
}

export async function updateReportStatus(
  reportId: string,
  status: SafetyReport['status']
): Promise<void> {
  const firestore = requireDb();
  await updateDoc(doc(firestore, 'reports', reportId), { status });
}

export function formatRelativeTime(ms: number): string {
  const diff = Math.max(0, Date.now() - ms);
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(ms).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}
