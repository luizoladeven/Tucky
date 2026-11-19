import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, ArrowRight, Check, Share2 } from 'lucide-react';
import { TuckyMascot } from './TuckyMascot';
import { useI18n } from '../context/I18nContext';

interface OnboardingProps {
  onComplete: () => void;
}

export const Onboarding: React.FC<OnboardingProps> = ({ onComplete }) => {
  const [currentSlide, setCurrentSlide] = useState<number>(0);
  const { t, country } = useI18n();

  const handleNext = () => {
    if (currentSlide < 2) {
      setCurrentSlide(currentSlide + 1);
    } else {
      onComplete();
    }
  };

  const handleBack = () => {
    if (currentSlide > 0) {
      setCurrentSlide(currentSlide - 1);
    }
  };

  const isBR = country === 'BR';

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-[#FAF6EE] text-neutral-900 select-none overflow-y-auto overflow-x-hidden">
      {/* Top Bar navigation */}
      <div className="flex h-16 w-full items-center justify-between px-6 pt-2">
        {currentSlide > 0 ? (
          <button
            onClick={handleBack}
            className="flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-black bg-white shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none"
            aria-label={t.back}
          >
            <ArrowLeft size={20} strokeWidth={2.5} />
          </button>
        ) : (
          <div className="w-11" />
        )}

        {currentSlide < 2 ? (
          <button
            onClick={onComplete}
            className="rounded-xl border-2 border-black bg-white px-4 py-1.5 text-xs font-bold shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none"
          >
            {t.skip}
          </button>
        ) : (
          <div className="w-11" />
        )}
      </div>

      {/* Main Slide Content */}
      <div className="flex-1 flex flex-col items-center justify-between px-6 py-4 max-w-md mx-auto w-full">
        <AnimatePresence mode="wait">
          {/* SLIDE 0: Welcome */}
          {currentSlide === 0 && (
            <motion.div
              key="slide-0"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.25 }}
              className="flex-1 flex flex-col w-full"
            >
              {/* Header section with Mascot */}
              <div className="flex items-start justify-between mb-4">
                <TuckyMascot size={68} withShadow />
                <div className="text-right">
                  <h1 className="text-3xl font-black leading-tight tracking-tight text-neutral-900">
                    {isBR ? 'Bem-vindo' : 'Welcome'} <br />
                    {isBR ? 'ao ' : 'to '}
                    <span className="inline-block rounded-xl border-2 border-black bg-[#FDC835] px-2.5 py-0.5 text-black shadow-[2px_2px_0px_#000000]">
                      Tucky
                    </span>
                    .
                  </h1>
                </div>
              </div>

              <p className="text-sm font-semibold text-neutral-600 mb-6">
                {isBR ? 'Seu gerenciador de favoritos.' : 'Your Bookmark Manager.'}{' '}
                <span className="text-neutral-900 font-bold">
                  {isBR
                    ? 'Mantenha tudo organizado em um só lugar.'
                    : 'Keep everything organized in one place.'}
                </span>
              </p>

              {/* Phone Mockup Preview */}
              <div className="relative mx-auto my-auto w-64 rounded-3xl border-3 border-black bg-white p-3 shadow-[6px_6px_0px_#000000] transform -rotate-1 hover:rotate-0 transition-transform">
                {/* Phone camera notch */}
                <div className="mx-auto mb-2.5 h-3.5 w-20 rounded-full bg-black/10 flex items-center justify-center">
                  <div className="h-1.5 w-1.5 rounded-full bg-black/30" />
                </div>

                <div className="text-left font-black text-xs leading-tight mb-2">
                  {t.headline1}
                  <br />
                  {t.headline2}
                </div>

                {/* Input mockup */}
                <div className="mb-3 flex items-center rounded-lg border-2 border-black bg-neutral-50 px-2 py-1 text-[10px] text-neutral-500">
                  <span># {t.quickSavePlaceholder}</span>
                </div>

                <div className="text-[10px] font-bold text-neutral-700 mb-2">{t.myCollections}</div>

                {/* Mini folder cards grid */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="tucky-onboarding-subcard rounded-xl border-2 border-black bg-white p-2 shadow-[2px_2px_0px_#000000]">
                    <div className="h-4 w-4 rounded-md bg-neutral-200 mb-1" />
                    <div className="text-[9px] font-bold">Geral</div>
                    <div className="text-[8px] text-neutral-500">1 {t.link}</div>
                  </div>
                  <div className="tucky-onboarding-subcard rounded-xl border-2 border-black bg-[#6BCB77]/20 p-2 shadow-[2px_2px_0px_#000000]">
                    <div className="h-4 w-4 rounded-md bg-[#6BCB77] mb-1" />
                    <div className="text-[9px] font-bold">{isBR ? 'Assistir' : 'Must watch'}</div>
                    <div className="text-[8px] text-neutral-500">57 {t.links}</div>
                  </div>
                  <div className="tucky-onboarding-subcard rounded-xl border-2 border-black bg-[#FDC835]/20 p-2 shadow-[2px_2px_0px_#000000]">
                    <div className="h-4 w-4 rounded-md bg-[#FDC835] mb-1" />
                    <div className="text-[9px] font-bold truncate">{isBR ? 'Pesquisa' : 'Research'}</div>
                    <div className="text-[8px] text-neutral-500">24 {t.links}</div>
                  </div>
                  <div className="tucky-onboarding-subcard rounded-xl border-2 border-black bg-[#00D2A0]/20 p-2 shadow-[2px_2px_0px_#000000]">
                    <div className="h-4 w-4 rounded-md bg-[#00D2A0] mb-1" />
                    <div className="text-[9px] font-bold truncate">{isBR ? 'Lugares' : 'Coffee Spots'}</div>
                    <div className="text-[8px] text-neutral-500">7 {t.links}</div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* SLIDE 1: Save in 1 tap */}
          {currentSlide === 1 && (
            <motion.div
              key="slide-1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.25 }}
              className="flex-1 flex flex-col w-full"
            >
              <div className="mb-2">
                <h1 className="text-3xl font-black leading-tight tracking-tight text-neutral-900">
                  {isBR ? 'Salve links' : 'Save links'} <br />
                  {isBR ? 'em ' : 'in '}
                  <span className="inline-block rounded-xl border-2 border-black bg-[#FDC835] px-2.5 py-0.5 text-black shadow-[2px_2px_0px_#000000]">
                    {isBR ? '1 toque' : '1 tap'}
                  </span>
                  .
                </h1>
              </div>

              <p className="text-sm font-semibold text-neutral-600 mb-6">
                {isBR
                  ? 'Compartilhe do Instagram, TikTok, X, Chrome ou de qualquer lugar.'
                  : 'Share from Instagram, TikTok, X, Chrome, or anywhere else.'}
              </p>

              {/* Share Sheet Mockup */}
              <div className="relative mx-auto my-auto w-64 rounded-3xl border-3 border-black bg-white p-4 shadow-[6px_6px_0px_#000000]">
                <div className="flex items-center gap-2.5 border-b border-neutral-200 pb-3 mb-3">
                  <div className="h-10 w-10 rounded-xl bg-amber-100 border border-black flex items-center justify-center text-sm font-bold">
                    🥑
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[11px] font-bold text-neutral-900 truncate">Easy Avocado Toast</p>
                    <p className="text-[9px] text-neutral-500">instagram.com</p>
                  </div>
                </div>

                <div className="text-[10px] font-bold text-neutral-500 mb-2">
                  {isBR ? 'COMPARTILHAR COM' : 'SHARE WITH'}
                </div>
                <div className="flex items-center justify-between gap-2 mb-4">
                  <div className="flex flex-col items-center">
                    <div className="flex h-10 w-10 items-center justify-center rounded-2xl border-2 border-black bg-blue-100 text-xs">
                      💬
                    </div>
                    <span className="text-[9px] mt-1 font-medium">{isBR ? 'Mensagens' : 'Messages'}</span>
                  </div>
                  <div className="flex flex-col items-center">
                    <div className="flex h-10 w-10 items-center justify-center rounded-2xl border-2 border-black bg-sky-100 text-xs">
                      ✉️
                    </div>
                    <span className="text-[9px] mt-1 font-medium">Email</span>
                  </div>
                  {/* Highlighted Tucky Button! */}
                  <div className="flex flex-col items-center relative">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-rose-500 bg-[#FAF6EE] shadow-[0_0_0_2px_#F43F5E] animate-bounce">
                      <TuckyMascot size={26} />
                    </div>
                    <span className="text-[9px] mt-1 font-bold text-neutral-900">Tucky</span>
                  </div>
                  <div className="flex flex-col items-center">
                    <div className="flex h-10 w-10 items-center justify-center rounded-2xl border-2 border-neutral-300 bg-neutral-100 text-xs">
                      📋
                    </div>
                    <span className="text-[9px] mt-1 font-medium">{isBR ? 'Copiar' : 'Copy'}</span>
                  </div>
                </div>

                <div className="space-y-1.5 border-t border-neutral-200 pt-2 text-[10px] font-semibold text-neutral-700">
                  <div className="flex items-center justify-between rounded-lg bg-neutral-50 p-1.5">
                    <span>{isBR ? 'Lista de Leitura' : 'Add to Reading List'}</span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-neutral-50 p-1.5">
                    <span>{isBR ? 'Favorito Rápido' : 'Quick Bookmark'}</span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* SLIDE 2: Organize your way */}
          {currentSlide === 2 && (
            <motion.div
              key="slide-2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.25 }}
              className="flex-1 flex flex-col w-full"
            >
              <div className="mb-4">
                <h1 className="text-3xl font-black leading-tight tracking-tight text-neutral-900">
                  {isBR ? 'Organize' : 'Organize'} <br />
                  {isBR ? 'do seu ' : 'your '}
                  <span className="inline-block rounded-xl border-2 border-black bg-[#FDC835] px-2.5 py-0.5 text-black shadow-[2px_2px_0px_#000000]">
                    {isBR ? 'jeito' : 'way'}
                  </span>
                  .
                </h1>
              </div>

              {/* 4 Cards Grid exactly like screenshot 4 */}
              <div className="grid grid-cols-2 gap-3 my-auto">
                {/* 1: Hold for Actions */}
                <div className="tucky-onboarding-card flex flex-col justify-between rounded-2xl border-2.5 border-black bg-white p-3 shadow-[3px_3px_0px_#000000]">
                  <div>
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#A682FF] text-[10px] font-black text-white">
                        1
                      </span>
                      <span className="text-xs font-bold text-neutral-900">
                        {isBR ? 'Ações Rápidas' : 'Hold for Actions'}
                      </span>
                    </div>
                    <p className="text-[10px] leading-tight text-neutral-600 mb-2">
                      {isBR
                        ? 'Segure qualquer link para abrir o menu.'
                        : 'Long press any link to reveal quick actions.'}
                    </p>
                  </div>
                  <div className="rounded-xl border border-black bg-neutral-900 p-2 text-white flex items-center justify-between">
                    <span className="text-[10px] font-black">{t.openInBrowser.toUpperCase().slice(0, 5)}</span>
                    <div className="flex gap-1 text-[10px]">
                      <span>📌</span>
                      <span>🗑️</span>
                    </div>
                  </div>
                </div>

                {/* 2: Bulk Actions */}
                <div className="tucky-onboarding-card flex flex-col justify-between rounded-2xl border-2.5 border-black bg-white p-3 shadow-[3px_3px_0px_#000000]">
                  <div>
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#00D2A0] text-[10px] font-black text-black">
                        2
                      </span>
                      <span className="text-xs font-bold text-neutral-900">
                        {isBR ? 'Em Massa' : 'Bulk Actions'}
                      </span>
                    </div>
                    <p className="text-[10px] leading-tight text-neutral-600 mb-2">
                      {isBR
                        ? 'Selecione múltiplos links para mover ou excluir.'
                        : 'Select multiple links to move, share, or delete at once.'}
                    </p>
                  </div>
                  <div className="tucky-onboarding-subcard flex items-center justify-center gap-1 rounded-xl border border-black bg-amber-100 p-1.5 text-[9px] font-bold text-neutral-900">
                    <Check size={12} className="text-emerald-600" />
                    <span>3 {t.selected}</span>
                  </div>
                </div>

                {/* 3: Share Instantly */}
                <div className="tucky-onboarding-card flex flex-col justify-between rounded-2xl border-2.5 border-black bg-white p-3 shadow-[3px_3px_0px_#000000]">
                  <div>
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#FDC835] text-[10px] font-black text-black">
                        3
                      </span>
                      <span className="text-xs font-bold text-neutral-900">
                        {isBR ? 'Compartilhar' : 'Share Instantly'}
                      </span>
                    </div>
                    <p className="text-[10px] leading-tight text-neutral-600 mb-2">
                      {isBR
                        ? 'Compartilhe coleções em um clique.'
                        : 'Share collections with anyone in a tap.'}
                    </p>
                  </div>
                  <div className="tucky-onboarding-subcard rounded-xl border border-black bg-[#6BCB77]/20 p-1.5 flex items-center justify-between">
                    <span className="text-[9px] font-bold">✈️ {isBR ? 'Viagem' : 'Travel plan'}</span>
                    <Share2 size={12} />
                  </div>
                </div>

                {/* 4: Tag Management */}
                <div className="tucky-onboarding-card flex flex-col justify-between rounded-2xl border-2.5 border-black bg-white p-3 shadow-[3px_3px_0px_#000000]">
                  <div>
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#FF5E8A] text-[10px] font-black text-white">
                        4
                      </span>
                      <span className="text-xs font-bold text-neutral-900">
                        {isBR ? 'Tags' : 'Tag Management'}
                      </span>
                    </div>
                    <p className="text-[10px] leading-tight text-neutral-600 mb-2">
                      {isBR
                        ? 'Organize e filtre com tags personalizadas.'
                        : 'Organize and filter with custom tags.'}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    <span className="tucky-onboarding-subcard rounded-md border border-black bg-amber-200 px-1.5 py-0.5 text-[8px] font-bold">
                      #receitas
                    </span>
                    <span className="tucky-onboarding-subcard rounded-md border border-black bg-sky-200 px-1.5 py-0.5 text-[8px] font-bold">
                      #viagens
                    </span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bottom Pagination Dots & Next Button */}
        <div className="w-full pt-4">
          <div className="mb-4 flex items-center justify-center gap-2">
            {[0, 1, 2].map((idx) => (
              <span
                key={idx}
                className={`tucky-onboarding-dot h-2.5 transition-all duration-300 rounded-full border border-black ${
                  currentSlide === idx ? 'is-active w-6 bg-black' : 'w-2.5 bg-neutral-300'
                }`}
              />
            ))}
          </div>

          <button
            onClick={handleNext}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border-3 border-black bg-[#FDC835] py-4 text-base font-black text-black shadow-[4px_4px_0px_#000000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0px_#000000] transition-transform"
          >
            <span>{currentSlide === 2 ? t.getStarted : t.next}</span>
            <ArrowRight size={20} strokeWidth={2.5} />
          </button>
        </div>
      </div>
    </div>
  );
};
