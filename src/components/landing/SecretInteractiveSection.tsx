import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Eye, Sparkles, Check, X, ArrowRight, ShieldCheck, Heart } from 'lucide-react';
import { TuckyMascot } from '../TuckyMascot';
import { SmileySticker, StarSticker } from './LandingStickers';

interface SecretInteractiveSectionProps {
  isBR: boolean;
  onGetStarted: () => void;
}

export const SecretInteractiveSection: React.FC<SecretInteractiveSectionProps> = ({
  isBR,
  onGetStarted,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [blinked, setBlinked] = useState(false);

  const handleBlink = () => {
    setBlinked(true);
    setTimeout(() => {
      setIsOpen(true);
      setBlinked(false);
    }, 400);
  };

  return (
    <section className="py-20 md:py-28 bg-[#FCF8ED] border-b-3 border-black text-center relative overflow-hidden">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 relative z-10">
        <span className="text-sm font-black uppercase tracking-widest text-[#7448F5] block mb-2">
          {isBR ? 'Momento Confidencial' : 'Classified Insight'}
        </span>

        <h2 className="text-4xl sm:text-6xl md:text-7xl font-black tracking-tight text-neutral-900 leading-none">
          pss...
          <br />
          {isBR ? 'Quer saber um segredo??' : 'Wanna know a secret??'}
        </h2>

        <p className="mt-4 text-base sm:text-lg font-bold text-neutral-600">
          {isBR ? 'pisca duas vezes se quiser...' : 'blink twice if so...'}
        </p>

        {/* Big Quirky Button with Eyes */}
        <div className="mt-8 flex justify-center">
          <button
            onClick={handleBlink}
            className={`flex items-center justify-center gap-3 px-10 py-5 rounded-3xl border-3 border-black bg-[#35C96B] shadow-[5px_5px_0px_#111111] hover:bg-[#32b862] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer select-none group ${
              blinked ? 'scale-95' : 'hover:scale-105'
            }`}
            aria-label="Reveal secret"
          >
            <div className="flex items-center gap-1.5 text-2xl md:text-3xl">
              <span className={`transition-transform duration-150 ${blinked ? 'scale-y-10' : ''}`}>
                👀
              </span>
            </div>
            <span className="text-lg md:text-xl font-black text-neutral-900">
              {isBR ? 'Ver o segredo' : 'Reveal secret'}
            </span>
          </button>
        </div>

        {/* Unfolded Secret Box */}
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 10 }}
              className="mt-10 rounded-3xl border-3 border-black bg-white p-6 sm:p-8 shadow-[8px_8px_0px_#111111] text-left relative"
            >
              <button
                onClick={() => setIsOpen(false)}
                className="absolute top-4 right-4 w-8 h-8 rounded-full border-2 border-black bg-neutral-100 flex items-center justify-center hover:bg-neutral-200 cursor-pointer"
                title="Fechar"
              >
                <X size={16} strokeWidth={3} />
              </button>

              <div className="flex items-start gap-4">
                <div className="w-14 h-14 rounded-2xl border-2 border-black bg-[#FFC400] flex items-center justify-center shrink-0 shadow-[2px_2px_0px_#111111]">
                  <TuckyMascot size={36} expression="winking" />
                </div>
                <div>
                  <span className="text-xs font-black uppercase tracking-wider text-[#F53B78]">
                    {isBR ? 'A Real Sobre as Suas Abas Abertas' : 'The Truth About Your Open Tabs'}
                  </span>
                  <h3 className="text-xl sm:text-2xl font-black text-neutral-900 mt-1">
                    {isBR
                      ? 'Você NUNCA vai ler aquelas 87 abas abertas no celular.'
                      : 'You are NEVER going to read those 87 open mobile tabs.'}
                  </h3>
                </div>
              </div>

              <div className="mt-4 space-y-3 text-sm sm:text-base font-semibold text-neutral-700 leading-relaxed">
                <p>
                  {isBR
                    ? 'Cada aba que você deixa aberta é uma pequena dívida mental que drena sua bateria e sua paz. Você deixa aberto com medo de perder a ideia.'
                    : 'Every tab left open is a tiny micro-debt draining your battery and mental peace. You keep it open out of fear of losing that spark.'}
                </p>
                <p className="p-3.5 rounded-2xl border-2 border-black bg-[#FCF8ED] text-neutral-900 font-bold">
                  {isBR
                    ? '💡 O truque do Tucky: Você salva no Tucky com 1 toque no botão de compartilhar. O Tucky gera thumbnail, salva o título, coloca na coleção e você pode finalmente FECHAR A ABA em paz.'
                    : '💡 The Tucky move: Share it to Tucky with 1 tap. Tucky generates the thumbnail, preserves the title, indexes it into your collection, and you can finally CLOSE THE TAB in total peace.'}
                </p>
              </div>

              <div className="mt-6 pt-4 border-t-2 border-neutral-200 flex flex-col sm:flex-row items-center justify-between gap-3">
                <span className="text-xs font-bold text-neutral-500">
                  {isBR ? 'Paz de espírito garantida.' : 'Guaranteed mental clarity.'}
                </span>
                <button
                  onClick={onGetStarted}
                  className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl border-2 border-black bg-[#FFC400] text-xs font-black shadow-[2px_2px_0px_#111111] hover:bg-[#ffd23d] cursor-pointer"
                >
                  <span>{isBR ? 'Começar a limpar minhas abas' : 'Start cleaning my tabs'}</span>
                  <ArrowRight size={14} strokeWidth={3} />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
};
