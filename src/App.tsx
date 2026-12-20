import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  ActiveScreen,
  ChatWallpaperId,
  Collection,
  FeedPost,
  LinkItem,
  LinkStatus,
  LinkWhen,
  PrivateChatMessage,
  StyledLinkAttachment,
  UserProfile,
  UserSettings,
} from './types';
import { api } from './services/api';
import { MainHeader } from './components/MainHeader';
import { QuickSaveBar } from './components/QuickSaveBar';
import { CollectionCard } from './components/CollectionCard';
import { CollectionHoldMenu } from './components/CollectionHoldMenu';
import { AddCollectionModal } from './components/AddCollectionModal';
import { AddLinkModal, SharedSavePayload } from './components/AddLinkModal';
import { CollectionDetailView } from './components/CollectionDetailView';
import { HoldActionsSheet } from './components/HoldActionsSheet';
import { MoveCollectionSheet } from './components/MoveCollectionSheet';
import { LibrarySearchView } from './components/LibrarySearchView';
import { SettingsView } from './components/SettingsView';
import { ProfileView } from './components/ProfileView';
import { PremiumModal } from './components/PremiumModal';
import { UserFeedbackHistory } from './components/UserFeedbackHistory';
import { GoProFeatureModal } from './components/GoProFeatureModal';
import { Onboarding } from './components/Onboarding';
import { AlertModal } from './components/AlertModal';
import { ToastContainer, ToastMessage } from './components/Toast';
import { TuckyMascot } from './components/TuckyMascot';
import { TuckyCrown } from './components/TuckyCrown';
import {
  CoquetteBowAccent,
  HomeDockIcon,
  StopMotionEarthIcon,
  StopMotionLockIcon,
} from './components/DuotoneIcons';
import { AnnouncementModal } from './components/AnnouncementModal';
import { PlansSection } from './components/PlansSection';
import { LinkDetailModal } from './components/LinkDetailModal';
import { DeckReaderView } from './components/DeckReaderView';
import {
  compressImageFile,
  extractUrlFromSharedText,
  getPlanGroupForLink,
  isImageOnlyUrl,
  isVideoLink,
} from './utils/shareUtils';
import { triggerHaptic } from './utils/haptics';
import { FolderPlus, Plus } from 'lucide-react';
import { motion } from 'motion/react';
import { I18nProvider, useI18n } from './context/I18nContext';

import { LoginView } from './components/LoginView';
import { LandingView } from './components/landing/LandingView';
import AdminApp from './admin/AdminApp';
import { NotesModule } from './features/notes/NotesModule';
import { FeedModule } from './features/feed/FeedModule';

const PENDING_SHARE_STORAGE_KEY = 'tucky_pending_share';

function TuckyApp() {
  const { t, locale, country, setLocale, config, userProfile, updateUserId } = useI18n();

  // Root View Mode: Synchronously check if user is already authenticated or visiting /admin
  const [viewMode, setViewMode] = useState<'login' | 'landing' | 'app' | 'admin'>(() => {
    try {
      if (typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')) {
        return 'admin';
      }
      const authData = localStorage.getItem('tucky_auth_user');
      if (authData) return 'app';
      return 'landing';
    } catch {
      return 'landing';
    }
  });

  // Listen for browser navigation changes between /admin and normal app
  useEffect(() => {
    const handleLocationChange = () => {
      if (window.location.pathname.startsWith('/admin')) {
        setViewMode('admin');
      } else if (viewMode === 'admin') {
        const authData = localStorage.getItem('tucky_auth_user');
        setViewMode(authData ? 'app' : 'landing');
      }
    };
    window.addEventListener('popstate', handleLocationChange);
    return () => window.removeEventListener('popstate', handleLocationChange);
  }, [viewMode]);
  
  // App Data State
  const [collections, setCollections] = useState<Collection[]>([]);
  const [links, setLinks] = useState<LinkItem[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [settings, setSettings] = useState<UserSettings>(() => {
    let initialTheme: 'cozy' | 'light' | 'cozy-pink' = 'cozy-pink';
    try {
      const cached = localStorage.getItem('tucky_theme_cached');
      if (cached && ['cozy', 'light', 'cozy-pink'].includes(cached)) {
        initialTheme = cached as 'cozy' | 'light' | 'cozy-pink';
      }
    } catch {}
    return {
      hapticFeedback: true,
      reminders: false,
      isPro: false,
      theme: initialTheme,
      locale,
      country,
      userId: userProfile.id,
    };
  });
  const [isLoading, setIsLoading] = useState(true);

  // Sync theme with documentElement and cache (applies globally including Landing, Login, App & Admin)
  useEffect(() => {
    const rawTheme = settings.theme || 'cozy-pink';
    const effectiveTheme = (rawTheme as string) === 'cozy-dark' ? 'cozy-pink' : rawTheme;
    document.documentElement.setAttribute('data-theme', effectiveTheme);
    try {
      localStorage.setItem('tucky_theme_cached', effectiveTheme);
    } catch {}
    if (effectiveTheme === 'cozy-pink') {
      document.body.style.backgroundColor = '#FADCE8';
    } else if (effectiveTheme === 'light') {
      document.body.style.backgroundColor = '#FAFAFA';
    } else {
      document.body.style.backgroundColor = '#FADCE8';
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        effectiveTheme === 'cozy-pink' ? '#F26398' : effectiveTheme === 'light' ? '#FFFFFF' : '#F26398'
      );
    }
  }, [settings.theme, viewMode]);

  // User Notifications State & Callback
  const [notifications, setNotifications] = useState<any[]>([]);

  const refreshNotifications = useCallback(async () => {
    try {
      const data = await api.getNotifications();
      setNotifications(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to refresh notifications:', err);
      setNotifications([]);
    }
  }, []);

  // Navigation State & User Profile Summary
  const [activeScreen, setActiveScreen] = useState<ActiveScreen>('main');
  const [selectedCollection, setSelectedCollection] = useState<Collection | null>(null);
  const [headerProfile, setHeaderProfile] = useState<Partial<UserProfile> | null>(() => {
    try {
      const raw = localStorage.getItem('tucky_auth_user');
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed.user || parsed;
    } catch {
      return null;
    }
  });
  const homeSwipeStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (viewMode !== 'app') return;
    api
      .getUserProfile()
      .then((p) => {
        if (p) setHeaderProfile(p);
      })
      .catch(() => {});
    api
      .getMyFeedActivity()
      .then((act) => {
        setPendingFriendRequestsCount(act?.incomingRequests?.length || 0);
      })
      .catch(() => {});
    api
      .getFeedNotifications('all')
      .then((res) => {
        setFeedUnreadNotifCount(res?.unreadCount || 0);
      })
      .catch(() => {});
    api
      .getPrivateConversations()
      .then((res) => {
        const total = (res?.conversations || []).reduce((acc, c) => acc + (c.unreadCount || 0), 0);
        setUnreadChatCount(total);
      })
      .catch(() => {});
  }, [viewMode]);

  // Modals
  const [isAddCollectionOpen, setIsAddCollectionOpen] = useState(false);
  const [editingCollection, setEditingCollection] = useState<Collection | null>(null);
  const [subcollectionParent, setSubcollectionParent] = useState<Collection | null>(null);

  const [isAddLinkOpen, setIsAddLinkOpen] = useState(false);
  const [editingLink, setEditingLink] = useState<LinkItem | null>(null);
  const [addLinkDefaultUrl, setAddLinkDefaultUrl] = useState('');
  const [pendingSharedPayload, setPendingSharedPayload] = useState<SharedSavePayload | null>(null);
  const [homeDetailLink, setHomeDetailLink] = useState<LinkItem | null>(null);
  const [isWaitingDeckOpen, setIsWaitingDeckOpen] = useState(false);
  const [homeDeckLinks, setHomeDeckLinks] = useState<LinkItem[]>([]);
  const [homeDeckInitialIndex, setHomeDeckInitialIndex] = useState(0);
  const [isHomeDeckOpen, setIsHomeDeckOpen] = useState(false);
  const [pendingOpenNoteId, setPendingOpenNoteId] = useState<string | null>(null);
  const [pendingFeedPostId, setPendingFeedPostId] = useState<string | null>(null);
  const [pendingOpenNotifications, setPendingOpenNotifications] = useState(false);
  const [pendingChatFriendId, setPendingChatFriendId] = useState<string | null>(null);
  const [pendingFriendRequestsCount, setPendingFriendRequestsCount] = useState(0);
  const [feedUnreadNotifCount, setFeedUnreadNotifCount] = useState(0);
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const [wsNotificationTick, setWsNotificationTick] = useState(0);
  const [wsFriendshipTick, setWsFriendshipTick] = useState(0);
  const [wsIncomingChatMessage, setWsIncomingChatMessage] = useState<{
    message: PrivateChatMessage;
    streakDays?: number;
  } | null>(null);
  const [wsIncomingWallpaper, setWsIncomingWallpaper] = useState<{
    conversationId: string;
    wallpaperId: ChatWallpaperId;
  } | null>(null);
  const activeFeedChatFriendRef = useRef<string | null>(null);
  const activeScreenRef = useRef<ActiveScreen>('main');
  const headerUserIdRef = useRef<string | undefined>(undefined);
  const [isFeedSubViewOpen, setIsFeedSubViewOpen] = useState(false);

  const [isHoldActionsOpen, setIsHoldActionsOpen] = useState(false);
  const [holdLink, setHoldLink] = useState<LinkItem | null>(null);

  const [linkToMove, setLinkToMove] = useState<LinkItem | null>(null);
  const [isMoveSheetOpen, setIsMoveSheetOpen] = useState(false);

  const [collectionHoldTarget, setCollectionHoldTarget] = useState<{
    collection: Collection;
    rect: { top: number; left: number; width: number; height: number };
  } | null>(null);

  const [isPremiumOpen, setIsPremiumOpen] = useState(false);
  const [isGoProModalOpen, setIsGoProModalOpen] = useState(false);
  const [goProSubtitle, setGoProSubtitle] = useState('');
  const [newlyCreatedCollectionId, setNewlyCreatedCollectionId] = useState<string | null>(null);
  const [isOnboardingOpen, setIsOnboardingOpen] = useState(false);

  // Alert Dialog (e.g. "No URL" validation)
  const [alertConfig, setAlertConfig] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
  }>({
    isOpen: false,
    title: '',
    message: '',
  });

  // Toasts
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [isQuickSaving, setIsQuickSaving] = useState(false);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    triggerHaptic(settings.hapticFeedback, 45);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const backgroundSyncAbortRef = useRef<boolean>(false);

  const loadRemainingLinks = useCallback(async (initialCursor: string) => {
    backgroundSyncAbortRef.current = false;
    let cursor: string | null = initialCursor;

    while (cursor && !backgroundSyncAbortRef.current) {
      // Yield to browser execution to keep UI frame-rate pristine
      await new Promise((r) => setTimeout(r, 120));
      if (backgroundSyncAbortRef.current) break;

      try {
        const nextBatch = await api.getLinks({ cursor, limit: 100 });
        if (nextBatch.links && nextBatch.links.length > 0) {
          setLinks((prev) => {
            const existingIds = new Set(prev.map((l) => l.id));
            const newItems = nextBatch.links.filter((l) => !existingIds.has(l.id));
            if (newItems.length === 0) return prev;
            return [...prev, ...newItems];
          });
        }
        cursor = nextBatch.hasMore ? nextBatch.nextCursor : null;
      } catch (err) {
        console.warn('[Tucky] Background links sync paused:', err);
        break;
      }
    }
  }, []);

  // Fetch full links for active collection if it has more links than in memory
  useEffect(() => {
    if (!selectedCollection) return;
    const colId = selectedCollection.id;
    const loadedCount = links.filter((l) => l.collectionId === colId).length;
    const totalExpected = selectedCollection.linkCount;
    if (typeof totalExpected === 'number' && totalExpected > loadedCount) {
      api.getLinks({ collectionId: colId, limit: 100 })
        .then((res) => {
          if (res.links && res.links.length > 0) {
            setLinks((prev) => {
              const existingIds = new Set(prev.map((l) => l.id));
              const newItems = res.links.filter((l) => !existingIds.has(l.id));
              if (newItems.length === 0) return prev;
              return [...prev, ...newItems];
            });
          }
        })
        .catch(() => {});
    }
  }, [selectedCollection?.id]);

  const consumePendingShare = useCallback(async (): Promise<SharedSavePayload | null> => {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const isShared = urlParams.get('shared') === '1';
      if (isShared) {
        const sharedUrl = urlParams.get('url') || '';
        const sharedText = urlParams.get('text') || '';
        const sharedTitle = urlParams.get('title') || '';
        const hasMedia = urlParams.get('hasMedia') === '1';

        let imageDataUrl: string | undefined;
        if (hasMedia) {
          try {
            const mediaRes = await fetch('/_shared_media_pending');
            if (mediaRes.ok) {
              const blob = await mediaRes.blob();
              if (blob.size > 0) {
                const file = new File([blob], 'shared-image.jpg', { type: blob.type || 'image/jpeg' });
                const compressed = await compressImageFile(file);
                imageDataUrl = compressed.dataUrl;
              }
            }
          } catch (mediaErr) {
            console.warn('Could not read shared media cache:', mediaErr);
          }
        }

        ['shared', 'url', 'text', 'title', 'hasMedia'].forEach((k) => urlParams.delete(k));
        const newQuery = urlParams.toString();
        const newUrl = window.location.pathname + (newQuery ? `?${newQuery}` : '') + window.location.hash;
        window.history.replaceState({}, document.title, newUrl);

        if (sharedUrl || sharedText || sharedTitle || imageDataUrl) {
          const payload: SharedSavePayload = {
            url: sharedUrl,
            text: sharedText,
            title: sharedTitle,
            imageDataUrl,
            isImageItem: Boolean(imageDataUrl && !sharedUrl && !sharedText),
            sourceLabel: 'Compartilhado para o Tucky',
          };
          sessionStorage.setItem(PENDING_SHARE_STORAGE_KEY, JSON.stringify(payload));
          return payload;
        }
      }

      const cachedRaw = sessionStorage.getItem(PENDING_SHARE_STORAGE_KEY);
      if (cachedRaw) {
        return JSON.parse(cachedRaw) as SharedSavePayload;
      }
    } catch (err) {
      console.warn('Pending share parse error:', err);
    }
    return null;
  }, []);

  const openPendingShareIfPresent = useCallback(async () => {
    const payload = await consumePendingShare();
    if (!payload) return;
    try {
      sessionStorage.removeItem(PENDING_SHARE_STORAGE_KEY);
    } catch {}
    setEditingLink(null);
    setAddLinkDefaultUrl('');
    setPendingSharedPayload(payload);
    setActiveScreen('main');
    setIsAddLinkOpen(true);
  }, [consumePendingShare]);

  // Initial Load
  useEffect(() => {
    async function loadInitialData() {
      try {
        await consumePendingShare();

        const authData = localStorage.getItem('tucky_auth_user');
        if (!authData) {
          setViewMode('landing');
          setIsLoading(false);
          return;
        }
        
        const [state, fetchedNotifications] = await Promise.all([
          api.getState(),
          api.getNotifications().catch((err) => {
            console.error('Failed to load notifications:', err);
            return [];
          })
        ]);
        const dedupeById = <T extends { id?: string }>(items: T[] | undefined) => {
          const list = Array.isArray(items) ? items : [];
          const seen = new Set<string>();
          return list.filter((item) => {
            if (!item?.id || seen.has(item.id)) return false;
            seen.add(item.id);
            return true;
          });
        };
        setCollections(dedupeById(state?.collections));
        setLinks(dedupeById(state?.links));
        setTags(Array.isArray(state?.tags) ? Array.from(new Set(state.tags)) : []);
        setNotifications(dedupeById(fetchedNotifications));
        if (state.settings) {
          const normalizedTheme =
            (state.settings.theme as string) === 'cozy-dark' ? 'cozy-pink' : state.settings.theme;
          setSettings({ ...state.settings, theme: normalizedTheme });
          if (normalizedTheme) {
            try {
              localStorage.setItem('tucky_theme_cached', normalizedTheme);
            } catch {}
          }
          if (state.settings.locale && state.settings.locale !== locale) {
            setLocale(state.settings.locale);
          }
        }
        setViewMode('app');
        await openPendingShareIfPresent();

        // Check if returning from checkout
        const urlParams = new URLSearchParams(window.location.search);
        const billingStatus = urlParams.get('billing_status');
        if (billingStatus === 'success') {
          // Re-fetch entitlement to ensure instant pro access
          api.getBillingEntitlement()
            .then((ent) => {
              if (ent?.isPro) {
                setSettings((prev) => ({ ...prev, isPro: true }));
              }
            })
            .catch(() => {});

          showToast(
            country === 'BR'
              ? '🎉 Bem-vindo ao Tucky Pro! Sua assinatura foi ativada com sucesso.'
              : '🎉 Welcome to Tucky Pro! Your subscription has been activated successfully.',
            'success'
          );

          // Clean URL params cleanly without reloading
          urlParams.delete('billing_status');
          urlParams.delete('session_id');
          const newQuery = urlParams.toString();
          const newUrl = window.location.pathname + (newQuery ? `?${newQuery}` : '') + window.location.hash;
          window.history.replaceState({}, document.title, newUrl);
        } else if (billingStatus === 'cancel') {
          showToast(
            country === 'BR'
              ? 'O processo de checkout foi cancelado. Nenhuma cobrança foi efetuada.'
              : 'Checkout process was canceled. No charges were made.',
            'info'
          );
          urlParams.delete('billing_status');
          const newQuery = urlParams.toString();
          const newUrl = window.location.pathname + (newQuery ? `?${newQuery}` : '') + window.location.hash;
          window.history.replaceState({}, document.title, newUrl);
        }

        // Incremental load if user has more links than the initial batch
        if (state.pagination?.hasMore && state.pagination?.nextCursor) {
          loadRemainingLinks(state.pagination.nextCursor);
        }
      } catch (err) {
        if (err instanceof Error && err.message === 'Unauthorized') {
          localStorage.removeItem('tucky_auth_user');
        } else {
          console.error('Failed to load state:', err);
        }
        setViewMode('login');
      } finally {
        setIsLoading(false);
      }
    }

    // Check onboarding
    const hasSeen = localStorage.getItem('tucky_seen_onboarding_v2');
    if (!hasSeen) {
      setIsOnboardingOpen(true);
    }

    loadInitialData();

    return () => {
      backgroundSyncAbortRef.current = true;
    };
  }, []);

  const completeOnboarding = () => {
    localStorage.setItem('tucky_seen_onboarding_v2', 'true');
    setIsOnboardingOpen(false);
    showToast(country === 'BR' ? 'Bem-vindo ao Tucky! Salve seu primeiro link.' : 'Welcome to Tucky! Save your first link.');
  };

  // Open prefilled Quick Save Sheet from home bar (pasted URL or mixed text)
  const handleQuickSave = async (rawInput: string) => {
    const { extractedUrl, cleanText } = extractUrlFromSharedText(rawInput);
    setEditingLink(null);
    setAddLinkDefaultUrl('');
    setPendingSharedPayload({
      url: extractedUrl || rawInput,
      text: extractedUrl ? cleanText : '',
      title: '',
      sourceLabel: undefined,
    });
    setIsAddLinkOpen(true);
  };

  const handleRefreshMetadata = async (link: LinkItem): Promise<LinkItem | null> => {
    try {
      const meta = await api.fetchMetadata(link.url);
      const updated = await api.updateLink(link.id, {
        title: meta.title || link.title,
        description: meta.description || link.description,
        imageUrl: meta.imageUrl || link.imageUrl,
        favicon: meta.favicon || link.favicon,
        domain: meta.domain || link.domain,
        isVideo: meta.isVideo,
        videoUrl: meta.videoUrl || link.videoUrl,
        isSaving: false,
      });
      setLinks((prev) => prev.map((l) => (l.id === link.id ? updated : l)));
      showToast(country === 'BR' ? 'Pré-visualização atualizada!' : 'Preview refreshed!');
      return updated;
    } catch (err) {
      showToast(country === 'BR' ? 'Erro ao atualizar pré-visualização' : 'Failed to update preview', 'error');
      return null;
    }
  };

  // Collections CRUD
  const handleSaveCollection = async (data: {
    name: string;
    color: string;
    icon: string;
    paperSticker?: string | null;
    isPublic?: boolean;
    id?: string;
    parentId?: string;
  }) => {
    try {
      if (data.id) {
        const updated = await api.updateCollection(data.id, data);
        setCollections((prev) => prev.map((c) => (c.id === data.id ? updated : c)));
        if (selectedCollection?.id === data.id) {
          setSelectedCollection(updated);
        }
        triggerHaptic(settings.hapticFeedback, 50);
        showToast(country === 'BR' ? `Coleção "${updated.name}" atualizada` : `Updated "${updated.name}"`);
      } else {
        // Limits & Subcollection validation
        if (data.parentId) {
          // Check if parent is already a subcollection (prevent nesting)
          const parentCol = collections.find((c) => c.id === data.parentId);
          if (parentCol?.parentId) {
            showToast(
              country === 'BR'
                ? 'Não é permitido criar subcoleção dentro de outra subcoleção.'
                : 'Cannot create a subcollection inside another subcollection.',
              'error'
            );
            return;
          }

          const existingSubs = collections.filter((c) => c.parentId === data.parentId);
          const maxSubs = settings.isPro ? 24 : 3;
          if (existingSubs.length >= maxSubs) {
            if (!settings.isPro) {
              setGoProSubtitle(
                country === 'BR'
                  ? 'O plano Free permite até 3 subcoleções por coleção. Faça o upgrade para o Pro para criar até 24!'
                  : 'Free plan allows up to 3 sub-collections per collection. Upgrade to Pro to create up to 24!'
              );
              setIsGoProModalOpen(true);
            } else {
              showToast(
                country === 'BR'
                  ? 'Limite máximo de 24 subcoleções atingido nesta coleção.'
                  : 'Maximum limit of 24 sub-collections reached in this collection.',
                'error'
              );
            }
            return;
          }
        } else {
          // Root collection limit for Free plan (3 root collections)
          const rootCount = collections.filter((c) => !c.parentId).length;
          if (!settings.isPro && rootCount >= 3) {
            setGoProSubtitle(
              country === 'BR'
                ? 'Mais de 3 coleções é um recurso Pro.\nVeja o que você ganha com o Pro:'
                : "More than 3 collections is a Pro feature.\nHere's what you get with Pro:"
            );
            setIsGoProModalOpen(true);
            return;
          }
        }

        const created = await api.createCollection(data);
        setNewlyCreatedCollectionId(created.id);
        setTimeout(() => setNewlyCreatedCollectionId(null), 2500);
        setCollections((prev) => [created, ...prev.filter((c) => c.id !== created.id)]);
        triggerHaptic(settings.hapticFeedback, [50, 40, 60]);
        showToast(
          data.parentId
            ? country === 'BR'
              ? `Subcoleção "${created.name}" criada`
              : `Created sub-collection "${created.name}"`
            : country === 'BR'
            ? `Coleção "${created.name}" criada`
            : `Created collection "${created.name}"`
        );
      }
    } catch (err: any) {
      const msg = err?.message || '';
      showToast(msg || (country === 'BR' ? 'Erro ao salvar coleção' : 'Error saving collection'), 'error');
    }
  };

  const handleDeleteCollection = async (col: Collection, skipConfirm = false) => {
    if (skipConfirm || window.confirm(country === 'BR' ? `Excluir "${col.name}" e todos os links salvos nela?` : `Delete "${col.name}" and all its saved links?`)) {
      try {
        await api.deleteCollection(col.id);
        triggerHaptic(settings.hapticFeedback, [60, 50, 70]);

        // Cascade delete: find all subcollections of this collection
        const subIds = collections.filter((c) => c.parentId === col.id).map((c) => c.id);
        const removedCollectionIds = new Set([col.id, ...subIds]);

        setCollections((prev) => prev.filter((c) => !removedCollectionIds.has(c.id)));
        setLinks((prev) => prev.filter((l) => !removedCollectionIds.has(l.collectionId)));

        if (selectedCollection && removedCollectionIds.has(selectedCollection.id)) {
          setSelectedCollection(null);
          setActiveScreen('main');
        }
        showToast(country === 'BR' ? `"${col.name}" excluída` : `Deleted "${col.name}"`);
      } catch (err) {
        showToast(country === 'BR' ? 'Erro ao excluir coleção' : 'Error deleting collection', 'error');
      }
    }
  };

  const handleCollectionHold = (col: Collection, rect: DOMRect) => {
    setCollectionHoldTarget({
      collection: col,
      rect: {
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
      },
    });
  };

  const handleCollectionHoldEdit = (col: Collection) => {
    setEditingCollection(col);
    setIsAddCollectionOpen(true);
  };

  const handleCollectionHoldShare = (col: Collection) => {
    handleShareCollection(col);
  };

  const handleCollectionHoldDelete = async (col: Collection) => {
    await handleDeleteCollection(col, true);
  };

  // Links CRUD
  const handleApiError = (err: any, defaultMsgBR: string, defaultMsgEN: string) => {
    const errData = err?.response?.data || err;
    const msg = typeof errData === 'string' ? errData : (errData?.message || errData?.error || err?.message || '');
    if (msg.includes('SUBCOLLECTION_LIMIT_REACHED') || msg.includes('Subcoleção cheia')) {
      showToast(
        country === 'BR'
          ? 'Subcoleção cheia. Cada subcoleção pode ter no máximo 10 links.'
          : 'Subcollection full. Each subcollection can have a maximum of 10 links.',
        'error'
      );
      return;
    }
    showToast(country === 'BR' ? defaultMsgBR : defaultMsgEN, 'error');
  };

  const handleSaveLink = async (data: Partial<LinkItem>) => {
    try {
      if (data.id) {
        const updated = await api.updateLink(data.id, data);
        setLinks((prev) => prev.map((l) => (l.id === data.id ? { ...l, ...updated } : l)));
        showToast(country === 'BR' ? 'Item atualizado' : 'Item updated');
      } else {
        const linksTodayCount = links.filter((l) => {
          const d = new Date(l.createdAt);
          const now = new Date();
          return (
            d.getDate() === now.getDate() &&
            d.getMonth() === now.getMonth() &&
            d.getFullYear() === now.getFullYear()
          );
        }).length;

        if (!settings.isPro && linksTodayCount >= 4) {
          setGoProSubtitle(
            country === 'BR'
              ? 'Salvar mais de 4 links por dia é um recurso Pro.\nVeja o que você ganha com o Pro:'
              : "Saving more than 4 links a day is a Pro feature.\nHere's what you get with Pro:"
          );
          setIsGoProModalOpen(true);
          return;
        }

        const created = await api.createLink(data);
        setLinks((prev) => [created, ...prev.filter((l) => l.id !== created.id)]);
        if ((created.when === 'hoje' || created.when === 'fim_de_semana') && typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
          Notification.requestPermission().catch(() => {});
        }
        const targetCol = collections.find((c) => c.id === created.collectionId);
        showToast(
          targetCol
            ? t.savedToCollection(targetCol.name)
            : (country === 'BR' ? 'Salvo no Tucky!' : 'Saved to Tucky!')
        );
      }
    } catch (err) {
      handleApiError(err, 'Falha ao salvar item', 'Failed to save item');
    }
  };

  const handleUpdateLinkById = async (id: string, updates: Partial<LinkItem>) => {
    try {
      const updated = await api.updateLink(id, updates);
      setLinks((prev) => prev.map((l) => (l.id === id ? { ...l, ...updated } : l)));
    } catch (err) {
      handleApiError(err, 'Erro ao atualizar item', 'Failed to update item');
    }
  };

  const handleMarkLinkStatus = async (link: LinkItem, status: LinkStatus) => {
    const nextCompletedAt = status === 'pendente' ? null : new Date().toISOString();
    setLinks((prev) =>
      prev.map((l) =>
        l.id === link.id
          ? { ...l, status, isNew: false, completedAt: nextCompletedAt }
          : l
      )
    );
    showToast(
      status === 'fiz'
        ? (country === 'BR' ? 'Boa! Marcado como Fiz ✓' : 'Nice! Marked as Done ✓')
        : (country === 'BR' ? 'Voltou para os planos.' : 'Moved back to plans.')
    );
    try {
      const updated = await api.updateLink(link.id, { status, isNew: false });
      setLinks((prev) => prev.map((l) => (l.id === link.id ? { ...l, ...updated } : l)));
    } catch (err) {
      setLinks((prev) => prev.map((l) => (l.id === link.id ? link : l)));
      handleApiError(err, 'Erro ao atualizar status', 'Failed to update status');
    }
  };

  const handlePostponeLink = async (link: LinkItem, nextWhen: LinkWhen, scheduledDate?: string) => {
    const nextScheduledDate = nextWhen === 'data' ? (scheduledDate || null) : null;
    setLinks((prev) =>
      prev.map((l) =>
        l.id === link.id
          ? { ...l, when: nextWhen, scheduledDate: nextScheduledDate, isNew: false }
          : l
      )
    );
    showToast(
      nextWhen === 'fim_de_semana'
        ? (country === 'BR' ? 'Combinado! Ficou para o fim de semana.' : 'Rescheduled for the weekend.')
        : nextWhen === 'sem_pressa'
        ? (country === 'BR' ? 'Guardado sem pressa.' : 'Saved for whenever.')
        : (country === 'BR' ? 'Reagendado sem pressa!' : 'Rescheduled smoothly!')
    );
    try {
      const updated = await api.updateLink(link.id, {
        when: nextWhen,
        scheduledDate: nextScheduledDate,
        isNew: false,
      });
      setLinks((prev) => prev.map((l) => (l.id === link.id ? { ...l, ...updated } : l)));
    } catch (err) {
      setLinks((prev) => prev.map((l) => (l.id === link.id ? link : l)));
      handleApiError(err, 'Erro ao reagendar item', 'Failed to reschedule item');
    }
  };

  const handleDeleteLink = async (link: LinkItem) => {
    try {
      await api.deleteLink(link.id);
      setLinks((prev) => prev.filter((l) => l.id !== link.id));
      showToast(country === 'BR' ? 'Link excluído' : 'Link deleted');
    } catch (err) {
      showToast(country === 'BR' ? 'Falha ao excluir link' : 'Failed to delete link', 'error');
    }
  };

  const handleTogglePin = async (link: LinkItem) => {
    const nextPinned = !link.isPinned;
    // Optimistic instant update: update state immediately so there is zero delay or disappearing
    setLinks((prev) =>
      prev.map((l) => (l.id === link.id ? { ...l, isPinned: nextPinned } : l))
    );
    showToast(
      nextPinned
        ? (country === 'BR' ? 'Fixado no topo 📌' : 'Pinned to top 📌')
        : (country === 'BR' ? 'Desafixado' : 'Unpinned')
    );

    try {
      const updated = await api.updateLink(link.id, { isPinned: nextPinned });
      setLinks((prev) =>
        prev.map((l) => (l.id === link.id ? { ...l, ...updated, isPinned: nextPinned } : l))
      );
    } catch (err) {
      // Revert if request failed
      setLinks((prev) =>
        prev.map((l) => (l.id === link.id ? { ...l, isPinned: link.isPinned } : l))
      );
      showToast(country === 'BR' ? 'Erro ao fixar link' : 'Failed to toggle pin', 'error');
    }
  };

  const handleOpenMoveLink = (link: LinkItem) => {
    setLinkToMove(link);
    setIsMoveSheetOpen(true);
  };

  const handleConfirmMoveSingleLink = async (targetCollectionId: string) => {
    if (!linkToMove) return;
    try {
      const updated = await api.updateLink(linkToMove.id, { collectionId: targetCollectionId });
      setLinks((prev) =>
        prev.map((l) => (l.id === linkToMove.id ? { ...l, ...updated, collectionId: targetCollectionId } : l))
      );
      const target = collections.find((c) => c.id === targetCollectionId);
      showToast(
        country === 'BR'
          ? `Link movido para "${target?.name || 'Coleção'}"`
          : `Link moved to "${target?.name || 'Collection'}"`
      );
    } catch (err) {
      handleApiError(err, 'Erro ao mover link', 'Failed to move link');
    } finally {
      setIsMoveSheetOpen(false);
      setLinkToMove(null);
    }
  };

  const handleBulkDelete = async (ids: string[]) => {
    try {
      await api.bulkDeleteLinks(ids);
      setLinks((prev) => prev.filter((l) => !ids.includes(l.id)));
      showToast(country === 'BR' ? `${ids.length} links excluídos` : `Deleted ${ids.length} links`);
    } catch (err) {
      showToast(country === 'BR' ? 'Erro na exclusão em massa' : 'Bulk delete failed', 'error');
    }
  };

  const handleBulkMove = async (ids: string[], targetCollectionId: string) => {
    try {
      await api.bulkMoveLinks(ids, targetCollectionId);
      setLinks((prev) =>
        prev.map((l) => (ids.includes(l.id) ? { ...l, collectionId: targetCollectionId } : l))
      );
      const target = collections.find((c) => c.id === targetCollectionId);
      showToast(
        country === 'BR'
          ? `${ids.length} links movidos para "${target?.name || 'Coleção'}"`
          : `Moved ${ids.length} links to "${target?.name || 'Collection'}"`
      );
    } catch (err) {
      handleApiError(err, 'Erro ao mover links', 'Bulk move failed');
    }
  };

  const handleOpenUrl = (url: string) => {
    if (!url || isImageOnlyUrl(url)) return;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleShareLink = async (link: LinkItem) => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: link.title,
          text: link.description,
          url: link.url,
        });
        showToast(country === 'BR' ? 'Link compartilhado!' : 'Shared link!');
        return;
      } catch (err) {}
    }
    try {
      await navigator.clipboard.writeText(link.url);
      showToast(country === 'BR' ? 'Link copiado para a área de transferência!' : 'Link copied to clipboard!');
    } catch (err) {
      showToast(link.url);
    }
  };

  const handleShareCollection = async (col: Collection) => {
    const colLinks = links.filter((l) => l.collectionId === col.id);
    const summary = `${col.name} (${colLinks.length} ${country === 'BR' ? 'links salvos no Tucky' : 'links saved in Tucky'})`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: col.name,
          text: summary,
          url: window.location.href,
        });
        showToast(country === 'BR' ? 'Coleção compartilhada!' : 'Collection shared!');
        return;
      } catch {}
    }
    try {
      await navigator.clipboard.writeText(
        `${col.name}:\n` + colLinks.map((l) => `• ${l.title}: ${l.url}`).join('\n')
      );
      showToast(country === 'BR' ? 'Lista da coleção copiada!' : 'Collection list copied to clipboard!');
    } catch {}
  };

  const handleExportBackup = async () => {
    let notes: any[] = [];
    try {
      notes = await api.getNotes();
    } catch {}
    const fullState = {
      collections,
      links,
      tags,
      settings,
      notes,
      exportedAt: new Date().toISOString(),
    };
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(fullState, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute(
      'download',
      `tucky-backup-${new Date().toISOString().slice(0, 10)}.json`
    );
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    showToast(country === 'BR' ? 'Backup baixado com sucesso!' : 'Backup downloaded!');
  };

  const handleImportBackup = async (importedData: any) => {
    try {
      const newState = await api.importData(importedData);
      setCollections(newState.collections || []);
      setLinks(newState.links || []);
      setTags(newState.tags || []);
      if (newState.settings) setSettings(newState.settings);
      showToast(t.backupRestored);
    } catch (err) {
      showToast(country === 'BR' ? 'Erro ao restaurar backup' : 'Failed to import backup', 'error');
    }
  };

  const handleClearAllData = async () => {
    try {
      await api.resetAll();
      setCollections([]);
      setLinks([]);
      setTags([]);
      setSelectedCollection(null);
      setActiveScreen('main');
      showToast(country === 'BR' ? 'Todos os dados foram excluídos' : 'All data cleared');
    } catch (err) {
      showToast(country === 'BR' ? 'Erro ao resetar dados' : 'Error resetting data', 'error');
    }
  };

  const handleTogglePro = async (pro: boolean) => {
    try {
      const updated = await api.updateSettings({ isPro: pro });
      setSettings(updated);
      showToast(
        pro
          ? (country === 'BR' ? 'Bem-vindo ao Tucky Pro! 👑' : 'Welcome to Tucky Pro! 👑')
          : (country === 'BR' ? 'Plano Gratuito ativo' : 'Switched to Free Plan')
      );
    } catch (err) {
      setSettings((prev) => ({ ...prev, isPro: pro }));
    }
  };

  const bgClass =
    settings.theme === 'cozy'
      ? 'bg-[#FADCE8] text-neutral-900'
      : settings.theme === 'cozy-pink'
      ? 'bg-[#FADCE8] text-[#4A1D2F]'
      : 'bg-neutral-50 text-neutral-900';
  const isBR = country === 'BR';

  // Only root collections are displayed on the main home screen (Item 4)
  const rootCollections = useMemo(
    () => collections.filter((c) => !c.parentId),
    [collections]
  );

  const unreadFeedbackReplies = useMemo(() => {
    const list = Array.isArray(notifications) ? notifications : [];
    return list.filter((n) => n && n.type === 'feedback_reply' && !n.readAt);
  }, [notifications]);

  const [activeAnnouncementId, setActiveAnnouncementId] = useState<string | null>(null);

  const unreadAnnouncements = useMemo(() => {
    const list = Array.isArray(notifications) ? notifications : [];
    return list.filter((n) => n && (n.type === 'announcement' || n.announcementId) && !n.readAt);
  }, [notifications]);

  const activeHomeDetailLink = useMemo(() => {
    if (!homeDetailLink) return null;
    return links.find((l) => l.id === homeDetailLink.id) || homeDetailLink;
  }, [homeDetailLink, links]);

  const waitingLinks = useMemo(
    () => links.filter((l) => !l.deletedAt && l.isNew),
    [links]
  );

  const openHomeDeckForVideo = useCallback(
    (targetLink: LinkItem) => {
      const videoPlaylist = links.filter((l) => !l.deletedAt && isVideoLink(l));
      const playlist = videoPlaylist.some((l) => l.id === targetLink.id)
        ? videoPlaylist
        : [targetLink, ...videoPlaylist];
      const idx = Math.max(0, playlist.findIndex((l) => l.id === targetLink.id));
      setHomeDeckLinks(playlist);
      setHomeDeckInitialIndex(idx);
      setIsHomeDeckOpen(true);
    },
    [links]
  );

  const handleOpenStyledLinkFromFeed = useCallback(
    (styled: StyledLinkAttachment) => {
      const nowIso = new Date().toISOString();
      let domain = styled.domain || 'link';
      try {
        domain = new URL(styled.url).hostname.replace(/^www\./, '');
      } catch {}
      const tempLink: LinkItem = {
        id: `feed-link-${Date.now()}`,
        url: styled.url,
        title: styled.title || styled.caption || domain,
        description: styled.caption || '',
        imageUrl: styled.imageUrl,
        favicon: styled.favicon,
        domain,
        collectionId: rootCollections[0]?.id || '',
        tags: [],
        isPinned: false,
        isNew: false,
        isVideo: Boolean(styled.isVideo || styled.videoUrl),
        videoUrl: styled.videoUrl,
        notes: '',
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      if (isVideoLink(tempLink)) {
        openHomeDeckForVideo(tempLink);
      } else {
        setHomeDetailLink(tempLink);
      }
    },
    [rootCollections, openHomeDeckForVideo]
  );

  const handleSaveFeedCollectionToMine = useCallback(
    async (col: NonNullable<FeedPost['linkedCollection']>) => {
      await handleSaveCollection({
        name: col.name,
        color: col.color,
        icon: col.icon,
        paperSticker: col.paperSticker || null,
      });
    },
    [handleSaveCollection]
  );

  const handleSaveFeedLinkToMine = useCallback(
    async (styled: StyledLinkAttachment) => {
      const targetColId = rootCollections[0]?.id;
      if (!targetColId) return;
      let domain = styled.domain || 'link';
      try {
        domain = new URL(styled.url).hostname.replace(/^www\./, '');
      } catch {}
      await handleSaveLink({
        url: styled.url,
        title: styled.title || styled.caption || domain,
        description: styled.caption || '',
        imageUrl: styled.imageUrl,
        favicon: styled.favicon,
        domain,
        collectionId: targetColId,
        isVideo: Boolean(styled.isVideo || styled.videoUrl),
        videoUrl: styled.videoUrl,
        intention: 'guardar',
        when: 'sem_pressa',
      });
    },
    [rootCollections, handleSaveLink]
  );

  const handleNotificationNavigation = useCallback(
    (action?: string | null, id?: string | null, friendId?: string | null) => {
      if (!action) return;
      if (action === 'waiting') {
        setActiveScreen('main');
        setIsWaitingDeckOpen(true);
      } else if (action === 'announcement' && id) {
        setActiveScreen('main');
        setActiveAnnouncementId(id);
      } else if (action === 'feedback') {
        setActiveScreen('feedback-history');
      } else if (action === 'plans') {
        setActiveScreen('main');
      } else if (action === 'feed_notifications') {
        setActiveScreen('feed');
        setPendingOpenNotifications(true);
      } else if (action === 'feed_post') {
        setActiveScreen('feed');
        if (id) setPendingFeedPostId(id);
      } else if (action === 'feed_chat') {
        setActiveScreen('feed');
        if (friendId || id) {
          setPendingChatFriendId(friendId || id || null);
        }
      }
    },
    []
  );

  // Listen for notification clicks (URL query on cold launch & SW postMessage when open)
  useEffect(() => {
    if (viewMode !== 'app') return;
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const notifAction = urlParams.get('notifAction');
      const notifId = urlParams.get('notifId');
      const notifFriendId = urlParams.get('notifFriendId');
      if (notifAction) {
        handleNotificationNavigation(notifAction, notifId, notifFriendId);
        urlParams.delete('notifAction');
        urlParams.delete('notifId');
        urlParams.delete('notifFriendId');
        const nextQuery = urlParams.toString();
        const nextUrl = window.location.pathname + (nextQuery ? `?${nextQuery}` : '') + window.location.hash;
        window.history.replaceState({}, document.title, nextUrl);
      }
    } catch {}

    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      const onSwMessage = (event: MessageEvent) => {
        if (event.data && event.data.type === 'TUCKY_NOTIFICATION_ACTION') {
          handleNotificationNavigation(event.data.action, event.data.id, event.data.friendId);
        }
      };
      navigator.serviceWorker.addEventListener('message', onSwMessage);
      return () => navigator.serviceWorker.removeEventListener('message', onSwMessage);
    }
  }, [viewMode, handleNotificationNavigation]);

  const dispatchOsNotification = useCallback(
    async ({
      title,
      body,
      tag,
      action,
      id,
      friendId,
    }: {
      title: string;
      body: string;
      tag: string;
      action:
        | 'waiting'
        | 'plans'
        | 'announcement'
        | 'feedback'
        | 'feed_notifications'
        | 'feed_post'
        | 'feed_chat';
      id?: string;
      friendId?: string;
    }) => {
      if (typeof window === 'undefined' || !('Notification' in window)) return false;
      if (Notification.permission !== 'granted') return false;

      try {
        if ('serviceWorker' in navigator) {
          const registration = await navigator.serviceWorker.getRegistration();
          if (registration && 'showNotification' in registration) {
            await registration.showNotification(title, {
              body,
              icon: '/assets/aistudio/file_00000000a944820eaca1b2a1fb40b6bb_77434b5b.png',
              badge: '/pwa-192x192.png',
              tag,
              data: { action, id, friendId },
            });
            return true;
          }
        }
      } catch {}

      try {
        const notif = new Notification(title, {
          body,
          icon: '/assets/aistudio/file_00000000a944820eaca1b2a1fb40b6bb_77434b5b.png',
          tag,
        });
        notif.onclick = () => {
          try {
            window.focus();
          } catch {}
          handleNotificationNavigation(action, id, friendId);
          notif.close();
        };
        return true;
      } catch {
        return false;
      }
    },
    [handleNotificationNavigation]
  );

  useEffect(() => {
    activeScreenRef.current = activeScreen;
  }, [activeScreen]);

  useEffect(() => {
    headerUserIdRef.current = headerProfile?.id;
  }, [headerProfile?.id]);

  // Real-time WebSocket stream for notifications, friend acceptances, and private chat messages
  useEffect(() => {
    if (viewMode !== 'app') return;
    let token = '';
    try {
      const raw = localStorage.getItem('tucky_auth_user');
      if (raw) {
        const parsed = JSON.parse(raw);
        token = parsed.token || parsed.user?.token || '';
      }
    } catch {}
    if (!token) return;

    let disposed = false;
    let ws: WebSocket | null = null;
    let reconnectTimer: number | null = null;
    let attempt = 0;

    const connect = () => {
      if (disposed) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${protocol}//${window.location.host}/ws?token=${encodeURIComponent(token)}`;
      try {
        ws = new WebSocket(url);
      } catch {
        return;
      }

      ws.onopen = () => {
        attempt = 0;
      };

      ws.onmessage = (event) => {
        try {
          const eventObj = JSON.parse(event.data);
          if (!eventObj || !eventObj.type) return;
          const data = eventObj.payload || {};

          if (eventObj.type === 'notification:new' && data.id) {
            const notif = data;
            setFeedUnreadNotifCount((prev) => prev + 1);
            setWsNotificationTick((t) => t + 1);
            if (notif.type === 'friend_request' || notif.type === 'friend_accepted') {
              setWsFriendshipTick((t) => t + 1);
              api
                .getMyFeedActivity()
                .then((act) => {
                  setPendingFriendRequestsCount(act?.incomingRequests?.length || 0);
                })
                .catch(() => {});
            }

            const actorName = notif.actor?.name || 'Tucky';
            let bodyText = notif.message || '';
            if (notif.type === 'friend_accepted') {
              bodyText = isBR
                ? `${actorName} aceitou seu pedido de amizade`
                : `${actorName} accepted your friend request`;
            } else if (notif.type === 'friend_request') {
              bodyText = isBR
                ? `${actorName} enviou um pedido de amizade`
                : `${actorName} sent you a friend request`;
            }

            dispatchOsNotification({
              title: isBR ? 'Tucky · Feed Global' : 'Tucky · Global Feed',
              body: bodyText,
              tag: `tucky-feed-notif-${notif.id}`,
              action:
                (notif.category === 'comment' || notif.category === 'like') && notif.postId
                  ? 'feed_post'
                  : 'feed_notifications',
              id: notif.postId || notif.id,
            });
          } else if (eventObj.type === 'chat:message' && data.message) {
            const msg: PrivateChatMessage = data.message;
            setWsIncomingChatMessage({
              message: msg,
              streakDays: data.streakDays,
            });
            const isIncoming = msg.senderId !== headerUserIdRef.current;
            const isViewingThisChat =
              activeScreenRef.current === 'feed' &&
              activeFeedChatFriendRef.current === msg.senderId;

            if (isIncoming && !isViewingThisChat) {
              setUnreadChatCount((prev) => prev + 1);
              const senderName = data.sender?.name || 'Tucky';
              dispatchOsNotification({
                title: `${senderName} · Tucky`,
                body:
                  msg.content ||
                  (isBR ? 'Enviou um anexo no chat privado' : 'Sent an attachment in chat'),
                tag: `tucky-chat-${msg.senderId}`,
                action: 'feed_chat',
                friendId: msg.senderId,
              });
            }
          } else if (eventObj.type === 'chat:read') {
            api
              .getPrivateConversations()
              .then((res) => {
                const total = (res?.conversations || []).reduce(
                  (acc, c) => acc + (c.unreadCount || 0),
                  0
                );
                setUnreadChatCount(total);
              })
              .catch(() => {});
          } else if (eventObj.type === 'chat:wallpaper' && data.conversationId) {
            setWsIncomingWallpaper({
              conversationId: data.conversationId,
              wallpaperId: data.wallpaperId,
            });
          } else if (eventObj.type === 'friendship:updated') {
            setWsFriendshipTick((t) => t + 1);
            api
              .getMyFeedActivity()
              .then((act) => {
                setPendingFriendRequestsCount(act?.incomingRequests?.length || 0);
              })
              .catch(() => {});
          }
        } catch {}
      };

      ws.onclose = () => {
        if (disposed) return;
        const delay = Math.min(30000, 1500 * Math.pow(2, Math.min(attempt, 4)));
        attempt += 1;
        reconnectTimer = window.setTimeout(connect, delay);
      };
    };

    connect();

    return () => {
      disposed = true;
      if (reconnectTimer !== null) {
        window.clearTimeout(reconnectTimer);
      }
      if (ws && ws.readyState <= WebSocket.OPEN) {
        ws.close();
      }
    };
  }, [viewMode, isBR, dispatchOsNotification]);

  // Request OS notification permission cleanly once when user has pending alerts/reminders
  useEffect(() => {
    if (viewMode !== 'app' || isLoading) return;
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission !== 'default') return;

    const hasPendingAlerts =
      settings.reminders ||
      waitingLinks.length > 0 ||
      unreadAnnouncements.length > 0 ||
      unreadFeedbackReplies.length > 0 ||
      feedUnreadNotifCount > 0 ||
      unreadChatCount > 0 ||
      pendingFriendRequestsCount > 0;
    if (!hasPendingAlerts) return;

    try {
      if (sessionStorage.getItem('tucky_notif_perm_asked') === '1') return;
      sessionStorage.setItem('tucky_notif_perm_asked', '1');
    } catch {}

    Notification.requestPermission().catch(() => {});
  }, [
    viewMode,
    isLoading,
    settings.reminders,
    waitingLinks.length,
    unreadAnnouncements.length,
    unreadFeedbackReplies.length,
    feedUnreadNotifCount,
    unreadChatCount,
    pendingFriendRequestsCount,
  ]);

  // Send real mobile/OS notifications instead of cluttering the Home screen with banners
  useEffect(() => {
    if (viewMode !== 'app' || isLoading) return;
    if (typeof window === 'undefined' || !('Notification' in window) || Notification.permission !== 'granted') return;

    const todayKey = new Date().toISOString().slice(0, 10);

    // 1. Waiting links review (quiet: max once every 3 days)
    if (waitingLinks.length > 0) {
      const THREE_DAYS_MS = 3 * 24 * 60 * 60 * 1000;
      const nowMs = Date.now();
      let prevWaitTs = 0;
      try {
        prevWaitTs = Number(localStorage.getItem('tucky_os_notif_waiting_ts') || '0') || 0;
      } catch {}
      if (nowMs - prevWaitTs >= THREE_DAYS_MS) {
        dispatchOsNotification({
          title: isBR ? 'Tucky · Links aguardando' : 'Tucky · Waiting links',
          body: isBR
            ? `Você tem ${waitingLinks.length} ${waitingLinks.length === 1 ? 'novo link aguardando' : 'novos links aguardando'} revisão.`
            : `You have ${waitingLinks.length} new ${waitingLinks.length === 1 ? 'link' : 'links'} waiting for review.`,
          tag: 'tucky-waiting-3d',
          action: 'waiting',
        }).then((sent) => {
          if (sent) {
            try {
              localStorage.setItem('tucky_os_notif_waiting_ts', String(Date.now()));
            } catch {}
          }
        });
      }
    }

    // 2. Today / Weekend plans gentle invitation (when reminders enabled)
    if (settings.reminders) {
      let prevPlanDate = '';
      try {
        prevPlanDate = localStorage.getItem('tucky_plan_notif_date') || '';
      } catch {}
      if (prevPlanDate !== todayKey) {
        const hojeCount = links.filter((l) => !l.deletedAt && getPlanGroupForLink(l) === 'hoje').length;
        const weekendCount = links.filter((l) => !l.deletedAt && getPlanGroupForLink(l) === 'fim_de_semana').length;
        if (hojeCount > 0 || weekendCount > 0) {
          const body =
            hojeCount > 0
              ? `Você separou ${hojeCount} ${hojeCount === 1 ? 'ideia leve para hoje' : 'ideias leves para hoje'}. Quer dar uma olhada?`
              : `Tem ${weekendCount} ${weekendCount === 1 ? 'plano esperando' : 'planos esperando'} pelo seu fim de semana quando quiser.`;
          dispatchOsNotification({
            title: 'Tucky · Seus planos',
            body,
            tag: `tucky-plans-${todayKey}`,
            action: 'plans',
          }).then((sent) => {
            if (sent) {
              try {
                localStorage.setItem('tucky_plan_notif_date', todayKey);
              } catch {}
            }
          });
        }
      }
    }

    // 3. Official Announcements
    if (unreadAnnouncements.length > 0) {
      const notif = unreadAnnouncements[0];
      const annId = notif.announcementId || notif.referenceId || notif.id;
      let sentIds: string[] = [];
      try {
        sentIds = JSON.parse(localStorage.getItem('tucky_os_notif_anns') || '[]');
      } catch {}
      if (annId && !sentIds.includes(annId)) {
        dispatchOsNotification({
          title: isBR ? 'Tucky · Comunicado Oficial' : 'Tucky · Official Announcement',
          body: notif.title || (isBR ? 'Toque para ler as novidades do Tucky.' : 'Tap to read the latest update.'),
          tag: `tucky-ann-${annId}`,
          action: 'announcement',
          id: annId,
        }).then((sent) => {
          if (sent) {
            try {
              localStorage.setItem('tucky_os_notif_anns', JSON.stringify([...sentIds.slice(-15), annId]));
            } catch {}
          }
        });
      }
    }

    // 4. Feedback Replies
    if (unreadFeedbackReplies.length > 0) {
      const fbNotif = unreadFeedbackReplies[0];
      const fbId = fbNotif.id || fbNotif.referenceId || 'latest';
      let sentFbIds: string[] = [];
      try {
        sentFbIds = JSON.parse(localStorage.getItem('tucky_os_notif_fbs') || '[]');
      } catch {}
      if (!sentFbIds.includes(fbId)) {
        dispatchOsNotification({
          title: isBR ? 'Tucky respondeu seu feedback' : 'Tucky replied to your feedback',
          body: fbNotif.message || (isBR ? 'Toque para ver a resposta da equipe.' : 'Tap to view the reply.'),
          tag: `tucky-fb-${fbId}`,
          action: 'feedback',
          id: fbId,
        }).then((sent) => {
          if (sent) {
            try {
              localStorage.setItem('tucky_os_notif_fbs', JSON.stringify([...sentFbIds.slice(-15), fbId]));
            } catch {}
          }
        });
      }
    }
  }, [
    viewMode,
    isLoading,
    isBR,
    settings.reminders,
    links,
    waitingLinks.length,
    unreadAnnouncements,
    unreadFeedbackReplies,
    dispatchOsNotification,
  ]);

  // 5. Sync unread Global Feed notifications & private chat messages to OS/off-app notifications
  // (ensures alerts arriving while app was closed/backgrounded also fire via the exact same OS pipeline)
  useEffect(() => {
    if (viewMode !== 'app' || isLoading) return;

    let cancelled = false;
    const syncFeedAndChatOsNotifications = async () => {
      try {
        const [notifRes, convRes] = await Promise.all([
          api.getFeedNotifications().catch(() => null),
          api.getPrivateConversations().catch(() => null),
        ]);
        if (cancelled) return;

        if (notifRes) {
          setFeedUnreadNotifCount(Number(notifRes.unreadCount || 0));
        }
        if (convRes) {
          const totalUnread = (convRes.conversations || []).reduce(
            (acc, c) => acc + (c.unreadCount || 0),
            0
          );
          setUnreadChatCount(totalUnread);
        }

        if (typeof window === 'undefined' || !('Notification' in window) || Notification.permission !== 'granted') {
          return;
        }

        if (notifRes?.notifications?.length) {
          let sentFeedIds: string[] = [];
          try {
            sentFeedIds = JSON.parse(localStorage.getItem('tucky_os_notif_feed') || '[]');
          } catch {}
          const sentSet = new Set(sentFeedIds);
          const unreadList = notifRes.notifications.filter((n) => !n.readAt && !sentSet.has(n.id));
          for (const n of unreadList.slice(0, 3)) {
            const actorName = n.actor?.name || 'Tucky';
            let bodyText = n.message || '';
            if (n.type === 'friend_accepted') {
              bodyText = isBR
                ? `${actorName} aceitou seu pedido de amizade`
                : `${actorName} accepted your friend request`;
            } else if (n.type === 'friend_request') {
              bodyText = isBR
                ? `${actorName} enviou um pedido de amizade`
                : `${actorName} sent you a friend request`;
            }
            const ok = await dispatchOsNotification({
              title: isBR ? 'Tucky · Feed Global' : 'Tucky · Global Feed',
              body: bodyText,
              tag: `tucky-feed-notif-${n.id}`,
              action:
                (n.category === 'comment' || n.category === 'like') && n.postId
                  ? 'feed_post'
                  : 'feed_notifications',
              id: n.postId || n.id,
            });
            if (ok) sentSet.add(n.id);
          }
          try {
            localStorage.setItem('tucky_os_notif_feed', JSON.stringify(Array.from(sentSet).slice(-50)));
          } catch {}
        }

        if (convRes?.conversations?.length) {
          let sentChatMap: Record<string, string> = {};
          try {
            sentChatMap = JSON.parse(localStorage.getItem('tucky_os_notif_chat') || '{}');
          } catch {}
          for (const conv of convRes.conversations) {
            if (!conv.unreadCount || conv.unreadCount <= 0) continue;
            const fid = conv.friend.id;
            const stamp = conv.lastMessageAt || String(conv.unreadCount);
            if (sentChatMap[fid] === stamp) continue;
            const isViewingThis =
              activeScreenRef.current === 'feed' && activeFeedChatFriendRef.current === fid;
            if (isViewingThis) continue;
            const ok = await dispatchOsNotification({
              title: `${conv.friend.name || 'Amigo'} · Tucky`,
              body:
                conv.lastMessagePreview ||
                (isBR ? 'Você recebeu uma nova mensagem privada' : 'You received a new private message'),
              tag: `tucky-chat-${fid}`,
              action: 'feed_chat',
              friendId: fid,
            });
            if (ok) sentChatMap[fid] = stamp;
          }
          try {
            localStorage.setItem('tucky_os_notif_chat', JSON.stringify(sentChatMap));
          } catch {}
        }
      } catch {}
    };

    syncFeedAndChatOsNotifications();
    const interval = window.setInterval(syncFeedAndChatOsNotifications, 60000);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [viewMode, isLoading, isBR, dispatchOsNotification]);

  // 5. Sync unread Global Feed notifications & private chat messages to OS/off-app notifications
  // (ensures alerts arriving while app was closed/backgrounded also fire via the exact same OS pipeline)
  useEffect(() => {
    if (viewMode !== 'app' || isLoading) return;

    let cancelled = false;
    const syncFeedAndChatOsNotifications = async () => {
      try {
        const [notifRes, convRes] = await Promise.all([
          api.getFeedNotifications().catch(() => null),
          api.getPrivateConversations().catch(() => null),
        ]);
        if (cancelled) return;

        if (notifRes) {
          setFeedUnreadNotifCount(Number(notifRes.unreadCount || 0));
        }
        if (convRes) {
          const totalUnread = (convRes.conversations || []).reduce(
            (acc, c) => acc + (c.unreadCount || 0),
            0
          );
          setUnreadChatCount(totalUnread);
        }

        if (typeof window === 'undefined' || !('Notification' in window) || Notification.permission !== 'granted') {
          return;
        }

        if (notifRes?.notifications?.length) {
          let sentFeedIds: string[] = [];
          try {
            sentFeedIds = JSON.parse(localStorage.getItem('tucky_os_notif_feed') || '[]');
          } catch {}
          const sentSet = new Set(sentFeedIds);
          const unreadList = notifRes.notifications.filter((n) => !n.readAt && !sentSet.has(n.id));
          for (const n of unreadList.slice(0, 3)) {
            const actorName = n.actor?.name || 'Tucky';
            let bodyText = n.message || '';
            if (n.type === 'friend_accepted') {
              bodyText = isBR
                ? `${actorName} aceitou seu pedido de amizade`
                : `${actorName} accepted your friend request`;
            } else if (n.type === 'friend_request') {
              bodyText = isBR
                ? `${actorName} enviou um pedido de amizade`
                : `${actorName} sent you a friend request`;
            }
            const ok = await dispatchOsNotification({
              title: isBR ? 'Tucky · Feed Global' : 'Tucky · Global Feed',
              body: bodyText,
              tag: `tucky-feed-notif-${n.id}`,
              action:
                (n.category === 'comment' || n.category === 'like') && n.postId
                  ? 'feed_post'
                  : 'feed_notifications',
              id: n.postId || n.id,
            });
            if (ok) sentSet.add(n.id);
          }
          try {
            localStorage.setItem('tucky_os_notif_feed', JSON.stringify(Array.from(sentSet).slice(-50)));
          } catch {}
        }

        if (convRes?.conversations?.length) {
          let sentChatMap: Record<string, string> = {};
          try {
            sentChatMap = JSON.parse(localStorage.getItem('tucky_os_notif_chat') || '{}');
          } catch {}
          for (const conv of convRes.conversations) {
            if (!conv.unreadCount || conv.unreadCount <= 0) continue;
            const fid = conv.friend.id;
            const stamp = conv.lastMessageAt || String(conv.unreadCount);
            if (sentChatMap[fid] === stamp) continue;
            const isViewingThis =
              activeScreenRef.current === 'feed' && activeFeedChatFriendRef.current === fid;
            if (isViewingThis) continue;
            const ok = await dispatchOsNotification({
              title: `${conv.friend.name || 'Amigo'} · Tucky`,
              body:
                conv.lastMessagePreview ||
                (isBR ? 'Você recebeu uma nova mensagem privada' : 'You received a new private message'),
              tag: `tucky-chat-${fid}`,
              action: 'feed_chat',
              friendId: fid,
            });
            if (ok) sentChatMap[fid] = stamp;
          }
          try {
            localStorage.setItem('tucky_os_notif_chat', JSON.stringify(sentChatMap));
          } catch {}
        }
      } catch {}
    };

    syncFeedAndChatOsNotifications();
    const interval = window.setInterval(syncFeedAndChatOsNotifications, 60000);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [viewMode, isLoading, isBR, dispatchOsNotification]);

  // Dedicated Admin Panel View Mode (Lazy Loaded)
  if (viewMode === 'admin') {
    return (
        <AdminApp
          onExitAdmin={() => {
            window.history.pushState({}, '', '/');
            const authData = localStorage.getItem('tucky_auth_user');
            setViewMode(authData ? 'app' : 'landing');
          }}
          onLogout={async () => {
            await api.logout();
            window.history.pushState({}, '', '/');
            setViewMode('landing');
          }}
        />
    );
  }

  // Fast splash screen if app is already authenticated while loading state (Item 2)
  if (viewMode === 'app' && isLoading) {
    const splashBg =
      settings.theme === 'cozy-pink'
        ? 'bg-[#FADCE8]'
        : settings.theme === 'light'
        ? 'bg-neutral-50'
        : 'bg-[#FADCE8]';
    return (
      <div className={`min-h-screen w-full ${splashBg} flex flex-col items-center justify-center select-none`}>
        <div className="flex flex-col items-center animate-pulse">
          <TuckyMascot size={88} withShadow />
          <span className="mt-3 text-xs font-black text-neutral-800 tracking-wider uppercase">Tucky</span>
        </div>
      </div>
    );
  }

  // If in Landing mode, render the full Landing screen
  if (viewMode === 'landing') {
    return <LandingView onOpenLogin={() => setViewMode('login')} />;
  }

  if (viewMode === 'login') {
    return (
      <LoginView
        onBackToLanding={() => setViewMode('landing')}
        onSuccess={async (userData) => {
          if (userData.name) {
            updateUserId(userData.name);
          }
          // Immediately transition to app view so user is not stuck on the login screen
          setViewMode('app');
          showToast(isBR ? `Bem-vindo, ${userData.name}!` : `Welcome, ${userData.name}!`);

          try {
            const [state, fetchedNotifications] = await Promise.all([
              api.getState(),
              api.getNotifications().catch(() => [])
            ]);
            setCollections(state.collections || []);
            setLinks(state.links || []);
            setTags(state.tags || []);
            setNotifications(fetchedNotifications || []);
            if (state.settings) {
              const normalizedTheme =
                (state.settings.theme as string) === 'cozy-dark' ? 'cozy-pink' : state.settings.theme;
              setSettings({ ...state.settings, theme: normalizedTheme });
              if (normalizedTheme) {
                try {
                  localStorage.setItem('tucky_theme_cached', normalizedTheme);
                } catch {}
              }
            }
            if (state.pagination?.hasMore && state.pagination?.nextCursor) {
              loadRemainingLinks(state.pagination.nextCursor);
            }
            await openPendingShareIfPresent();
          } catch(e) {
            console.warn('[Tucky] Background state sync error:', e);
          }
        }}
        
      />
    );
  }

  return (
    <div className={`min-h-screen w-full ${bgClass} flex justify-center transition-colors`}>
      <div className={`w-full ${activeScreen === 'notes' ? 'max-w-3xl' : 'max-w-xl'} flex flex-col min-h-screen relative shadow-2xl bg-inherit border-x-2.5 border-black/10`}>
        {/* Onboarding Flow */}
        {isOnboardingOpen && <Onboarding onComplete={completeOnboarding} />}

        {/* SCREEN 1: Main Home Dashboard (Swipe left opens Profile tab; centered translucent bottom floating bar) */}
        {activeScreen === 'main' && (
          <motion.div
            key="main-screen"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="flex-1 flex flex-col"
            onTouchStart={(e) => {
              const target = e.target as HTMLElement | null;
              if (target && target.closest('input, textarea, select, [data-no-home-swipe="true"]')) {
                homeSwipeStartRef.current = null;
                return;
              }
              const touch = e.touches[0];
              homeSwipeStartRef.current = { x: touch.clientX, y: touch.clientY };
            }}
            onTouchEnd={(e) => {
              if (!homeSwipeStartRef.current) return;
              const touch = e.changedTouches[0];
              const dx = touch.clientX - homeSwipeStartRef.current.x;
              const dy = touch.clientY - homeSwipeStartRef.current.y;
              homeSwipeStartRef.current = null;
              if (dx < -78 && Math.abs(dx) > Math.abs(dy) * 1.45) {
                setActiveScreen('profile');
              }
            }}
          >
            {/* Header */}
            <MainHeader
              onOpenSettings={() => setActiveScreen('settings')}
              onOpenNotes={() => setActiveScreen('notes')}
              onOpenAddCollection={() => {
                setEditingCollection(null);
                setIsAddCollectionOpen(true);
              }}
              onOpenSearch={() => setActiveScreen('search')}
            />

            {/* Quick Save Bar with URL input, stop-motion photo pick & validation */}
            <QuickSaveBar
              onSave={handleQuickSave}
              onSelectImage={(imageDataUrl, fileName) => {
                setEditingLink(null);
                setAddLinkDefaultUrl('');
                setPendingSharedPayload({
                  imageDataUrl,
                  isImageItem: true,
                  title: fileName ? fileName.replace(/\.[^.]+$/, '') : '',
                  sourceLabel: isBR ? 'Print / Foto selecionada' : 'Screenshot / Photo',
                });
                setIsAddLinkOpen(true);
              }}
              onEmptySubmit={() =>
                setAlertConfig({
                  isOpen: true,
                  title: t.noUrlAlertTitle,
                  message: t.noUrlAlertMessage,
                })
              }
              isLoading={isQuickSaving}
            />

            {/* Seus planos (Hoje / Fim de semana / Sem pressa) */}
            <PlansSection
              links={links}
              collections={collections}
              onMarkStatus={handleMarkLinkStatus}
              onPostpone={handlePostponeLink}
              onOpenDetail={(link) =>
                isVideoLink(link) ? openHomeDeckForVideo(link) : setHomeDetailLink(link)
              }
            />

            {/* Collections Section */}
            <div className="flex-1 px-4 sm:px-5 pt-2 pb-28">
              <div className="flex items-center justify-between mb-3.5">
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-black tracking-tight text-neutral-900">
                    {t.myCollections}
                  </h2>
                  <span className="rounded-full border border-black/30 bg-neutral-100 px-2 py-0.5 text-[11px] font-bold text-neutral-600">
                    {rootCollections.length}
                  </span>
                </div>

                <button
                  onClick={() => {
                    if (!settings.isPro && rootCollections.length >= 3) {
                      setGoProSubtitle(
                        country === 'BR'
                          ? 'Mais de 3 coleções é um recurso Pro.\nVeja o que você ganha com o Pro:'
                          : "More than 3 collections is a Pro feature.\nHere's what you get with Pro:"
                      );
                      setIsGoProModalOpen(true);
                      return;
                    }
                    setEditingCollection(null);
                    setIsAddCollectionOpen(true);
                  }}
                  className="flex items-center gap-1 rounded-xl border border-black bg-white px-2.5 py-1 text-xs font-black text-neutral-900 shadow-[1.5px_1.5px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] hover:bg-neutral-50 cursor-pointer"
                >
                  <Plus size={14} strokeWidth={2.5} />
                  <span>{t.newCollection}</span>
                </button>
              </div>

              {/* Collections Grid - Strictly Root Collections */}
              {rootCollections.length > 0 ? (
                <div className="grid grid-cols-2 gap-3.5">
                  {rootCollections.map((col) => {
                    const colLinks = links.filter((l) => l.collectionId === col.id);
                    const hasNew = colLinks.some((l) => l.isNew);
                    const totalCount = typeof col.linkCount === 'number' ? Math.max(col.linkCount, colLinks.length) : colLinks.length;
                    return (
                      <CollectionCard
                        key={col.id}
                        collection={col}
                        linkCount={totalCount}
                        hasNewLinks={hasNew}
                        isNewlyCreated={newlyCreatedCollectionId === col.id}
                        onClick={() => {
                          setSelectedCollection(col);
                          setActiveScreen('collection');
                        }}
                        onHold={handleCollectionHold}
                      />
                    );
                  })}
                </div>
              ) : (
                /* Empty state matching screenshots */
                <div className="flex flex-col items-center justify-center text-center py-16 px-4">
                  <TuckyMascot size={76} withShadow />
                  <h3 className="mt-5 text-xl font-black text-neutral-900">
                    {t.noCollectionsYet}
                  </h3>
                  <p className="mt-1.5 text-xs font-semibold text-neutral-600 max-w-xs leading-relaxed">
                    {t.noCollectionsYetDesc}
                  </p>
                  <button
                    onClick={() => {
                      if (!settings.isPro && rootCollections.length >= 3) {
                        setGoProSubtitle(
                          country === 'BR'
                            ? 'Mais de 3 coleções é um recurso Pro.\nVeja o que você ganha com o Pro:'
                            : "More than 3 collections is a Pro feature.\nHere's what you get with Pro:"
                        );
                        setIsGoProModalOpen(true);
                        return;
                      }
                      setEditingCollection(null);
                      setIsAddCollectionOpen(true);
                    }}
                    className="mt-6 flex items-center gap-2 rounded-2xl border-2.5 border-black bg-[#F26398] px-6 py-3 text-sm font-black text-white shadow-[3px_3px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none"
                  >
                    <FolderPlus size={18} strokeWidth={2.5} />
                    <span>{t.createNow}</span>
                  </button>
                </div>
              )}

              {/* Pro Promotion banner if Free */}
              {!settings.isPro && (
                <div
                  onClick={() => setIsPremiumOpen(true)}
                  className="tucky-pro-promo-banner relative mt-6 cursor-pointer rounded-2xl border-2.5 border-black bg-gradient-to-r from-pink-100 to-pink-200 p-3.5 shadow-[3px_3px_0px_#000000] flex items-center justify-between hover:scale-[1.01] transition-transform"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-black bg-[#FFF8FB] p-0.5 shadow-[1.5px_1.5px_0px_#000000] shrink-0 overflow-hidden">
                      <img src="/assets/aistudio/file_00000000a944820eaca1b2a1fb40b6bb_77434b5b.png" alt="Tucky Logo" className="w-full h-full object-contain" />
                    </div>
                    <div>
                      <h4 className="flex items-center gap-1.5 text-xs font-black text-neutral-900">
                        {settings.theme === 'cozy-pink' && (
                          <CoquetteBowAccent size={14} className="text-[#E04382] shrink-0" />
                        )}
                        <span>{isBR ? 'Desbloquear Tucky Pro' : 'Unlock Tucky Pro'}</span>
                      </h4>
                      <p className="text-[10px] font-semibold text-neutral-600">
                        {isBR
                          ? `Coleções ilimitadas e backup por apenas R$ ${config.monthlyPrice}/mês`
                          : `Unlimited collections, tags & cloud backup for only $${config.monthlyPrice}/mo`}
                      </p>
                    </div>
                  </div>
                  <span className="rounded-xl border border-black bg-[#F26398] px-2.5 py-1 text-[10px] font-black text-white shadow-[1px_1px_0px_#000]">
                    {isBR ? 'Ver' : 'View'}
                  </span>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* Centered Horizontal Translucent Bottom Floating Bar (Home + Static Earth Feed + Profile) */}
        {(activeScreen === 'main' || (activeScreen === 'feed' && !isFeedSubViewOpen)) && (
          <nav
            data-no-home-swipe="true"
            aria-label={isBR ? 'Barra de navegação' : 'Navigation bar'}
            className="tucky-floating-dock fixed bottom-4 left-1/2 -translate-x-1/2 z-30 flex items-center justify-center gap-2 rounded-full border-2.5 border-[#4A1D2F] bg-[#FFF0F6]/85 backdrop-blur-md px-2.5 py-1.5 shadow-[0_10px_28px_rgba(74,29,47,0.16),3px_3px_0px_#5B243A]"
          >
            {/* Início */}
            <button
              type="button"
              onClick={() => setActiveScreen('main')}
              className={`flex h-11 w-11 items-center justify-center rounded-full border-2 transition-all active:scale-95 cursor-pointer ${
                activeScreen === 'main'
                  ? 'border-[#4A1D2F] bg-[#F26398] text-white shadow-[2px_2px_0px_#4A1D2F]'
                  : 'border-transparent text-[#7C475C] hover:bg-[#F26398]/10 hover:text-[#4A1D2F]'
              }`}
              aria-label={isBR ? 'Início' : 'Home'}
              title={isBR ? 'Início' : 'Home'}
            >
              <HomeDockIcon size={20} />
            </button>

            {/* Feed Global with Static High-Quality Earth Planet matching Profile size */}
            <button
              type="button"
              onClick={() => setActiveScreen('feed')}
              className={`relative flex h-11 w-11 items-center justify-center rounded-full border-2 transition-all active:scale-95 cursor-pointer overflow-visible ${
                activeScreen === 'feed'
                  ? 'border-[#4A1D2F] shadow-[2px_2px_0px_#4A1D2F] ring-2 ring-[#F26398]/60'
                  : 'border-[#4A1D2F]/75 shadow-[1.5px_1.5px_0px_#4A1D2F] opacity-90 hover:opacity-100 hover:border-[#4A1D2F]'
              }`}
              aria-label={isBR ? 'Feed global' : 'Global feed'}
              title={isBR ? 'Feed global' : 'Global feed'}
            >
              <div className="h-full w-full rounded-full overflow-hidden flex items-center justify-center">
                <StopMotionEarthIcon size={44} className="w-full h-full scale-[1.09]" />
              </div>
              {(pendingFriendRequestsCount > 0 || feedUnreadNotifCount > 0 || unreadChatCount > 0) && (
                <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border border-[#4A1D2F] bg-[#F26398]" />
              )}
            </button>

            {/* Perfil */}
            <button
              type="button"
              onClick={() => setActiveScreen('profile')}
              className="relative flex h-11 w-11 items-center justify-center rounded-full border-2 border-black bg-[#FFE1EE] shadow-[2px_2px_0px_#000000] active:scale-95 transition-transform cursor-pointer overflow-visible"
              aria-label={isBR ? 'Perfil' : 'Profile'}
              title={isBR ? 'Perfil' : 'Profile'}
            >
              <div className="h-full w-full rounded-full overflow-hidden flex items-center justify-center">
                {headerProfile?.avatarUrl ? (
                  <img
                    src={headerProfile.avatarUrl}
                    alt={headerProfile.name || 'Perfil'}
                    className="h-full w-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <span className="text-sm font-black text-[#4A1D2F]">
                    {(headerProfile?.name || 'T').charAt(0).toUpperCase()}
                  </span>
                )}
              </div>
              {Boolean(headerProfile?.isPrivate) && (
                <span className="absolute -bottom-1 -right-1 flex h-4.5 w-4.5 items-center justify-center rounded-full border border-black bg-white shadow-[1px_1px_0px_#000000]">
                  <StopMotionLockIcon size={10} />
                </span>
              )}
            </button>
          </nav>
        )}

        {/* SCREEN 1B: Tucky Global Feed */}
        {activeScreen === 'feed' && (
          <motion.div
            key="feed-screen"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="flex-1 flex flex-col"
          >
            <FeedModule
              isBR={isBR}
              currentUser={headerProfile}
              collections={collections}
              links={links}
              pendingFriendRequestsCount={pendingFriendRequestsCount}
              unreadNotificationsCount={feedUnreadNotifCount}
              unreadMessagesCount={unreadChatCount}
              onUnreadNotificationsChange={(count) => setFeedUnreadNotifCount(count)}
              onUnreadMessagesChange={() => {
                api
                  .getPrivateConversations()
                  .then((res) => {
                    const total = (res?.conversations || []).reduce(
                      (acc, c) => acc + (c.unreadCount || 0),
                      0
                    );
                    setUnreadChatCount(total);
                  })
                  .catch(() => {});
              }}
              initialPostId={pendingFeedPostId}
              onInitialPostConsumed={() => setPendingFeedPostId(null)}
              initialNotificationsOpen={pendingOpenNotifications}
              onInitialNotificationsConsumed={() => setPendingOpenNotifications(false)}
              initialChatFriendId={pendingChatFriendId}
              onInitialChatConsumed={() => setPendingChatFriendId(null)}
              onActiveChatChange={(fid) => {
                activeFeedChatFriendRef.current = fid;
              }}
              wsNotificationTick={wsNotificationTick}
              wsFriendshipTick={wsFriendshipTick}
              wsIncomingChatMessage={wsIncomingChatMessage}
              wsIncomingWallpaper={wsIncomingWallpaper}
              onSubViewChange={setIsFeedSubViewOpen}
              onOpenStyledLink={handleOpenStyledLinkFromFeed}
              onSaveCollectionToMine={handleSaveFeedCollectionToMine}
              onSavePostLinkToMine={handleSaveFeedLinkToMine}
              onShowToast={showToast}
            />
          </motion.div>
        )}

        {/* SCREEN 2: Collection Detail Explorer */}
        {activeScreen === 'collection' && selectedCollection && (
          <motion.div
            key={`col-${selectedCollection.id}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="flex-1 flex flex-col"
          >
            <CollectionDetailView
              collection={selectedCollection}
              links={links.filter((l) => l.collectionId === selectedCollection.id)}
              allCollections={collections}
              allLinks={links}
              isPro={settings.isPro}
              onBack={() => {
                if (selectedCollection.parentId) {
                  const parent = collections.find((c) => c.id === selectedCollection.parentId);
                  if (parent) {
                    setSelectedCollection(parent);
                    return;
                  }
                }
                setSelectedCollection(null);
                setActiveScreen('main');
              }}
              onHoldCollection={(col, rect) => setCollectionHoldTarget({ collection: col, rect })}
              onAddLink={() => {
                const linksTodayCount = links.filter((l) => {
                  const d = new Date(l.createdAt);
                  const now = new Date();
                  return (
                    d.getDate() === now.getDate() &&
                    d.getMonth() === now.getMonth() &&
                    d.getFullYear() === now.getFullYear()
                  );
                }).length;

                if (!settings.isPro && linksTodayCount >= 4) {
                  setGoProSubtitle(
                    country === 'BR'
                      ? 'Salvar mais de 4 links por dia é um recurso Pro.\nVeja o que você ganha com o Pro:'
                      : "Saving more than 4 links a day is a Pro feature.\nHere's what you get with Pro:"
                  );
                  setIsGoProModalOpen(true);
                  return;
                }
                setEditingLink(null);
                setAddLinkDefaultUrl('');
                setIsAddLinkOpen(true);
              }}
              onEditCollection={(col) => {
                setEditingCollection(col);
                setSubcollectionParent(null);
                setIsAddCollectionOpen(true);
              }}
              onDeleteCollection={handleDeleteCollection}
              onOpenActions={(link) => {
                setHoldLink(link);
                setIsHoldActionsOpen(true);
              }}
              onOpenUrl={handleOpenUrl}
              onBulkDelete={handleBulkDelete}
              onBulkMove={handleBulkMove}
              onShareCollection={handleShareCollection}
              onCreateSubcollection={(parentCol) => {
                setSubcollectionParent(parentCol);
                setEditingCollection(null);
                setIsAddCollectionOpen(true);
              }}
              onSelectCollection={(col) => {
                setSelectedCollection(col);
              }}
              onOpenPremium={() => setIsPremiumOpen(true)}
              onUpdateLink={handleUpdateLinkById}
              onRefreshMetadata={async (link) => {
                await handleRefreshMetadata(link);
              }}
              onDeleteLink={handleDeleteLink}
              onShareLink={handleShareLink}
              onMoveLink={handleOpenMoveLink}
            />
          </motion.div>
        )}

        {/* SCREEN 3: Search Library View */}
        {activeScreen === 'search' && (
          <motion.div
            key="search-screen"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="flex-1 flex flex-col"
          >
            <LibrarySearchView
              collections={collections}
              links={links}
              tags={tags}
              onClose={() => setActiveScreen('main')}
              onSelectCollection={(col) => {
                setSelectedCollection(col);
                setActiveScreen('collection');
              }}
              onOpenActions={(link) => {
                setHoldLink(link);
                setIsHoldActionsOpen(true);
              }}
              onOpenUrl={handleOpenUrl}
              onHoldCollection={handleCollectionHold}
              onUpdateLink={handleUpdateLinkById}
              onRefreshMetadata={async (link) => {
                await handleRefreshMetadata(link);
              }}
              onDeleteLink={handleDeleteLink}
              onShareLink={handleShareLink}
              onMoveLink={handleOpenMoveLink}
            />
          </motion.div>
        )}

        {/* SCREEN 4: Settings View */}
        {activeScreen === 'settings' && (
          <motion.div
            key="settings-screen"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="flex-1 flex flex-col"
          >
            <SettingsView
              settings={settings}
              collections={collections}
              links={links}
              onBack={() => setActiveScreen('main')}
              onOpenProfile={() => setActiveScreen('profile')}
              profileSummary={headerProfile}
              onUpdateSettings={async (newSet) => {
                setSettings((prev) => ({ ...prev, ...newSet }));
                if (newSet.theme) {
                  try {
                    localStorage.setItem('tucky_theme_cached', newSet.theme);
                  } catch {}
                }
                try {
                  const updated = await api.updateSettings(newSet);
                  setSettings((prev) => ({ ...prev, ...updated }));
                } catch (err) {
                  console.error('Failed to sync settings with server:', err);
                }
              }}
              onOpenPremium={() => setIsPremiumOpen(true)}
              onOpenHowTo={() => setIsOnboardingOpen(true)}
              onExportBackup={handleExportBackup}
              onImportBackup={handleImportBackup}
              onClearAllData={handleClearAllData}
              onShowToast={showToast}
              notifications={notifications}
              onOpenFeedbackHistory={() => setActiveScreen('feedback-history')}
              
              onOpenLogin={() => setViewMode('login')}
              onOpenAdmin={() => {
                window.history.pushState({}, '', '/admin');
                setViewMode('admin');
              }}
            />
          </motion.div>
        )}

        {/* SCREEN 4B: Dedicated Profile Tab (Swipe Left on Home or Tap Avatar) */}
        {activeScreen === 'profile' && (
          <motion.div
            key="profile-screen"
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="flex-1 flex flex-col"
          >
            <ProfileView
              settings={settings}
              collections={collections}
              links={links}
              initialProfile={headerProfile}
              onBack={() => setActiveScreen('main')}
              onOpenSettings={() => setActiveScreen('settings')}
              onOpenPremium={() => setIsPremiumOpen(true)}
              onOpenCollection={(col) => {
                setSelectedCollection(col);
                setActiveScreen('collection');
              }}
              onOpenLink={(link) => {
                if (isVideoLink(link)) {
                  openHomeDeckForVideo(link);
                } else {
                  setHomeDetailLink(link);
                }
              }}
              onOpenNote={(noteId) => {
                setPendingOpenNoteId(noteId);
                setActiveScreen('notes');
              }}
              onOpenNotesStudio={() => setActiveScreen('notes')}
              onOpenFeedPost={(postId) => {
                setPendingFeedPostId(postId);
                setActiveScreen('feed');
              }}
              onOpenPrivateChat={(friendId) => {
                setPendingChatFriendId(friendId);
                setActiveScreen('feed');
              }}
              onFriendsCountChange={(pendingCount) => setPendingFriendRequestsCount(pendingCount)}
              onProfileUpdated={(updated) => {
                setHeaderProfile(updated);
                try {
                  const raw = localStorage.getItem('tucky_auth_user');
                  if (raw) {
                    const parsed = JSON.parse(raw);
                    if (parsed.user) {
                      parsed.user = { ...parsed.user, ...updated };
                      localStorage.setItem('tucky_auth_user', JSON.stringify(parsed));
                    } else {
                      localStorage.setItem('tucky_auth_user', JSON.stringify({ ...parsed, ...updated }));
                    }
                  }
                } catch {}
              }}
              onShowToast={showToast}
            />
          </motion.div>
        )}

        {/* SCREEN 5: User Feedback History View */}
        {activeScreen === 'feedback-history' && (
          <motion.div
            key="feedback-history-screen"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="flex-1 flex flex-col"
          >
            <UserFeedbackHistory
              onBack={() => setActiveScreen('settings')}
              onShowToast={showToast}
              notifications={notifications}
              onRefreshNotifications={refreshNotifications}
            />
          </motion.div>
        )}

        {/* SCREEN 6: Tucky Notes */}
        {activeScreen === 'notes' && (
          <motion.div
            key="notes-screen"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="flex-1 flex flex-col"
          >
            <NotesModule
              userLinks={links}
              isBR={locale === 'pt-BR'}
              initialNoteId={pendingOpenNoteId}
              onInitialNoteConsumed={() => setPendingOpenNoteId(null)}
              onBackToHome={() => setActiveScreen('main')}
              onShowToast={showToast}
            />
          </motion.div>
        )}

        {/* MODAL: Add / Edit Collection */}
        <AddCollectionModal
          isOpen={isAddCollectionOpen}
          onClose={() => {
            setIsAddCollectionOpen(false);
            setEditingCollection(null);
            setSubcollectionParent(null);
          }}
          onSave={handleSaveCollection}
          initialData={editingCollection}
          parentCollection={subcollectionParent}
        />

        {/* MODAL: Add / Edit Link (Quick Save Sheet) */}
        <AddLinkModal
          isOpen={isAddLinkOpen}
          onClose={() => {
            setIsAddLinkOpen(false);
            setEditingLink(null);
            setAddLinkDefaultUrl('');
            setPendingSharedPayload(null);
          }}
          onSave={handleSaveLink}
          collections={collections}
          existingLinks={links}
          initialUrl={addLinkDefaultUrl}
          initialLink={editingLink}
          initialSharedPayload={pendingSharedPayload}
          defaultCollectionId={selectedCollection?.id}
          onOpenExistingLink={(existing) => {
            setIsAddLinkOpen(false);
            setPendingSharedPayload(null);
            setHomeDetailLink(existing);
          }}
        />

        {/* MODAL: Home Link Detail (from Plans, Duplicates, or Waiting Review) */}
        <LinkDetailModal
          link={activeHomeDetailLink}
          isOpen={activeHomeDetailLink !== null}
          collectionName={
            activeHomeDetailLink
              ? collections.find((c) => c.id === activeHomeDetailLink.collectionId)?.name || 'Sem pasta'
              : ''
          }
          onClose={() => setHomeDetailLink(null)}
          onDelete={async (l) => {
            await handleDeleteLink(l);
            setHomeDetailLink(null);
          }}
          onShare={handleShareLink}
          onMove={(l) => {
            setHomeDetailLink(null);
            handleOpenMoveLink(l);
          }}
          onRefreshMetadata={async (l) => {
            await handleRefreshMetadata(l);
          }}
          onUpdateLink={handleUpdateLinkById}
          onOpenExternal={handleOpenUrl}
          onPlayInDeck={(l) => {
            setHomeDetailLink(null);
            openHomeDeckForVideo(l);
          }}
          onOpenPro={() => setIsPremiumOpen(true)}
        />

        {/* MODAL: Waiting Links Deck Reader (Review with intention) */}
        <DeckReaderView
          isOpen={isWaitingDeckOpen && waitingLinks.length > 0}
          links={waitingLinks}
          collection={
            collections.find((c) => c.id === waitingLinks[0]?.collectionId) ||
            rootCollections[0] || {
              id: 'waiting',
              name: isBR ? 'Links aguardando' : 'Waiting links',
              color: '#85E3A0',
              icon: 'Bell',
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            }
          }
          onClose={() => setIsWaitingDeckOpen(false)}
          onOpenUrl={handleOpenUrl}
          onOpenDetail={(l) => setHomeDetailLink(l)}
          onUpdateLink={handleUpdateLinkById}
        />

        {/* MODAL: Home Fullscreen Video Deck Reader */}
        <DeckReaderView
          isOpen={isHomeDeckOpen && homeDeckLinks.length > 0}
          links={homeDeckLinks}
          initialIndex={homeDeckInitialIndex}
          collection={
            collections.find((c) => c.id === homeDeckLinks[homeDeckInitialIndex]?.collectionId) ||
            rootCollections[0] || {
              id: 'videos',
              name: isBR ? 'Vídeos salvos' : 'Saved videos',
              color: '#FFA8C5',
              icon: 'Play',
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            }
          }
          onClose={() => setIsHomeDeckOpen(false)}
          onOpenUrl={handleOpenUrl}
          onOpenDetail={(l) => {
            setIsHomeDeckOpen(false);
            setHomeDetailLink(l);
          }}
          onUpdateLink={handleUpdateLinkById}
        />

        {/* MODAL: Hold for Actions Sheet */}
        <HoldActionsSheet
          isOpen={isHoldActionsOpen}
          link={holdLink}
          onClose={() => {
            setIsHoldActionsOpen(false);
            setHoldLink(null);
          }}
          onOpenExternal={(link) => handleOpenUrl(link.url)}
          onTogglePin={handleTogglePin}
          onEdit={(link) => {
            setEditingLink(link);
            setIsAddLinkOpen(true);
          }}
          onMove={(link) => {
            setIsHoldActionsOpen(false);
            setHoldLink(null);
            handleOpenMoveLink(link);
          }}
          onShare={handleShareLink}
          onDelete={handleDeleteLink}
          onMarkStatus={handleMarkLinkStatus}
        />

        {/* MODAL: Move Link To Another Collection (Prompts user which collection to move to) */}
        <MoveCollectionSheet
          isOpen={isMoveSheetOpen && linkToMove !== null}
          onClose={() => {
            setIsMoveSheetOpen(false);
            setLinkToMove(null);
          }}
          currentCollectionId={linkToMove?.collectionId || ''}
          allCollections={collections}
          linkCount={1}
          onConfirmMove={handleConfirmMoveSingleLink}
          onCreateNewCollection={() => {
            setEditingCollection(null);
            setSubcollectionParent(null);
            setIsAddCollectionOpen(true);
          }}
        />

        {/* Collection Long-Press Radial Action Menu (Screenshots 1-4) */}
        <CollectionHoldMenu
          isOpen={!!collectionHoldTarget}
          collection={collectionHoldTarget?.collection || null}
          linkCount={
            collectionHoldTarget
              ? (typeof collectionHoldTarget.collection.linkCount === 'number'
                  ? Math.max(collectionHoldTarget.collection.linkCount, links.filter((l) => l.collectionId === collectionHoldTarget.collection.id).length)
                  : links.filter((l) => l.collectionId === collectionHoldTarget.collection.id).length)
              : 0
          }
          cardRect={collectionHoldTarget?.rect || null}
          onClose={() => setCollectionHoldTarget(null)}
          onEdit={handleCollectionHoldEdit}
          onShare={handleCollectionHoldShare}
          onDelete={handleCollectionHoldDelete}
        />

        {/* MODAL: Unlock Premium */}
        <PremiumModal
          isOpen={isPremiumOpen}
          onClose={() => setIsPremiumOpen(false)}
          isPro={settings.isPro}
          onTogglePro={handleTogglePro}
        />

        {/* MODAL: Go Pro Comparison Modal (Matching Screenshot 20260914-234455.png) */}
        <GoProFeatureModal
          isOpen={isGoProModalOpen}
          onClose={() => setIsGoProModalOpen(false)}
          onShowPlans={() => {
            setIsGoProModalOpen(false);
            setIsPremiumOpen(true);
          }}
          featureSubtitle={goProSubtitle}
        />

        {/* ALERT MODAL (e.g. "No URL" validation dialog) */}
        <AlertModal
          isOpen={alertConfig.isOpen}
          title={alertConfig.title}
          message={alertConfig.message}
          buttonText={t.ok}
          onClose={() => setAlertConfig((prev) => ({ ...prev, isOpen: false }))}
        />

        {/* MODAL: Announcement Modal */}
        <AnnouncementModal
          announcementId={activeAnnouncementId}
          isOpen={!!activeAnnouncementId}
          onClose={() => {
            setActiveAnnouncementId(null);
            refreshNotifications();
          }}
          isBR={isBR}
          onViewRecorded={() => {
            if (activeAnnouncementId) {
              setNotifications((prev) =>
                prev.map((n) =>
                  n && (n.announcementId === activeAnnouncementId || n.id === activeAnnouncementId)
                    ? { ...n, readAt: new Date().toISOString() }
                    : n
                )
              );
              const notif = notifications.find(
                (n) => n && (n.announcementId === activeAnnouncementId || n.id === activeAnnouncementId)
              );
              if (notif && notif.id) {
                api.markNotificationRead(notif.id).catch(() => {});
              }
            }
          }}
        />

        {/* Toast Notifications */}
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />

        
      </div>
    </div>
  );
}

export default function App() {
  return (
    <I18nProvider>
      <TuckyApp />
    </I18nProvider>
  );
}
