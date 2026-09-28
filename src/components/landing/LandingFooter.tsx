import React from 'react';
import { ArrowRight, Heart, Shield, Lock, ExternalLink } from 'lucide-react';
import { TuckyMascot } from '../TuckyMascot';
import { HighlighterScribble, SmileySticker, StarSticker } from './LandingStickers';

interface LandingFooterProps {
  isBR: boolean;
  onGetStarted: () => void;
  onOpenLogin: () => void;
  onToggleLocale: () => void;
}

export const LandingFooter: React.FC<LandingFooterProps> = ({
  isBR,
  onGetStarted,
  onOpenLogin,
  onToggleLocale,
}) => {
  return (
    <footer className="bg-[#111111] text-[#FCF8ED] relative overflow-hidden">
      {/* Grand Finale CTA Banner */}
      <div className="py-20 md:py-28 border-b-2 border-white/15 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto text-center relative z-10">
        <div className="inline-flex items-center gap-2 mb-4">
          <SmileySticker color="#FFC400" size={32} rotate={10} expression="happy" />
          <span className="text-xs font-black uppercase tracking-widest text-[#111111] bg-[#FFC400] px-3 py-1 rounded-full border border-black shadow-[2px_2px_0px_#FFFFFF]">
            {isBR ? 'Decisão Simples' : 'Easy Choice'}
          </span>
        </div>

        <h2 className="text-3xl sm:text-5xl md:text-6xl font-black tracking-tight leading-tight">
          {isBR ? (
            <>
              Você salva tudo.
              <br />
              <span className="text-[#35C96B]">Agora pelo menos você vai achar.</span>
            </>
          ) : (
            <>
              You save everything.
              <br />
              <span className="text-[#35C96B]">Now you’ll actually find it.</span>
            </>
          )}
        </h2>

        <p className="mt-4 text-base sm:text-lg font-medium text-neutral-300 max-w-xl mx-auto">
          {isBR
            ? 'Crie sua conta em 20 segundos e comece a fechar suas 80 abas sem medo de perder nada.'
            : 'Create your account in 20 seconds and finally close those 80 open tabs without panic.'}
        </p>

        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
          <button
            onClick={onGetStarted}
            className="w-full sm:w-auto flex items-center justify-center gap-2.5 px-8 py-4 rounded-2xl border-2 border-white bg-[#FFC400] text-base font-black text-neutral-900 shadow-[4px_4px_0px_#FFFFFF] hover:bg-[#ffd23d] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer group"
          >
            <span>{isBR ? 'Começar a tuckar de graça' : 'Start tucking for free'}</span>
            <ArrowRight size={20} strokeWidth={3} className="group-hover:translate-x-1 transition-transform" />
          </button>

          <button
            onClick={onOpenLogin}
            className="w-full sm:w-auto px-6 py-4 rounded-2xl border-2 border-white/40 bg-white/5 text-sm font-black text-white hover:bg-white/10 active:translate-x-[1px] active:translate-y-[1px] transition-all cursor-pointer"
          >
            {isBR ? 'Já tenho uma conta' : 'I already have an account'}
          </button>
        </div>

        <span className="block mt-4 text-xs font-bold text-neutral-400">
          {isBR ? 'Grátis para sempre • Sem cartão • Web & Celular' : 'Free forever • No credit card • Web & Mobile'}
        </span>
      </div>

      {/* Standard Footer Body */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl border-2 border-white bg-[#FFC400] flex items-center justify-center shadow-[2px_2px_0px_#FFFFFF]">
              <TuckyMascot size={26} expression="happy" />
            </div>
            <div>
              <span className="text-xl font-black text-white tracking-tight">Tucky</span>
              <span className="text-xs font-bold text-neutral-400 block">
                {isBR ? 'Sua memória externa para links da web' : 'Your external brain for web links'}
              </span>
            </div>
          </div>

          {/* Quick links */}
          <div className="flex flex-wrap items-center gap-6 text-xs font-bold text-neutral-300">
            <a href="#story" className="hover:text-white transition-colors">
              {isBR ? 'A História' : 'The Story'}
            </a>
            <a href="#dialogue" className="hover:text-white transition-colors">
              {isBR ? 'O Diálogo' : 'The Chat'}
            </a>
            <a href="#features" className="hover:text-white transition-colors">
              {isBR ? 'Mecânicas' : 'Mechanics'}
            </a>
            <a href="#pricing" className="hover:text-white transition-colors">
              {isBR ? 'Preço' : 'Pricing'}
            </a>
            <a href="#objections" className="hover:text-white transition-colors">
              FAQ
            </a>
          </div>

          {/* Language Switch */}
          <div className="flex items-center gap-2">
            <button
              onClick={onToggleLocale}
              className="px-3 py-1.5 rounded-lg border border-white/30 text-xs font-black bg-white/10 hover:bg-white/20 transition-all cursor-pointer"
            >
              🌐 {isBR ? 'Mudar para English (US)' : 'Switch to Português (BR)'}
            </button>
          </div>
        </div>

        {/* Bottom copyright & playful punchline */}
        <div className="mt-8 pt-8 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-medium text-neutral-500">
          <p>
            © {new Date().getFullYear()} Tucky. {isBR ? 'Todos os direitos reservados.' : 'All rights reserved.'}
          </p>
          <p className="text-neutral-400 font-bold">
            {isBR
              ? 'Feito para quem tem mais abas abertas do que neurônios descansados ☕'
              : 'Built for people with more open tabs than rested brain cells ☕'}
          </p>
        </div>
      </div>
    </footer>
  );
};
