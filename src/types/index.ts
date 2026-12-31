export type ContentType = 'discussion' | 'experience' | 'project' | 'showcase';

export type RoutePath =
  | 'home'
  | 'discover'
  | 'communities'
  | 'community-detail'
  | 'profile'
  | 'user-profile'
  | 'create'
  | 'notifications'
  | 'inbox';

export type CreateType = 'discussion' | 'community' | 'experience' | 'project' | 'showcase';

export type LanguageCode = 'en' | 'hi' | 'ml' | 'ta' | 'kn' | 'bn' | 'mr' | 'te';

export type AuthModalMode =
  | 'welcome'
  | 'login'
  | 'register'
  | 'onboarding'
  | 'forgot'
  | 'verify'
  | null;

export interface SafetyReport {
  id: string;
  targetType: 'user' | 'discussion' | 'showcase' | 'project' | 'event' | 'community';
  targetId: string;
  reason: string;
  createdAt: string;
}

export interface CommunityAnnouncement {
  id: string;
  title: string;
  body: string;
  authorId: string;
  createdAt: string;
}

export interface UserProfile {
  id: string;
  name: string;
  username: string;
  location: string;
  state: string;
  avatarColor: string;
  avatarText: string;
  roleLine: string;
  bio: string;
  interests: string[];
  skills: string[];
  expertise: string[];
  languages: string[];
  joinedYear: number;
  contributionsCount: number;
  achievements: {
    id: string;
    title: string;
    context: string;
    year: string;
    accent: 'lime' | 'violet' | 'ink';
  }[];
  isNewCreator?: boolean;
}

export interface ReplyItem {
  id: string;
  authorId: string;
  text: string;
  createdAt: string;
  likes: number;
  linkedProjectId?: string;
}

export interface Discussion {
  id: string;
  type: 'discussion';
  authorId: string;
  communityId?: string;
  category: string;
  title: string;
  body: string;
  image?: string;
  tags: string[];
  city: string;
  createdAt: string;
  responses: ReplyItem[];
  likes: number;
  evolvedProjectId?: string;
}

export interface Experience {
  id: string;
  type: 'experience';
  title: string;
  description: string;
  category: string;
  coverImage: string;
  organizerId: string;
  communityId?: string;
  format: 'offline' | 'online';
  city: string;
  venue: string;
  dateLabel: string;
  isoDate: string;
  timeLabel: string;
  isFree: boolean;
  priceInr: number;
  capacity: number;
  participantIds: string[];
  likes: number;
  highlights: string[];
  sourceProjectId?: string;
  postEventDiscussionId?: string;
}

export type ProjectStatus = 'Recruiting' | 'Active Build' | 'Prototype Ready' | 'Research';

export interface Project {
  id: string;
  type: 'project';
  title: string;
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
  contributorIds: string[];
  city: string;
  createdAt: string;
  likes: number;
  milestones: { label: string; done: boolean }[];
  sourceDiscussionId?: string;
  updates?: { id: string; text: string; authorId: string; createdAt: string }[];
  linkedEventIds?: string[];
  linkedShowcaseIds?: string[];
}

export interface Showcase {
  id: string;
  type: 'showcase';
  title: string;
  description: string;
  category: string;
  mediaImage: string;
  mediaType: 'Photography' | 'Prototype' | 'Art' | 'Research' | 'Music' | 'Craft' | 'Video';
  creatorId: string;
  communityId?: string;
  sourceProjectId?: string;
  skills: string[];
  openForCollaboration: boolean;
  city: string;
  createdAt: string;
  likes: number;
  comments: ReplyItem[];
}

export type FeedItem = Discussion | Experience | Project | Showcase;

export interface CommunityResource {
  id: string;
  title: string;
  kind: 'Guide' | 'Dataset' | 'Template' | 'Reading List' | 'Schematics';
  summary: string;
  authorId: string;
}

export interface Community {
  id: string;
  name: string;
  slug: string;
  coverImage: string;
  description: string;
  category: string;
  adminId: string;
  city: string;
  isPrivate: boolean;
  memberIds: string[];
  followerIds: string[];
  rules: string[];
  tags: string[];
  foundedLabel: string;
  resources: CommunityResource[];
  highlights: string[];
  announcements?: CommunityAnnouncement[];
}

export type NotificationKind =
  | 'community'
  | 'reply'
  | 'project'
  | 'event'
  | 'follower'
  | 'mention'
  | 'organizer';

export interface NotificationItem {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  timeLabel: string;
  read: boolean;
  targetRoute: RoutePath;
  targetId?: string;
  actorId?: string;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  text: string;
  timeLabel: string;
}

export interface Conversation {
  id: string;
  title: string;
  contextType: 'project' | 'event' | 'community' | 'direct';
  contextLabel: string;
  participantIds: string[];
  unreadCount: number;
  messages: ChatMessage[];
}

export interface RouteState {
  path: RoutePath;
  id?: string;
  createType?: CreateType;
}

export interface ToastItem {
  id: string;
  message: string;
  tone?: 'default' | 'success' | 'info';
}

export interface AppState {
  currentUserId: string;
  users: UserProfile[];
  discussions: Discussion[];
  experiences: Experience[];
  projects: Project[];
  showcases: Showcase[];
  communities: Community[];
  notifications: NotificationItem[];
  conversations: Conversation[];
  likedIds: string[];
  savedIds: string[];
  followedDiscussionIds: string[];
  followedUserIds: string[];
  selectedCity: string;
  selectedLanguage: LanguageCode;
  theme: 'light' | 'dark';
  lowBandwidthMode: boolean;
  preferredInterests: string[];
  blockedUserIds: string[];
  reports: SafetyReport[];
  cloudSyncStatus: 'unconfigured' | 'guest' | 'synced';
}
