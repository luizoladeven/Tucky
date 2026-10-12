export interface Collection {
  id: string;
  name: string;
  color: string;
  icon: string;
  parentId?: string;
  createdAt: string;
  updatedAt: string;
  linkCount?: number;
}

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
  isSaving?: boolean;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type AppLocale = 'pt-BR' | 'en-US';

export type UserRole = 'user' | 'admin' | 'superadmin';
export type UserAccountStatus = 'active' | 'suspended' | 'banned';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  status: UserAccountStatus;
  avatarUrl?: string | null;
  bio?: string | null;
  token?: string;
}

export interface UserProfile {
  id: string;
  email?: string;
  name?: string;
  role?: UserRole;
  status?: UserAccountStatus;
  avatarUrl?: string | null;
  bio?: string | null;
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
  theme: 'light' | 'cozy' | 'cozy-dark' | 'cozy-pink';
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
}

export type ActiveScreen = 'main' | 'collection' | 'search' | 'settings' | 'onboarding' | 'feedback-history';

export type LibraryFilter = 'all' | 'collections' | 'links' | 'pinned' | 'tags';
