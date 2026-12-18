import React, { useState, useEffect, useCallback, useRef } from 'react';
import { LinkItem, NoteItem } from '../../types';
import { api } from '../../services/api';
import { useI18n } from '../../context/I18nContext';
import { NotesLibraryView } from './NotesLibraryView';
import { NoteEditorView } from './NoteEditorView';
import { createNotePayloadFromTemplate, NoteTemplateDefinition } from './notesTemplates';
import { refreshNotesCatalog } from './notesCatalogStore';

interface NotesModuleProps {
  userLinks: LinkItem[];
  isBR?: boolean;
  initialNoteId?: string | null;
  onInitialNoteConsumed?: () => void;
  onBackToHome: () => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

const DRAFT_PREFIX = 'tucky_notes_draft_';

function getDraftKey(noteId: string): string {
  return `${DRAFT_PREFIX}${noteId}`;
}

const MOOD_PRESET_STYLES: Record<
  string,
  { themeId: string; presetId: string; overlayTag: string; stickerId: string }
> = {
  Radiante: {
    themeId: 'soft-pink',
    presetId: 'pink-hearts',
    overlayTag: 'radiante ♡',
    stickerId: 'heart-double-pink',
  },
  Calma: {
    themeId: 'cozy-paper',
    presetId: 'cozy-linen',
    overlayTag: 'momento de calma',
    stickerId: 'cat-cloud-sleep',
  },
  Inspirada: {
    themeId: 'soft-pink',
    presetId: 'pink-ribbon',
    overlayTag: 'ideias & sonhos',
    stickerId: 'bow-coquette-pink',
  },
  Criativa: {
    themeId: 'botanical',
    presetId: 'botanical-herbs',
    overlayTag: 'atelier criativo',
    stickerId: 'cat-cloud-hearts',
  },
  Nostálgica: {
    themeId: 'cozy-paper',
    presetId: 'cozy-desk',
    overlayTag: 'memórias queridas',
    stickerId: 'bunny-peach',
  },
  Grata: {
    themeId: 'tucky-yellow',
    presetId: 'cozy-cafe',
    overlayTag: 'grata por hoje ♡',
    stickerId: 'tucky-mascot-happy',
  },
};

export const NotesModule: React.FC<NotesModuleProps> = ({
  userLinks,
  initialNoteId,
  onInitialNoteConsumed,
  onBackToHome,
  onShowToast,
}) => {
  const { locale } = useI18n();
  const isBR = locale === 'pt-BR';

  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'updated' | 'created' | 'alpha'>('updated');

  const [activeNote, setActiveNote] = useState<NoteItem | null>(null);
  const [editorInitialMode, setEditorInitialMode] = useState<'read' | 'edit'>('read');

  const [undoStack, setUndoStack] = useState<NoteItem[]>([]);
  const [redoStack, setRedoStack] = useState<NoteItem[]>([]);
  const [saveState, setSaveState] = useState<'saved' | 'saving' | 'dirty' | 'error'>('saved');
  const [saveError, setSaveError] = useState<string | null>(null);

  const autosaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestNoteRef = useRef<NoteItem | null>(null);

  useEffect(() => {
    latestNoteRef.current = activeNote;
  }, [activeNote]);

  const fetchNotes = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const list = await api.getNotes({ q: searchQuery || undefined, sort: sortBy });
      setNotes(list);
    } catch (err: any) {
      setLoadError(err.message || (isBR ? 'Erro ao carregar notas' : 'Failed to load notes'));
    } finally {
      setIsLoading(false);
    }
  }, [searchQuery, sortBy, isBR]);

  useEffect(() => {
    refreshNotesCatalog(true);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      fetchNotes();
    }, searchQuery ? 220 : 0);
    return () => clearTimeout(t);
  }, [fetchNotes, searchQuery]);

  // Recover unsynced localStorage draft when opening a note
  const finalizeOpenNote = useCallback(
    (note: NoteItem, mode: 'read' | 'edit' = 'read') => {
      let hydrated = note;
      try {
        const rawDraft = localStorage.getItem(getDraftKey(note.id));
        if (rawDraft) {
          const parsed = JSON.parse(rawDraft);
          if (parsed && parsed.updatedAt && new Date(parsed.updatedAt).getTime() > new Date(note.updatedAt).getTime()) {
            hydrated = { ...note, ...parsed };
            onShowToast(isBR ? 'Rascunho local recuperado!' : 'Recovered local unsaved draft!', 'info');
            setSaveState('dirty');
          } else {
            localStorage.removeItem(getDraftKey(note.id));
          }
        }
      } catch {}
      setUndoStack([]);
      setRedoStack([]);
      if (hydrated === note) setSaveState('saved');
      setSaveError(null);
      setEditorInitialMode(mode);
      setActiveNote(hydrated);
    },
    [isBR, onShowToast]
  );

  // If opened directly for a specific pinned note (e.g. from Profile Showcase)
  useEffect(() => {
    if (!initialNoteId || isLoading || notes.length === 0) return;
    const target = notes.find((n) => n.id === initialNoteId);
    if (target) {
      finalizeOpenNote(target, 'read');
      onInitialNoteConsumed?.();
    }
  }, [initialNoteId, isLoading, notes, finalizeOpenNote, onInitialNoteConsumed]);

  const handleOpenNote = (note: NoteItem) => {
    finalizeOpenNote(note, 'read');
  };

  const persistNoteToServer = useCallback(
    async (noteToSave: NoteItem) => {
      setSaveState('saving');
      setSaveError(null);
      try {
        const saved = await api.updateNote(noteToSave.id, {
          title: noteToSave.title,
          subtitle: noteToSave.subtitle,
          contentBlocks: noteToSave.contentBlocks,
          themeId: noteToSave.themeId,
          banner: noteToSave.banner,
          fontConfig: noteToSave.fontConfig,
          colorConfig: noteToSave.colorConfig,
          stickers: noteToSave.stickers,
          mood: noteToSave.mood,
          noteDate: noteToSave.noteDate,
          coverIcon: noteToSave.coverIcon,
          isPinned: noteToSave.isPinned,
        });
        try {
          localStorage.removeItem(getDraftKey(noteToSave.id));
        } catch {}
        setNotes((prev) => {
          const exists = prev.some((n) => n.id === saved.id);
          return exists ? prev.map((n) => (n.id === saved.id ? saved : n)) : [saved, ...prev];
        });
        setSaveState('saved');
      } catch (err: any) {
        setSaveState('error');
        setSaveError(err.message || (isBR ? 'Erro ao salvar' : 'Save error'));
      }
    },
    [isBR]
  );

  const handleChangeActiveNote = (updater: (prev: NoteItem) => NoteItem, recordHistory = true) => {
    setActiveNote((prev) => {
      if (!prev) return prev;
      const next = updater(prev);
      if (next === prev) return prev;
      const stamped: NoteItem = { ...next, updatedAt: new Date().toISOString() };

      if (recordHistory) {
        setUndoStack((hist) => [...hist.slice(-34), prev]);
        setRedoStack([]);
      }

      try {
        localStorage.setItem(getDraftKey(prev.id), JSON.stringify(stamped));
      } catch {}

      setSaveState('dirty');
      if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
      autosaveTimerRef.current = setTimeout(() => {
        if (latestNoteRef.current && latestNoteRef.current.id === stamped.id) {
          persistNoteToServer(latestNoteRef.current);
        }
      }, 750);

      return stamped;
    });
  };

  useEffect(() => {
    return () => {
      if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    };
  }, []);

  const handleManualSave = async () => {
    if (!activeNote) return;
    if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    await persistNoteToServer(activeNote);
    if (latestNoteRef.current) {
      onShowToast(isBR ? 'Nota salva!' : 'Note saved!');
    }
  };

  const handleUndo = () => {
    if (!activeNote || undoStack.length === 0) return;
    const prevSnapshot = undoStack[undoStack.length - 1];
    setUndoStack((hist) => hist.slice(0, -1));
    setRedoStack((r) => [activeNote, ...r.slice(0, 34)]);
    setActiveNote(prevSnapshot);
    setSaveState('dirty');
    if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    autosaveTimerRef.current = setTimeout(() => persistNoteToServer(prevSnapshot), 750);
  };

  const handleRedo = () => {
    if (!activeNote || redoStack.length === 0) return;
    const nextSnapshot = redoStack[0];
    setRedoStack((r) => r.slice(1));
    setUndoStack((hist) => [...hist.slice(-34), activeNote]);
    setActiveNote(nextSnapshot);
    setSaveState('dirty');
    if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    autosaveTimerRef.current = setTimeout(() => persistNoteToServer(nextSnapshot), 750);
  };

  const handleCreateBlankNote = async (presetMood?: string) => {
    const todayFormatted = new Intl.DateTimeFormat(isBR ? 'pt-BR' : 'en-US', {
      day: 'numeric',
      month: 'short',
    }).format(new Date());

    const moodStyle = presetMood ? MOOD_PRESET_STYLES[presetMood] : undefined;
    const resolvedMood = presetMood || (isBR ? 'Inspirada' : 'Inspired');

    try {
      const created = await api.createNote({
        title: presetMood
          ? isBR
            ? `Diário de hoje · ${todayFormatted}`
            : `Today's journal · ${todayFormatted}`
          : '',
        subtitle: '',
        themeId: moodStyle?.themeId || 'soft-pink',
        banner: {
          type: 'preset',
          presetId: moodStyle?.presetId || 'pink-ribbon',
          overlayTag: moodStyle?.overlayTag || 'meu diário ♡',
        },
        fontConfig: {
          titleFont: 'caveat',
          bodyFont: 'plus-jakarta',
          sizeScale: 'md',
          weight: 'normal',
          align: 'left',
          lineHeight: 'relaxed',
        },
        stickers: [
          {
            id: 'st-init',
            stickerId: moodStyle?.stickerId || 'bow-coquette-pink',
            kind: 'svg',
            placement: 'banner-corner',
            size: 56,
            rotation: -4,
          },
        ],
        mood: resolvedMood,
        noteDate: isBR ? `Hoje, ${todayFormatted}` : `Today, ${todayFormatted}`,
        coverIcon: moodStyle?.stickerId || 'bow-coquette-pink',
        contentBlocks: presetMood
          ? [
              {
                id: 'blk-1',
                type: 'paragraph',
                text: isBR
                  ? 'Como está sendo o meu dia hoje...'
                  : 'How my day is feeling today...',
              },
              {
                id: 'blk-2',
                type: 'checklist',
                text: isBR ? 'Um pequeno mimo ou meta de hoje' : 'One gentle intention for today',
                checked: false,
              },
            ]
          : [
              {
                id: 'blk-1',
                type: 'paragraph',
                text: '',
              },
            ],
      });
      setNotes((prev) => [created, ...prev]);
      finalizeOpenNote(created, 'edit');
    } catch (err: any) {
      onShowToast(err.message || (isBR ? 'Erro ao criar nota' : 'Could not create note'), 'error');
    }
  };

  const handleCreateFromTemplate = async (template: NoteTemplateDefinition) => {
    try {
      const payload = createNotePayloadFromTemplate(template, isBR);
      const created = await api.createNote(payload);
      setNotes((prev) => [created, ...prev]);
      finalizeOpenNote(created, 'read');
    } catch (err: any) {
      onShowToast(err.message || (isBR ? 'Erro ao aplicar modelo' : 'Could not create from template'), 'error');
    }
  };

  const handleTogglePin = async (note: NoteItem) => {
    const nextPinned = !note.isPinned;
    try {
      const updated = await api.updateNote(note.id, { isPinned: nextPinned });
      setNotes((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
      if (activeNote?.id === updated.id) {
        setActiveNote((prev) => (prev ? { ...prev, isPinned: updated.isPinned } : prev));
      }
      onShowToast(
        nextPinned
          ? isBR
            ? 'Página fixada nos favoritos!'
            : 'Note pinned!'
          : isBR
          ? 'Página desafixada'
          : 'Note unpinned'
      );
    } catch (err: any) {
      onShowToast(err.message || (isBR ? 'Erro ao atualizar fixação' : 'Failed to update pin'), 'error');
    }
  };

  const handleDuplicateNote = async (note: NoteItem) => {
    try {
      const copy = await api.duplicateNote(note.id);
      setNotes((prev) => [copy, ...prev]);
      onShowToast(isBR ? 'Nota duplicada!' : 'Note duplicated!');
      if (activeNote?.id === note.id) {
        finalizeOpenNote(copy, 'read');
      }
    } catch (err: any) {
      onShowToast(err.message || (isBR ? 'Erro ao duplicar nota' : 'Failed to duplicate note'), 'error');
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    try {
      await api.deleteNote(noteId);
      try {
        localStorage.removeItem(getDraftKey(noteId));
      } catch {}
      setNotes((prev) => prev.filter((n) => n.id !== noteId));
      if (activeNote?.id === noteId) {
        setActiveNote(null);
      }
      onShowToast(isBR ? 'Página excluída.' : 'Note deleted.');
    } catch (err: any) {
      onShowToast(err.message || (isBR ? 'Erro ao excluir nota' : 'Failed to delete note'), 'error');
    }
  };

  if (activeNote) {
    return (
      <NoteEditorView
        note={activeNote}
        initialMode={editorInitialMode}
        userLinks={userLinks}
        saveState={saveState}
        saveError={saveError}
        canUndo={undoStack.length > 0}
        canRedo={redoStack.length > 0}
        isBR={isBR}
        onBack={async () => {
          if (saveState === 'dirty' && latestNoteRef.current) {
            if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
            await persistNoteToServer(latestNoteRef.current);
          }
          setActiveNote(null);
          fetchNotes();
        }}
        onChangeNote={handleChangeActiveNote}
        onManualSave={handleManualSave}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onTogglePin={() => handleTogglePin(activeNote)}
        onDuplicate={() => handleDuplicateNote(activeNote)}
        onDelete={() => handleDeleteNote(activeNote.id)}
        onApplyTemplate={(tpl) => {
          const payload = createNotePayloadFromTemplate(tpl, isBR);
          handleChangeActiveNote((prev) => ({
            ...prev,
            themeId: payload.themeId,
            banner: payload.banner,
            fontConfig: payload.fontConfig,
            stickers: payload.stickers,
            mood: payload.mood,
            coverIcon: payload.coverIcon,
            title: prev.title.trim() ? prev.title : payload.title,
            subtitle: prev.subtitle.trim() ? prev.subtitle : payload.subtitle,
            contentBlocks:
              prev.contentBlocks.length <= 1 && !prev.contentBlocks[0]?.text?.trim()
                ? payload.contentBlocks
                : [...prev.contentBlocks, ...payload.contentBlocks],
          }));
          onShowToast(isBR ? `Estilo "${tpl.namePt}" aplicado!` : `Applied "${tpl.nameEn}"!`);
        }}
        onShowToast={onShowToast}
      />
    );
  }

  return (
    <NotesLibraryView
      notes={notes}
      isLoading={isLoading}
      error={loadError}
      searchQuery={searchQuery}
      sortBy={sortBy}
      isBR={isBR}
      onBack={onBackToHome}
      onSearchChange={setSearchQuery}
      onSortChange={setSortBy}
      onCreateBlankNote={handleCreateBlankNote}
      onCreateFromTemplate={handleCreateFromTemplate}
      onOpenNote={handleOpenNote}
      onTogglePin={handleTogglePin}
      onDuplicateNote={handleDuplicateNote}
      onDeleteNote={handleDeleteNote}
      onRetry={fetchNotes}
    />
  );
};
