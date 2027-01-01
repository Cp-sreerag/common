// =============================================================================
// COMMON — Production Domain Types (Zero dummy/mock coupling)
// =============================================================================

export type RoutePath =
  | 'home'
  | 'explore'
  | 'communities'
  | 'community-detail'
  | 'messages'
  | 'profile'
  | 'user-profile'
  | 'challenges'
  | 'challenge-detail'
  | 'analytics'
  | 'notifications'
  | 'settings'
  | 'moderation';

export type LanguageCode = 'en' | 'hi' | 'ml' | 'ta' | 'kn' | 'bn' | 'mr' | 'te';

export interface PrivacySettings {
  profileVisibility: 'public' | 'members';
  allowMessageRequests: boolean;
  showActivityStatus: boolean;
}

export interface NotificationPreferences {
  messages: boolean;
  commentsAndReplies: boolean;
  followers: boolean;
  communityUpdates: boolean;
  challenges: boolean;
  events: boolean;
  projects: boolean;
}

export interface UserProfile {
  id: string; // Firebase Auth UID
  commonId: string; // Unique searchable ID, e.g. "CMN-8K4P2X"
  name: string;
  nameLower: string;
  username: string; // lowercase alphanumeric + underscore, no '@'
  usernameLower: string;
  commonIdLower: string;
  photoURL?: string;
  avatarColor: string;
  avatarText: string;
  location: string; // City
  country: string; // Default 'India'
  roleLine: string;
  bio: string;
  interests: string[];
  skills: string[];
  languages: string[];
  followerCount: number;
  followingCount: number;
  postsCount: number;
  contributionsCount: number;
  profileViewsCount: number;
  isModerator?: boolean;
  privacy?: PrivacySettings;
  notifPrefs?: NotificationPreferences;
  createdAtMs: number;
  updatedAtMs: number;
}

export type PostKind =
  | 'update'
  | 'photo'
  | 'video'
  | 'project-progress'
  | 'question'
  | 'discovery'
  | 'showcase';

export interface PostMediaItem {
  url: string;
  type: 'image' | 'video';
  alt?: string;
}

export interface PostItem {
  id: string;
  authorId: string;
  kind: PostKind;
  title?: string;
  caption: string;
  media: PostMediaItem[];
  topic: string;
  hashtags: string[];
  communityId?: string;
  projectId?: string;
  challengeId?: string;
  city?: string;
  likesCount: number;
  commentsCount: number;
  savesCount: number;
  sharesCount: number;
  viewsCount: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface CommentItem {
  id: string;
  targetType: 'post' | 'discussion' | 'challenge_submission' | 'project' | 'event';
  targetId: string;
  authorId: string;
  text: string;
  parentCommentId?: string;
  likesCount: number;
  createdAtMs: number;
}

export interface CommunityAnnouncement {
  id: string;
  title: string;
  body: string;
  authorId: string;
  createdAtMs: number;
}

export interface CommunityResource {
  id: string;
  title: string;
  kind: 'Guide' | 'Dataset' | 'Template' | 'Reading List' | 'Link';
  summary: string;
  url?: string;
  authorId: string;
  createdAtMs: number;
}

export interface Community {
  id: string;
  name: string;
  nameLower: string;
  slug: string;
  coverImage?: string;
  description: string;
  category: string;
  adminId: string;
  moderatorIds: string[];
  city: string;
  isPrivate: boolean;
  memberCount: number;
  postsCount: number;
  rules: string[];
  tags: string[];
  announcements: CommunityAnnouncement[];
  resources: CommunityResource[];
  createdAtMs: number;
  updatedAtMs: number;
}

export interface CommunityMember {
  id: string; // `${communityId}_${userId}`
  communityId: string;
  userId: string;
  role: 'admin' | 'moderator' | 'member';
  joinedAtMs: number;
}

export type ProjectStatus = 'Recruiting' | 'Active Build' | 'Prototype Ready' | 'Research' | 'Completed';

export interface ProjectMilestone {
  id: string;
  label: string;
  done: boolean;
}

export interface ProjectUpdate {
  id: string;
  text: string;
  authorId: string;
  imageUrl?: string;
  createdAtMs: number;
}

export interface Project {
  id: string;
  title: string;
  titleLower: string;
  problemStatement: string;
  description: string;
  category: string;
  coverImage?: string;
  creatorId: string;
  communityId?: string;
  requiredSkills: string[];
  status: ProjectStatus;
  openParticipation: boolean;
  targetCollaborators: number;
  contributorCount: number;
  city: string;
  milestones: ProjectMilestone[];
  updates: ProjectUpdate[];
  sourcePostId?: string;
  likesCount: number;
  commentsCount: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface EventItem {
  id: string;
  title: string;
  titleLower: string;
  description: string;
  category: string;
  coverImage?: string;
  organizerId: string;
  communityId?: string;
  projectId?: string;
  format: 'online' | 'offline';
  city: string;
  venue: string;
  startDateIso: string; // YYYY-MM-DD
  timeLabel: string;
  isFree: boolean;
  priceInr: number;
  capacity: number;
  participantCount: number;
  attendedIds: string[];
  createdAtMs: number;
  updatedAtMs: number;
}

export interface Challenge {
  id: string;
  title: string;
  titleLower: string;
  description: string;
  coverImage?: string;
  category: string;
  organizerId: string;
  communityId?: string;
  startDateIso: string;
  endDateIso: string;
  rules: string[];
  requirements: string;
  submissionFormat: 'Photo' | 'Video' | 'Link / Project' | 'Text & Media' | 'Any';
  participantsCount: number;
  submissionsCount: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface ChallengeSubmission {
  id: string;
  challengeId: string;
  authorId: string;
  title: string;
  caption: string;
  media: PostMediaItem[];
  externalLink?: string;
  progressNote?: string;
  dayNumber?: number;
  likesCount: number;
  commentsCount: number;
  createdAtMs: number;
}

export interface Conversation {
  id: string;
  participantIds: string[];
  initiatorId: string;
  status: 'accepted' | 'pending' | 'declined'; // For message requests
  contextType?: 'direct' | 'project' | 'event' | 'community';
  contextLabel?: string;
  lastMessageText: string;
  lastMessageId?: string;
  lastMessageSenderId?: string;
  lastMessageAtMs: number;
  requestMessageSent?: boolean;
  unreadBy: Record<string, number>;
  readAtBy: Record<string, number>;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface MessageItem {
  id: string;
  conversationId: string;
  senderId: string;
  text: string;
  imageUrl?: string;
  createdAtMs: number;
  readBy: string[];
}

export type NotificationKind =
  | 'message'
  | 'message_request'
  | 'comment'
  | 'reply'
  | 'mention'
  | 'follow'
  | 'community'
  | 'challenge'
  | 'event'
  | 'project'
  | 'like';

export interface NotificationItem {
  id: string;
  recipientId: string;
  actorId: string;
  kind: NotificationKind;
  title: string;
  body: string;
  read: boolean;
  targetRoute: RoutePath;
  targetId?: string;
  createdAtMs: number;
}

export type AnalyticsEventKind =
  | 'profile_view'
  | 'post_view'
  | 'post_like'
  | 'post_comment'
  | 'post_save'
  | 'post_share'
  | 'follow';

export interface AnalyticsEvent {
  id: string;
  ownerId: string; // Creator receiving the metric
  actorId: string; // Viewer/actor (used for genuine unique-view counting)
  kind: AnalyticsEventKind;
  targetId: string; // postId or profileId
  sourceDocId?: string; // e.g. commentId for action-bound post_comment events
  createdAtMs: number;
}

export interface SafetyReport {
  id: string;
  reporterId: string;
  targetType: 'user' | 'post' | 'comment' | 'message' | 'community' | 'project' | 'event' | 'challenge';
  targetId: string;
  targetOwnerId?: string;
  targetLabel: string;
  reason: string;
  status: 'open' | 'reviewed' | 'dismissed' | 'action_taken';
  createdAtMs: number;
}

export interface RouteState {
  path: RoutePath;
  id?: string;
}

export interface ToastItem {
  id: string;
  message: string;
  tone?: 'default' | 'success' | 'error';
}
