import React, { useState, useEffect } from 'react';
import { Collection, LinkItem, UserSettings, ActiveScreen } from './types';
import { api } from './services/api';
import { MainHeader } from './components/MainHeader';
import { QuickSaveBar } from './components/QuickSaveBar';
import { CollectionCard } from './components/CollectionCard';
import { CollectionHoldMenu } from './components/CollectionHoldMenu';
import { AddCollectionModal } from './components/AddCollectionModal';
import { AddLinkModal } from './components/AddLinkModal';
import { CollectionDetailView } from './components/CollectionDetailView';
import { HoldActionsSheet } from './components/HoldActionsSheet';
import { MoveCollectionSheet } from './components/MoveCollectionSheet';
import { LibrarySearchView } from './components/LibrarySearchView';
import { SettingsView } from './components/SettingsView';
import { PremiumModal } from './components/PremiumModal';
import { GoProFeatureModal } from './components/GoProFeatureModal';
import { Onboarding } from './components/Onboarding';
import { AlertModal } from './components/AlertModal';
import { ToastContainer, ToastMessage } from './components/Toast';
import { TuckyMascot } from './components/TuckyMascot';
import { FolderPlus, Plus, Crown, Bell, ChevronRight, Globe, LogIn } from 'lucide-react';
import { motion } from 'motion/react';
import { I18nProvider, useI18n } from './context/I18nContext';

import { LoginView } from './components/LoginView';
import { LandingView } from './components/landing/LandingView';

function TuckyApp() {
  const { t, locale, country, setLocale, config, userProfile, updateUserId } = useI18n();

  // Root View Mode: Login Screen vs Landing Page vs Full Web App
  const [viewMode, setViewMode] = useState<'login' | 'landing' | 'app'>('login');
  
  // App Data State
  const [collections, setCollections] = useState<Collection[]>([]);
  const [links, setLinks] = useState<LinkItem[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [settings, setSettings] = useState<UserSettings>({
    hapticFeedback: true,
    reminders: false,
    isPro: false,
    theme: 'cozy',
    locale,
    country,
    userId: userProfile.id,
  });
  const [isLoading, setIsLoading] = useState(true);

  // Navigation State
  const [activeScreen, setActiveScreen] = useState<ActiveScreen>('main');
  const [selectedCollection, setSelectedCollection] = useState<Collection | null>(null);

  // Modals
  const [isAddCollectionOpen, setIsAddCollectionOpen] = useState(false);
  const [editingCollection, setEditingCollection] = useState<Collection | null>(null);
  const [subcollectionParent, setSubcollectionParent] = useState<Collection | null>(null);

  const [isAddLinkOpen, setIsAddLinkOpen] = useState(false);
  const [editingLink, setEditingLink] = useState<LinkItem | null>(null);
  const [addLinkDefaultUrl, setAddLinkDefaultUrl] = useState('');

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
    if (settings.hapticFeedback && navigator.vibrate) {
      navigator.vibrate(20);
    }
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Initial Load
  useEffect(() => {
    async function loadInitialData() {
      try {
        const authData = localStorage.getItem('tucky_auth_user');
        if (!authData) {
          setViewMode('landing');
          setIsLoading(false);
          return;
        }
        
        const state = await api.getState();
        setCollections(state.collections || []);
        setLinks(state.links || []);
        setTags(state.tags || []);
        if (state.settings) {
          setSettings(state.settings);
          if (state.settings.locale && state.settings.locale !== locale) {
            setLocale(state.settings.locale);
          }
        }
        setViewMode('app');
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
  }, []);

  const completeOnboarding = () => {
    localStorage.setItem('tucky_seen_onboarding_v2', 'true');
    setIsOnboardingOpen(false);
    showToast(country === 'BR' ? 'Bem-vindo ao Tucky! Salve seu primeiro link.' : 'Welcome to Tucky! Save your first link.');
  };

  // Quick Save link handler with immediate saving animation and metadata preview
  const handleQuickSave = async (rawUrl: string) => {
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

    setIsQuickSaving(true);
    let domain = '';
    try {
      domain = new URL(rawUrl.startsWith('http') ? rawUrl : `https://${rawUrl}`).hostname.replace('www.', '');
    } catch {}

    const defaultCol = selectedCollection?.id || collections[0]?.id || '';
    const tempId = 'temp_' + Date.now();

    // Optimistic temporary link showing isSaving: true immediately (matching Screenshot 1)
    const tempLink: LinkItem = {
      id: tempId,
      url: rawUrl,
      title: domain || rawUrl,
      description: '',
      imageUrl: '',
      domain: domain || 'web',
      collectionId: defaultCol,
      tags: [],
      isPinned: false,
      isSaving: true,
      isNew: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setLinks((prev) => [tempLink, ...prev]);

    try {
      const meta = await api.fetchMetadata(rawUrl);
      const created = await api.createLink({
        url: meta.url || rawUrl,
        title: meta.title || domain || rawUrl,
        description: meta.description || '',
        imageUrl: meta.imageUrl || '',
        favicon: meta.favicon || '',
        domain: meta.domain || domain || 'web',
        collectionId: defaultCol,
        tags: [],
        isPinned: false,
        isVideo: meta.isVideo,
        isNew: true,
        isSaving: false,
      });

      // Replace tempLink with the resolved created link
      setLinks((prev) => prev.map((l) => (l.id === tempId ? created : l)));
      const targetCol = collections.find((c) => c.id === defaultCol);
      showToast(t.savedToCollection(targetCol?.name || (country === 'BR' ? 'Coleção' : 'Collection')));
    } catch (err: any) {
      console.error('Quick save error:', err);
      // Remove temp link on error
      setLinks((prev) => prev.filter((l) => l.id !== tempId));
      showToast(country === 'BR' ? 'Erro ao salvar link, tente novamente.' : 'Could not save link, please try again.', 'error');
    } finally {
      setIsQuickSaving(false);
    }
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
        showToast(country === 'BR' ? `Coleção "${updated.name}" atualizada` : `Updated "${updated.name}"`);
      } else {
        if (!settings.isPro && collections.length >= 3) {
          setGoProSubtitle(
            country === 'BR'
              ? 'Mais de 3 coleções é um recurso Pro.\nVeja o que você ganha com o Pro:'
              : "More than 3 collections is a Pro feature.\nHere's what you get with Pro:"
          );
          setIsGoProModalOpen(true);
          return;
        }

        const created = await api.createCollection(data);
        setNewlyCreatedCollectionId(created.id);
        setTimeout(() => setNewlyCreatedCollectionId(null), 2500);
        setCollections((prev) => [created, ...prev]);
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
    } catch (err) {
      showToast(country === 'BR' ? 'Erro ao salvar coleção' : 'Error saving collection', 'error');
    }
  };

  const handleDeleteCollection = async (col: Collection, skipConfirm = false) => {
    if (skipConfirm || window.confirm(country === 'BR' ? `Excluir "${col.name}" e todos os links salvos nela?` : `Delete "${col.name}" and all its saved links?`)) {
      try {
        await api.deleteCollection(col.id);
        setCollections((prev) => prev.filter((c) => c.id !== col.id));
        setLinks((prev) => prev.filter((l) => l.collectionId !== col.id));
        if (selectedCollection?.id === col.id) {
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
  const handleSaveLink = async (data: Partial<LinkItem>) => {
    try {
      if (data.id) {
        const updated = await api.updateLink(data.id, data);
        setLinks((prev) => prev.map((l) => (l.id === data.id ? updated : l)));
        showToast(country === 'BR' ? 'Link atualizado' : 'Link updated');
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
        setLinks((prev) => [created, ...prev]);
        showToast(country === 'BR' ? 'Link salvo no Tucky!' : 'Link saved to Tucky!');
      }
    } catch (err) {
      showToast(country === 'BR' ? 'Falha ao salvar link' : 'Failed to save link', 'error');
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
      showToast(country === 'BR' ? 'Erro ao mover link' : 'Failed to move link', 'error');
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
      showToast(country === 'BR' ? 'Erro ao mover links' : 'Bulk move failed', 'error');
    }
  };

  const handleOpenUrl = (url: string) => {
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

  const handleExportBackup = () => {
    const fullState = {
      collections,
      links,
      tags,
      settings,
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

  const bgClass = settings.theme === 'cozy' ? 'bg-[#FAF6EE]' : 'bg-neutral-50';
  const isBR = country === 'BR';

  // If in Login mode, render the full Login screen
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
          try {
            const state = await api.getState();
            setCollections(state.collections || []);
            setLinks(state.links || []);
            setTags(state.tags || []);
            if (state.settings) {
              setSettings(state.settings);
            }
          } catch(e) {}
          setViewMode('app');
          showToast(isBR ? `Bem-vindo, ${userData.name}!` : `Welcome, ${userData.name}!`);
        }}
        
      />
    );
  }

  return (
    <div className={`min-h-screen w-full ${bgClass} text-neutral-900 flex justify-center transition-colors`}>
      <div className="w-full max-w-xl flex flex-col min-h-screen relative shadow-2xl bg-inherit border-x-2.5 border-black/10">
        {/* Onboarding Flow */}
        {isOnboardingOpen && <Onboarding onComplete={completeOnboarding} />}

        {/* SCREEN 1: Main Home Dashboard */}
        {activeScreen === 'main' && (
          <div className="flex-1 flex flex-col">
            {/* Header */}
            <MainHeader
              onOpenSettings={() => setActiveScreen('settings')}
              
              onOpenAddCollection={() => {
                setEditingCollection(null);
                setIsAddCollectionOpen(true);
              }}
              onOpenSearch={() => setActiveScreen('search')}
            />

            {/* Quick Save Bar with URL input and validation */}
            <QuickSaveBar
              onSave={handleQuickSave}
              onEmptySubmit={() =>
                setAlertConfig({
                  isOpen: true,
                  title: t.noUrlAlertTitle,
                  message: t.noUrlAlertMessage,
                })
              }
              isLoading={isQuickSaving}
            />

            {/* Notification Banner: Links Waiting (Screenshot 5) */}
            {links.some((l) => l.isNew) && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                onClick={() => {
                  const newest = links.find((l) => l.isNew);
                  const targetCol = collections.find((c) => c.id === newest?.collectionId) || collections[0];
                  if (targetCol) {
                    setSelectedCollection(targetCol);
                    setActiveScreen('collection');
                  }
                }}
                className="mx-5 mt-3 mb-1 cursor-pointer flex items-center justify-between rounded-2xl border-2.5 border-black bg-[#CCFFD8] p-3 shadow-[2.5px_2.5px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] transition-all hover:brightness-95"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-black bg-[#85E3A0] shadow-[1.5px_1.5px_0px_#000000] text-black">
                    <Bell size={20} strokeWidth={2.5} />
                  </div>
                  <div>
                    <h4 className="text-sm font-black text-black">
                      {isBR
                        ? `${links.filter((l) => l.isNew).length} ${links.filter((l) => l.isNew).length === 1 ? 'novo link aguardando' : 'novos links aguardando'}`
                        : `${links.filter((l) => l.isNew).length} new link${links.filter((l) => l.isNew).length > 1 ? 's' : ''} waiting`}
                    </h4>
                    <p className="text-xs font-bold text-black/70">
                      {isBR ? 'Revisar agora' : 'Review now'}
                    </p>
                  </div>
                </div>
                <ChevronRight size={20} strokeWidth={2.5} className="text-black" />
              </motion.div>
            )}

            {/* Collections Section */}
            <div className="flex-1 px-5 pt-2 pb-12">
              <div className="flex items-center justify-between mb-3.5">
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-black tracking-tight text-neutral-900">
                    {t.myCollections}
                  </h2>
                  <span className="rounded-full border border-black/30 bg-neutral-100 px-2 py-0.5 text-[11px] font-bold text-neutral-600">
                    {collections.length}
                  </span>
                </div>

                <button
                  onClick={() => {
                    if (!settings.isPro && collections.length >= 3) {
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
                  className="flex items-center gap-1 rounded-xl border border-black bg-white px-2.5 py-1 text-xs font-black shadow-[1.5px_1.5px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px]"
                >
                  <Plus size={14} strokeWidth={2.5} />
                  <span>{t.newCollection}</span>
                </button>
              </div>

              {/* Collections Grid */}
              {collections.length > 0 ? (
                <div className="grid grid-cols-2 gap-3.5">
                  {collections.map((col) => {
                    const colLinks = links.filter((l) => l.collectionId === col.id);
                    const hasNew = colLinks.some((l) => l.isNew);
                    return (
                      <CollectionCard
                        key={col.id}
                        collection={col}
                        linkCount={colLinks.length}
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
                      if (!settings.isPro && collections.length >= 3) {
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
                    className="mt-6 flex items-center gap-2 rounded-2xl border-2.5 border-black bg-[#FDC835] px-6 py-3 text-sm font-black text-black shadow-[3px_3px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none"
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
                  className="mt-6 cursor-pointer rounded-2xl border-2 border-black bg-gradient-to-r from-amber-100 to-amber-200 p-3.5 shadow-[2.5px_2.5px_0px_#000000] flex items-center justify-between hover:scale-[1.01] transition-transform"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xl">👑</span>
                    <div>
                      <h4 className="text-xs font-black text-neutral-900">
                        {isBR ? 'Desbloquear Tucky Pro' : 'Unlock Tucky Pro'}
                      </h4>
                      <p className="text-[10px] font-semibold text-neutral-600">
                        {isBR
                          ? `Coleções ilimitadas e backup por apenas R$ ${config.monthlyPrice}/mês`
                          : `Unlimited collections, tags & cloud backup for only $${config.monthlyPrice}/mo`}
                      </p>
                    </div>
                  </div>
                  <span className="rounded-xl border border-black bg-[#FDC835] px-2.5 py-1 text-[10px] font-black text-black shadow-[1px_1px_0px_#000]">
                    {isBR ? 'Ver' : 'View'}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* SCREEN 2: Collection Detail Explorer */}
        {activeScreen === 'collection' && selectedCollection && (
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
            onUpdateLink={async (id, updates) => {
              await api.updateLink(id, updates);
              setLinks((prev) => prev.map((l) => (l.id === id ? { ...l, ...updates } : l)));
            }}
            onRefreshMetadata={handleRefreshMetadata}
            onDeleteLink={handleDeleteLink}
            onShareLink={handleShareLink}
            onMoveLink={handleOpenMoveLink}
          />
        )}

        {/* SCREEN 3: Search Library View */}
        {activeScreen === 'search' && (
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
            onUpdateLink={async (id, updates) => {
              await api.updateLink(id, updates);
              setLinks((prev) => prev.map((l) => (l.id === id ? { ...l, ...updates } : l)));
            }}
            onRefreshMetadata={handleRefreshMetadata}
            onDeleteLink={handleDeleteLink}
            onShareLink={handleShareLink}
            onMoveLink={handleOpenMoveLink}
          />
        )}

        {/* SCREEN 4: Settings View */}
        {activeScreen === 'settings' && (
          <SettingsView
            settings={settings}
            collections={collections}
            links={links}
            onBack={() => setActiveScreen('main')}
            onUpdateSettings={async (newSet) => {
              const updated = await api.updateSettings(newSet);
              setSettings((prev) => ({ ...prev, ...updated }));
            }}
            onOpenPremium={() => setIsPremiumOpen(true)}
            onOpenHowTo={() => setIsOnboardingOpen(true)}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
            onClearAllData={handleClearAllData}
            onShowToast={showToast}
            
            onOpenLogin={() => setViewMode('login')}
          />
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

        {/* MODAL: Add / Edit Link */}
        <AddLinkModal
          isOpen={isAddLinkOpen}
          onClose={() => {
            setIsAddLinkOpen(false);
            setEditingLink(null);
            setAddLinkDefaultUrl('');
          }}
          onSave={handleSaveLink}
          collections={collections}
          initialUrl={addLinkDefaultUrl}
          initialLink={editingLink}
          defaultCollectionId={selectedCollection?.id}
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
              ? links.filter((l) => l.collectionId === collectionHoldTarget.collection.id).length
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
