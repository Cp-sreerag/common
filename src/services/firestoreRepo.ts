import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  startAfter,
  updateDoc,
  where,
  type DocumentSnapshot,
  type QueryConstraint,
} from 'firebase/firestore';
import type {
  Community,
  Discussion,
  Experience,
  Project,
  Showcase,
  UserProfile,
} from '../types';
import { db, isFirebaseConfigured } from './firebase';

/**
 * Firestore repository helpers for authenticated & paginated reads/writes.
 * Every public read gracefully returns null/empty when Firebase isn't configured
 * so guest browsing stays clean without pretending server persistence happened.
 */

export interface PaginatedResult<T> {
  items: T[];
  lastDoc: DocumentSnapshot | null;
  hasMore: boolean;
}

const DEFAULT_PAGE_SIZE = 10;

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  if (!isFirebaseConfigured || !db) return null;
  const snap = await getDoc(doc(db, 'users', uid));
  if (!snap.exists()) return null;
  return { id: snap.id, ...(snap.data() as Omit<UserProfile, 'id'>) };
}

export async function upsertUserProfile(profile: UserProfile): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  const { id, ...rest } = profile;
  await setDoc(
    doc(db, 'users', id),
    {
      ...rest,
      country: 'India',
      updatedAtMs: Date.now(),
    },
    { merge: true }
  );
}

export async function fetchPublicCollectionPage<T extends { id: string }>(
  collectionName: 'discussions' | 'projects' | 'events' | 'posts' | 'communities',
  opts?: {
    pageSize?: number;
    cursor?: DocumentSnapshot | null;
    category?: string;
    communityId?: string;
  }
): Promise<PaginatedResult<T>> {
  if (!isFirebaseConfigured || !db) {
    return { items: [], lastDoc: null, hasMore: false };
  }
  const size = opts?.pageSize ?? DEFAULT_PAGE_SIZE;
  const constraints: QueryConstraint[] = [];
  if (opts?.category && opts.category !== 'All') {
    constraints.push(where('category', '==', opts.category));
  }
  if (opts?.communityId) {
    constraints.push(where('communityId', '==', opts.communityId));
  }
  constraints.push(orderBy('createdAtMs', 'desc'));
  if (opts?.cursor) constraints.push(startAfter(opts.cursor));
  constraints.push(limit(size));

  const snap = await getDocs(query(collection(db, collectionName), ...constraints));
  const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }) as T);
  return {
    items,
    lastDoc: snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null,
    hasMore: snap.docs.length === size,
  };
}

export async function saveDiscussionToCloud(item: Discussion): Promise<string | null> {
  if (!isFirebaseConfigured || !db) return null;
  const { id: _ignored, ...rest } = item;
  const ref = await addDoc(collection(db, 'discussions'), {
    ...rest,
    createdAtMs: Date.now(),
    updatedAtMs: Date.now(),
  });
  return ref.id;
}

export async function saveProjectToCloud(item: Project): Promise<string | null> {
  if (!isFirebaseConfigured || !db) return null;
  const { id: _ignored, ...rest } = item;
  const ref = await addDoc(collection(db, 'projects'), {
    ...rest,
    createdAtMs: Date.now(),
    updatedAtMs: Date.now(),
  });
  return ref.id;
}

export async function saveEventToCloud(item: Experience): Promise<string | null> {
  if (!isFirebaseConfigured || !db) return null;
  const { id: _ignored, ...rest } = item;
  const ref = await addDoc(collection(db, 'events'), {
    ...rest,
    createdAtMs: Date.now(),
    updatedAtMs: Date.now(),
  });
  return ref.id;
}

export async function saveShowcaseToCloud(item: Showcase): Promise<string | null> {
  if (!isFirebaseConfigured || !db) return null;
  const { id: _ignored, ...rest } = item;
  const ref = await addDoc(collection(db, 'posts'), {
    ...rest,
    createdAtMs: Date.now(),
    updatedAtMs: Date.now(),
  });
  return ref.id;
}

export async function saveCommunityToCloud(item: Community): Promise<string | null> {
  if (!isFirebaseConfigured || !db) return null;
  const { id: _ignored, ...rest } = item;
  const ref = await addDoc(collection(db, 'communities'), {
    ...rest,
    createdAtMs: Date.now(),
    updatedAtMs: Date.now(),
  });
  return ref.id;
}

export async function addCommentToCloud(payload: {
  targetType: 'discussion' | 'showcase' | 'project';
  targetId: string;
  authorId: string;
  text: string;
}): Promise<string | null> {
  if (!isFirebaseConfigured || !db) return null;
  const ref = await addDoc(collection(db, 'comments'), {
    ...payload,
    createdAtMs: Date.now(),
  });
  return ref.id;
}

export async function toggleBookmarkInCloud(
  userId: string,
  itemId: string,
  active: boolean
): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  const key = `${userId}_${itemId}`;
  const ref = doc(db, 'bookmarks', key);
  if (active) {
    await setDoc(ref, { userId, itemId, createdAtMs: Date.now() });
  } else {
    await deleteDoc(ref);
  }
}

export async function submitReportToCloud(payload: {
  reporterId: string;
  targetType: 'user' | 'discussion' | 'showcase' | 'project' | 'event' | 'community';
  targetId: string;
  reason: string;
}): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  await addDoc(collection(db, 'reports'), {
    ...payload,
    createdAtMs: Date.now(),
  });
}

export async function toggleBlockInCloud(
  blockerId: string,
  blockedUserId: string,
  blocked: boolean
): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  const ref = doc(db, 'blocks', `${blockerId}_${blockedUserId}`);
  if (blocked) {
    await setDoc(ref, { blockerId, blockedUserId, createdAtMs: Date.now() });
  } else {
    await deleteDoc(ref);
  }
}

export async function saveThemePreference(uid: string, theme: 'light' | 'dark'): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  const firestore = db;
  await updateDoc(doc(firestore, 'user_private', uid), { theme }).catch(async () => {
    await setDoc(doc(firestore, 'user_private', uid), { theme }, { merge: true });
  });
}
