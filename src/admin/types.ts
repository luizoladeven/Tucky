import { UserRole, UserAccountStatus, TuckyMusicTrack } from '../types';

export interface AdminOverview {
  users: {
    total: number;
    active: number;
    suspended: number;
    banned: number;
    admins: number;
    superadmins: number;
    new24h: number;
    new7d: number;
    new30d: number;
  };
  plans: {
    free: number;
    pro: number;
    proRatio: number;
  };
  content: {
    totalLinks: number;
    totalCollections: number;
    totalSubcollections: number;
    totalTags: number;
  };
  activity: {
    newUsersByDay: Array<{ date: string; count: number }>;
    linksCreatedByDay: Array<{ date: string; count: number }>;
    collectionsCreatedByDay: Array<{ date: string; count: number }>;
  };
  domains: {
    topDomains: Array<{ domain: string; count: number }>;
  };
}

export interface AdminUserListItem {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserAccountStatus;
  createdAt: string;
  lastLoginAt: string | null;
  isPro: boolean;
  linksCount: number;
  collectionsCount: number;
  subcollectionsCount: number;
}

export interface AdminUsersListResult {
  users: AdminUserListItem[];
  total: number;
  limit: number;
  offset: number;
  hasMore: boolean;
  nextCursor: string | null;
}

export interface AdminUserDetails {
  user: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
    status: UserAccountStatus;
    createdAt: string;
    updatedAt: string;
    lastLoginAt: string | null;
  };
  plan: {
    isPro: boolean;
    isManualPro?: boolean;
    locale: string;
    theme: string;
    country: string;
    hapticFeedback: boolean;
    reminders: boolean;
  };
  stats: {
    linksCount: number;
    collectionsCount: number;
    subcollectionsCount: number;
    tagsCount: number;
    pinnedLinksCount: number;
    videoLinksCount: number;
    savingLinksCount: number;
    newLinksCount: number;
  };
  collections: Array<{
    id: string;
    name: string;
    icon: string;
    color: string;
    parentId?: string;
    createdAt: string;
    linkCount: number;
  }>;
  sessions: {
    activeSessionsCount: number;
    latestSession: {
      ipAddress?: string;
      userAgent?: string;
      createdAt?: string;
      lastUsedAt?: string;
    } | null;
  };
  recentAuditLogs: Array<{
    id: string;
    action: string;
    adminId: string;
    adminName?: string;
    adminEmail?: string;
    details: any;
    createdAt: string;
  }>;
}

export interface AdminAuditLogItem {
  id: string;
  adminId: string | null;
  adminName?: string;
  adminEmail?: string;
  action: string;
  targetType: string;
  targetId: string | null;
  details: any;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
}

export interface AdminAuditLogsResult {
  logs: AdminAuditLogItem[];
  total: number;
  limit: number;
  offset: number;
  hasMore: boolean;
}

export interface AdminSystemHealth {
  node: {
    uptimeSeconds: number;
    nodeVersion: string;
    environment: string;
    memory: {
      rssMb: number;
      heapTotalMb: number;
      heapUsedMb: number;
    };
  };
  postgres: {
    status: 'healthy' | 'degraded' | 'error';
    pingLatencyMs: number;
    pool: {
      totalConnections: number;
      idleConnections: number;
      waitingRequests: number;
      isPooled: boolean;
    };
    tableRowCounts: {
      users: number;
      links: number;
      flaggedLinks?: number;
      deletedLinks?: number;
      collections: number;
      tags: number;
      userSessions: number;
      auditLogs: number;
      domainBlacklist?: number;
    };
  };
  httpMetrics?: {
    totalRequests: number;
    status2xx: number;
    status3xx: number;
    status4xx: number;
    status5xx: number;
    status429: number;
    adminEndpoints: {
      totalRequests: number;
      avgLatencyMs: number;
      maxLatencyMs: number;
      recentLatenciesMs: number[];
    };
    recentErrors: Array<{
      timestamp: string;
      method: string;
      path: string;
      status: number;
      durationMs: number;
    }>;
    startedAt: string;
  };
  timestamp: string;
}

export interface AdminContentLinkItem {
  id: string;
  userId: string;
  url: string;
  title: string;
  description: string;
  imageUrl?: string;
  favicon?: string;
  domain: string;
  collectionId?: string;
  tags: string[];
  isPinned: boolean;
  isFlagged: boolean;
  flagReason?: string;
  deletedAt?: string;
  createdAt: string;
  updatedAt: string;
  owner: {
    id: string;
    name: string;
    email: string;
  };
}

export interface AdminContentLinksResult {
  links: AdminContentLinkItem[];
  total: number;
  limit: number;
  offset: number;
  hasMore: boolean;
}

export interface DomainBlacklistItem {
  id: string;
  domain: string;
  reason: string;
  createdBy?: string | null;
  createdByName?: string;
  createdByEmail?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminFeedbackItem {
  id: string;
  userId?: string | null;
  userName: string;
  userEmail: string;
  origin?: 'APP' | 'LANDING_PAGE';
  visitorName?: string | null;
  visitorEmail?: string | null;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  createdAt: string;
  updatedAt: string;
  lastMessageAt: string;
  adminLastReadAt: string | null;
  userLastReadAt: string | null;
  lastMessage?: string;
  hasUnread?: boolean;
}

export interface AdminFeedbacksResult {
  feedbacks: AdminFeedbackItem[];
  total: number;
  unreadTotal: number;
  limit: number;
  offset: number;
}

export interface AdminFeedbackMessage {
  id: string;
  feedbackId: string;
  senderType: 'user' | 'admin' | 'visitor';
  senderId?: string | null;
  senderEmail?: string | null;
  message: string;
  createdAt: string;
}

export interface AdminFeedbackDetails {
  feedback: AdminFeedbackItem;
  messages: AdminFeedbackMessage[];
}

export interface AdminBillingMetrics {
  totalSubscriptions: number;
  activeSubscriptions: number;
  monthlySubscriptions: number;
  annualSubscriptions: number;
  trialingSubscriptions: number;
  pastDueSubscriptions: number;
  canceledSubscriptions: number;
  estimatedMrrBrl: number;
  estimatedMrrUsd: number;
}

export interface AdminSubscriptionItem {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  plan: 'monthly' | 'annual';
  status: string;
  currency: string;
  amount: number | null;
  recurringInterval: string | null;
  provider?: string;
  stripeSubscriptionId?: string;
  stripeCustomerId?: string;
  stripePriceId?: string;
  polarSubscriptionId?: string;
  polarCustomerId?: string;
  polarProductId?: string;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  canceledAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminBillingResult {
  metrics: AdminBillingMetrics;
  subscriptions: AdminSubscriptionItem[];
  total: number;
  limit: number;
  offset: number;
}

export type AnnouncementType = 'FEATURE' | 'UPDATE' | 'IMPORTANT' | 'OFFER' | 'MAINTENANCE' | 'TIP';
export type AnnouncementStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
export type AnnouncementAudienceType = 'ALL' | 'FREE' | 'PRO' | 'INACTIVE' | 'USER';

export interface AdminAnnouncementItem {
  id: string;
  title: string;
  message: string;
  type: AnnouncementType;
  status: AnnouncementStatus;
  audienceType: AnnouncementAudienceType;
  audienceConfig: any;
  createdBy: string;
  publishedAt: string | null;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
  metrics?: {
    delivered: number;
    reached: number;
    viewed: number;
    notViewed: number;
    viewRate: number;
  };
}

export interface AdminAnnouncementsResult {
  announcements: AdminAnnouncementItem[];
  total: number;
  limit: number;
  offset: number;
}

export interface AnnouncementRecipientItem {
  id: string;
  announcementId: string;
  userId: string;
  userName: string;
  userEmail: string;
  status: 'viewed' | 'delivered';
  deliveredAt: string | null;
  viewedAt: string | null;
  createdAt: string;
}

export interface AdminAnnouncementRecipientsResult {
  recipients: AnnouncementRecipientItem[];
  total: number;
  limit: number;
  offset: number;
}

export type AdminTab = 'overview' | 'users' | 'billing' | 'content' | 'audit' | 'system' | 'feedbacks' | 'announcements' | 'reviews' | 'blog' | 'notes' | 'music';

export interface AdminMusicTracksResponse {
  tracks: TuckyMusicTrack[];
  counts: {
    all: number;
    pending: number;
    approved: number;
    rejected: number;
  };
}

export type NotesCatalogStatus = 'draft' | 'published';

export type NotesBannerCategoryId =
  | 'midnight'
  | 'cozy-paper'
  | 'soft-pink'
  | 'dark-academia'
  | 'botanical'
  | 'y2k'
  | 'minimal';

export interface AdminNoteBannerItem {
  id: string;
  category: NotesBannerCategoryId;
  labelPt: string;
  labelEn: string;
  imageUrl: string;
  status: NotesCatalogStatus;
  isDefault: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdminNoteThemeItem {
  id: string;
  name: string;
  taglinePt: string;
  taglineEn: string;
  isDarkSurface: boolean;
  canvasBg: string;
  cardSurface: string;
  elevatedSurface: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentContrast: string;
  border: string;
  divider: string;
  defaultTitleFont: string;
  defaultBodyFont: string;
  defaultBannerPresetId: string;
  patternStyle: string;
  status: NotesCatalogStatus;
  isDefault: boolean;
  sortOrder: number;
  booksCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdminNotesStats {
  totalBooks: number;
  publishedBanners: number;
  draftBanners: number;
  totalBanners: number;
  publishedThemes: number;
  draftThemes: number;
  totalThemes: number;
}

export interface AdminNoteThemeDistributionItem {
  themeId: string;
  themeName: string;
  accent: string;
  cardSurface: string;
  isDarkSurface: boolean;
  status: string;
  isRemoved: boolean;
  count: number;
  percentage: number;
}

export interface AdminNotesCatalogResponse {
  stats: AdminNotesStats;
  themeDistribution: AdminNoteThemeDistributionItem[];
  banners: AdminNoteBannerItem[];
  themes: AdminNoteThemeItem[];
}



