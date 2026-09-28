import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, ArrowDown, Sparkles, Bookmark, Heart, ExternalLink, Check, Hash, Search } from 'lucide-react';
import { TuckyMascot } from '../TuckyMascot';
import { HighlighterScribble, SmileySticker, StarSticker, StickerBadge } from './LandingStickers';

interface LandingHeroProps {
  isBR: boolean;
  onGetStarted: () => void;
  onScrollToStory: () => void;
}

export const LandingHero: React.FC<LandingHeroProps> = ({
  isBR,
  onGetStarted,
  onScrollToStory,
}) => {
  return (
    <section id="top" className="relative overflow-hidden pt-8 pb-16 md:pt-14 md:pb-24">
      {/* Background decorative grid dots */}
      <div
        className="absolute inset-0 opacity-25 pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(#111111 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Floating stickers in background */}
        <div className="hidden lg:block absolute -top-4 right-12 pointer-events-none animate-float-subtle">
          <SmileySticker color="#F53B78" size={48} rotate={12} expression="happy" />
        </div>
        <div className="hidden sm:block absolute top-28 left-6 pointer-events-none">
          <StarSticker color="#FFC400" size={36} rotate={-15} />
        </div>
        <div className="hidden md:block absolute top-1/2 right-4 pointer-events-none">
          <SmileySticker color="#35C96B" size={42} rotate={-8} expression="wink" />
        </div>

        {/* Top badge pill */}
        <div className="flex justify-center md:justify-start mb-6">
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border-2 border-black bg-white shadow-[2px_2px_0px_#111111] text-xs font-black uppercase tracking-wider"
          >
            <span className="w-2.5 h-2.5 rounded-full bg-[#35C96B] border border-black animate-pulse" />
            <span>{isBR ? 'O fim do caos nos seus links' : 'The end of lost bookmarks'}</span>
            <span className="text-[#F53B78]">★</span>
          </motion.div>
        </div>

        {/* Grid layout: Left is massive editorial typography, Right is expressive live collage */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          {/* Text column (7 cols) */}
          <div className="lg:col-span-7 flex flex-col items-center md:items-start text-center md:text-left">
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-4xl sm:text-6xl md:text-7xl lg:text-[76px] font-black leading-[1.02] tracking-tight text-neutral-900"
            >
              {isBR ? (
                <>
                  Você salva tudo.
                  <br />
                  <span className="relative inline-block mt-1">
                    Menos onde salvou.
                    <HighlighterScribble color="#FFC400" />
                  </span>
                </>
              ) : (
                <>
                  You save everything.
                  <br />
                  <span className="relative inline-block mt-1">
                    Except where you saved it.
                    <HighlighterScribble color="#FFC400" />
                  </span>
                </>
              )}
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="mt-6 text-base sm:text-lg md:text-xl font-bold text-neutral-700 max-w-xl leading-relaxed"
            >
              {isBR
                ? 'Para quem vive salvando vídeos, threads, artigos e prints no WhatsApp, TikTok e Instagram... e semanas depois nunca mais encontra nada.'
                : 'For anyone hoarding videos, threads, articles, and screenshots across WhatsApp, TikTok, and Instagram... only to never find them again.'}
            </motion.p>

            {/* CTAs */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="mt-8 flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto"
            >
              <button
                onClick={onGetStarted}
                className="w-full sm:w-auto flex items-center justify-center gap-2.5 px-8 py-4 rounded-2xl border-3 border-black bg-[#FFC400] text-base md:text-lg font-black text-neutral-900 shadow-[4px_4px_0px_#111111] hover:bg-[#ffd23d] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer group"
              >
                <span>{isBR ? 'Começar grátis' : 'Start for free'}</span>
                <ArrowRight
                  size={20}
                  strokeWidth={3}
                  className="group-hover:translate-x-1 transition-transform"
                />
              </button>

              <button
                onClick={onScrollToStory}
                className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-4 rounded-2xl border-2 border-black bg-white text-sm md:text-base font-black text-neutral-800 shadow-[3px_3px_0px_#111111] hover:bg-neutral-50 active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all cursor-pointer"
              >
                <span>{isBR ? 'Ver como funciona' : 'See how it works'}</span>
                <ArrowDown size={18} strokeWidth={2.5} />
              </button>
            </motion.div>

            {/* Micro reassurance */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
              className="mt-4 flex items-center gap-2 text-xs font-bold text-neutral-500 select-none"
            >
              <Check size={14} className="text-[#35C96B]" strokeWidth={3} />
              <span>
                {isBR
                  ? 'Grátis para começar • Sem cartão de crédito • Web & Celular'
                  : 'Free to start • No credit card required • Web & Mobile'}
              </span>
            </motion.div>
          </div>

          {/* Graphic Collage column (5 cols) */}
          <div className="lg:col-span-5 relative mt-4 lg:mt-0 flex justify-center">
            {/* Visual composition card */}
            <div className="relative w-full max-w-[390px] sm:max-w-[430px]">
              {/* Back card (subtle rotation) */}
              <div className="absolute inset-0 rounded-3xl border-3 border-black bg-[#7448F5] transform rotate-3 translate-x-2 translate-y-3 opacity-90" />

              {/* Main Card */}
              <div className="relative rounded-3xl border-3 border-black bg-white p-4 sm:p-5 shadow-[6px_6px_0px_#111111]">
                {/* Card header with mascot and search simulation */}
                <div className="flex items-center justify-between pb-3 border-b-2 border-black">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl border-2 border-black bg-[#FFC400] flex items-center justify-center shadow-[1px_1px_0px_#111111]">
                      <TuckyMascot size={20} expression="happy" />
                    </div>
                    <span className="font-black text-sm tracking-tight">Tucky Vault</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full border border-black bg-[#F53B78]" />
                    <span className="w-3 h-3 rounded-full border border-black bg-[#FFC400]" />
                    <span className="w-3 h-3 rounded-full border border-black bg-[#35C96B]" />
                  </div>
                </div>

                {/* Instant search pill */}
                <div className="mt-3 flex items-center gap-2 px-3 py-2 rounded-xl border-2 border-black bg-neutral-100 text-xs font-bold text-neutral-600">
                  <Search size={14} className="text-neutral-500" />
                  <span>{isBR ? 'Buscar entre 284 links salvos...' : 'Search among 284 saved links...'}</span>
                  <span className="ml-auto text-[10px] px-1.5 py-0.5 rounded bg-white border border-black/30">
                    ⌘K
                  </span>
                </div>

                {/* Collection folder cards stack */}
                <div className="mt-3 space-y-2.5">
                  {/* Item 1: Receitas / Design tools */}
                  <div className="rounded-2xl border-2 border-black p-3 bg-[#FCF8ED] shadow-[2px_2px_0px_#111111] flex items-start gap-3 hover:-translate-y-0.5 transition-transform">
                    <div className="w-10 h-10 rounded-xl border-2 border-black bg-[#F53B78] flex items-center justify-center text-white shrink-0 shadow-[1px_1px_0px_#111111]">
                      <Bookmark size={18} strokeWidth={2.5} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black text-neutral-900 truncate">
                          {isBR ? 'Receita Pistache do Reels' : 'OpenSource Shader Studio'}
                        </span>
                        <span className="text-[10px] font-bold text-[#F53B78] bg-rose-100 px-1.5 py-0.5 rounded-md border border-rose-300">
                          {isBR ? 'Vídeo' : 'Tool'}
                        </span>
                      </div>
                      <span className="text-[11px] font-medium text-neutral-500 block truncate">
                        instagram.com/reel/C8a9f...
                      </span>
                      <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] font-black px-2 py-0.5 rounded-full border border-black bg-[#FFC400]">
                          #receitas
                        </span>
                        <span className="text-[10px] font-bold text-neutral-500">
                          {isBR ? 'Salvo há 2 dias' : 'Saved 2 days ago'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Item 2: Dev / Tech */}
                  <div className="rounded-2xl border-2 border-black p-3 bg-[#FCF8ED] shadow-[2px_2px_0px_#111111] flex items-start gap-3 hover:-translate-y-0.5 transition-transform">
                    <div className="w-10 h-10 rounded-xl border-2 border-black bg-[#4E82FF] flex items-center justify-center text-white shrink-0 shadow-[1px_1px_0px_#111111]">
                      <ExternalLink size={18} strokeWidth={2.5} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black text-neutral-900 truncate">
                          {isBR ? 'Guia de Tipografia Brutalista' : 'Awesome LLM Agents Guide'}
                        </span>
                        <span className="text-[10px] font-bold text-[#4E82FF] bg-blue-100 px-1.5 py-0.5 rounded-md border border-blue-300">
                          {isBR ? 'Artigo' : 'GitHub'}
                        </span>
                      </div>
                      <span className="text-[11px] font-medium text-neutral-500 block truncate">
                        type-brutalist.design/specimen
                      </span>
                      <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] font-black px-2 py-0.5 rounded-full border border-black bg-[#35C96B]">
                          #design
                        </span>
                        <span className="text-[10px] font-bold text-neutral-500">
                          {isBR ? 'Coleção "Inspirações"' : 'In "Inspirations"'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Floating mascot dialogue tag at bottom corner */}
                <div className="mt-3 flex items-center gap-2 pt-2 border-t-2 border-neutral-200">
                  <TuckyMascot size={28} expression="happy" />
                  <div className="text-[11px] font-black text-neutral-800 bg-[#FFC400]/40 px-2.5 py-1 rounded-lg border border-black/20">
                    {isBR ? '“Achei em 0.02 segundos!”' : '“Found it in 0.02 seconds!”'}
                  </div>
                </div>
              </div>

              {/* Floating stickers pinned to card */}
              <div className="absolute -bottom-4 -left-4 sm:-left-6">
                <StickerBadge color="#35C96B" rotate={-8}>
                  ⚡ {isBR ? 'Tudo na mão' : 'Never lose again'}
                </StickerBadge>
              </div>
              <div className="absolute -top-3 -right-3 sm:-right-4">
                <StickerBadge color="#F53B78" rotate={10} className="text-white">
                  ♥ {isBR ? 'Zero abas perdidas' : '0 lost tabs'}
                </StickerBadge>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
