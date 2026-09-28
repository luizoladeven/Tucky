import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Play, RotateCcw, Check, Bookmark, Sparkles, Folder, Tag, Search, ArrowRight } from 'lucide-react';
import { TuckyMascot } from '../TuckyMascot';
import { HighlighterScribble, SmileySticker, StickerBadge } from './LandingStickers';

interface LiveSimulatorSectionProps {
  isBR: boolean;
  onGetStarted: () => void;
}

interface DemoPreset {
  id: string;
  label: string;
  url: string;
  title: string;
  domain: string;
  collection: string;
  collectionColor: string;
  collectionIcon: string;
  tag: string;
  type: string;
}

export const LiveSimulatorSection: React.FC<LiveSimulatorSectionProps> = ({ isBR, onGetStarted }) => {
  const presets: DemoPreset[] = [
    {
      id: 'cookie',
      label: isBR ? '🍪 Receita do Reels' : '🍪 Reels Recipe',
      url: 'instagram.com/reel/C7m891CookiePistache',
      title: isBR ? 'Cookie de Pistache com Chocolate Branco' : 'Pistachio White Chocolate Cookie',
      domain: 'instagram.com',
      collection: isBR ? 'Receitas & Cafés' : 'Recipes & Cafes',
      collectionColor: '#FFC400',
      collectionIcon: '🥐',
      tag: '#receitas',
      type: 'Vídeo',
    },
    {
      id: 'github',
      label: isBR ? '⚡ Repositório GitHub' : '⚡ GitHub Repo',
      url: 'github.com/tucky-app/awesome-design-tokens',
      title: 'Awesome Design Tokens & Editorial Specimen 2026',
      domain: 'github.com',
      collection: isBR ? 'Dev & Tools' : 'Dev & Tools',
      collectionColor: '#4E82FF',
      collectionIcon: '💻',
      tag: '#tools',
      type: 'GitHub',
    },
    {
      id: 'article',
      label: isBR ? '📖 Artigo Longo' : '📖 Deep Read Article',
      url: 'theatlantic.com/magazine/archive/future-of-attention',
      title: isBR ? 'A Economia da Atenção e a Memória Digital' : 'The Economy of Attention and Digital Memory',
      domain: 'theatlantic.com',
      collection: isBR ? 'Artigos Longos' : 'Long Reads',
      collectionColor: '#35C96B',
      collectionIcon: '📚',
      tag: '#must-read',
      type: 'Artigo',
    },
  ];

  const [activePreset, setActivePreset] = useState<DemoPreset>(presets[0]);
  const [step, setStep] = useState<number>(4); // default completed view
  const [isSimulating, setIsSimulating] = useState(false);

  const runSimulation = (preset: DemoPreset) => {
    setActivePreset(preset);
    setIsSimulating(true);
    setStep(1);

    setTimeout(() => setStep(2), 600);
    setTimeout(() => setStep(3), 1200);
    setTimeout(() => {
      setStep(4);
      setIsSimulating(false);
    }, 1800);
  };

  return (
    <section className="py-20 md:py-32 bg-white border-b-3 border-black relative overflow-hidden">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-black uppercase tracking-widest text-[#F53B78] block mb-2">
            {isBR ? 'Demonstração em Tempo Real' : 'Real-Time Simulation'}
          </span>
          <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-neutral-900 leading-tight">
            {isBR ? (
              <>
                Do link esquecido à{' '}
                <span className="relative inline-block text-[#35C96B]">
                  biblioteca pronta.
                  <HighlighterScribble color="#FFC400" />
                </span>
              </>
            ) : (
              <>
                From lost link to{' '}
                <span className="relative inline-block text-[#35C96B]">
                  curated vault.
                  <HighlighterScribble color="#FFC400" />
                </span>
              </>
            )}
          </h2>
          <p className="mt-3 text-base sm:text-lg font-bold text-neutral-600">
            {isBR
              ? 'Escolha um tipo de link abaixo e veja a mágica do Tucky acontecer:'
              : 'Choose a link below and watch Tucky work its magic:'}
          </p>
        </div>

        {/* Presets picker */}
        <div className="flex items-center justify-center gap-2 sm:gap-3 flex-wrap mb-8">
          {presets.map((preset) => (
            <button
              key={preset.id}
              onClick={() => runSimulation(preset)}
              className={`px-4 py-2 rounded-xl border-2 border-black font-black text-xs sm:text-sm shadow-[2px_2px_0px_#111111] transition-all cursor-pointer ${
                activePreset.id === preset.id
                  ? 'bg-[#FFC400] text-black -translate-y-0.5'
                  : 'bg-white hover:bg-neutral-100 text-neutral-800'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        {/* Live Simulator Window */}
        <div className="rounded-3xl border-3 border-black bg-[#FCF8ED] p-4 sm:p-8 shadow-[8px_8px_0px_#111111] relative">
          {/* Top Browser Pill Header */}
          <div className="flex items-center justify-between pb-4 border-b-2 border-black mb-6">
            <div className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded-full border border-black bg-[#F53B78]" />
              <span className="w-3.5 h-3.5 rounded-full border border-black bg-[#FFC400]" />
              <span className="w-3.5 h-3.5 rounded-full border border-black bg-[#35C96B]" />
            </div>
            <div className="px-4 py-1 rounded-full border-2 border-black bg-white text-xs font-mono font-bold text-neutral-600 truncate max-w-[200px] sm:max-w-xs">
              https://{activePreset.url}
            </div>
            <div className="flex items-center gap-1.5 text-xs font-black text-neutral-600">
              <TuckyMascot size={20} expression="happy" />
              <span className="hidden sm:inline">Tucky Engine</span>
            </div>
          </div>

          {/* Stepper tracker */}
          <div className="grid grid-cols-4 gap-2 mb-8 text-center text-xs font-black">
            <div className={`p-2 rounded-xl border-2 border-black transition-all ${step >= 1 ? 'bg-[#FFC400]' : 'bg-white text-neutral-400'}`}>
              1. {isBR ? 'Link Colado' : 'Link Pasted'}
            </div>
            <div className={`p-2 rounded-xl border-2 border-black transition-all ${step >= 2 ? 'bg-[#4E82FF] text-white' : 'bg-white text-neutral-400'}`}>
              2. {isBR ? 'Preview Gerado' : 'Preview Extracted'}
            </div>
            <div className={`p-2 rounded-xl border-2 border-black transition-all ${step >= 3 ? 'bg-[#F53B78] text-white' : 'bg-white text-neutral-400'}`}>
              3. {isBR ? 'Na Coleção' : 'In Collection'}
            </div>
            <div className={`p-2 rounded-xl border-2 border-black transition-all ${step >= 4 ? 'bg-[#35C96B] text-black' : 'bg-white text-neutral-400'}`}>
              4. {isBR ? 'Indexado' : 'Indexed'}
            </div>
          </div>

          {/* Result Card Presentation */}
          <div className="max-w-xl mx-auto rounded-2xl border-3 border-black bg-white p-5 shadow-[4px_4px_0px_#111111]">
            <div className="flex items-start gap-4">
              <div
                className="w-14 h-14 rounded-2xl border-2 border-black flex items-center justify-center text-2xl shrink-0 shadow-[2px_2px_0px_#111111]"
                style={{ backgroundColor: activePreset.collectionColor }}
              >
                {activePreset.collectionIcon}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-neutral-500 truncate">
                    {activePreset.domain}
                  </span>
                  <span className="text-[10px] font-black px-2 py-0.5 rounded-full border border-black bg-neutral-100">
                    {activePreset.type}
                  </span>
                </div>

                <h4 className="text-base sm:text-lg font-black text-neutral-900 mt-1 leading-snug truncate">
                  {activePreset.title}
                </h4>

                <div className="mt-3 flex items-center gap-2 flex-wrap">
                  <span
                    className="inline-flex items-center gap-1 text-[11px] font-black px-2.5 py-0.5 rounded-lg border border-black shadow-[1px_1px_0px_#111111]"
                    style={{ backgroundColor: activePreset.collectionColor }}
                  >
                    <Folder size={11} />
                    <span>{activePreset.collection}</span>
                  </span>

                  <span className="inline-flex items-center gap-1 text-[11px] font-black px-2.5 py-0.5 rounded-lg border border-black bg-[#FCF8ED]">
                    <Tag size={11} />
                    <span>{activePreset.tag}</span>
                  </span>

                  <span className="text-[11px] font-bold text-[#35C96B] ml-auto flex items-center gap-1">
                    <Check size={14} strokeWidth={3} />
                    {isBR ? 'Pronto para busca' : 'Ready for search'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Prompt below simulator */}
          <div className="mt-8 text-center">
            <button
              onClick={onGetStarted}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl border-2 border-black bg-[#FFC400] text-sm font-black shadow-[3px_3px_0px_#111111] hover:bg-[#ffd033] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all cursor-pointer"
            >
              <span>{isBR ? 'Tuckar meus links reais agora' : 'Tuck my real links now'}</span>
              <ArrowRight size={16} strokeWidth={3} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
