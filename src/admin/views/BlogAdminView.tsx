import React, { useState, useEffect, useCallback } from 'react';
import {
  FileText,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  Archive,
  Send,
  Eye,
  Calendar,
  X,
  ChevronRight,
  ChevronLeft,
  Loader2,
  Edit3,
  Image as ImageIcon,
  Sparkles
} from 'lucide-react';
import { adminApi } from '../adminApi';

export const BlogAdminView = () => {
  const [posts, setPosts] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [offset, setOffset] = useState(0);
  const limit = 10;

  // Modals state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<any | null>(null);
  const [viewingPost, setViewingPost] = useState<any | null>(null);

  // Publish / Archive Confirmation
  const [publishingId, setPublishingId] = useState<string | null>(null);
  const [archivingId, setArchivingId] = useState<string | null>(null);
  const [isActionLoading, setIsActionLoading] = useState(false);

  // Form state
  const [formTitle, setFormTitle] = useState('');
  const [formSubtitle, setFormSubtitle] = useState('');
  const [formContent, setFormContent] = useState('');
  const [formImageUrl, setFormImageUrl] = useState('');
  const [formSlug, setFormSlug] = useState('');
  const [formStatus, setFormStatus] = useState<'DRAFT' | 'PUBLISHED'>('DRAFT');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadPosts = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await adminApi.getBlogPosts({
        q: searchQuery.trim() || undefined,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
        limit,
        offset,
      });
      setPosts(res.posts || []);
      setTotal(res.total || 0);
    } catch (err: any) {
      console.error('Failed to load blog posts:', err);
    } finally {
      setIsLoading(false);
    }
  }, [searchQuery, statusFilter, offset]);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  const handleOpenCreate = () => {
    setEditingPost(null);
    setFormTitle('');
    setFormSubtitle('');
    setFormContent('');
    setFormImageUrl('');
    setFormSlug('');
    setFormStatus('DRAFT');
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (post: any) => {
    console.log('Editing post:', post);
    setEditingPost(post);
    setFormTitle(post.title || '');
    setFormSubtitle(post.subtitle || '');
    setFormContent(post.content || '');
    setFormImageUrl(post.imageUrl || '');
    setFormSlug(post.slug || '');
    setFormStatus(post.status === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT');
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim() || !formContent.trim()) {
      setFormError('Título e conteúdo são obrigatórios.');
      return;
    }

    setIsSubmitting(true);
    setFormError(null);

    try {
      const payload = {
        title: formTitle.trim(),
        subtitle: formSubtitle.trim() || undefined,
        content: formContent.trim(),
        imageUrl: formImageUrl.trim() || null,
        slug: formSlug.trim() || undefined,
        status: formStatus,
      };

      if (editingPost) {
        await adminApi.updateBlogPost(editingPost.id, payload);
      } else {
        await adminApi.createBlogPost(payload);
      }

      setIsModalOpen(false);
      loadPosts();
    } catch (err: any) {
      setFormError(err.message || 'Erro ao salvar publicação.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePublish = async (id: string) => {
    setIsActionLoading(true);
    try {
      await adminApi.publishBlogPost(id);
      setPublishingId(null);
      loadPosts();
    } catch (err: any) {
      alert(err.message || 'Erro ao publicar artigo.');
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleArchive = async (id: string) => {
    setIsActionLoading(true);
    try {
      await adminApi.archiveBlogPost(id);
      setArchivingId(null);
      loadPosts();
    } catch (err: any) {
      alert(err.message || 'Erro ao arquivar artigo.');
    } finally {
      setIsActionLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-[24px] border-3 border-black shadow-[4px_4px_0px_#000]">
        <div>
          <div className="flex items-center gap-2">
            <FileText size={24} className="text-amber-500" />
            <h1 className="text-2xl font-black text-neutral-900 tracking-tight">Gerenciamento do Blog</h1>
          </div>
          <p className="text-xs sm:text-sm font-medium text-neutral-500 mt-1">
            Crie, edite e publique artigos que aparecerão automaticamente na Landing Page do Tucky.
          </p>
        </div>
        <button
          onClick={handleOpenCreate}
          className="tucky-admin-cta flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-amber-300 font-black text-xs uppercase tracking-wider text-neutral-900 border-2.5 border-black shadow-[3px_3px_0px_#000] hover:translate-y-[-1px] active:translate-y-[1px] transition-all cursor-pointer"
        >
          <Plus size={16} strokeWidth={3} />
          Nova publicação
        </button>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-4 rounded-[20px] border-3 border-black shadow-[3px_3px_0px_#000]">
        <div className="relative w-full sm:w-80">
          <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            placeholder="Buscar por título ou conteúdo..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setOffset(0);
            }}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border-2 border-black text-xs font-bold bg-neutral-50 outline-none focus:bg-white"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          <Filter size={16} className="text-neutral-500 shrink-0" />
          {['ALL', 'DRAFT', 'PUBLISHED', 'ARCHIVED'].map((st) => (
            <button
              key={st}
              onClick={() => {
                setStatusFilter(st);
                setOffset(0);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-black uppercase tracking-wider border-2 border-black transition-all cursor-pointer shrink-0 ${
                statusFilter === st ? 'tucky-admin-seg-active bg-black text-white shadow-[2px_2px_0px_#000]' : 'bg-white text-neutral-800 hover:bg-neutral-100'
              }`}
            >
              {st === 'ALL' ? 'Todos' : st === 'DRAFT' ? 'Rascunhos' : st === 'PUBLISHED' ? 'Publicados' : 'Arquivados'}
            </button>
          ))}
        </div>
      </div>

      {/* Posts List */}
      <div className="bg-white rounded-[24px] border-3 border-black shadow-[4px_4px_0px_#000] overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center flex flex-col items-center justify-center gap-3">
            <Loader2 size={32} className="animate-spin text-amber-500" />
            <span className="text-xs font-bold text-neutral-500">Carregando publicações...</span>
          </div>
        ) : posts.length === 0 ? (
          <div className="p-12 text-center">
            <FileText size={48} className="mx-auto text-neutral-300 mb-3" />
            <h3 className="text-base font-black text-neutral-800">Nenhuma publicação encontrada</h3>
            <p className="text-xs text-neutral-500 mt-1">Crie um novo artigo para exibi-lo na Landing Page.</p>
          </div>
        ) : (
          <div className="divide-y-2 divide-black">
            {posts.map((post) => (
              <div key={post.id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-neutral-50 transition-colors">
                <div className="flex items-start gap-4">
                  <div className="h-16 w-16 rounded-xl border-2 border-black overflow-hidden bg-neutral-100 shrink-0 flex items-center justify-center">
                    {post.imageUrl ? (
                      <img src={post.imageUrl} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <ImageIcon size={24} className="text-neutral-400" />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider border border-black ${
                        post.status === 'PUBLISHED' ? 'bg-emerald-200 text-emerald-950' :
                        post.status === 'ARCHIVED' ? 'bg-neutral-200 text-neutral-800' : 'bg-amber-200 text-amber-950'
                      }`}>
                        {post.status}
                      </span>
                      <span className="text-[11px] font-bold text-neutral-500 flex items-center gap-1">
                        <Calendar size={12} /> {new Date(post.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <h3 className="text-sm font-black text-neutral-900 leading-snug">{post.title}</h3>
                    {post.subtitle && <p className="text-xs text-neutral-600 font-medium line-clamp-1 mt-0.5">{post.subtitle}</p>}
                    <span className="text-[10px] font-mono text-neutral-400 mt-1 block">/blog/{post.slug}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end md:self-center shrink-0">
                  <button
                    onClick={() => setViewingPost(post)}
                    className="p-2 rounded-xl border-2 border-black bg-white hover:bg-neutral-100 text-neutral-700 shadow-[2px_2px_0px_#000] cursor-pointer"
                    title="Visualizar"
                  >
                    <Eye size={16} />
                  </button>
                  <button
                    onClick={() => handleOpenEdit(post)}
                    className="tucky-admin-btn-amber p-2 rounded-xl border-2 border-black bg-amber-200 hover:bg-amber-300 text-neutral-900 shadow-[2px_2px_0px_#000] cursor-pointer"
                    title="Editar"
                  >
                    <Edit3 size={16} />
                  </button>
                  {post.status !== 'PUBLISHED' && (
                    <button
                      onClick={() => setPublishingId(post.id)}
                      className="tucky-admin-btn-green flex items-center gap-1 px-3 py-2 rounded-xl border-2 border-black bg-emerald-300 hover:bg-emerald-400 text-neutral-900 text-xs font-black uppercase tracking-wider shadow-[2px_2px_0px_#000] cursor-pointer"
                    >
                      <Send size={14} /> Publicar
                    </button>
                  )}
                  {post.status !== 'ARCHIVED' && (
                    <button
                      onClick={() => setArchivingId(post.id)}
                      className="p-2 rounded-xl border-2 border-black bg-neutral-200 hover:bg-neutral-300 text-neutral-800 shadow-[2px_2px_0px_#000] cursor-pointer"
                      title="Arquivar"
                    >
                      <Archive size={16} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {total > limit && (
          <div className="p-4 bg-neutral-50 border-t-2 border-black flex items-center justify-between text-xs font-bold text-neutral-600">
            <span>Mostrando {offset + 1} - {Math.min(offset + limit, total)} de {total}</span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setOffset(Math.max(0, offset - limit))}
                disabled={offset === 0}
                className="p-2 rounded-lg border-2 border-black bg-white disabled:opacity-40 cursor-pointer shadow-[2px_2px_0px_#000]"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                onClick={() => setOffset(offset + limit)}
                disabled={offset + limit >= total}
                className="p-2 rounded-lg border-2 border-black bg-white disabled:opacity-40 cursor-pointer shadow-[2px_2px_0px_#000]"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* CREATE / EDIT MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-[28px] border-3 border-black shadow-[8px_8px_0px_#000] w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b-2 border-black pb-3">
              <h2 className="text-lg font-black text-neutral-900">
                {editingPost ? 'Editar Publicação' : 'Nova Publicação do Blog'}
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="p-1 rounded-lg border-2 border-black hover:bg-neutral-100 cursor-pointer">
                <X size={18} />
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-xl bg-rose-50 border-2 border-rose-600 text-xs font-bold text-rose-800">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmitForm} className="space-y-4">
              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-neutral-700 mb-1">Título *</label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="Ex: Como organizar sua vida digital em segundos"
                  className="w-full px-3.5 py-2.5 rounded-xl border-2 border-black text-xs font-bold outline-none focus:bg-neutral-50"
                />
              </div>

              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-neutral-700 mb-1">Subtítulo / Resumo</label>
                <input
                  type="text"
                  value={formSubtitle}
                  onChange={(e) => setFormSubtitle(e.target.value)}
                  placeholder="Breve descrição ou subtítulo do artigo"
                  className="w-full px-3.5 py-2.5 rounded-xl border-2 border-black text-xs font-bold outline-none focus:bg-neutral-50"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-black uppercase tracking-wider text-neutral-700 mb-1">Imagem da publicação (upload)</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        const reader = new FileReader();
                        reader.onloadend = () => {
                          setFormImageUrl(reader.result as string);
                        };
                        reader.readAsDataURL(file);
                      }
                    }}
                    className="w-full px-3.5 py-2 rounded-xl border-2 border-black text-xs font-bold outline-none file:mr-4 file:py-1 file:px-3 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-amber-100 file:text-amber-700 hover:file:bg-amber-200"
                  />
                  {formImageUrl && (
                    <div className="mt-2 h-16 w-16 rounded-xl overflow-hidden border-2 border-black">
                      <img src={formImageUrl} alt="Preview" className="h-full w-full object-cover" />
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-black uppercase tracking-wider text-neutral-700 mb-1">Slug personalizado (opcional)</label>
                  <input
                    type="text"
                    value={formSlug}
                    onChange={(e) => setFormSlug(e.target.value)}
                    placeholder="meu-artigo-personalizado"
                    className="w-full px-3.5 py-2.5 rounded-xl border-2 border-black text-xs font-bold outline-none focus:bg-neutral-50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-neutral-700 mb-1">Conteúdo do Artigo *</label>
                <textarea
                  required
                  rows={8}
                  value={formContent}
                  onChange={(e) => setFormContent(e.target.value)}
                  placeholder="Escreva o conteúdo completo do artigo aqui..."
                  className="w-full px-3.5 py-2.5 rounded-xl border-2 border-black text-xs font-medium outline-none focus:bg-neutral-50 resize-y"
                />
              </div>

              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-neutral-700 mb-1">Status Inicial</label>
                <select
                  value={formStatus}
                  onChange={(e: any) => setFormStatus(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border-2 border-black text-xs font-bold outline-none bg-white cursor-pointer"
                >
                  <option value="DRAFT">Rascunho (DRAFT)</option>
                  <option value="PUBLISHED">Publicado (PUBLISHED)</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t-2 border-black">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border-2 border-black bg-white text-neutral-800 font-bold text-xs cursor-pointer shadow-[2px_2px_0px_#000]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="tucky-admin-cta flex items-center gap-2 px-5 py-2.5 rounded-xl border-2 border-black bg-amber-300 hover:bg-amber-400 text-neutral-900 font-black text-xs uppercase tracking-wider cursor-pointer shadow-[3px_3px_0px_#000] disabled:opacity-50"
                >
                  {isSubmitting && <Loader2 size={14} className="animate-spin" />}
                  {editingPost ? 'Salvar Alterações' : 'Criar Publicação'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW MODAL */}
      {viewingPost && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-[28px] border-3 border-black shadow-[8px_8px_0px_#000] w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between border-b-2 border-black pb-3">
              <span className="px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-wider border border-black bg-emerald-200 text-emerald-950">
                {viewingPost.status}
              </span>
              <button onClick={() => setViewingPost(null)} className="p-1 rounded-lg border-2 border-black hover:bg-neutral-100 cursor-pointer">
                <X size={18} />
              </button>
            </div>
            <h2 className="text-xl font-black text-neutral-900">{viewingPost.title}</h2>
            {viewingPost.subtitle && <p className="text-sm font-bold text-neutral-600">{viewingPost.subtitle}</p>}
            {viewingPost.imageUrl && (
              <div className="rounded-2xl border-2 border-black overflow-hidden max-h-64 bg-neutral-100">
                <img src={viewingPost.imageUrl} alt="" className="w-full h-full object-cover" />
              </div>
            )}
            <div className="text-xs text-neutral-800 whitespace-pre-wrap break-all font-medium leading-relaxed bg-neutral-50 p-4 rounded-xl border-2 border-black max-h-[40vh] overflow-y-auto">
              {viewingPost.content}
            </div>
            <div className="flex justify-end pt-2">
              <button
                onClick={() => setViewingPost(null)}
                className="px-4 py-2 rounded-xl border-2 border-black bg-white font-bold text-xs cursor-pointer shadow-[2px_2px_0px_#000]"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PUBLISH CONFIRMATION MODAL */}
      {publishingId && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-[24px] border-3 border-black shadow-[6px_6px_0px_#000] w-full max-w-md p-6 space-y-4">
            <h3 className="text-lg font-black text-neutral-900">Confirmar Publicação</h3>
            <p className="text-xs font-medium text-neutral-600">
              Deseja publicar este artigo? Ele ficará imediatamente visível na seção Blog da Landing Page pública.
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setPublishingId(null)}
                className="px-4 py-2 rounded-xl border-2 border-black bg-white font-bold text-xs cursor-pointer shadow-[2px_2px_0px_#000]"
              >
                Cancelar
              </button>
              <button
                onClick={() => handlePublish(publishingId)}
                disabled={isActionLoading}
                className="tucky-admin-btn-green flex items-center gap-2 px-4 py-2 rounded-xl border-2 border-black bg-emerald-300 hover:bg-emerald-400 text-neutral-900 font-black text-xs uppercase tracking-wider cursor-pointer shadow-[2px_2px_0px_#000]"
              >
                {isActionLoading && <Loader2 size={14} className="animate-spin" />}
                Confirmar Publicação
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ARCHIVE CONFIRMATION MODAL */}
      {archivingId && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-[24px] border-3 border-black shadow-[6px_6px_0px_#000] w-full max-w-md p-6 space-y-4">
            <h3 className="text-lg font-black text-neutral-900">Confirmar Arquivamento</h3>
            <p className="text-xs font-medium text-neutral-600">
              Deseja arquivar este artigo? Ele deixará de aparecer publicamente na Landing Page.
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setArchivingId(null)}
                className="px-4 py-2 rounded-xl border-2 border-black bg-white font-bold text-xs cursor-pointer shadow-[2px_2px_0px_#000]"
              >
                Cancelar
              </button>
              <button
                onClick={() => handleArchive(archivingId)}
                disabled={isActionLoading}
                className="tucky-admin-btn-rose flex items-center gap-2 px-4 py-2 rounded-xl border-2 border-black bg-rose-300 hover:bg-rose-400 text-neutral-900 font-black text-xs uppercase tracking-wider cursor-pointer shadow-[2px_2px_0px_#000]"
              >
                {isActionLoading && <Loader2 size={14} className="animate-spin" />}
                Confirmar Arquivamento
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
