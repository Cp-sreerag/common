import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User as FirebaseUser,
} from 'firebase/auth';
import { SEED_STATE } from '../data/seedData';
import {
  auth,
  googleProvider,
  isFirebaseConfigured,
  mapAuthError,
} from '../services/firebase';
import {
  addCommentToCloud,
  fetchUserProfile,
  saveCommunityToCloud,
  saveDiscussionToCloud,
  saveEventToCloud,
  saveProjectToCloud,
  saveShowcaseToCloud,
  saveThemePreference,
  submitReportToCloud,
  toggleBlockInCloud,
  toggleBookmarkInCloud,
  upsertUserProfile,
} from '../services/firestoreRepo';
import {
  hideNativeSplash,
  isNativePlatform,
  subscribeHardwareBack,
  subscribeNetworkStatus,
  syncNativeStatusBar,
} from '../services/nativeBridge';
import type {
  AppState,
  AuthModalMode,
  Community,
  CreateType,
  Discussion,
  Experience,
  FeedItem,
  LanguageCode,
  Project,
  RoutePath,
  RouteState,
  SafetyReport,
  Showcase,
  ToastItem,
  UserProfile,
} from '../types';

const STORAGE_KEY = 'common_app_state_v2';

const parseHashRoute = (): RouteState => {
  const raw = window.location.hash.replace(/^#/, '') || '/';
  const parts = raw.split('/').filter(Boolean);
  if (parts.length === 0) return { path: 'home' };
  const [first, second] = parts;
  switch (first) {
    case 'discover':
      return { path: 'discover' };
    case 'communities':
      return second ? { path: 'community-detail', id: second } : { path: 'communities' };
    case 'profile':
      return second ? { path: 'user-profile', id: second } : { path: 'profile' };
    case 'create':
      return {
        path: 'create',
        createType: ['discussion', 'community', 'experience', 'project', 'showcase'].includes(
          second || ''
        )
          ? (second as CreateType)
          : undefined,
      };
    case 'notifications':
      return { path: 'notifications' };
    case 'inbox':
      return { path: 'inbox', id: second };
    default:
      return { path: 'home' };
  }
};

const routeToHash = (route: RouteState): string => {
  switch (route.path) {
    case 'home':
      return '#/';
    case 'discover':
      return '#/discover';
    case 'communities':
      return '#/communities';
    case 'community-detail':
      return `#/communities/${route.id || ''}`;
    case 'profile':
      return '#/profile';
    case 'user-profile':
      return `#/profile/${route.id || ''}`;
    case 'create':
      return route.createType ? `#/create/${route.createType}` : '#/create';
    case 'notifications':
      return '#/notifications';
    case 'inbox':
      return route.id ? `#/inbox/${route.id}` : '#/inbox';
    default:
      return '#/';
  }
};

const loadInitialState = (): AppState => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) {
      return {
        ...SEED_STATE,
        cloudSyncStatus: isFirebaseConfigured ? 'guest' : 'unconfigured',
      };
    }
    const parsed = JSON.parse(saved) as Partial<AppState>;
    return {
      ...SEED_STATE,
      ...parsed,
      preferredInterests: Array.isArray(parsed.preferredInterests)
        ? parsed.preferredInterests
        : [],
      blockedUserIds: Array.isArray(parsed.blockedUserIds) ? parsed.blockedUserIds : [],
      reports: Array.isArray(parsed.reports) ? parsed.reports : [],
      cloudSyncStatus: isFirebaseConfigured ? 'guest' : 'unconfigured',
      users: Array.isArray(parsed.users) && parsed.users.length ? parsed.users : SEED_STATE.users,
      communities:
        Array.isArray(parsed.communities) && parsed.communities.length
          ? parsed.communities
          : SEED_STATE.communities,
    };
  } catch {
    return {
      ...SEED_STATE,
      cloudSyncStatus: isFirebaseConfigured ? 'guest' : 'unconfigured',
    };
  }
};

export interface ReportTarget {
  targetType: SafetyReport['targetType'];
  targetId: string;
  label: string;
  ownerId?: string;
}

interface AppContextValue {
  state: AppState;
  currentUser: UserProfile;
  isAuthenticated: boolean;
  isFirebaseConfigured: boolean;
  firebaseUser: FirebaseUser | null;
  authLoading: boolean;
  authBusy: boolean;
  authError: string;
  authModal: AuthModalMode;
  authPromptReason: string;
  isOnline: boolean;
  route: RouteState;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  navigate: (path: RoutePath, opts?: { id?: string; createType?: CreateType }) => void;
  activeDetail: FeedItem | null;
  openDetail: (item: FeedItem | null) => void;
  shareTarget: { title: string; subtitle: string; hash: string } | null;
  openShare: (target: { title: string; subtitle: string; hash: string } | null) => void;
  reportTarget: ReportTarget | null;
  openReport: (target: ReportTarget | null) => void;
  paymentExperience: Experience | null;
  openPayment: (exp: Experience | null) => void;
  toasts: ToastItem[];
  showToast: (message: string) => void;
  getUserById: (id: string) => UserProfile;
  getCommunityById: (id?: string) => Community | undefined;
  unreadNotificationsCount: number;
  unreadMessagesCount: number;
  // Auth
  openAuthModal: (mode: Exclude<AuthModalMode, null>, reason?: string) => void;
  setAuthModalMode: (mode: AuthModalMode) => void;
  closeAuthModal: () => void;
  clearAuthError: () => void;
  requireAuth: (reason: string, action: () => void) => void;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerStage1: (fullName: string, email: string, password: string) => Promise<boolean>;
  completeOnboardingStage2: (payload: {
    username?: string;
    city: string;
    bio: string;
    interests: string[];
  }) => Promise<boolean>;
  loginWithGoogle: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<boolean>;
  resendVerificationEmail: () => Promise<void>;
  refreshAuthUser: () => Promise<void>;
  logout: () => Promise<void>;
  // App interactions
  togglePreferredInterest: (interest: string) => void;
  toggleLike: (id: string, kind: FeedItem['type']) => void;
  toggleSave: (id: string) => void;
  toggleFollowDiscussion: (id: string) => void;
  toggleFollowUser: (userId: string) => void;
  toggleJoinCommunity: (communityId: string) => void;
  toggleFollowCommunity: (communityId: string) => void;
  addCommunityAnnouncement: (communityId: string, title: string, body: string) => void;
  updateCommunityDetails: (communityId: string, patch: Partial<Community>) => void;
  removeDiscussion: (discussionId: string) => void;
  removeCommunityMember: (communityId: string, userId: string) => void;
  registerForExperience: (expId: string, paidConfirmed?: boolean) => void;
  cancelExperienceRegistration: (expId: string) => void;
  createPostEventDiscussion: (expId: string) => Discussion;
  toggleJoinProject: (projectId: string) => void;
  addProjectUpdate: (projectId: string, text: string) => void;
  addReply: (targetType: 'discussion' | 'showcase', targetId: string, text: string) => void;
  evolveDiscussionToProject: (discussionId: string) => Project | null;
  createDiscussion: (
    payload: Omit<Discussion, 'id' | 'type' | 'authorId' | 'createdAt' | 'responses' | 'likes'>
  ) => Discussion | null;
  createExperience: (
    payload: Omit<Experience, 'id' | 'type' | 'organizerId' | 'participantIds' | 'likes'>
  ) => Experience | null;
  createProject: (
    payload: Omit<Project, 'id' | 'type' | 'creatorId' | 'contributorIds' | 'createdAt' | 'likes'>
  ) => Project | null;
  createCommunity: (
    payload: Omit<
      Community,
      | 'id'
      | 'slug'
      | 'adminId'
      | 'memberIds'
      | 'followerIds'
      | 'foundedLabel'
      | 'resources'
      | 'highlights'
    >
  ) => Community | null;
  createShowcase: (
    payload: Omit<Showcase, 'id' | 'type' | 'creatorId' | 'createdAt' | 'likes' | 'comments'>
  ) => Showcase | null;
  updateCurrentUser: (patch: Partial<UserProfile>) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  sendMessage: (conversationId: string, text: string) => void;
  startConversationWith: (userId: string, contextLabel: string) => string | null;
  blockUser: (userId: string) => void;
  unblockUser: (userId: string) => void;
  submitReport: (
    targetType: SafetyReport['targetType'],
    targetId: string,
    reason: string
  ) => void;
  setCity: (city: string) => void;
  setLanguage: (lang: LanguageCode) => void;
  toggleTheme: () => void;
  toggleLowBandwidth: () => void;
  resetDemoData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(loadInitialState);
  const [route, setRoute] = useState<RouteState>(parseHashRoute);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeDetail, setActiveDetail] = useState<FeedItem | null>(null);
  const [shareTarget, setShareTarget] = useState<{
    title: string;
    subtitle: string;
    hash: string;
  } | null>(null);
  const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null);
  const [paymentExperience, setPaymentExperience] = useState<Experience | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  // Real Firebase auth state
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(isFirebaseConfigured);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authModal, setAuthModal] = useState<AuthModalMode>(null);
  const [authPromptReason, setAuthPromptReason] = useState('');
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const isAuthenticated = Boolean(firebaseUser);

  // Persist app state locally (for instant reload & theme/language/guest preferences)
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota issues in private mode
    }
  }, [state]);

  // Apply theme & sync Android status bar
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.theme);
    syncNativeStatusBar(state.theme);
  }, [state.theme]);

  // Hide Capacitor splash screen once mounted
  useEffect(() => {
    hideNativeSplash();
  }, []);

  // Network connectivity status (web + Capacitor Android)
  useEffect(() => subscribeNetworkStatus(setIsOnline), []);

  // Keep hash routing synchronized on back/forward
  useEffect(() => {
    const onHashChange = () => setRoute(parseHashRoute());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Android hardware back button handling
  useEffect(() => {
    return subscribeHardwareBack(() => {
      if (authModal) {
        setAuthModal(null);
        return true;
      }
      if (activeDetail) {
        setActiveDetail(null);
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
      if (paymentExperience) {
        setPaymentExperience(null);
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
  }, [authModal, activeDetail, reportTarget, shareTarget, paymentExperience, route.path]);

  // Firebase Auth listener
  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setAuthLoading(false);
      return;
    }
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          const remoteProfile = await fetchUserProfile(user.uid);
          if (remoteProfile) {
            setState((prev) => {
              const exists = prev.users.some((u) => u.id === remoteProfile.id);
              return {
                ...prev,
                currentUserId: remoteProfile.id,
                preferredInterests:
                  remoteProfile.interests.length > 0
                    ? remoteProfile.interests
                    : prev.preferredInterests,
                cloudSyncStatus: 'synced',
                users: exists
                  ? prev.users.map((u) => (u.id === remoteProfile.id ? remoteProfile : u))
                  : [remoteProfile, ...prev.users],
              };
            });
          } else {
            const fallbackName = user.displayName || user.email?.split('@')[0] || 'Member';
            const initials = fallbackName
              .split(/\s+/)
              .map((p) => p[0])
              .join('')
              .slice(0, 2)
              .toUpperCase();
            const newProfile: UserProfile = {
              id: user.uid,
              name: fallbackName,
              username: `@${fallbackName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 18) || 'member'}`,
              location: 'Kochi',
              state: 'India',
              avatarColor: '#D9F36A',
              avatarText: initials || 'CM',
              roleLine: 'COMMON Member',
              bio: '',
              interests: ['Technology', 'Design'],
              skills: [],
              expertise: [],
              languages: ['English'],
              joinedYear: new Date().getFullYear(),
              contributionsCount: 0,
              achievements: [],
            };
            setState((prev) => ({
              ...prev,
              currentUserId: user.uid,
              cloudSyncStatus: 'synced',
              users: prev.users.some((u) => u.id === user.uid)
                ? prev.users
                : [newProfile, ...prev.users],
            }));
          }
        } catch {
          setState((prev) => ({ ...prev, currentUserId: user.uid, cloudSyncStatus: 'synced' }));
        }
      } else {
        setState((prev) => ({ ...prev, cloudSyncStatus: 'guest' }));
      }
      setAuthLoading(false);
    });
    return () => unsub();
  }, []);

  // Keep open detail modal fresh when underlying item changes
  useEffect(() => {
    if (!activeDetail) return;
    const collections: FeedItem[] = [
      ...state.discussions,
      ...state.experiences,
      ...state.projects,
      ...state.showcases,
    ];
    const updated = collections.find((x) => x.id === activeDetail.id);
    if (updated) setActiveDetail(updated);
  }, [state.discussions, state.experiences, state.projects, state.showcases]);

  const showToast = useCallback((message: string) => {
    const id = `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const openAuthModal = useCallback((mode: Exclude<AuthModalMode, null>, reason = '') => {
    setAuthError('');
    setAuthPromptReason(reason);
    setAuthModal(mode);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthError('');
    setAuthPromptReason('');
    setAuthModal(null);
  }, []);

  const requireAuth = useCallback(
    (reason: string, action: () => void) => {
      if (!isAuthenticated) {
        openAuthModal(isFirebaseConfigured ? 'login' : 'welcome', reason);
        return;
      }
      action();
    },
    [isAuthenticated, openAuthModal]
  );

  // Firebase Auth Actions
  const loginWithEmail = useCallback(
    async (email: string, password: string) => {
      if (!auth) return;
      setAuthBusy(true);
      setAuthError('');
      try {
        await signInWithEmailAndPassword(auth, email, password);
        closeAuthModal();
        showToast('Welcome back to COMMON');
      } catch (err: unknown) {
        setAuthError(mapAuthError((err as { code?: string })?.code || ''));
      } finally {
        setAuthBusy(false);
      }
    },
    [closeAuthModal, showToast]
  );

  const registerStage1 = useCallback(
    async (fullName: string, email: string, password: string): Promise<boolean> => {
      if (!auth) return false;
      setAuthBusy(true);
      setAuthError('');
      try {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(cred.user, { displayName: fullName });
        await sendEmailVerification(cred.user).catch(() => undefined);
        const initials = fullName
          .split(/\s+/)
          .map((p) => p[0])
          .join('')
          .slice(0, 2)
          .toUpperCase();
        const stub: UserProfile = {
          id: cred.user.uid,
          name: fullName,
          username: `@${fullName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 18) || 'member'}`,
          location: 'Kochi',
          state: 'India',
          avatarColor: '#D9F36A',
          avatarText: initials || 'CM',
          roleLine: 'New Member on COMMON',
          bio: '',
          interests: [],
          skills: [],
          expertise: [],
          languages: ['English'],
          joinedYear: new Date().getFullYear(),
          contributionsCount: 0,
          achievements: [],
        };
        setState((prev) => ({
          ...prev,
          currentUserId: cred.user.uid,
          users: [stub, ...prev.users.filter((u) => u.id !== cred.user.uid)],
        }));
        setAuthModal('onboarding');
        return true;
      } catch (err: unknown) {
        setAuthError(mapAuthError((err as { code?: string })?.code || ''));
        return false;
      } finally {
        setAuthBusy(false);
      }
    },
    []
  );

  const completeOnboardingStage2 = useCallback(
    async (payload: {
      username?: string;
      city: string;
      bio: string;
      interests: string[];
    }): Promise<boolean> => {
      if (!firebaseUser) return false;
      setAuthBusy(true);
      setAuthError('');
      try {
        const existing = state.users.find((u) => u.id === firebaseUser.uid);
        const fullName = existing?.name || firebaseUser.displayName || 'Member';
        const profile: UserProfile = {
          id: firebaseUser.uid,
          name: fullName,
          username: payload.username
            ? `@${payload.username}`
            : existing?.username || `@${fullName.toLowerCase().replace(/\s+/g, '')}`,
          location: payload.city,
          state: 'India',
          avatarColor: existing?.avatarColor || '#D9F36A',
          avatarText:
            existing?.avatarText ||
            fullName
              .split(/\s+/)
              .map((p) => p[0])
              .join('')
              .slice(0, 2)
              .toUpperCase(),
          roleLine: existing?.roleLine || `${payload.interests[0] || 'Curious'} Explorer`,
          bio: payload.bio,
          interests: payload.interests,
          skills: existing?.skills || [],
          expertise: existing?.expertise || [],
          languages: existing?.languages || ['English'],
          joinedYear: existing?.joinedYear || new Date().getFullYear(),
          contributionsCount: existing?.contributionsCount || 0,
          achievements: existing?.achievements || [],
        };
        await upsertUserProfile(profile);
        setState((prev) => ({
          ...prev,
          currentUserId: firebaseUser.uid,
          selectedCity: payload.city,
          preferredInterests: payload.interests,
          users: [profile, ...prev.users.filter((u) => u.id !== firebaseUser.uid)],
        }));
        if (!firebaseUser.emailVerified) {
          setAuthModal('verify');
        } else {
          closeAuthModal();
          showToast('Profile complete — welcome to COMMON!');
        }
        return true;
      } catch (err: unknown) {
        setAuthError(mapAuthError((err as { code?: string })?.code || ''));
        return false;
      } finally {
        setAuthBusy(false);
      }
    },
    [firebaseUser, state.users, closeAuthModal, showToast]
  );

  const loginWithGoogle = useCallback(async () => {
    if (!auth || !googleProvider) return;
    if (isNativePlatform()) {
      setAuthError('Please sign in with email and password inside the Android app.');
      return;
    }
    setAuthBusy(true);
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
      closeAuthModal();
      showToast('Signed in with Google');
    } catch (err: unknown) {
      setAuthError(mapAuthError((err as { code?: string })?.code || ''));
    } finally {
      setAuthBusy(false);
    }
  }, [closeAuthModal, showToast]);

  const sendPasswordReset = useCallback(async (email: string): Promise<boolean> => {
    if (!auth) return false;
    setAuthBusy(true);
    setAuthError('');
    try {
      await sendPasswordResetEmail(auth, email);
      return true;
    } catch (err: unknown) {
      setAuthError(mapAuthError((err as { code?: string })?.code || ''));
      return false;
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    if (!firebaseUser) return;
    try {
      await sendEmailVerification(firebaseUser);
      showToast('Verification email resent');
    } catch (err: unknown) {
      setAuthError(mapAuthError((err as { code?: string })?.code || ''));
    }
  }, [firebaseUser, showToast]);

  const refreshAuthUser = useCallback(async () => {
    if (!firebaseUser) return;
    await firebaseUser.reload();
    if (firebaseUser.emailVerified) {
      closeAuthModal();
      showToast('Email verified — welcome to COMMON!');
    } else {
      showToast('Still waiting for email verification click.');
    }
  }, [firebaseUser, closeAuthModal, showToast]);

  const logout = useCallback(async () => {
    if (auth) await signOut(auth).catch(() => undefined);
    setFirebaseUser(null);
    closeAuthModal();
    showToast('Signed out');
  }, [closeAuthModal, showToast]);

  const navigate = useCallback((path: RoutePath, opts?: { id?: string; createType?: CreateType }) => {
    const next: RouteState = { path, id: opts?.id, createType: opts?.createType };
    setRoute(next);
    const targetHash = routeToHash(next);
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const currentUser = useMemo(
    () => state.users.find((u) => u.id === state.currentUserId) || state.users[0],
    [state.users, state.currentUserId]
  );

  const getUserById = useCallback(
    (id: string) => state.users.find((u) => u.id === id) || state.users[0],
    [state.users]
  );

  const getCommunityById = useCallback(
    (id?: string) => (id ? state.communities.find((c) => c.id === id) : undefined),
    [state.communities]
  );

  const unreadNotificationsCount = useMemo(
    () => (isAuthenticated ? state.notifications.filter((n) => !n.read).length : 0),
    [state.notifications, isAuthenticated]
  );

  const unreadMessagesCount = useMemo(
    () => (isAuthenticated ? state.conversations.reduce((acc, c) => acc + c.unreadCount, 0) : 0),
    [state.conversations, isAuthenticated]
  );

  const togglePreferredInterest = useCallback((interest: string) => {
    setState((prev) => {
      const exists = prev.preferredInterests.includes(interest);
      return {
        ...prev,
        preferredInterests: exists
          ? prev.preferredInterests.filter((i) => i !== interest)
          : [...prev.preferredInterests, interest],
      };
    });
  }, []);

  const toggleLike = useCallback(
    (id: string, kind: FeedItem['type']) => {
      requireAuth('Sign in to appreciate posts and support creators.', () => {
        setState((prev) => {
          const already = prev.likedIds.includes(id);
          const delta = already ? -1 : 1;
          const likedIds = already ? prev.likedIds.filter((x) => x !== id) : [...prev.likedIds, id];
          const updateList = <T extends { id: string; likes: number }>(list: T[]) =>
            list.map((item) =>
              item.id === id ? { ...item, likes: Math.max(0, item.likes + delta) } : item
            );
          return {
            ...prev,
            likedIds,
            discussions: kind === 'discussion' ? updateList(prev.discussions) : prev.discussions,
            experiences: kind === 'experience' ? updateList(prev.experiences) : prev.experiences,
            projects: kind === 'project' ? updateList(prev.projects) : prev.projects,
            showcases: kind === 'showcase' ? updateList(prev.showcases) : prev.showcases,
          };
        });
      });
    },
    [requireAuth]
  );

  const toggleSave = useCallback(
    (id: string) => {
      requireAuth('Sign in to bookmark discussions, events, and projects.', () => {
        setState((prev) => {
          const already = prev.savedIds.includes(id);
          if (firebaseUser) {
            toggleBookmarkInCloud(firebaseUser.uid, id, !already).catch(() => undefined);
          }
          showToast(already ? 'Removed from saved items' : 'Saved to your profile');
          return {
            ...prev,
            savedIds: already ? prev.savedIds.filter((x) => x !== id) : [...prev.savedIds, id],
          };
        });
      });
    },
    [requireAuth, firebaseUser, showToast]
  );

  const toggleFollowDiscussion = useCallback(
    (id: string) => {
      requireAuth('Sign in to follow discussions for replies.', () => {
        setState((prev) => {
          const already = prev.followedDiscussionIds.includes(id);
          showToast(already ? 'Unfollowed discussion' : 'Following discussion for new replies');
          return {
            ...prev,
            followedDiscussionIds: already
              ? prev.followedDiscussionIds.filter((x) => x !== id)
              : [...prev.followedDiscussionIds, id],
          };
        });
      });
    },
    [requireAuth, showToast]
  );

  const toggleFollowUser = useCallback(
    (userId: string) => {
      requireAuth('Sign in to follow members and stay updated on their work.', () => {
        setState((prev) => {
          const already = prev.followedUserIds.includes(userId);
          const user = prev.users.find((u) => u.id === userId);
          showToast(
            already
              ? `Unfollowed ${user?.name || 'member'}`
              : `Now following ${user?.name || 'member'}`
          );
          return {
            ...prev,
            followedUserIds: already
              ? prev.followedUserIds.filter((x) => x !== userId)
              : [...prev.followedUserIds, userId],
          };
        });
      });
    },
    [requireAuth, showToast]
  );

  const toggleJoinCommunity = useCallback(
    (communityId: string) => {
      requireAuth('Sign in to join communities and participate in circles.', () => {
        setState((prev) => {
          const target = prev.communities.find((c) => c.id === communityId);
          if (!target) return prev;
          const joined = target.memberIds.includes(prev.currentUserId);
          showToast(joined ? `Left ${target.name}` : `Welcome to ${target.name}`);
          return {
            ...prev,
            communities: prev.communities.map((c) =>
              c.id === communityId
                ? {
                    ...c,
                    memberIds: joined
                      ? c.memberIds.filter((id) => id !== prev.currentUserId)
                      : [...c.memberIds, prev.currentUserId],
                  }
                : c
            ),
          };
        });
      });
    },
    [requireAuth, showToast]
  );

  const toggleFollowCommunity = useCallback(
    (communityId: string) => {
      requireAuth('Sign in to follow community updates.', () => {
        setState((prev) => {
          const target = prev.communities.find((c) => c.id === communityId);
          if (!target) return prev;
          const following = target.followerIds.includes(prev.currentUserId);
          showToast(following ? `Unfollowed ${target.name}` : `Following ${target.name}`);
          return {
            ...prev,
            communities: prev.communities.map((c) =>
              c.id === communityId
                ? {
                    ...c,
                    followerIds: following
                      ? c.followerIds.filter((id) => id !== prev.currentUserId)
                      : [...c.followerIds, prev.currentUserId],
                  }
                : c
            ),
          };
        });
      });
    },
    [requireAuth, showToast]
  );

  const addCommunityAnnouncement = useCallback(
    (communityId: string, title: string, body: string) => {
      requireAuth('Sign in as a community admin to post announcements.', () => {
        setState((prev) => ({
          ...prev,
          communities: prev.communities.map((c) =>
            c.id === communityId
              ? {
                  ...c,
                  announcements: [
                    {
                      id: `ann-${Date.now()}`,
                      title: title.trim(),
                      body: body.trim(),
                      authorId: prev.currentUserId,
                      createdAt: 'Just now',
                    },
                    ...(c.announcements || []),
                  ],
                }
              : c
          ),
        }));
        showToast('Announcement published');
      });
    },
    [requireAuth, showToast]
  );

  const updateCommunityDetails = useCallback(
    (communityId: string, patch: Partial<Community>) => {
      requireAuth('Sign in to edit community information.', () => {
        setState((prev) => ({
          ...prev,
          communities: prev.communities.map((c) =>
            c.id === communityId ? { ...c, ...patch } : c
          ),
        }));
        showToast('Community updated');
      });
    },
    [requireAuth, showToast]
  );

  const removeDiscussion = useCallback(
    (discussionId: string) => {
      requireAuth('Sign in to moderate discussions.', () => {
        setState((prev) => ({
          ...prev,
          discussions: prev.discussions.filter((d) => d.id !== discussionId),
        }));
        showToast('Discussion removed');
      });
    },
    [requireAuth, showToast]
  );

  const removeCommunityMember = useCallback(
    (communityId: string, userId: string) => {
      requireAuth('Sign in to manage community membership.', () => {
        setState((prev) => ({
          ...prev,
          communities: prev.communities.map((c) =>
            c.id === communityId
              ? { ...c, memberIds: c.memberIds.filter((id) => id !== userId) }
              : c
          ),
        }));
        showToast('Member removed from community');
      });
    },
    [requireAuth, showToast]
  );

  const registerForExperience = useCallback(
    (expId: string, paidConfirmed = false) => {
      requireAuth('Sign in to reserve seats for experiences and workshops.', () => {
        const exp = state.experiences.find((e) => e.id === expId);
        if (!exp) return;
        if (!exp.isFree && !paidConfirmed) {
          setPaymentExperience(exp);
          return;
        }
        setState((prev) => ({
          ...prev,
          experiences: prev.experiences.map((e) =>
            e.id === expId && !e.participantIds.includes(prev.currentUserId)
              ? { ...e, participantIds: [...e.participantIds, prev.currentUserId] }
              : e
          ),
          notifications: [
            {
              id: `n-${Date.now()}`,
              kind: 'event',
              title: `Seat confirmed for ${exp.title}`,
              body: `${exp.dateLabel} · ${exp.timeLabel} (${exp.city}).`,
              timeLabel: 'Just now',
              read: false,
              targetRoute: 'home',
              targetId: exp.id,
            },
            ...prev.notifications,
          ],
        }));
        setPaymentExperience(null);
        showToast(`Registered for ${exp.title}`);
      });
    },
    [requireAuth, state.experiences, showToast]
  );

  const cancelExperienceRegistration = useCallback(
    (expId: string) => {
      requireAuth('Sign in to manage your registrations.', () => {
        setState((prev) => ({
          ...prev,
          experiences: prev.experiences.map((e) =>
            e.id === expId
              ? { ...e, participantIds: e.participantIds.filter((id) => id !== prev.currentUserId) }
              : e
          ),
        }));
        showToast('Registration cancelled');
      });
    },
    [requireAuth, showToast]
  );

  const createPostEventDiscussion = useCallback(
    (expId: string): Discussion => {
      const exp = state.experiences.find((e) => e.id === expId);
      const disc: Discussion = {
        id: `disc-ev-${Date.now()}`,
        type: 'discussion',
        authorId: state.currentUserId,
        communityId: exp?.communityId,
        category: exp?.category || 'Education',
        title: `Reflections & takeaways: ${exp?.title || 'Recent experience'}`,
        body: `Open thread for everyone who joined ${exp?.title || 'the event'}. Share photos, notes, follow-up questions, or ideas for the next gathering!`,
        image: exp?.coverImage,
        tags: ['Post-Event', exp?.city || 'India'],
        city: exp?.city || currentUser.location,
        createdAt: 'Just now',
        responses: [],
        likes: 1,
      };
      setState((prev) => ({
        ...prev,
        discussions: [disc, ...prev.discussions],
        experiences: prev.experiences.map((e) =>
          e.id === expId ? { ...e, postEventDiscussionId: disc.id } : e
        ),
      }));
      showToast('Post-event discussion created');
      return disc;
    },
    [state.experiences, state.currentUserId, currentUser.location, showToast]
  );

  const toggleJoinProject = useCallback(
    (projectId: string) => {
      requireAuth('Sign in to join projects as a collaborator.', () => {
        setState((prev) => {
          const target = prev.projects.find((p) => p.id === projectId);
          if (!target) return prev;
          const joined = target.contributorIds.includes(prev.currentUserId);
          showToast(joined ? `Left ${target.title}` : `Joined ${target.title} as collaborator`);
          return {
            ...prev,
            projects: prev.projects.map((p) =>
              p.id === projectId
                ? {
                    ...p,
                    contributorIds: joined
                      ? p.contributorIds.filter((id) => id !== prev.currentUserId)
                      : [...p.contributorIds, prev.currentUserId],
                  }
                : p
            ),
          };
        });
      });
    },
    [requireAuth, showToast]
  );

  const addProjectUpdate = useCallback(
    (projectId: string, text: string) => {
      const clean = text.trim();
      if (!clean) return;
      requireAuth('Sign in to post project updates.', () => {
        setState((prev) => ({
          ...prev,
          projects: prev.projects.map((p) =>
            p.id === projectId
              ? {
                  ...p,
                  updates: [
                    {
                      id: `pu-${Date.now()}`,
                      text: clean,
                      authorId: prev.currentUserId,
                      createdAt: 'Just now',
                    },
                    ...(p.updates || []),
                  ],
                }
              : p
          ),
        }));
        showToast('Project update posted');
      });
    },
    [requireAuth, showToast]
  );

  const addReply = useCallback(
    (targetType: 'discussion' | 'showcase', targetId: string, text: string) => {
      const clean = text.trim();
      if (!clean) return;
      requireAuth('Sign in to comment and join the conversation.', () => {
        const newReply = {
          id: `rep-${Date.now()}`,
          authorId: state.currentUserId,
          text: clean,
          createdAt: 'Just now',
          likes: 0,
        };
        if (firebaseUser) {
          addCommentToCloud({
            targetType,
            targetId,
            authorId: firebaseUser.uid,
            text: clean,
          }).catch(() => undefined);
        }
        setState((prev) => ({
          ...prev,
          discussions:
            targetType === 'discussion'
              ? prev.discussions.map((d) =>
                  d.id === targetId ? { ...d, responses: [...d.responses, newReply] } : d
                )
              : prev.discussions,
          showcases:
            targetType === 'showcase'
              ? prev.showcases.map((s) =>
                  s.id === targetId ? { ...s, comments: [...s.comments, newReply] } : s
                )
              : prev.showcases,
        }));
        showToast('Reply posted');
      });
    },
    [requireAuth, state.currentUserId, firebaseUser, showToast]
  );

  const evolveDiscussionToProject = useCallback(
    (discussionId: string): Project | null => {
      if (!isAuthenticated) {
        openAuthModal(
          isFirebaseConfigured ? 'login' : 'welcome',
          'Sign in to turn discussions into collaborative projects.'
        );
        return null;
      }
      const disc = state.discussions.find((d) => d.id === discussionId);
      const created: Project = {
        id: `proj-${Date.now()}`,
        type: 'project',
        title: disc ? disc.title.replace(/\?$/, '') : 'New Community Initiative',
        problemStatement: disc?.body.slice(0, 220) || 'Started from a COMMON discussion.',
        description:
          'Evolved directly from a community discussion so members can collaborate, split tasks, and document progress together.',
        category: disc?.category || 'Technology',
        coverImage: disc?.image || './images/robotics-workbench.jpg',
        creatorId: state.currentUserId,
        communityId: disc?.communityId,
        requiredSkills: disc?.tags.slice(0, 3) || ['Community Building'],
        status: 'Recruiting',
        openParticipation: true,
        targetCollaborators: 6,
        contributorIds: [state.currentUserId],
        city: disc?.city || currentUser.location,
        createdAt: 'Just now',
        likes: 1,
        sourceDiscussionId: discussionId,
        milestones: [{ label: 'Assemble initial 3 collaborators', done: false }],
        updates: [],
      };
      if (firebaseUser) saveProjectToCloud(created).catch(() => undefined);
      setState((prev) => ({
        ...prev,
        projects: [created, ...prev.projects],
        discussions: prev.discussions.map((d) =>
          d.id === discussionId ? { ...d, evolvedProjectId: created.id } : d
        ),
      }));
      showToast('Discussion evolved into a collaborative project!');
      return created;
    },
    [isAuthenticated, openAuthModal, state.discussions, state.currentUserId, currentUser.location, firebaseUser, showToast]
  );

  const createDiscussion = useCallback(
    (
      payload: Omit<Discussion, 'id' | 'type' | 'authorId' | 'createdAt' | 'responses' | 'likes'>
    ): Discussion | null => {
      if (!isAuthenticated) {
        openAuthModal(isFirebaseConfigured ? 'login' : 'welcome', 'Sign in to publish a discussion.');
        return null;
      }
      const created: Discussion = {
        ...payload,
        id: `disc-${Date.now()}`,
        type: 'discussion',
        authorId: state.currentUserId,
        createdAt: 'Just now',
        responses: [],
        likes: 1,
      };
      if (firebaseUser) saveDiscussionToCloud(created).catch(() => undefined);
      setState((prev) => ({
        ...prev,
        discussions: [created, ...prev.discussions],
        users: prev.users.map((u) =>
          u.id === prev.currentUserId ? { ...u, contributionsCount: u.contributionsCount + 1 } : u
        ),
      }));
      showToast('Discussion published');
      return created;
    },
    [isAuthenticated, openAuthModal, state.currentUserId, firebaseUser, showToast]
  );

  const createExperience = useCallback(
    (
      payload: Omit<Experience, 'id' | 'type' | 'organizerId' | 'participantIds' | 'likes'>
    ): Experience | null => {
      if (!isAuthenticated) {
        openAuthModal(
          isFirebaseConfigured ? 'login' : 'welcome',
          'Sign in to organize an experience or workshop.'
        );
        return null;
      }
      const created: Experience = {
        ...payload,
        id: `exp-${Date.now()}`,
        type: 'experience',
        organizerId: state.currentUserId,
        participantIds: [state.currentUserId],
        likes: 1,
      };
      if (firebaseUser) saveEventToCloud(created).catch(() => undefined);
      setState((prev) => ({
        ...prev,
        experiences: [created, ...prev.experiences],
        users: prev.users.map((u) =>
          u.id === prev.currentUserId ? { ...u, contributionsCount: u.contributionsCount + 1 } : u
        ),
      }));
      showToast('Experience is live!');
      return created;
    },
    [isAuthenticated, openAuthModal, state.currentUserId, firebaseUser, showToast]
  );

  const createProject = useCallback(
    (
      payload: Omit<Project, 'id' | 'type' | 'creatorId' | 'contributorIds' | 'createdAt' | 'likes'>
    ): Project | null => {
      if (!isAuthenticated) {
        openAuthModal(isFirebaseConfigured ? 'login' : 'welcome', 'Sign in to launch a project.');
        return null;
      }
      const created: Project = {
        ...payload,
        id: `proj-${Date.now()}`,
        type: 'project',
        creatorId: state.currentUserId,
        contributorIds: [state.currentUserId],
        createdAt: 'Just now',
        likes: 1,
        updates: [],
      };
      if (firebaseUser) saveProjectToCloud(created).catch(() => undefined);
      setState((prev) => ({
        ...prev,
        projects: [created, ...prev.projects],
        users: prev.users.map((u) =>
          u.id === prev.currentUserId ? { ...u, contributionsCount: u.contributionsCount + 1 } : u
        ),
      }));
      showToast('Project launched — ready for collaborators');
      return created;
    },
    [isAuthenticated, openAuthModal, state.currentUserId, firebaseUser, showToast]
  );

  const createCommunity = useCallback(
    (
      payload: Omit<
        Community,
        | 'id'
        | 'slug'
        | 'adminId'
        | 'memberIds'
        | 'followerIds'
        | 'foundedLabel'
        | 'resources'
        | 'highlights'
      >
    ): Community | null => {
      if (!isAuthenticated) {
        openAuthModal(
          isFirebaseConfigured ? 'login' : 'welcome',
          'Sign in to create a new community.'
        );
        return null;
      }
      const slug = payload.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      const created: Community = {
        ...payload,
        id: `comm-${Date.now()}`,
        slug: slug || `community-${Date.now()}`,
        adminId: state.currentUserId,
        memberIds: [state.currentUserId],
        followerIds: [state.currentUserId],
        foundedLabel: 'Founded today',
        highlights: ['New community open for founding members'],
        resources: [],
        announcements: [],
      };
      if (firebaseUser) saveCommunityToCloud(created).catch(() => undefined);
      setState((prev) => ({
        ...prev,
        communities: [created, ...prev.communities],
        users: prev.users.map((u) =>
          u.id === prev.currentUserId ? { ...u, contributionsCount: u.contributionsCount + 1 } : u
        ),
      }));
      showToast(`${created.name} created`);
      return created;
    },
    [isAuthenticated, openAuthModal, state.currentUserId, firebaseUser, showToast]
  );

  const createShowcase = useCallback(
    (
      payload: Omit<Showcase, 'id' | 'type' | 'creatorId' | 'createdAt' | 'likes' | 'comments'>
    ): Showcase | null => {
      if (!isAuthenticated) {
        openAuthModal(isFirebaseConfigured ? 'login' : 'welcome', 'Sign in to publish a showcase.');
        return null;
      }
      const created: Showcase = {
        ...payload,
        id: `show-${Date.now()}`,
        type: 'showcase',
        creatorId: state.currentUserId,
        createdAt: 'Just now',
        likes: 1,
        comments: [],
      };
      if (firebaseUser) saveShowcaseToCloud(created).catch(() => undefined);
      setState((prev) => ({
        ...prev,
        showcases: [created, ...prev.showcases],
        users: prev.users.map((u) =>
          u.id === prev.currentUserId ? { ...u, contributionsCount: u.contributionsCount + 1 } : u
        ),
      }));
      showToast('Showcase published');
      return created;
    },
    [isAuthenticated, openAuthModal, state.currentUserId, firebaseUser, showToast]
  );

  const updateCurrentUser = useCallback(
    (patch: Partial<UserProfile>) => {
      requireAuth('Sign in to edit your profile.', () => {
        setState((prev) => {
          const updatedUsers = prev.users.map((u) =>
            u.id === prev.currentUserId ? { ...u, ...patch } : u
          );
          const next = updatedUsers.find((u) => u.id === prev.currentUserId);
          if (firebaseUser && next) {
            upsertUserProfile(next).catch(() => undefined);
          }
          return { ...prev, users: updatedUsers };
        });
        showToast('Profile updated');
      });
    },
    [requireAuth, firebaseUser, showToast]
  );

  const markNotificationRead = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
    showToast('All notifications marked read');
  }, [showToast]);

  const sendMessage = useCallback(
    (conversationId: string, text: string) => {
      const clean = text.trim();
      if (!clean) return;
      requireAuth('Sign in to send messages.', () => {
        setState((prev) => ({
          ...prev,
          conversations: prev.conversations.map((c) =>
            c.id === conversationId
              ? {
                  ...c,
                  unreadCount: 0,
                  messages: [
                    ...c.messages,
                    {
                      id: `m-${Date.now()}`,
                      senderId: prev.currentUserId,
                      text: clean,
                      timeLabel: 'Just now',
                    },
                  ],
                }
              : c
          ),
        }));
      });
    },
    [requireAuth]
  );

  const startConversationWith = useCallback(
    (userId: string, contextLabel: string): string | null => {
      if (!isAuthenticated) {
        openAuthModal(
          isFirebaseConfigured ? 'login' : 'welcome',
          'Sign in to start a conversation or collaboration inquiry.'
        );
        return null;
      }
      const existing = state.conversations.find(
        (c) =>
          c.participantIds.length === 2 &&
          c.participantIds.includes(userId) &&
          c.participantIds.includes(state.currentUserId)
      );
      if (existing) return existing.id;
      const other = getUserById(userId);
      const id = `conv-${Date.now()}`;
      setState((prev) => ({
        ...prev,
        conversations: [
          {
            id,
            title: other.name,
            contextType: 'direct',
            contextLabel,
            participantIds: [prev.currentUserId, userId],
            unreadCount: 0,
            messages: [],
          },
          ...prev.conversations,
        ],
      }));
      return id;
    },
    [isAuthenticated, openAuthModal, state.conversations, state.currentUserId, getUserById]
  );

  const blockUser = useCallback(
    (userId: string) => {
      requireAuth('Sign in to manage blocked users.', () => {
        if (firebaseUser) toggleBlockInCloud(firebaseUser.uid, userId, true).catch(() => undefined);
        setState((prev) => ({
          ...prev,
          blockedUserIds: prev.blockedUserIds.includes(userId)
            ? prev.blockedUserIds
            : [...prev.blockedUserIds, userId],
        }));
        showToast('User blocked from your feed and inbox');
      });
    },
    [requireAuth, firebaseUser, showToast]
  );

  const unblockUser = useCallback(
    (userId: string) => {
      if (firebaseUser) toggleBlockInCloud(firebaseUser.uid, userId, false).catch(() => undefined);
      setState((prev) => ({
        ...prev,
        blockedUserIds: prev.blockedUserIds.filter((id) => id !== userId),
      }));
      showToast('User unblocked');
    },
    [firebaseUser, showToast]
  );

  const submitReport = useCallback(
    (targetType: SafetyReport['targetType'], targetId: string, reason: string) => {
      requireAuth('Sign in to submit safety reports.', () => {
        if (firebaseUser) {
          submitReportToCloud({
            reporterId: firebaseUser.uid,
            targetType,
            targetId,
            reason,
          }).catch(() => undefined);
        }
        setState((prev) => ({
          ...prev,
          reports: [
            {
              id: `rep-${Date.now()}`,
              targetType,
              targetId,
              reason,
              createdAt: new Date().toISOString(),
            },
            ...prev.reports,
          ],
        }));
        showToast('Report submitted — thank you for keeping COMMON safe');
      });
    },
    [requireAuth, firebaseUser, showToast]
  );

  const setCity = useCallback((city: string) => {
    setState((prev) => ({ ...prev, selectedCity: city }));
  }, []);

  const setLanguage = useCallback(
    (lang: LanguageCode) => {
      setState((prev) => ({ ...prev, selectedLanguage: lang }));
      showToast('Language preview updated');
    },
    [showToast]
  );

  const toggleTheme = useCallback(() => {
    setState((prev) => {
      const next = prev.theme === 'light' ? 'dark' : 'light';
      if (firebaseUser) saveThemePreference(firebaseUser.uid, next).catch(() => undefined);
      return { ...prev, theme: next };
    });
  }, [firebaseUser]);

  const toggleLowBandwidth = useCallback(() => {
    setState((prev) => {
      const next = !prev.lowBandwidthMode;
      showToast(next ? 'Low-bandwidth mode enabled (images paused)' : 'Full media mode restored');
      return { ...prev, lowBandwidthMode: next };
    });
  }, [showToast]);

  const resetDemoData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setState({
      ...SEED_STATE,
      cloudSyncStatus: isFirebaseConfigured ? 'guest' : 'unconfigured',
    });
    showToast('Local cache reset to defaults');
  }, [showToast]);

  return (
    <AppContext.Provider
      value={{
        state,
        currentUser,
        isAuthenticated,
        isFirebaseConfigured,
        firebaseUser,
        authLoading,
        authBusy,
        authError,
        authModal,
        authPromptReason,
        isOnline,
        route,
        searchQuery,
        setSearchQuery,
        navigate,
        activeDetail,
        openDetail: setActiveDetail,
        shareTarget,
        openShare: setShareTarget,
        reportTarget,
        openReport: setReportTarget,
        paymentExperience,
        openPayment: setPaymentExperience,
        toasts,
        showToast,
        getUserById,
        getCommunityById,
        unreadNotificationsCount,
        unreadMessagesCount,
        openAuthModal,
        setAuthModalMode: setAuthModal,
        closeAuthModal,
        clearAuthError: () => setAuthError(''),
        requireAuth,
        loginWithEmail,
        registerStage1,
        completeOnboardingStage2,
        loginWithGoogle,
        sendPasswordReset,
        resendVerificationEmail,
        refreshAuthUser,
        logout,
        togglePreferredInterest,
        toggleLike,
        toggleSave,
        toggleFollowDiscussion,
        toggleFollowUser,
        toggleJoinCommunity,
        toggleFollowCommunity,
        addCommunityAnnouncement,
        updateCommunityDetails,
        removeDiscussion,
        removeCommunityMember,
        registerForExperience,
        cancelExperienceRegistration,
        createPostEventDiscussion,
        toggleJoinProject,
        addProjectUpdate,
        addReply,
        evolveDiscussionToProject,
        createDiscussion,
        createExperience,
        createProject,
        createCommunity,
        createShowcase,
        updateCurrentUser,
        markNotificationRead,
        markAllNotificationsRead,
        sendMessage,
        startConversationWith,
        blockUser,
        unblockUser,
        submitReport,
        setCity,
        setLanguage,
        toggleTheme,
        toggleLowBandwidth,
        resetDemoData,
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
