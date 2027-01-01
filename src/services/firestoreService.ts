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
  currentlyFollowing: boolean
): Promise<void> {
  const firestore = requireDb();
  const ref = doc(firestore, 'follows', `${follower.id}_${targetUserId}`);
  const batch = writeBatch(firestore);
  if (currentlyFollowing) {
    batch.delete(ref);
    batch.update(doc(firestore, 'users', follower.id), { followingCount: increment(-1) });
    batch.update(doc(firestore, 'users', targetUserId), { followerCount: increment(-1) });
  } else {
    batch.set(ref, {
      followerId: follower.id,
      followingId: targetUserId,
      createdAtMs: Date.now(),
    });
    batch.update(doc(firestore, 'users', follower.id), { followingCount: increment(1) });
    batch.update(doc(firestore, 'users', targetUserId), { followerCount: increment(1) });
  }
  await batch.commit();

  if (!currentlyFollowing) {
    createNotification({
      recipientId: targetUserId,
      actorId: follower.id,
      kind: 'follow',
      title: `${follower.name} started following you`,
      body: `@${follower.username} · ${follower.commonId}`,
      targetRoute: 'user-profile',
      targetId: follower.id,
    }).catch(() => undefined);
    recordAnalyticsEvent({
      ownerId: targetUserId,
      actorId: follower.id,
      kind: 'follow',
      targetId: targetUserId,
    }).catch(() => undefined);
  }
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
  const ref = await addDoc(collection(firestore, 'posts'), docData);
  const batch = writeBatch(firestore);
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
  await batch.commit().catch(() => undefined);
  return { id: ref.id, ...docData };
}

export async function deletePost(post: PostItem): Promise<void> {
  const firestore = requireDb();
  await deleteDoc(doc(firestore, 'posts', post.id));
  await updateDoc(doc(firestore, 'users', post.authorId), {
    postsCount: increment(-1),
  }).catch(() => undefined);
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
  currentlyLiked: boolean
): Promise<void> {
  const firestore = requireDb();
  const reactRef = doc(firestore, 'reactions', `${actor.id}_${targetId}`);
  const targetRef = doc(firestore, targetCollection, targetId);
  const batch = writeBatch(firestore);
  if (currentlyLiked) {
    batch.delete(reactRef);
    batch.update(targetRef, { likesCount: increment(-1) });
  } else {
    batch.set(reactRef, { userId: actor.id, targetId, targetCollection, createdAtMs: Date.now() });
    batch.update(targetRef, { likesCount: increment(1) });
  }
  await batch.commit();

  if (!currentlyLiked && ownerId && ownerId !== actor.id) {
    recordAnalyticsEvent({
      ownerId,
      actorId: actor.id,
      kind: 'post_like',
      targetId,
    }).catch(() => undefined);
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
}

export async function toggleBookmark(
  uid: string,
  postId: string,
  ownerId: string,
  currentlySaved: boolean
): Promise<void> {
  const firestore = requireDb();
  const bmRef = doc(firestore, 'bookmarks', `${uid}_${postId}`);
  const postRef = doc(firestore, 'posts', postId);
  const batch = writeBatch(firestore);
  if (currentlySaved) {
    batch.delete(bmRef);
    batch.update(postRef, { savesCount: increment(-1) });
  } else {
    batch.set(bmRef, { userId: uid, targetId: postId, createdAtMs: Date.now() });
    batch.update(postRef, { savesCount: increment(1) });
  }
  await batch.commit();

  if (!currentlySaved && ownerId && ownerId !== uid) {
    recordAnalyticsEvent({
      ownerId,
      actorId: uid,
      kind: 'post_save',
      targetId: postId,
    }).catch(() => undefined);
  }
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
  const data = {
    targetType: payload.targetType,
    targetId: payload.targetId,
    authorId: actor.id,
    text: payload.text.trim(),
    ...(payload.parentCommentId ? { parentCommentId: payload.parentCommentId } : {}),
    likesCount: 0,
    createdAtMs: now,
  };
  const ref = await addDoc(collection(firestore, 'comments'), data);

  const coll =
    payload.targetType === 'post'
      ? 'posts'
      : payload.targetType === 'project'
      ? 'projects'
      : payload.targetType === 'challenge_submission'
      ? 'challenge_submissions'
      : null;
  if (coll) {
    await updateDoc(doc(firestore, coll, payload.targetId), {
      commentsCount: increment(1),
    }).catch(() => undefined);
  }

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
    recordAnalyticsEvent({
      ownerId: payload.targetOwnerId,
      actorId: actor.id,
      kind: 'post_comment',
      targetId: payload.targetId,
    }).catch(() => undefined);
  }
  return { id: ref.id, ...data };
}

export async function deleteComment(comment: CommentItem): Promise<void> {
  const firestore = requireDb();
  await deleteDoc(doc(firestore, 'comments', comment.id));
  if (comment.targetType === 'post') {
    await updateDoc(doc(firestore, 'posts', comment.targetId), {
      commentsCount: increment(-1),
    }).catch(() => undefined);
  }
}

export async function incrementPostShare(postId: string, ownerId: string, actorId: string): Promise<void> {
  if (!db) return;
  await updateDoc(doc(db, 'posts', postId), { sharesCount: increment(1) }).catch(() => undefined);
  if (ownerId && ownerId !== actorId) {
    recordAnalyticsEvent({ ownerId, actorId, kind: 'post_share', targetId: postId }).catch(() => undefined);
  }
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
  const ref = await addDoc(collection(firestore, 'communities'), data);
  await setDoc(doc(firestore, 'community_members', `${ref.id}_${creator.id}`), {
    communityId: ref.id,
    userId: creator.id,
    role: 'admin',
    joinedAtMs: now,
  });
  return { id: ref.id, ...data };
}

export async function toggleCommunityMembership(
  communityId: string,
  uid: string,
  currentlyJoined: boolean
): Promise<void> {
  const firestore = requireDb();
  const memRef = doc(firestore, 'community_members', `${communityId}_${uid}`);
  const commRef = doc(firestore, 'communities', communityId);
  const batch = writeBatch(firestore);
  if (currentlyJoined) {
    batch.delete(memRef);
    batch.update(commRef, { memberCount: increment(-1), updatedAtMs: Date.now() });
  } else {
    batch.set(memRef, {
      communityId,
      userId: uid,
      role: 'member',
      joinedAtMs: Date.now(),
    });
    batch.update(commRef, { memberCount: increment(1), updatedAtMs: Date.now() });
  }
  await batch.commit();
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
  const ref = await addDoc(collection(firestore, 'projects'), data);
  await setDoc(doc(firestore, 'project_members', `${ref.id}_${creator.id}`), {
    projectId: ref.id,
    userId: creator.id,
    joinedAtMs: now,
  });
  return { id: ref.id, ...data };
}

export async function toggleProjectMembership(
  projectId: string,
  uid: string,
  currentlyJoined: boolean
): Promise<void> {
  const firestore = requireDb();
  const memRef = doc(firestore, 'project_members', `${projectId}_${uid}`);
  const projRef = doc(firestore, 'projects', projectId);
  const batch = writeBatch(firestore);
  if (currentlyJoined) {
    batch.delete(memRef);
    batch.update(projRef, { contributorCount: increment(-1), updatedAtMs: Date.now() });
  } else {
    batch.set(memRef, { projectId, userId: uid, joinedAtMs: Date.now() });
    batch.update(projRef, { contributorCount: increment(1), updatedAtMs: Date.now() });
  }
  await batch.commit();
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
  const ref = await addDoc(collection(firestore, 'events'), data);
  await setDoc(doc(firestore, 'event_registrations', `${ref.id}_${organizer.id}`), {
    eventId: ref.id,
    userId: organizer.id,
    status: 'registered',
    createdAtMs: now,
  });
  return { id: ref.id, ...data };
}

export async function toggleEventRegistration(
  eventId: string,
  uid: string,
  currentlyRegistered: boolean
): Promise<void> {
  const firestore = requireDb();
  const regRef = doc(firestore, 'event_registrations', `${eventId}_${uid}`);
  const evRef = doc(firestore, 'events', eventId);
  const batch = writeBatch(firestore);
  if (currentlyRegistered) {
    batch.delete(regRef);
    batch.update(evRef, { participantCount: increment(-1), updatedAtMs: Date.now() });
  } else {
    batch.set(regRef, { eventId, userId: uid, status: 'registered', createdAtMs: Date.now() });
    batch.update(evRef, { participantCount: increment(1), updatedAtMs: Date.now() });
  }
  await batch.commit();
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
  const ref = await addDoc(collection(firestore, 'challenges'), data);
  await setDoc(doc(firestore, 'challenge_participants', `${ref.id}_${organizer.id}`), {
    challengeId: ref.id,
    userId: organizer.id,
    joinedAtMs: now,
  });
  return { id: ref.id, ...data };
}

export async function toggleChallengeParticipation(
  challengeId: string,
  uid: string,
  currentlyJoined: boolean
): Promise<void> {
  const firestore = requireDb();
  const partRef = doc(firestore, 'challenge_participants', `${challengeId}_${uid}`);
  const chRef = doc(firestore, 'challenges', challengeId);
  const batch = writeBatch(firestore);
  if (currentlyJoined) {
    batch.delete(partRef);
    batch.update(chRef, { participantsCount: increment(-1), updatedAtMs: Date.now() });
  } else {
    batch.set(partRef, { challengeId, userId: uid, joinedAtMs: Date.now() });
    batch.update(chRef, { participantsCount: increment(1), updatedAtMs: Date.now() });
  }
  await batch.commit();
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
  const ref = await addDoc(collection(firestore, 'challenge_submissions'), data);
  await updateDoc(doc(firestore, 'challenges', payload.challengeId), {
    submissionsCount: increment(1),
    updatedAtMs: now,
  }).catch(() => undefined);
  return { id: ref.id, ...data };
}

// =============================================================================
// Dedicated Real-Time Messaging & Message Requests
// =============================================================================

export function buildConversationId(uidA: string, uidB: string): string {
  return [uidA, uidB].sort().join('__');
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

export async function getOrCreateDirectConversation(
  initiator: UserProfile,
  recipientId: string,
  initiatorFollowsRecipient: boolean,
  contextLabel?: string
): Promise<Conversation> {
  const firestore = requireDb();
  const convId = buildConversationId(initiator.id, recipientId);
  const convRef = doc(firestore, 'conversations', convId);
  const existing = await getDoc(convRef);
  if (existing.exists()) {
    return { id: existing.id, ...existing.data() } as Conversation;
  }
  const now = Date.now();
  const data: Omit<Conversation, 'id'> = {
    participantIds: [initiator.id, recipientId].sort(),
    initiatorId: initiator.id,
    status: initiatorFollowsRecipient ? 'accepted' : 'pending',
    contextType: 'direct',
    contextLabel: contextLabel || '',
    lastMessageText: '',
    lastMessageAtMs: now,
    unreadBy: { [initiator.id]: 0, [recipientId]: 0 },
    readAtBy: { [initiator.id]: now, [recipientId]: 0 },
    createdAtMs: now,
    updatedAtMs: now,
  };
  await setDoc(convRef, data);
  return { id: convId, ...data };
}

export async function respondToMessageRequest(
  conversationId: string,
  decision: 'accepted' | 'declined'
): Promise<void> {
  const firestore = requireDb();
  await updateDoc(doc(firestore, 'conversations', conversationId), {
    status: decision,
    updatedAtMs: Date.now(),
  });
}

export function subscribeMessages(
  conversationId: string,
  pageLimit: number,
  onChange: (items: MessageItem[]) => void
): Unsubscribe {
  const firestore = requireDb();
  const q = query(
    collection(firestore, 'conversations', conversationId, 'messages'),
    orderBy('createdAtMs', 'asc'),
    limit(pageLimit)
  );
  return onSnapshot(q, (snap) => {
    onChange(snap.docs.map((d) => ({ id: d.id, ...d.data() } as MessageItem)));
  });
}

export async function sendMessage(
  conversation: Conversation,
  sender: UserProfile,
  payload: { text: string; imageUrl?: string }
): Promise<void> {
  const firestore = requireDb();
  const recipientId = conversation.participantIds.find((id) => id !== sender.id);
  const now = Date.now();
  const msgData = {
    conversationId: conversation.id,
    senderId: sender.id,
    text: payload.text.trim(),
    ...(payload.imageUrl ? { imageUrl: payload.imageUrl } : {}),
    createdAtMs: now,
    readBy: [sender.id],
  };
  await addDoc(collection(firestore, 'conversations', conversation.id, 'messages'), msgData);

  const preview = payload.text.trim() || 'Shared an image';
  const updateData: Record<string, unknown> = {
    lastMessageText: preview.slice(0, 140),
    lastMessageSenderId: sender.id,
    lastMessageAtMs: now,
    updatedAtMs: now,
    [`readAtBy.${sender.id}`]: now,
  };
  if (recipientId) {
    updateData[`unreadBy.${recipientId}`] = increment(1);
  }
  await updateDoc(doc(firestore, 'conversations', conversation.id), updateData);

  if (recipientId) {
    createNotification({
      recipientId,
      actorId: sender.id,
      kind: conversation.status === 'pending' ? 'message_request' : 'message',
      title:
        conversation.status === 'pending'
          ? `Message request from ${sender.name}`
          : `New message from ${sender.name}`,
      body: preview.slice(0, 100),
      targetRoute: 'messages',
      targetId: conversation.id,
    }).catch(() => undefined);
  }
}

export async function markConversationRead(conversationId: string, uid: string): Promise<void> {
  if (!db) return;
  await updateDoc(doc(db, 'conversations', conversationId), {
    [`unreadBy.${uid}`]: 0,
    [`readAtBy.${uid}`]: Date.now(),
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
  await addDoc(collection(db, 'analytics_events'), {
    ...payload,
    createdAtMs: Date.now(),
  });
  if (payload.kind === 'post_view') {
    await updateDoc(doc(db, 'posts', payload.targetId), { viewsCount: increment(1) }).catch(
      () => undefined
    );
  }
  if (payload.kind === 'profile_view') {
    await updateDoc(doc(db, 'users', payload.targetId), { profileViewsCount: increment(1) }).catch(
      () => undefined
    );
  }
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
