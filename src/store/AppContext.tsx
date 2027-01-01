import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  EmailAuthProvider,
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  updateProfile,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  auth,
  googleProvider,
  isFirebaseConfigured,
  mapAuthError,
} from '../services/firebase';
import {
  checkIsModerator,
  createOrClaimUserProfile,
  createSafetyReport,
  deleteUserAccountRecords,
  getBlockedUserIds,
  getFollowingIds,
  getUserBookmarkIds,
  getUserChallengeIds,
  getUserCommunityIds,
  getUserEventIds,
  getUserProfile,
  getUserProjectIds,
  getUserReactionIds,
  getUsersByIds,
  markAllNotificationsRead as fsMarkAllNotifsRead,
  markNotificationRead as fsMarkNotifRead,
  setUserBlock,
  subscribeConversations,
  subscribeNotifications,
  toggleBookmark as fsToggleBookmark,
  toggleChallengeParticipation as fsToggleChallenge,
  toggleCommunityMembership as fsToggleCommunity,
  toggleEventRegistration as fsToggleEvent,
  toggleFollowUser as fsToggleFollow,
  toggleProjectMembership as fsToggleProject,
  toggleReaction as fsToggleReaction,
  updateUserProfileFields,
} from '../services/firestoreService';
import {
  hideNativeSplash,
  isNativePlatform,
  subscribeHardwareBack,
  subscribeNetworkStatus,
  syncNativeStatusBar,
} from '../services/nativeBridge';
import type {
  Conversation,
  NotificationItem,
  RoutePath,
  RouteState,
  SafetyReport,
  ToastItem,
  UserProfile,
} from '../types';
import type { ConfirmOptions } from '../components/common/ConfirmModal';

const THEME_KEY = 'common_theme_v3';
const LOW_BW_KEY = 'common_low_bw_v3';

const VALID_ROUTES: Record<string, RoutePath> = {
  '': 'home',
  home: 'home',
  explore: 'explore',
  discover: 'explore',
  communities: 'communities',
  messages: 'messages',
  inbox: 'messages',
  profile: 'profile',
  challenges: 'challenges',
  analytics: 'analytics',
  notifications: 'notifications',
  settings: 'settings',
  moderation: 'moderation',
};

const parseHashRoute = (): RouteState => {
  const raw = window.location.hash.replace(/^#/, '') || '/';
  const parts = raw.split('/').filter(Boolean);
  if (parts.length === 0) return { path: 'home' };
  const [first, second] = parts;
  if (first === 'communities' && second) return { path: 'community-detail', id: second };
  if (first === 'challenges' && second) return { path: 'challenge-detail', id: second };
  if (first === 'profile' && second) return { path: 'user-profile', id: second };
  if ((first === 'messages' || first === 'inbox') && second) {
    return { path: 'messages', id: second };
  }
  return { path: VALID_ROUTES[first] || 'home' };
};

const routeToHash = (route: RouteState): string => {
  switch (route.path) {
    case 'home':
      return '#/';
    case 'explore':
      return '#/explore';
    case 'communities':
      return '#/communities';
    case 'community-detail':
      return `#/communities/${route.id || ''}`;
    case 'messages':
      return route.id ? `#/messages/${route.id}` : '#/messages';
    case 'profile':
      return '#/profile';
    case 'user-profile':
      return `#/profile/${route.id || ''}`;
    case 'challenges':
      return '#/challenges';
    case 'challenge-detail':
      return `#/challenges/${route.id || ''}`;
    case 'analytics':
      return '#/analytics';
    case 'notifications':
      return '#/notifications';
    case 'settings':
      return '#/settings';
    case 'moderation':
      return '#/moderation';
    default:
      return '#/';
  }
};

export interface ReportTarget {
  targetType: SafetyReport['targetType'];
  targetId: string;
  targetOwnerId?: string;
  targetLabel: string;
}

interface AppContextValue {
  // Auth & identity
  firebaseUser: FirebaseUser | null;
  currentUser: UserProfile | null;
  isAuthenticated: boolean;
  isModerator: boolean;
  authLoading: boolean;
  authBusy: boolean;
  authError: string;
  needsOnboarding: boolean;
  isFirebaseConfigured: boolean;
  clearAuthError: () => void;
  loginWithEmail: (email: string, password: string) => Promise<boolean>;
  registerWithEmail: (payload: {
    name: string;
    username: string;
    email: string;
    password: string;
    location: string;
    interests: string[];
  }) => Promise<boolean>;
  completeOnboarding: (payload: {
    name: string;
    username: string;
    location: string;
    bio?: string;
    interests: string[];
  }) => Promise<boolean>;
  loginWithGoogle: () => Promise<boolean>;
  sendPasswordReset: (email: string) => Promise<boolean>;
  resendVerification: () => Promise<void>;
  refreshFirebaseUser: () => Promise<void>;
  changePassword: (newPassword: string) => Promise<boolean>;
  logout: () => Promise<void>;
  deleteAccount: (password?: string) => Promise<void>;
  updateCurrentProfile: (patch: Partial<UserProfile>) => Promise<void>;

  // Live relationships & caches
  userCache: Record<string, UserProfile>;
  ensureUsers: (uids: string[]) => Promise<void>;
  getCachedUser: (uid: string) => UserProfile | undefined;
  followingIds: string[];
  likedIds: string[];
  savedIds: string[];
  joinedCommunityIds: string[];
  joinedProjectIds: string[];
  registeredEventIds: string[];
  joinedChallengeIds: string[];
  blockedUserIds: string[];
  conversations: Conversation[];
  notifications: NotificationItem[];
  unreadMessagesCount: number;
  unreadNotificationsCount: number;

  // Live actions
  toggleFollow: (targetUserId: string) => Promise<void>;
  toggleLike: (
    coll: 'posts' | 'projects' | 'challenge_submissions' | 'comments',
    targetId: string,
    ownerId: string
  ) => Promise<boolean>;
  toggleSavePost: (postId: string, ownerId: string) => Promise<boolean>;
  toggleJoinCommunity: (communityId: string) => Promise<boolean>;
  toggleJoinProject: (projectId: string) => Promise<boolean>;
  toggleRegisterEvent: (eventId: string) => Promise<boolean>;
  toggleJoinChallenge: (challengeId: string) => Promise<boolean>;
  blockUser: (targetUserId: string) => Promise<void>;
  unblockUser: (targetUserId: string) => Promise<void>;
  submitReport: (target: ReportTarget, reason: string) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;

  // Navigation & UI Chrome
  route: RouteState;
  navigate: (path: RoutePath, id?: string) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  lowBandwidthMode: boolean;
  toggleLowBandwidth: () => void;
  isOnline: boolean;
  toasts: ToastItem[];
  showToast: (message: string, tone?: ToastItem['tone']) => void;
  shareTarget: { title: string; subtitle: string; hash: string } | null;
  openShare: (target: { title: string; subtitle: string; hash: string } | null) => void;
  reportTarget: ReportTarget | null;
  openReport: (target: ReportTarget | null) => void;
  confirmOptions: ConfirmOptions | null;
  requestConfirm: (opts: ConfirmOptions) => void;
  closeConfirm: () => void;
  refreshTrigger: number;
  bumpRefresh: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [isModerator, setIsModerator] = useState(false);
  const [authLoading, setAuthLoading] = useState<boolean>(isFirebaseConfigured);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [needsOnboarding, setNeedsOnboarding] = useState(false);

  const [userCache, setUserCache] = useState<Record<string, UserProfile>>({});
  const [followingIds, setFollowingIds] = useState<string[]>([]);
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [joinedCommunityIds, setJoinedCommunityIds] = useState<string[]>([]);
  const [joinedProjectIds, setJoinedProjectIds] = useState<string[]>([]);
  const [registeredEventIds, setRegisteredEventIds] = useState<string[]>([]);
  const [joinedChallengeIds, setJoinedChallengeIds] = useState<string[]>([]);
  const [blockedUserIds, setBlockedUserIds] = useState<string[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const [route, setRoute] = useState<RouteState>(parseHashRoute);
  const [theme, setTheme] = useState<'light' | 'dark'>(() =>
    localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light'
  );
  const [lowBandwidthMode, setLowBandwidthMode] = useState<boolean>(
    () => localStorage.getItem(LOW_BW_KEY) === '1'
  );
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [shareTarget, setShareTarget] = useState<{
    title: string;
    subtitle: string;
    hash: string;
  } | null>(null);
  const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null);
  const [confirmOptions, setConfirmOptions] = useState<ConfirmOptions | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const showToast = useCallback((message: string, tone: ToastItem['tone'] = 'default') => {
    const id = `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const bumpRefresh = useCallback(() => setRefreshTrigger((n) => n + 1), []);

  // Theme & native status bar
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_KEY, theme);
    syncNativeStatusBar(theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem(LOW_BW_KEY, lowBandwidthMode ? '1' : '0');
  }, [lowBandwidthMode]);

  useEffect(() => {
    hideNativeSplash();
  }, []);

  useEffect(() => subscribeNetworkStatus(setIsOnline), []);

  useEffect(() => {
    const onHash = () => setRoute(parseHashRoute());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    return subscribeHardwareBack(() => {
      if (confirmOptions) {
        setConfirmOptions(null);
        return true;
      }
      if (reportTarget) {
        setReportTarget(null);
        return true;
      }
      if (shareTarget) {
        setShareTarget(null);
        return true;
      }
      if (route.path !== 'home') {
        const next: RouteState = { path: 'home' };
        setRoute(next);
        window.location.hash = '#/';
        return true;
      }
      return false;
    });
  }, [confirmOptions, reportTarget, shareTarget, route.path]);

  // Clear all user-specific client state cleanly on logout / account switch
  const resetSessionState = useCallback(() => {
    setCurrentUser(null);
    setIsModerator(false);
    setNeedsOnboarding(false);
    setFollowingIds([]);
    setLikedIds([]);
    setSavedIds([]);
    setJoinedCommunityIds([]);
    setJoinedProjectIds([]);
    setRegisteredEventIds([]);
    setJoinedChallengeIds([]);
    setBlockedUserIds([]);
    setConversations([]);
    setNotifications([]);
  }, []);

  // Load authenticated user's profile + relationships from Firestore
  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setAuthLoading(false);
      return;
    }

    let unsubConvs: (() => void) | undefined;
    let unsubNotifs: (() => void) | undefined;

    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      unsubConvs?.();
      unsubNotifs?.();
      setFirebaseUser(user);

      if (!user) {
        resetSessionState();
        setAuthLoading(false);
        return;
      }

      try {
        const [profile, modFlag] = await Promise.all([
          getUserProfile(user.uid),
          checkIsModerator(user.uid),
        ]);
        setIsModerator(modFlag);

        if (!profile) {
          setNeedsOnboarding(true);
          setCurrentUser(null);
        } else {
          setNeedsOnboarding(false);
          setCurrentUser(profile);
          setUserCache((prev) => ({ ...prev, [profile.id]: profile }));
        }

        // Hydrate relationship IDs in parallel
        const [fIds, lIds, sIds, cIds, pIds, eIds, chIds, bIds] = await Promise.all([
          getFollowingIds(user.uid).catch(() => []),
          getUserReactionIds(user.uid).catch(() => []),
          getUserBookmarkIds(user.uid).catch(() => []),
          getUserCommunityIds(user.uid).catch(() => []),
          getUserProjectIds(user.uid).catch(() => []),
          getUserEventIds(user.uid).catch(() => []),
          getUserChallengeIds(user.uid).catch(() => []),
          getBlockedUserIds(user.uid).catch(() => []),
        ]);
        setFollowingIds(fIds);
        setLikedIds(lIds);
        setSavedIds(sIds);
        setJoinedCommunityIds(cIds);
        setJoinedProjectIds(pIds);
        setRegisteredEventIds(eIds);
        setJoinedChallengeIds(chIds);
        setBlockedUserIds(bIds);

        // Live subscriptions for Messages & Notifications
        unsubConvs = subscribeConversations(user.uid, (list) => {
          setConversations(list);
          const otherIds = list
            .flatMap((c) => c.participantIds)
            .filter((id) => id !== user.uid);
          if (otherIds.length) {
            getUsersByIds(otherIds).then((map) =>
              setUserCache((prev) => ({ ...prev, ...map }))
            );
          }
        });
        unsubNotifs = subscribeNotifications(user.uid, (list) => {
          setNotifications(list);
        });
      } catch (err) {
        console.error('Session hydration failed:', err);
        showToast('Could not load your account data. Please check your connection.', 'error');
      } finally {
        setAuthLoading(false);
      }
    });

    return () => {
      unsubAuth();
      unsubConvs?.();
      unsubNotifs?.();
    };
  }, [resetSessionState, showToast]);

  const ensureUsers = useCallback(
    async (uids: string[]) => {
      const missing = Array.from(new Set(uids.filter((id) => id && !userCache[id])));
      if (missing.length === 0) return;
      const fetched = await getUsersByIds(missing);
      if (Object.keys(fetched).length > 0) {
        setUserCache((prev) => ({ ...prev, ...fetched }));
      }
    },
    [userCache]
  );

  const getCachedUser = useCallback((uid: string) => userCache[uid], [userCache]);

  const navigate = useCallback((path: RoutePath, id?: string) => {
    const next: RouteState = { path, id };
    setRoute(next);
    const hash = routeToHash(next);
    if (window.location.hash !== hash) {
      window.location.hash = hash;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Auth Methods
  const loginWithEmail = useCallback(
    async (email: string, password: string): Promise<boolean> => {
      if (!auth) return false;
      setAuthBusy(true);
      setAuthError('');
      try {
        await signInWithEmailAndPassword(auth, email.trim(), password);
        showToast('Signed in successfully', 'success');
        return true;
      } catch (err) {
        setAuthError(mapAuthError((err as { code?: string })?.code || ''));
        return false;
      } finally {
        setAuthBusy(false);
      }
    },
    [showToast]
  );

  const registerWithEmail = useCallback(
    async (payload: {
      name: string;
      username: string;
      email: string;
      password: string;
      location: string;
      interests: string[];
    }): Promise<boolean> => {
      if (!auth) return false;
      setAuthBusy(true);
      setAuthError('');
      try {
        const cred = await createUserWithEmailAndPassword(
          auth,
          payload.email.trim(),
          payload.password
        );
        await updateProfile(cred.user, { displayName: payload.name.trim() });
        const profile = await createOrClaimUserProfile(cred.user.uid, {
          name: payload.name,
          username: payload.username,
          location: payload.location,
          interests: payload.interests,
        });
        await sendEmailVerification(cred.user).catch(() => undefined);
        setCurrentUser(profile);
        setUserCache((prev) => ({ ...prev, [profile.id]: profile }));
        setNeedsOnboarding(false);
        showToast(`Welcome to COMMON! Your ID is ${profile.commonId}`, 'success');
        return true;
      } catch (err) {
        const msg = (err as Error)?.message || '';
        const code = (err as { code?: string })?.code || '';
        if (msg.includes('already taken') || msg.includes('Username must')) {
          setAuthError(msg);
        } else {
          setAuthError(mapAuthError(code || msg));
        }
        return false;
      } finally {
        setAuthBusy(false);
      }
    },
    [showToast]
  );

  const completeOnboarding = useCallback(
    async (payload: {
      name: string;
      username: string;
      location: string;
      bio?: string;
      interests: string[];
    }): Promise<boolean> => {
      if (!firebaseUser) return false;
      setAuthBusy(true);
      setAuthError('');
      try {
        const profile = await createOrClaimUserProfile(firebaseUser.uid, {
          ...payload,
          photoURL: firebaseUser.photoURL || undefined,
        });
        await updateProfile(firebaseUser, { displayName: payload.name.trim() }).catch(
          () => undefined
        );
        setCurrentUser(profile);
        setUserCache((prev) => ({ ...prev, [profile.id]: profile }));
        setNeedsOnboarding(false);
        showToast(`Profile ready · ID ${profile.commonId}`, 'success');
        return true;
      } catch (err) {
        setAuthError((err as Error)?.message || 'Could not complete profile setup.');
        return false;
      } finally {
        setAuthBusy(false);
      }
    },
    [firebaseUser, showToast]
  );

  const loginWithGoogle = useCallback(async (): Promise<boolean> => {
    if (!auth || !googleProvider) return false;
    if (isNativePlatform()) {
      setAuthError('Please use email & password inside the Android app.');
      return false;
    }
    setAuthBusy(true);
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
      return true;
    } catch (err) {
      setAuthError(mapAuthError((err as { code?: string })?.code || ''));
      return false;
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const sendPasswordReset = useCallback(async (email: string): Promise<boolean> => {
    if (!auth) return false;
    setAuthBusy(true);
    setAuthError('');
    try {
      await sendPasswordResetEmail(auth, email.trim());
      return true;
    } catch (err) {
      setAuthError(mapAuthError((err as { code?: string })?.code || ''));
      return false;
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const resendVerification = useCallback(async () => {
    if (!firebaseUser) return;
    try {
      await sendEmailVerification(firebaseUser);
      showToast('Verification email sent. Check your inbox.', 'success');
    } catch (err) {
      showToast(mapAuthError((err as { code?: string })?.code || ''), 'error');
    }
  }, [firebaseUser, showToast]);

  const refreshFirebaseUser = useCallback(async () => {
    if (!firebaseUser) return;
    await firebaseUser.reload();
    setFirebaseUser(auth?.currentUser || null);
    if (auth?.currentUser?.emailVerified) {
      showToast('Email verified!', 'success');
    } else {
      showToast('Email not verified yet — please click the link in your inbox.');
    }
  }, [firebaseUser, showToast]);

  const changePassword = useCallback(
    async (newPassword: string): Promise<boolean> => {
      if (!firebaseUser) return false;
      try {
        await updatePassword(firebaseUser, newPassword);
        showToast('Password updated successfully', 'success');
        return true;
      } catch (err) {
        showToast(mapAuthError((err as { code?: string })?.code || ''), 'error');
        return false;
      }
    },
    [firebaseUser, showToast]
  );

  const logout = useCallback(async () => {
    if (auth) await signOut(auth).catch(() => undefined);
    resetSessionState();
    setRoute({ path: 'home' });
    window.location.hash = '#/';
    showToast('Signed out');
  }, [resetSessionState, showToast]);

  const deleteAccount = useCallback(
    async (password?: string) => {
      if (!firebaseUser || !currentUser) return;
      try {
        // Step 1: ALWAYS re-authenticate FIRST before deleting ANY data.
        // Prevents wiping Firestore profile/username if Auth rejects deleteUser
        // with auth/requires-recent-login.
        const providerId = firebaseUser.providerData[0]?.providerId || 'password';
        if (providerId === 'google.com') {
          if (isNativePlatform()) {
            throw new Error(
              'Please sign out and sign back in, or delete your Google-linked account from the web app.'
            );
          }
          if (!googleProvider) throw new Error('Google sign-in is not configured.');
          await reauthenticateWithPopup(firebaseUser, googleProvider);
        } else {
          if (!firebaseUser.email || !password) {
            throw new Error('Please enter your current password to confirm account deletion.');
          }
          const credential = EmailAuthProvider.credential(firebaseUser.email, password);
          await reauthenticateWithCredential(firebaseUser, credential);
        }

        // Step 2: Confirm fresh ID token is valid before starting deletions.
        await firebaseUser.getIdToken(true);

        // Step 3: Delete owner identity docs while Auth context is still active.
        // (For full recursive deletion of posts/messages/Storage, see functions/deleteMyAccount.)
        await deleteUserAccountRecords(currentUser.id, currentUser.usernameLower);

        // Step 4: Delete Firebase Auth user immediately with fresh credential.
        await deleteUser(firebaseUser);

        resetSessionState();
        setRoute({ path: 'home' });
        window.location.hash = '#/';
        showToast('Account deleted permanently');
      } catch (err) {
        const code = (err as { code?: string })?.code || '';
        const msg = code ? mapAuthError(code) : (err as Error)?.message || 'Account deletion failed.';
        showToast(msg, 'error');
        throw err;
      }
    },
    [firebaseUser, currentUser, resetSessionState, showToast]
  );

  const updateCurrentProfile = useCallback(
    async (patch: Partial<UserProfile>) => {
      if (!currentUser) return;
      await updateUserProfileFields(currentUser.id, patch);
      const updated = { ...currentUser, ...patch, updatedAtMs: Date.now() };
      setCurrentUser(updated);
      setUserCache((prev) => ({ ...prev, [updated.id]: updated }));
      showToast('Profile saved', 'success');
    },
    [currentUser, showToast]
  );

  // Social Actions (All real Firestore writes!)
  const toggleFollow = useCallback(
    async (targetUserId: string) => {
      if (!currentUser || targetUserId === currentUser.id) return;
      const isFollowing = followingIds.includes(targetUserId);
      setFollowingIds((prev) =>
        isFollowing ? prev.filter((id) => id !== targetUserId) : [...prev, targetUserId]
      );
      try {
        await fsToggleFollow(currentUser, targetUserId, isFollowing);
        setCurrentUser((prev) =>
          prev
            ? { ...prev, followingCount: Math.max(0, prev.followingCount + (isFollowing ? -1 : 1)) }
            : prev
        );
        setUserCache((prev) => {
          const t = prev[targetUserId];
          if (!t) return prev;
          return {
            ...prev,
            [targetUserId]: {
              ...t,
              followerCount: Math.max(0, t.followerCount + (isFollowing ? -1 : 1)),
            },
          };
        });
        showToast(isFollowing ? 'Unfollowed' : 'Following');
      } catch (err) {
        setFollowingIds((prev) =>
          isFollowing ? [...prev, targetUserId] : prev.filter((id) => id !== targetUserId)
        );
        showToast((err as Error)?.message || 'Could not update follow state.', 'error');
      }
    },
    [currentUser, followingIds, showToast]
  );

  const toggleLike = useCallback(
    async (
      coll: 'posts' | 'projects' | 'challenge_submissions' | 'comments',
      targetId: string,
      ownerId: string
    ): Promise<boolean> => {
      if (!currentUser) return false;
      const already = likedIds.includes(targetId);
      setLikedIds((prev) =>
        already ? prev.filter((id) => id !== targetId) : [...prev, targetId]
      );
      try {
        await fsToggleReaction(currentUser, coll, targetId, ownerId, already);
        return !already;
      } catch {
        setLikedIds((prev) =>
          already ? [...prev, targetId] : prev.filter((id) => id !== targetId)
        );
        showToast('Could not update reaction.', 'error');
        return already;
      }
    },
    [currentUser, likedIds, showToast]
  );

  const toggleSavePost = useCallback(
    async (postId: string, ownerId: string): Promise<boolean> => {
      if (!currentUser) return false;
      const already = savedIds.includes(postId);
      setSavedIds((prev) => (already ? prev.filter((id) => id !== postId) : [...prev, postId]));
      try {
        await fsToggleBookmark(currentUser.id, postId, ownerId, already);
        showToast(already ? 'Removed from saved' : 'Saved');
        return !already;
      } catch {
        setSavedIds((prev) => (already ? [...prev, postId] : prev.filter((id) => id !== postId)));
        showToast('Could not save post.', 'error');
        return already;
      }
    },
    [currentUser, savedIds, showToast]
  );

  const toggleJoinCommunity = useCallback(
    async (communityId: string): Promise<boolean> => {
      if (!currentUser) return false;
      const already = joinedCommunityIds.includes(communityId);
      setJoinedCommunityIds((prev) =>
        already ? prev.filter((id) => id !== communityId) : [...prev, communityId]
      );
      try {
        await fsToggleCommunity(communityId, currentUser.id, already);
        showToast(already ? 'Left community' : 'Joined community', 'success');
        return !already;
      } catch {
        setJoinedCommunityIds((prev) =>
          already ? [...prev, communityId] : prev.filter((id) => id !== communityId)
        );
        showToast('Could not update membership.', 'error');
        return already;
      }
    },
    [currentUser, joinedCommunityIds, showToast]
  );

  const toggleJoinProject = useCallback(
    async (projectId: string): Promise<boolean> => {
      if (!currentUser) return false;
      const already = joinedProjectIds.includes(projectId);
      setJoinedProjectIds((prev) =>
        already ? prev.filter((id) => id !== projectId) : [...prev, projectId]
      );
      try {
        await fsToggleProject(projectId, currentUser.id, already);
        showToast(already ? 'Left project' : 'Joined as collaborator', 'success');
        return !already;
      } catch {
        setJoinedProjectIds((prev) =>
          already ? [...prev, projectId] : prev.filter((id) => id !== projectId)
        );
        showToast('Could not update collaboration.', 'error');
        return already;
      }
    },
    [currentUser, joinedProjectIds, showToast]
  );

  const toggleRegisterEvent = useCallback(
    async (eventId: string): Promise<boolean> => {
      if (!currentUser) return false;
      const already = registeredEventIds.includes(eventId);
      setRegisteredEventIds((prev) =>
        already ? prev.filter((id) => id !== eventId) : [...prev, eventId]
      );
      try {
        await fsToggleEvent(eventId, currentUser.id, already);
        showToast(already ? 'Registration cancelled' : 'Registered for event', 'success');
        return !already;
      } catch {
        setRegisteredEventIds((prev) =>
          already ? [...prev, eventId] : prev.filter((id) => id !== eventId)
        );
        showToast('Could not update registration.', 'error');
        return already;
      }
    },
    [currentUser, registeredEventIds, showToast]
  );

  const toggleJoinChallenge = useCallback(
    async (challengeId: string): Promise<boolean> => {
      if (!currentUser) return false;
      const already = joinedChallengeIds.includes(challengeId);
      setJoinedChallengeIds((prev) =>
        already ? prev.filter((id) => id !== challengeId) : [...prev, challengeId]
      );
      try {
        await fsToggleChallenge(challengeId, currentUser.id, already);
        showToast(already ? 'Left challenge' : 'Joined challenge!', 'success');
        return !already;
      } catch {
        setJoinedChallengeIds((prev) =>
          already ? [...prev, challengeId] : prev.filter((id) => id !== challengeId)
        );
        showToast('Could not update challenge participation.', 'error');
        return already;
      }
    },
    [currentUser, joinedChallengeIds, showToast]
  );

  const blockUser = useCallback(
    async (targetUserId: string) => {
      if (!currentUser || targetUserId === currentUser.id) return;
      await setUserBlock(currentUser.id, targetUserId, true);
      setBlockedUserIds((prev) => (prev.includes(targetUserId) ? prev : [...prev, targetUserId]));
      showToast('User blocked');
    },
    [currentUser, showToast]
  );

  const unblockUser = useCallback(
    async (targetUserId: string) => {
      if (!currentUser) return;
      await setUserBlock(currentUser.id, targetUserId, false);
      setBlockedUserIds((prev) => prev.filter((id) => id !== targetUserId));
      showToast('User unblocked');
    },
    [currentUser, showToast]
  );

  const submitReport = useCallback(
    async (target: ReportTarget, reason: string) => {
      if (!currentUser) return;
      await createSafetyReport({
        reporterId: currentUser.id,
        targetType: target.targetType,
        targetId: target.targetId,
        targetOwnerId: target.targetOwnerId,
        targetLabel: target.targetLabel,
        reason,
      });
      showToast('Report submitted. Thank you for keeping COMMON safe.', 'success');
    },
    [currentUser, showToast]
  );

  const markNotificationRead = useCallback(async (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    await fsMarkNotifRead(id);
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    await fsMarkAllNotifsRead(notifications);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    showToast('All notifications marked read');
  }, [notifications, showToast]);

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const unreadMessagesCount = useMemo(() => {
    if (!currentUser) return 0;
    return conversations.reduce((sum, c) => sum + (c.unreadBy?.[currentUser.id] || 0), 0);
  }, [conversations, currentUser]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const toggleLowBandwidth = useCallback(() => {
    setLowBandwidthMode((prev) => {
      const next = !prev;
      showToast(next ? 'Low-bandwidth mode on' : 'Full media mode restored');
      return next;
    });
  }, [showToast]);

  return (
    <AppContext.Provider
      value={{
        firebaseUser,
        currentUser,
        isAuthenticated: Boolean(firebaseUser && currentUser && !needsOnboarding),
        isModerator,
        authLoading,
        authBusy,
        authError,
        needsOnboarding,
        isFirebaseConfigured,
        clearAuthError: () => setAuthError(''),
        loginWithEmail,
        registerWithEmail,
        completeOnboarding,
        loginWithGoogle,
        sendPasswordReset,
        resendVerification,
        refreshFirebaseUser,
        changePassword,
        logout,
        deleteAccount,
        updateCurrentProfile,
        userCache,
        ensureUsers,
        getCachedUser,
        followingIds,
        likedIds,
        savedIds,
        joinedCommunityIds,
        joinedProjectIds,
        registeredEventIds,
        joinedChallengeIds,
        blockedUserIds,
        conversations,
        notifications,
        unreadMessagesCount,
        unreadNotificationsCount,
        toggleFollow,
        toggleLike,
        toggleSavePost,
        toggleJoinCommunity,
        toggleJoinProject,
        toggleRegisterEvent,
        toggleJoinChallenge,
        blockUser,
        unblockUser,
        submitReport,
        markNotificationRead,
        markAllNotificationsRead,
        route,
        navigate,
        theme,
        toggleTheme,
        lowBandwidthMode,
        toggleLowBandwidth,
        isOnline,
        toasts,
        showToast,
        shareTarget,
        openShare: setShareTarget,
        reportTarget,
        openReport: setReportTarget,
        confirmOptions,
        requestConfirm: setConfirmOptions,
        closeConfirm: () => setConfirmOptions(null),
        refreshTrigger,
        bumpRefresh,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = (): AppContextValue => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
};
