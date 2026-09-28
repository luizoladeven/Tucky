import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  FolderHeart,
  BookOpen,
  Search,
  Share2,
  Lock,
  Tag,
  CheckCircle2,
  ExternalLink,
  Sparkles,
  ArrowRight,
  Flame,
} from 'lucide-react';
import { TuckyMascot } from '../TuckyMascot';
import { HighlighterScribble, SmileySticker, StarSticker, StickerBadge } from './LandingStickers';

interface FolderFeaturesSectionProps {
  isBR: boolean;
  onGetStarted: () => void;
}

export const FolderFeaturesSection: React.FC<FolderFeaturesSectionProps> = ({
  isBR,
  onGetStarted,
}) => {
  const [activeTab, setActiveTab] = useState<number>(0);

  const features = [
    {
      id: 'collections',
      tabTitle: isBR ? '01. Coleções & Subcoleções' : '01. Collections & Folders',
      title: isBR ? 'Pastas visuais que você realmente quer abrir.' : 'Visual folders you actually want to open.',
      color: '#FFC400',
      tagColor: '#111111',
      textColor: 'text-neutral-900',
      badge: isBR ? 'Organização Real' : 'True Organization',
      description: isBR
        ? 'Chega de pastinhas cinzas tristes do Chrome. No Tucky você cria coleções com cores vivas, ícones temáticos e subcoleções organizadas de até 10 links para manter o foco afiado.'
        : 'Say goodbye to depressing grey browser folders. In Tucky, create vibrant collections with custom icons, color palettes, and clean subcollections (up to 10 links each) to keep your focus sharp.',
      bullets: isBR
        ? ['Cores vibrantes e ícones para cada área da vida', 'Subcoleções para projetos e temas específicos', 'Reordene links e coleções por drag & drop']
        : ['Vibrant colors and custom icons for every life topic', 'Subcollections for specific projects and ideas', 'Drag & drop reordering anytime'],
      previewType: 'collections',
    },
    {
      id: 'reader',
      tabTitle: isBR ? '02. Deck Reader & Previews' : '02. Deck Reader & Previews',
      title: isBR ? 'Veja o conteúdo sem abrir 40 abas.' : 'Preview content without opening 40 tabs.',
      color: '#F53B78',
      tagColor: '#FFFFFF',
      textColor: 'text-white',
      badge: isBR ? 'Foco Zen' : 'Zen Focus',
      description: isBR
        ? 'O Tucky busca automaticamente a thumbnail, o favicon e o título de qualquer link colado. Com o Deck Reader, você navega pelos seus links como se fossem cartas de um baralho.'
        : 'Tucky automatically fetches thumbnails, favicons, and clean titles for every saved link. With Deck Reader, browse your links like cards in a physical deck.',
      bullets: isBR
        ? ['Extração automática de título e thumbnail', 'Modo Deck Reader focado para leitura rápida', 'Proteção contra distração de abas infinitas']
        : ['Auto title & thumbnail extraction', 'Focused Deck Reader mode for swift skimming', 'Protection against tab distraction fatigue'],
      previewType: 'reader',
    },
    {
      id: 'search',
      tabTitle: isBR ? '03. Busca & Tags' : '03. Search & Tags',
      title: isBR ? 'Ache qualquer coisa em 0.03 segundos.' : 'Find anything in 0.03 seconds.',
      color: '#7448F5',
      tagColor: '#FFFFFF',
      textColor: 'text-white',
      badge: isBR ? 'Busca Instantânea' : 'Instant Search',
      description: isBR
        ? 'Você lembra que salvou uma receita ou um código há 5 meses, mas não lembra o título? Digite duas letras ou clique na tag correspondente e o Tucky filtra tudo no ato.'
        : 'Remember you saved a recipe or a GitHub repository 5 months ago, but forgot the title? Type two letters or click a tag, and Tucky brings it to your screen instantly.',
      bullets: isBR
        ? ['Busca instantânea client-side sem recarregar tela', 'Tags personalizadas coloridas por link', 'Filtros rápidos por coleção e data']
        : ['Zero-lag instant client search', 'Color-coded custom tags per link', 'Quick filters by collection, type, and date'],
      previewType: 'search',
    },
    {
      id: 'cloud',
      tabTitle: isBR ? '04. Nuvem & Compartilhamento' : '04. Cloud & Sharing',
      title: isBR ? 'Nuvem criptografada ou links públicos.' : 'Encrypted cloud or shareable links.',
      color: '#35C96B',
      tagColor: '#111111',
      textColor: 'text-neutral-900',
      badge: isBR ? 'Privacidade & Sync' : 'Privacy & Sync',
      description: isBR
        ? 'Seus links salvos com segurança na sua conta privada. Acesse no celular (PWA), no tablet ou no computador. E quando quiser mostrar uma curadoria para amigos, gere um link público elegante.'
        : 'Your links stored securely in your private cloud account. Access on mobile (PWA), tablet, or desktop. And whenever you want to share a curated list with friends, generate a gorgeous public link.',
      bullets: isBR
        ? ['Sincronização em tempo real entre todos os aparelhos', 'Compartilhe coleções com link público bonito', 'Criptografia segura com autenticação rápida']
        : ['Real-time sync across desktop, tablet, and mobile', 'Share curated collections with beautiful public links', 'Rock-solid security and fast authentication'],
      previewType: 'cloud',
    },
  ];

  return (
    <section id="features" className="py-20 md:py-32 bg-[#FCF8ED] border-b-3 border-black relative overflow-hidden">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-14">
          <div className="inline-flex items-center gap-2 mb-3">
            <SmileySticker color="#F53B78" size={32} rotate={-10} expression="happy" />
            <span className="text-xs font-black uppercase tracking-widest text-neutral-800 bg-white border-2 border-black px-3 py-1 rounded-full shadow-[2px_2px_0px_#111111]">
              {isBR ? 'Mecânicas Principais' : 'Core Mechanics'}
            </span>
          </div>

          <h2 className="text-3xl sm:text-5xl md:text-6xl font-black tracking-tight text-neutral-900 leading-tight">
            {isBR ? (
              <>
                Como o Tucky transforma o seu{' '}
                <span className="relative inline-block">
                  caos em biblioteca.
                  <HighlighterScribble color="#FFC400" />
                </span>
              </>
            ) : (
              <>
                How Tucky turns your{' '}
                <span className="relative inline-block">
                  chaos into a vault.
                  <HighlighterScribble color="#FFC400" />
                </span>
              </>
            )}
          </h2>
          <p className="mt-4 text-base sm:text-lg font-bold text-neutral-600">
            {isBR
              ? 'Quatro superpoderes para nunca mais perder nenhuma inspiração da web.'
              : 'Four superpowers to ensure you never lose web inspiration again.'}
          </p>
        </div>

        {/* Tab Buttons (Folder-Tabs on Top) */}
        <div className="flex items-end gap-1 sm:gap-2 overflow-x-auto pb-0.5 no-scrollbar">
          {features.map((item, idx) => {
            const isActive = activeTab === idx;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(idx)}
                className={`shrink-0 px-4 sm:px-6 py-3 rounded-t-2xl border-t-3 border-x-3 border-black font-black text-xs sm:text-sm tracking-tight transition-all cursor-pointer relative ${
                  isActive
                    ? 'shadow-[0px_-2px_0px_#111111] z-20 translate-y-[2px]'
                    : 'bg-neutral-200/80 hover:bg-neutral-300 text-neutral-600'
                }`}
                style={{
                  backgroundColor: isActive ? item.color : undefined,
                  color: isActive ? (item.color === '#7448F5' || item.color === '#F53B78' ? '#FFFFFF' : '#111111') : undefined,
                }}
              >
                {item.tabTitle}
              </button>
            );
          })}
        </div>

        {/* Main Folder Body Card */}
        {features.map((feature, idx) => {
          if (idx !== activeTab) return null;
          return (
            <motion.div
              key={feature.id}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className="rounded-b-3xl rounded-tr-3xl border-3 border-black p-6 sm:p-10 shadow-[8px_8px_0px_#111111] relative overflow-hidden"
              style={{ backgroundColor: feature.color }}
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                {/* Text description (6 cols) */}
                <div className="lg:col-span-7">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border-2 border-black bg-white text-xs font-black text-neutral-900 shadow-[2px_2px_0px_#111111] mb-4">
                    <Flame size={14} className="text-[#F53B78]" />
                    <span>{feature.badge}</span>
                  </div>

                  <h3 className={`text-2xl sm:text-4xl font-black leading-tight tracking-tight ${feature.textColor}`}>
                    {feature.title}
                  </h3>

                  <p className={`mt-4 text-base sm:text-lg font-semibold leading-relaxed ${feature.color === '#7448F5' || feature.color === '#F53B78' ? 'text-white/90' : 'text-neutral-800'}`}>
                    {feature.description}
                  </p>

                  <div className="mt-6 space-y-2.5">
                    {feature.bullets.map((bullet, bIdx) => (
                      <div key={bIdx} className="flex items-center gap-2.5">
                        <div className="w-5 h-5 rounded-full border-2 border-black bg-white flex items-center justify-center shrink-0">
                          <CheckCircle2 size={13} className="text-[#35C96B]" strokeWidth={3} />
                        </div>
                        <span className={`text-sm font-bold ${feature.color === '#7448F5' || feature.color === '#F53B78' ? 'text-white' : 'text-neutral-900'}`}>
                          {bullet}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-8">
                    <button
                      onClick={onGetStarted}
                      className="flex items-center gap-2 px-6 py-3 rounded-2xl border-2 border-black bg-white text-neutral-900 text-sm font-black shadow-[3px_3px_0px_#111111] hover:bg-neutral-50 active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all cursor-pointer"
                    >
                      <span>{isBR ? 'Ver no app' : 'Try in app'}</span>
                      <ArrowRight size={16} strokeWidth={3} />
                    </button>
                  </div>
                </div>

                {/* Visual Demonstration Mockup (5 cols) */}
                <div className="lg:col-span-5 flex justify-center">
                  <div className="w-full max-w-sm rounded-2xl border-3 border-black bg-white p-4 shadow-[4px_4px_0px_#111111]">
                    {feature.previewType === 'collections' && (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between pb-2 border-b-2 border-black">
                          <span className="text-xs font-black text-neutral-900">
                            {isBR ? 'Minhas Coleções' : 'My Collections'}
                          </span>
                          <span className="text-[10px] font-bold bg-[#FFC400] px-2 py-0.5 rounded-full border border-black">
                            {isBR ? '6 ativas' : '6 active'}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="p-2.5 rounded-xl border-2 border-black bg-[#FFC400] shadow-[2px_2px_0px_#111111]">
                            <div className="w-6 h-6 rounded-lg bg-white border border-black flex items-center justify-center text-xs mb-1">
                              🥐
                            </div>
                            <span className="block text-xs font-black truncate">{isBR ? 'Receitas' : 'Recipes'}</span>
                            <span className="text-[10px] font-bold text-neutral-700">14 links</span>
                          </div>
                          <div className="p-2.5 rounded-xl border-2 border-black bg-[#F53B78] text-white shadow-[2px_2px_0px_#111111]">
                            <div className="w-6 h-6 rounded-lg bg-white border border-black flex items-center justify-center text-xs mb-1 text-black">
                              🎨
                            </div>
                            <span className="block text-xs font-black truncate">{isBR ? 'Inspiração' : 'Inspo'}</span>
                            <span className="text-[10px] font-bold text-white/90">28 links</span>
                          </div>
                          <div className="p-2.5 rounded-xl border-2 border-black bg-[#4E82FF] text-white shadow-[2px_2px_0px_#111111]">
                            <div className="w-6 h-6 rounded-lg bg-white border border-black flex items-center justify-center text-xs mb-1 text-black">
                              💻
                            </div>
                            <span className="block text-xs font-black truncate">{isBR ? 'Dev Tools' : 'Dev Tools'}</span>
                            <span className="text-[10px] font-bold text-white/90">42 links</span>
                          </div>
                          <div className="p-2.5 rounded-xl border-2 border-black bg-[#35C96B] shadow-[2px_2px_0px_#111111]">
                            <div className="w-6 h-6 rounded-lg bg-white border border-black flex items-center justify-center text-xs mb-1">
                              📚
                            </div>
                            <span className="block text-xs font-black truncate">{isBR ? 'Artigos' : 'Articles'}</span>
                            <span className="text-[10px] font-bold text-neutral-700">19 links</span>
                          </div>
                        </div>
                      </div>
                    )}

                    {feature.previewType === 'reader' && (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between pb-2 border-b-2 border-black">
                          <span className="text-xs font-black text-neutral-900">Deck Reader 🃏</span>
                          <span className="text-[10px] font-bold text-neutral-500">1 / 18</span>
                        </div>
                        <div className="rounded-xl border-2 border-black p-3 bg-[#FCF8ED]">
                          <div className="w-full h-24 rounded-lg border border-black bg-neutral-200 mb-2 flex items-center justify-center text-xs font-bold text-neutral-500">
                            [ Thumbnail Preview ]
                          </div>
                          <span className="text-xs font-black block truncate">Building Sustainable Web UI</span>
                          <span className="text-[10px] text-neutral-500 block">smashingmagazine.com</span>
                        </div>
                      </div>
                    )}

                    {feature.previewType === 'search' && (
                      <div className="space-y-3">
                        <div className="p-2 rounded-xl border-2 border-black bg-neutral-100 flex items-center gap-2">
                          <Search size={14} className="text-neutral-500" />
                          <span className="text-xs font-black text-neutral-900">pistache</span>
                          <span className="ml-auto text-[10px] font-black text-[#35C96B]">0.02s</span>
                        </div>
                        <div className="rounded-xl border-2 border-black p-2 bg-[#FCF8ED] flex items-center gap-2">
                          <div className="w-8 h-8 rounded-lg bg-[#FFC400] border border-black flex items-center justify-center text-xs">
                            🥐
                          </div>
                          <div className="min-w-0 flex-1">
                            <span className="text-xs font-black block truncate">Receita Torta Pistache</span>
                            <span className="text-[10px] text-neutral-500">tiktok.com/@chef</span>
                          </div>
                        </div>
                      </div>
                    )}

                    {feature.previewType === 'cloud' && (
                      <div className="space-y-3">
                        <div className="flex items-center gap-2 pb-2 border-b-2 border-black">
                          <Lock size={14} className="text-[#35C96B]" />
                          <span className="text-xs font-black text-neutral-900">Vault Seguro & Sync</span>
                        </div>
                        <div className="p-3 rounded-xl border-2 border-black bg-[#FCF8ED] text-xs font-bold space-y-2">
                          <div className="flex items-center justify-between">
                            <span>iPhone (PWA)</span>
                            <span className="text-[#35C96B]">● Sincronizado</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span>MacBook Pro</span>
                            <span className="text-[#35C96B]">● Sincronizado</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span>Link Público</span>
                            <span className="text-[#4E82FF]">tucky.app/share/xyz</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
};
