import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Check, Sparkles, ArrowRight, ShieldCheck, Heart, Coffee } from 'lucide-react';
import { TuckyMascot } from '../TuckyMascot';
import { HighlighterScribble, SmileySticker, StarSticker, StickerBadge } from './LandingStickers';

interface PricingOrganicSectionProps {
  isBR: boolean;
  onGetStarted: () => void;
}

export const PricingOrganicSection: React.FC<PricingOrganicSectionProps> = ({
  isBR,
  onGetStarted,
}) => {
  const [selectedPlan, setSelectedPlan] = useState<'free' | 'pro'>('free');

  const proPrice = isBR ? 'R$ 16,99' : 'US$ 13.99';
  const proPeriod = isBR ? '/mês' : '/month';

  return (
    <section id="pricing" className="py-20 md:py-32 bg-[#FCF8ED] border-b-3 border-black relative overflow-hidden">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Header - Conversational Discovery */}
        <div className="text-center max-w-2xl mx-auto mb-12">
          <div className="inline-flex items-center gap-2 mb-3">
            <SmileySticker color="#35C96B" size={32} rotate={-6} expression="happy" />
            <span className="text-xs font-black uppercase tracking-widest text-neutral-800 bg-white border-2 border-black px-3 py-1 rounded-full shadow-[2px_2px_0px_#111111]">
              {isBR ? 'Preço Transparente • Sem Letras Miúdas' : 'Transparent Pricing • No Fine Print'}
            </span>
          </div>

          <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-neutral-900 leading-tight">
            {isBR ? (
              <>
                "Tá, mas quanto custa ter um{' '}
                <span className="relative inline-block text-[#7448F5]">
                  cérebro organizado?"
                  <HighlighterScribble color="#FFC400" />
                </span>
              </>
            ) : (
              <>
                "Alright, so what does an{' '}
                <span className="relative inline-block text-[#7448F5]">
                  organized brain cost?"
                  <HighlighterScribble color="#FFC400" />
                </span>
              </>
            )}
          </h2>
          <p className="mt-3 text-base sm:text-lg font-bold text-neutral-600">
            {isBR
              ? 'Começa 100% grátis. E quando você quiser superpoderes ilimitados, o Pro é mais barato que um café que você esquece na mesa.'
              : 'Starts 100% free. And when you want unlimited superpowers, Pro costs less than a fancy latte you forget on your desk.'}
          </p>
        </div>

        {/* Plan Switcher Pills */}
        <div className="flex justify-center mb-10">
          <div className="inline-flex p-1.5 rounded-2xl border-3 border-black bg-white shadow-[4px_4px_0px_#111111]">
            <button
              onClick={() => setSelectedPlan('free')}
              className={`px-6 py-2.5 rounded-xl font-black text-xs sm:text-sm tracking-tight transition-all cursor-pointer ${
                selectedPlan === 'free'
                  ? 'bg-[#35C96B] text-black border-2 border-black shadow-[2px_2px_0px_#111111]'
                  : 'text-neutral-600 hover:text-black border-2 border-transparent'
              }`}
            >
              🌱 {isBR ? 'Tucky Grátis (Para Sempre)' : 'Tucky Free (Forever)'}
            </button>
            <button
              onClick={() => setSelectedPlan('pro')}
              className={`px-6 py-2.5 rounded-xl font-black text-xs sm:text-sm tracking-tight transition-all cursor-pointer ${
                selectedPlan === 'pro'
                  ? 'bg-[#FFC400] text-black border-2 border-black shadow-[2px_2px_0px_#111111]'
                  : 'text-neutral-600 hover:text-black border-2 border-transparent'
              }`}
            >
              👑 {isBR ? `Tucky Pro (${proPrice}${proPeriod})` : `Tucky Pro (${proPrice}${proPeriod})`}
            </button>
          </div>
        </div>

        {/* Organic Detailed Plan View */}
        <div className="relative rounded-3xl border-3 border-black bg-white p-6 sm:p-10 shadow-[8px_8px_0px_#111111]">
          {selectedPlan === 'free' ? (
            <motion.div
              key="free"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b-2 border-black">
                <div>
                  <span className="text-xs font-black uppercase tracking-wider text-[#35C96B]">
                    {isBR ? 'O Plano de Entrada' : 'The Default Tier'}
                  </span>
                  <h3 className="text-2xl sm:text-3xl font-black text-neutral-900 mt-1">
                    {isBR ? '100% Grátis para começar' : '100% Free to start'}
                  </h3>
                  <p className="text-sm font-semibold text-neutral-600 mt-1">
                    {isBR
                      ? 'Sem pegadinhas. Sem pedir cartão de crédito. Crie sua conta e comece agora.'
                      : 'No traps. No credit card required. Create your account and start saving.'}
                  </p>
                </div>
                <div className="text-left sm:text-right shrink-0">
                  <span className="text-4xl font-black text-neutral-900">R$ 0</span>
                  <span className="text-xs font-bold text-neutral-500 block">
                    {isBR ? 'para sempre' : 'forever'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
                <div className="flex items-center gap-2.5 text-sm font-bold text-neutral-800">
                  <div className="w-5 h-5 rounded-full bg-[#35C96B] border border-black flex items-center justify-center text-white shrink-0">
                    <Check size={13} strokeWidth={3} />
                  </div>
                  <span>{isBR ? 'Salve links ilimitados na sua biblioteca' : 'Save unlimited links in your vault'}</span>
                </div>
                <div className="flex items-center gap-2.5 text-sm font-bold text-neutral-800">
                  <div className="w-5 h-5 rounded-full bg-[#35C96B] border border-black flex items-center justify-center text-white shrink-0">
                    <Check size={13} strokeWidth={3} />
                  </div>
                  <span>{isBR ? 'Coleções personalizadas com ícones e cores' : 'Custom collections with colors & icons'}</span>
                </div>
                <div className="flex items-center gap-2.5 text-sm font-bold text-neutral-800">
                  <div className="w-5 h-5 rounded-full bg-[#35C96B] border border-black flex items-center justify-center text-white shrink-0">
                    <Check size={13} strokeWidth={3} />
                  </div>
                  <span>{isBR ? 'Busca instantânea ultrarrápida (0.03s)' : 'Sub-0.03s instant search'}</span>
                </div>
                <div className="flex items-center gap-2.5 text-sm font-bold text-neutral-800">
                  <div className="w-5 h-5 rounded-full bg-[#35C96B] border border-black flex items-center justify-center text-white shrink-0">
                    <Check size={13} strokeWidth={3} />
                  </div>
                  <span>{isBR ? 'Nuvem privada e aplicativo PWA instalável' : 'Private cloud & installable PWA app'}</span>
                </div>
              </div>

              <div className="pt-6 border-t-2 border-neutral-200 flex flex-col sm:flex-row items-center justify-between gap-4">
                <span className="text-xs font-bold text-neutral-500">
                  {isBR ? '✓ Funciona em qualquer aparelho' : '✓ Works on every device'}
                </span>
                <button
                  onClick={onGetStarted}
                  className="w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-3.5 rounded-2xl border-3 border-black bg-[#35C96B] text-sm font-black text-neutral-900 shadow-[3px_3px_0px_#111111] hover:bg-[#30b560] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all cursor-pointer"
                >
                  <span>{isBR ? 'Começar Grátis Agora' : 'Start Free Now'}</span>
                  <ArrowRight size={16} strokeWidth={3} />
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="pro"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b-2 border-black">
                <div>
                  <span className="text-xs font-black uppercase tracking-wider text-[#F53B78]">
                    {isBR ? 'Para Heavy Users da Internet' : 'For Internet Heavy Users'}
                  </span>
                  <h3 className="text-2xl sm:text-3xl font-black text-neutral-900 mt-1 flex items-center gap-2">
                    <span>Tucky Pro</span>
                    <span className="text-xs font-black px-2.5 py-0.5 rounded-full border border-black bg-[#FFC400]">
                      VIP
                    </span>
                  </h3>
                  <p className="text-sm font-semibold text-neutral-600 mt-1">
                    {isBR
                      ? 'Subcoleções infinitas, deck reader expandido e prioridade máxima.'
                      : 'Unlimited subcollections, expanded deck reader, and top priority.'}
                  </p>
                </div>
                <div className="text-left sm:text-right shrink-0">
                  <span className="text-4xl font-black text-neutral-900">{proPrice}</span>
                  <span className="text-xs font-bold text-neutral-500 block">{proPeriod}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
                <div className="flex items-center gap-2.5 text-sm font-bold text-neutral-800">
                  <div className="w-5 h-5 rounded-full bg-[#FFC400] border border-black flex items-center justify-center text-black shrink-0">
                    <Check size={13} strokeWidth={3} />
                  </div>
                  <span>{isBR ? 'Tudo do plano Grátis' : 'Everything in Free'}</span>
                </div>
                <div className="flex items-center gap-2.5 text-sm font-bold text-neutral-800">
                  <div className="w-5 h-5 rounded-full bg-[#FFC400] border border-black flex items-center justify-center text-black shrink-0">
                    <Check size={13} strokeWidth={3} />
                  </div>
                  <span>{isBR ? 'Subcoleções ilimitadas por pasta' : 'Unlimited nested subcollections'}</span>
                </div>
                <div className="flex items-center gap-2.5 text-sm font-bold text-neutral-800">
                  <div className="w-5 h-5 rounded-full bg-[#FFC400] border border-black flex items-center justify-center text-black shrink-0">
                    <Check size={13} strokeWidth={3} />
                  </div>
                  <span>{isBR ? 'Deck Reader com modo foco sem distrações' : 'Distraction-free Deck Reader mode'}</span>
                </div>
                <div className="flex items-center gap-2.5 text-sm font-bold text-neutral-800">
                  <div className="w-5 h-5 rounded-full bg-[#FFC400] border border-black flex items-center justify-center text-black shrink-0">
                    <Check size={13} strokeWidth={3} />
                  </div>
                  <span>{isBR ? 'Cancela em 1 clique quando quiser sem multa' : 'Cancel anytime in 1 click without hassle'}</span>
                </div>
              </div>

              <div className="pt-6 border-t-2 border-neutral-200 flex flex-col sm:flex-row items-center justify-between gap-4">
                <span className="text-xs font-bold text-neutral-500">
                  {isBR ? '🛡️ Pagamento seguro via Polar / Stripe' : '🛡️ Secure checkout via Polar / Stripe'}
                </span>
                <button
                  onClick={onGetStarted}
                  className="w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-3.5 rounded-2xl border-3 border-black bg-[#FFC400] text-sm font-black text-neutral-900 shadow-[3px_3px_0px_#111111] hover:bg-[#ffd033] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all cursor-pointer"
                >
                  <span>{isBR ? 'Assinar Tucky Pro' : 'Get Tucky Pro'}</span>
                  <ArrowRight size={16} strokeWidth={3} />
                </button>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </section>
  );
};
