import React, { useState } from 'react';
import { 
  Bookmark, 
  Search, 
  Folder, 
  Plus, 
  Sparkles, 
  Lock, 
  ShieldCheck, 
  Smartphone, 
  Globe, 
  Heart, 
  CheckCircle2, 
  ArrowRight,
  Crown,
  Share2,
  Trash2,
  ExternalLink,
  Settings,
  X
} from 'lucide-react';

interface LinkItem {
  id: string;
  title: string;
  url: string;
  folder: string;
  tags: string[];
  createdAt: string;
}

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [activeTab, setActiveTab] = useState<'library' | 'landing' | 'pricing'>('landing');
  const [showPricingModal, setShowPricingModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFolder, setSelectedFolder] = useState('Todos');

  const [links, setLinks] = useState<LinkItem[]>([
    { id: '1', title: 'Documentação do Tailwind CSS v4', url: 'https://tailwindcss.com', folder: 'Desenvolvimento', tags: ['css', 'docs'], createdAt: '2026-10-10' },
    { id: '2', title: 'Guia de API do Google Gemini', url: 'https://ai.google.dev', folder: 'IA', tags: ['ai', 'google'], createdAt: '2026-10-09' },
    { id: '3', title: 'Inspiration Design System', url: 'https://dribbble.com', folder: 'Design', tags: ['ui', 'ux'], createdAt: '2026-10-08' },
  ]);

  const [newTitle, setNewTitle] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newFolder, setNewFolder] = useState('Geral');
  const [showAddModal, setShowAddModal] = useState(false);

  const folders = ['Todos', 'Desenvolvimento', 'IA', 'Design', 'Geral'];

  const handleAddLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle || !newUrl) return;
    const item: LinkItem = {
      id: Date.now().toString(),
      title: newTitle,
      url: newUrl.startsWith('http') ? newUrl : `https://${newUrl}`,
      folder: newFolder,
      tags: ['favorito'],
      createdAt: new Date().toISOString().split('T')[0]
    };
    setLinks([item, ...links]);
    setNewTitle('');
    setNewUrl('');
    setShowAddModal(false);
  };

  const filteredLinks = links.filter(link => {
    const matchesSearch = link.title.toLowerCase().includes(searchQuery.toLowerCase()) || link.url.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFolder = selectedFolder === 'Todos' || link.folder === selectedFolder;
    return matchesSearch && matchesFolder;
  });

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-slate-200 px-4 lg:px-8 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => setActiveTab('landing')}>
          <div className="w-10 h-10 bg-amber-400 rounded-xl flex items-center justify-center shadow-md border-2 border-slate-900 font-black text-xl text-slate-900">
            T
          </div>
          <div>
            <h1 className="font-black text-xl tracking-tight text-slate-900">Tucky</h1>
            <p className="text-xs text-slate-500 font-medium">Salve agora. Encontre na hora.</p>
          </div>
        </div>

        <nav className="hidden md:flex items-center gap-6 font-medium text-sm text-slate-600">
          <button onClick={() => setActiveTab('landing')} className={`hover:text-slate-900 transition ${activeTab === 'landing' ? 'text-pink-600 font-bold' : ''}`}>Início</button>
          <button onClick={() => setActiveTab('library')} className={`hover:text-slate-900 transition ${activeTab === 'library' ? 'text-pink-600 font-bold' : ''}`}>Minha Biblioteca</button>
          <button onClick={() => setShowPricingModal(true)} className="flex items-center gap-1.5 text-amber-600 font-bold bg-amber-50 px-3 py-1.5 rounded-full border border-amber-200 hover:bg-amber-100 transition">
            <Crown className="w-4 h-4 fill-amber-500 text-amber-500" />
            Tucky Pro
          </button>
        </nav>

        <div className="flex items-center gap-3">
          {isLoggedIn ? (
            <div className="flex items-center gap-3">
              <button onClick={() => setActiveTab('library')} className="bg-slate-900 text-white px-4 py-2 rounded-xl text-sm font-bold hover:bg-slate-800 transition">
                Abrir App
              </button>
              <button onClick={() => setIsLoggedIn(false)} className="text-slate-500 hover:text-slate-900 text-sm font-medium">
                Sair
              </button>
            </div>
          ) : (
            <button onClick={() => { setIsLoggedIn(true); setActiveTab('library'); }} className="bg-pink-600 text-white px-5 py-2 rounded-xl text-sm font-bold hover:bg-pink-700 transition shadow-lg shadow-pink-600/20">
              Entrar com Google
            </button>
          )}
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1">
        {activeTab === 'landing' && (
          <div className="max-w-6xl mx-auto px-4 py-12 lg:py-20 flex flex-col items-center text-center">
            <div className="inline-flex items-center gap-2 bg-pink-50 border border-pink-200 px-4 py-1.5 rounded-full text-pink-700 text-xs font-bold mb-6 animate-pulse">
              <Sparkles className="w-4 h-4" /> Nova versão com Sincronização Inteligente & IA
            </div>
            <h2 className="text-4xl lg:text-6xl font-black tracking-tight text-slate-900 max-w-3xl leading-tight mb-6">
              Salve agora. <span className="text-pink-600">Encontre na hora</span> que precisar.
            </h2>
            <p className="text-lg lg:text-xl text-slate-600 max-w-2xl mb-10">
              Sua nuvem privada com criptografia de ponta-a-ponta, organização inteligente por pastas e busca instantânea em todos os seus dispositivos.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 w-full justify-center mb-16">
              <button onClick={() => { setIsLoggedIn(true); setActiveTab('library'); }} className="bg-pink-600 text-white px-8 py-4 rounded-2xl font-bold text-lg hover:bg-pink-700 transition shadow-xl shadow-pink-600/25 flex items-center justify-center gap-2">
                Começar Gratuitamente <ArrowRight className="w-5 h-5" />
              </button>
              <button onClick={() => setShowPricingModal(true)} className="bg-white border-2 border-slate-200 text-slate-800 px-8 py-4 rounded-2xl font-bold text-lg hover:bg-slate-50 transition flex items-center justify-center gap-2">
                <Crown className="w-5 h-5 text-amber-500 fill-amber-500" /> Ver Planos Pro
              </button>
            </div>

            {/* Features Grid */}
            <div className="grid md:grid-cols-3 gap-6 w-full text-left mt-8">
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mb-4">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-lg mb-2">Privacidade Total</h3>
                <p className="text-slate-600 text-sm">Criptografia de ponta-a-ponta. Seus links e notas pertencem apenas a você.</p>
              </div>
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                <div className="w-12 h-12 bg-pink-50 text-pink-600 rounded-2xl flex items-center justify-center mb-4">
                  <Search className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-lg mb-2">Busca Instantânea</h3>
                <p className="text-slate-600 text-sm">Encontre qualquer link salvo em milissegundos usando filtros inteligentes por tags e pastas.</p>
              </div>
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center mb-4">
                  <Smartphone className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-lg mb-2">Sincronização iOS & Android</h3>
                <p className="text-slate-600 text-sm">Acesse seus favoritos no celular, tablet ou computador com PWA ultrarrápido.</p>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'library' && (
          <div className="max-w-6xl mx-auto px-4 py-8">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8">
              <div>
                <h2 className="text-2xl font-black text-slate-900">Sua Biblioteca</h2>
                <p className="text-sm text-slate-500">Gerencie e organize seus links salvos</p>
              </div>
              <button onClick={() => setShowAddModal(true)} className="bg-pink-600 text-white px-5 py-2.5 rounded-xl font-bold text-sm hover:bg-pink-700 transition flex items-center gap-2 shadow-md shadow-pink-600/20">
                <Plus className="w-4 h-4" /> Novo Link
              </button>
            </div>

            {/* Search and Filter */}
            <div className="flex flex-col sm:flex-row gap-4 mb-6">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-3 w-5 h-5 text-slate-400" />
                <input 
                  type="text" 
                  placeholder="Pesquisar links por título ou URL..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl pl-11 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-pink-500/20 focus:border-pink-500"
                />
              </div>
              <div className="flex gap-2 overflow-x-auto pb-2 sm:pb-0">
                {folders.map(folder => (
                  <button
                    key={folder}
                    onClick={() => setSelectedFolder(folder)}
                    className={`px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition ${selectedFolder === folder ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'}`}
                  >
                    {folder}
                  </button>
                ))}
              </div>
            </div>

            {/* Links List */}
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredLinks.map(link => (
                <div key={link.id} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700">{link.folder}</span>
                      <span className="text-xs text-slate-400">{link.createdAt}</span>
                    </div>
                    <h3 className="font-bold text-slate-900 text-base mb-1 line-clamp-1">{link.title}</h3>
                    <a href={link.url} target="_blank" rel="noreferrer" className="text-xs text-pink-600 hover:underline flex items-center gap-1 mb-4 truncate">
                      {link.url} <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs text-slate-500">
                    <div className="flex gap-1.5">
                      {link.tags.map(tag => (
                        <span key={tag} className="bg-slate-50 text-slate-600 px-2 py-0.5 rounded-md">#{tag}</span>
                      ))}
                    </div>
                    <button 
                      onClick={() => setLinks(links.filter(l => l.id !== link.id))}
                      className="text-slate-400 hover:text-red-600 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {filteredLinks.length === 0 && (
              <div className="text-center py-16 bg-white border border-slate-200 rounded-3xl mt-4">
                <Bookmark className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <h3 className="font-bold text-slate-700 text-lg mb-1">Nenhum link encontrado</h3>
                <p className="text-slate-500 text-sm">Adicione seu primeiro link clicando no botão acima.</p>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Add Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-black text-xl text-slate-900">Adicionar Novo Link</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-900">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddLink} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Título</label>
                <input 
                  type="text" 
                  placeholder="Ex: Documentação React"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-pink-500/20 focus:border-pink-500"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">URL (Link)</label>
                <input 
                  type="text" 
                  placeholder="https://exemplo.com"
                  value={newUrl}
                  onChange={(e) => setNewUrl(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-pink-500/20 focus:border-pink-500"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Pasta</label>
                <select 
                  value={newFolder}
                  onChange={(e) => setNewFolder(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-pink-500/20 focus:border-pink-500"
                >
                  {folders.filter(f => f !== 'Todos').map(f => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowAddModal(false)} className="flex-1 bg-slate-100 text-slate-700 py-2.5 rounded-xl font-bold text-sm hover:bg-slate-200 transition">
                  Cancelar
                </button>
                <button type="submit" className="flex-1 bg-pink-600 text-white py-2.5 rounded-xl font-bold text-sm hover:bg-pink-700 transition shadow-lg shadow-pink-600/20">
                  Salvar Link
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Pricing / Pro Modal */}
      {showPricingModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 lg:p-8 shadow-2xl border border-slate-200 relative overflow-hidden">
            <button onClick={() => setShowPricingModal(false)} className="absolute right-5 top-5 text-slate-400 hover:text-slate-900">
              <X className="w-5 h-5" />
            </button>
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-amber-100 text-amber-600 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-inner">
                <Crown className="w-8 h-8 fill-amber-500 text-amber-500" />
              </div>
              <h3 className="font-black text-2xl text-slate-900">Tucky Pro</h3>
              <p className="text-slate-500 text-sm">Desbloqueie recursos avançados de sincronização e IA</p>
            </div>
            
            <div className="space-y-3 mb-8">
              <div className="flex items-center gap-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
                <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0" />
                <span className="text-sm font-medium text-slate-700">Pastas ilimitadas e subpastas inteligentes</span>
              </div>
              <div className="flex items-center gap-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
                <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0" />
                <span className="text-sm font-medium text-slate-700">Busca semântica avançada com IA</span>
              </div>
              <div className="flex items-center gap-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
                <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0" />
                <span className="text-sm font-medium text-slate-700">Backup automático na nuvem com criptografia</span>
              </div>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-center mb-6">
              <span className="text-xs uppercase font-extrabold text-amber-700 tracking-wider">Oferta Especial</span>
              <div className="text-3xl font-black text-slate-900 mt-1">R$ 19,90 <span className="text-sm font-normal text-slate-500">/ mês</span></div>
            </div>

            <button onClick={() => { setShowPricingModal(false); alert('Parabéns! Você assinou o Tucky Pro com sucesso.'); }} className="w-full bg-slate-900 text-white py-3.5 rounded-2xl font-bold hover:bg-slate-800 transition shadow-xl">
              Assinar Agora
            </button>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-6 px-4 text-center text-xs text-slate-500">
        <p>© 2026 Tucky. Todos os direitos reservados. Sincronização segura iOS & Android.</p>
      </footer>
    </div>
  );
}
