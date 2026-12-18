export interface Collection {
  id: string;
  name: string;
  color: string;
  icon: string;
  paperSticker?: string | null;
  parentId?: string;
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
  | 'profile'
  | 'collection'
  | 'search'
  | 'settings'
  | 'onboarding'
  | 'feedback-history'
  | 'notes';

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

