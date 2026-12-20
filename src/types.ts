export interface Collection {
  id: string;
  name: string;
  color: string;
  icon: string;
  paperSticker?: string | null;
  parentId?: string;
  isPublic?: boolean;
  createdAt: string;
  updatedAt: string;
  linkCount?: number;
}

export type LinkIntention = 'fazer' | 'comprar' | 'estudar' | 'rever' | 'guardar';
export type LinkWhen = 'hoje' | 'fim_de_semana' | 'data' | 'sem_pressa';
export type LinkStatus = 'pendente' | 'fiz';

export interface LinkItem {
  id: string;
  url: string;
  title: string;
  description: string;
  imageUrl?: string;
  favicon?: string;
  domain: string;
  collectionId: string;
  tags: string[];
  isPinned: boolean;
  isNew?: boolean;
  isVideo?: boolean;
  videoUrl?: string;
  paperSticker?: string | null;
  isSaving?: boolean;
  notes?: string;
  intention?: LinkIntention;
  when?: LinkWhen;
  scheduledDate?: string | null;
  intentionNote?: string;
  status?: LinkStatus;
  completedAt?: string | null;
  isImageItem?: boolean;
  deletedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export type SocialPlatform =
  | 'instagram'
  | 'tiktok'
  | 'youtube'
  | 'twitter'
  | 'pinterest'
  | 'threads'
  | 'spotify'
  | 'website';

export interface SocialLinkItem {
  id: string;
  platform: SocialPlatform;
  url: string;
  handle?: string;
}

export type AppLocale = 'pt-BR' | 'en-US';

export type UserRole = 'user' | 'admin' | 'superadmin';
export type UserAccountStatus = 'active' | 'suspended' | 'banned';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  username?: string | null;
  role: UserRole;
  status: UserAccountStatus;
  avatarUrl?: string | null;
  bannerUrl?: string | null;
  bio?: string | null;
  isPrivate?: boolean;
  socialLinks?: SocialLinkItem[];
  token?: string;
}

export interface ProfileMoodState {
  mood: string;
  thought: string;
  updatedAt: string;
}

export interface ProfileMusicState {
  sourceType: 'tucky_music' | 'preset' | 'url' | 'upload';
  trackId?: string | null;
  presetId?: string | null;
  title: string;
  artist: string;
  audioUrl?: string | null;
  coverUrl?: string | null;
  startSec: number;
  durationSec?: number;
  accentColor?: string;
  replaceVideoAudio?: boolean;
}

export interface TuckyMusicTrack {
  id: string;
  title: string;
  artist: string;
  coverUrl?: string | null;
  audioUrl: string;
  durationSec: number;
  defaultStartSec: number;
  accentColor: string;
  status: 'pending' | 'approved' | 'rejected';
  submittedByUserId?: string | null;
  submittedBy?: {
    id: string;
    name: string;
    email?: string | null;
    username?: string | null;
  } | null;
  reviewedByAdminId?: string | null;
  reviewedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BlockedUserRecord {
  userId: string;
  name: string;
  username?: string | null;
  avatarUrl?: string | null;
  blockedAt: string;
}

export interface UserReportRecord {
  id: string;
  targetType: string;
  targetId: string;
  reason: string;
  status: string;
  createdAt: string;
}

export interface UserProfile {
  id: string;
  email?: string;
  name?: string;
  username?: string | null;
  role?: UserRole;
  status?: UserAccountStatus;
  avatarUrl?: string | null;
  bannerUrl?: string | null;
  bio?: string | null;
  isPrivate?: boolean;
  socialLinks?: SocialLinkItem[];
  dailyMood?: ProfileMoodState | null;
  profileMusic?: ProfileMusicState | null;
  friendsCount?: number;
  completedFizCount?: number;
  pendingPlansCount?: number;
  createdAt?: string;
  isPro?: boolean;
  isManualPro?: boolean;
  settings?: UserSettings;
  country?: 'BR' | 'US';
  locale?: AppLocale;
  currency?: 'BRL' | 'USD';
}

export interface UserSettings {
  hapticFeedback: boolean;
  reminders: boolean;
  isPro: boolean;
  isManualPro?: boolean;
  theme: 'light' | 'cozy' | 'cozy-pink';
  locale?: AppLocale;
  userId?: string;
  country?: 'BR' | 'US';
}

export interface AppState {
  collections: Collection[];
  links: LinkItem[];
  tags: string[];
  settings: UserSettings;
  pagination?: {
    nextCursor: string | null;
    hasMore: boolean;
    total: number;
    limit: number;
  };
}

export interface UrlMetadata {
  url: string;
  title: string;
  description: string;
  imageUrl?: string;
  favicon?: string;
  domain: string;
  isVideo?: boolean;
  videoUrl?: string;
}

export type ActiveScreen =
  | 'main'
  | 'feed'
  | 'profile'
  | 'collection'
  | 'search'
  | 'settings'
  | 'onboarding'
  | 'feedback-history'
  | 'notes';

export type FeedDiscoveryTab =
  | 'for_you'
  | 'newest'
  | 'oldest'
  | 'trending'
  | 'collections';

export type FeedAudience = 'everyone' | 'friends';

export type FeedCommentSort = 'oldest' | 'newest' | 'top';

export type StyledLinkColorId =
  | 'rose'
  | 'butter'
  | 'sage'
  | 'lavender'
  | 'peach'
  | 'espresso';

export type RareLinkEffectId =
  | 'none'
  | 'holo'
  | 'petals'
  | 'foil'
  | 'velvet'
  | 'prism';

export interface StyledLinkAttachment {
  url: string;
  title: string;
  domain: string;
  imageUrl?: string;
  favicon?: string;
  isVideo?: boolean;
  videoUrl?: string;
  caption?: string;
  colorId: StyledLinkColorId;
  rareEffectId: RareLinkEffectId;
}

export interface FeedPollOption {
  id: string;
  label: string;
  votes: number;
}

export interface FeedPoll {
  question: string;
  options: FeedPollOption[];
  userVotedOptionId?: string | null;
}

export interface FeedLinkedCollection {
  id: string;
  name: string;
  color: string;
  icon: string;
  paperSticker?: string | null;
  linkCount: number;
  previewLinks?: Array<{
    id: string;
    title: string;
    domain: string;
    url: string;
    imageUrl?: string;
    isVideo?: boolean;
    videoUrl?: string;
  }>;
}

export interface FeedAuthorSummary {
  id: string;
  name: string;
  username?: string | null;
  avatarUrl?: string | null;
  isPro?: boolean;
  isPrivate?: boolean;
  hasCoquetteSeal?: boolean;
}

export type FeedMediaAspectRatio = '16:9' | '9:16' | '1:1';

export interface FeedPost {
  id: string;
  userId: string;
  author: FeedAuthorSummary;
  content: string;
  audience: FeedAudience;
  styledLink?: StyledLinkAttachment | null;
  linkedCollection?: FeedLinkedCollection | null;
  mediaUrls?: Array<{
    url: string;
    type?: 'image' | 'video';
    durationSec?: number;
    sticker?: string | null;
    aspectRatio?: FeedMediaAspectRatio;
  }>;
  musicAttachment?: ProfileMusicState | null;
  poll?: FeedPoll | null;
  likesCount: number;
  commentsCount: number;
  engagementScore?: number;
  recommendationScore?: number;
  isLiked: boolean;
  isSaved: boolean;
  isPinned?: boolean;
  pinnedAt?: string | null;
  createdAt: string;
}

export interface FeedComment {
  id: string;
  postId: string;
  userId: string;
  author: FeedAuthorSummary;
  parentCommentId?: string | null;
  replyToUsername?: string | null;
  content: string;
  likesCount: number;
  isLiked: boolean;
  isSaved?: boolean;
  isOp?: boolean;
  createdAt: string;
}

export type FriendshipStatus =
  | 'none'
  | 'pending_sent'
  | 'pending_received'
  | 'accepted';

export interface FriendUserSummary {
  friendshipId: string;
  userId: string;
  name: string;
  username?: string | null;
  avatarUrl?: string | null;
  status: FriendshipStatus;
  createdAt: string;
}

export interface PublicUserProfile {
  id: string;
  name: string;
  username?: string | null;
  bio?: string | null;
  avatarUrl?: string | null;
  bannerUrl?: string | null;
  isPrivate: boolean;
  isPro?: boolean;
  socialLinks?: SocialLinkItem[];
  dailyMood?: ProfileMoodState | null;
  profileMusic?: ProfileMusicState | null;
  friendsCount?: number;
  friendshipStatus: FriendshipStatus;
  isBlocked?: boolean;
  collectionsCount: number;
  postsCount: number;
  commentsCount: number;
  collections: Collection[];
  posts: FeedPost[];
  comments: Array<FeedComment & { postPreview?: string }>;
}

export interface UserCommentActivity extends FeedComment {
  postPreview?: string;
  postAuthorName?: string;
  postAuthorUsername?: string | null;
}

export type FeedNotificationCategory = 'friendship' | 'comment' | 'like';

export interface FeedNotification {
  id: string;
  type: 'friend_request' | 'friend_accepted' | 'post_like' | 'post_comment' | 'comment_like' | string;
  category: FeedNotificationCategory;
  title: string;
  message: string;
  postId?: string | null;
  commentId?: string | null;
  friendshipId?: string | null;
  friendshipStatus?: FriendshipStatus;
  postPreview?: string | null;
  actor?: {
    id: string;
    name: string;
    username?: string | null;
    avatarUrl?: string | null;
  } | null;
  readAt?: string | null;
  createdAt: string;
}

export type ChatWallpaperId =
  | 'hearts-cream'
  | 'gingham-rose'
  | 'petals-blush'
  | 'plaid-berry'
  | 'stars-milk'
  | 'solid-rose';

export interface PrivateConversationSummary {
  conversationId: string | null;
  friend: {
    id: string;
    name: string;
    username?: string | null;
    avatarUrl?: string | null;
    isPro?: boolean;
  };
  wallpaperId: ChatWallpaperId;
  streakDays: number;
  lastMessageAt?: string | null;
  lastMessagePreview?: string | null;
  unreadCount: number;
  friendshipSince?: string | null;
}

export interface PrivateChatAttachment {
  type: 'image' | 'link' | 'music';
  url?: string;
  title?: string;
  imageUrl?: string;
  isVideo?: boolean;
  music?: ProfileMusicState;
}

export interface PrivateChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  recipientId: string;
  content: string;
  attachment?: PrivateChatAttachment | null;
  readAt?: string | null;
  createdAt: string;
}

export type LibraryFilter = 'all' | 'collections' | 'links' | 'pinned' | 'tags';

export type BuiltInNoteThemeId =
  | 'cozy-paper'
  | 'midnight'
  | 'soft-pink'
  | 'dark-academia'
  | 'botanical'
  | 'y2k'
  | 'minimal'
  | 'tucky-yellow';

export type NoteThemeId = BuiltInNoteThemeId | (string & {});

export type NoteBlockType =
  | 'paragraph'
  | 'heading'
  | 'checklist'
  | 'bullet_list'
  | 'numbered_list'
  | 'quote'
  | 'callout'
  | 'divider'
  | 'image'
  | 'link'
  | 'sticker'
  | 'caption';

export interface NoteInlineRun {
  text: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strike?: boolean;
  color?: string;
}

export interface NoteContentBlock {
  id: string;
  type: NoteBlockType;
  text?: string;
  runs?: NoteInlineRun[];
  checked?: boolean;
  level?: 1 | 2 | 3;
  align?: 'left' | 'center' | 'right';
  textColor?: string;
  fontSize?: 'sm' | 'base' | 'lg' | 'xl';
  calloutTone?: 'warm' | 'accent' | 'soft' | 'quote';
  dividerStyle?: 'line' | 'dots' | 'stars' | 'dashed';
  imageUrl?: string;
  imageCaption?: string;
  imageRatio?: 'wide' | 'square' | 'tall';
  linkUrl?: string;
  linkTitle?: string;
  linkDescription?: string;
  linkImageUrl?: string;
  linkDomain?: string;
  linkFavicon?: string;
  sourceLinkId?: string;
  stickerId?: string;
  stickerKind?: 'svg' | 'animated' | 'gif';
  stickerUrl?: string;
  stickerSize?: number;
  stickerCaption?: string;
}

export interface NoteBanner {
  type: 'preset' | 'upload' | 'none';
  presetId?: string;
  url?: string;
  alt?: string;
  overlayTag?: string;
}

export interface NoteFontConfig {
  titleFont?: string;
  bodyFont?: string;
  sizeScale?: 'sm' | 'md' | 'lg';
  weight?: 'normal' | 'medium' | 'semibold' | 'bold';
  align?: 'left' | 'center' | 'right';
  lineHeight?: 'snug' | 'normal' | 'relaxed';
}

export interface NoteColorConfig {
  accentColor?: string;
  textColor?: string;
  surfaceTint?: string;
}

export interface NoteStickerPlacement {
  id: string;
  stickerId: string;
  kind: 'svg' | 'animated' | 'gif';
  url?: string;
  placement: 'banner-corner' | 'title-right' | 'body-float' | 'footer-left';
  size?: number;
  rotation?: number;
}

export interface NoteItem {
  id: string;
  userId?: string;
  title: string;
  subtitle: string;
  contentBlocks: NoteContentBlock[];
  themeId: NoteThemeId;
  banner: NoteBanner | null;
  fontConfig: NoteFontConfig;
  colorConfig: NoteColorConfig;
  stickers: NoteStickerPlacement[];
  mood: string;
  noteDate: string;
  coverIcon: string;
  isPinned: boolean;
  createdAt: string;
  updatedAt: string;
}

