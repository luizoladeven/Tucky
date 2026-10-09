import React from 'react';
import { ShieldCheck, Zap, Layers, Lock, ArrowRight, Check } from 'lucide-react';
import { TuckyMascot } from '../TuckyMascot';
import { HighlighterScribble, SmileySticker } from './LandingStickers';

interface LiveSimulatorSectionProps {
  isBR: boolean;
  onGetStarted: () => void;
}

export const LiveSimulatorSection: React.FC<LiveSimulatorSectionProps> = ({ isBR, onGetStarted }) => {
  const features = [
    {
      icon: <Lock size={22} className="text-white" />,
      color: '#F53B78',
      title: isBR ? 'Criptografia Ponta-a-Ponta Real' : 'True End-to-End Encryption',
      desc: isBR
        ? 'Seus links, títulos e notas são cifrados diretamente no seu aparelho antes de irem para a nuvem. Nem nós temos acesso à sua chave.'
        : 'Your links, titles and notes are encrypted right on your device before touching the cloud. Even we cannot read them.',
    },
    {
      icon: <Zap size={22} className="text-black" />,
      color: '#FFC400',
      title: isBR ? 'Busca Instantânea Sub-0.03s' : 'Sub-0.03s Instant Search',
      desc: isBR
        ? 'Encontre qualquer conteúdo guardado em segundos, seja pesquisando pelo título do artigo, nome do vídeo ou tag (#receitas).'
        : 'Find any saved content in seconds by searching title, video name or tag (#recipes).',
    },
    {
      icon: <Layers size={22} className="text-white" />,
      color: '#4E82FF',
      title: isBR ? 'Organização em Lote sem Esforço' : 'Effortless Batch Organization',
      desc: isBR
        ? 'Selecione múltiplos links de uma vez só com um toque para mover, etiquetar ou limpar sua caixa de entrada em segundos.'
        : 'Select multiple links at once to move, tag or clean up your inbox in seconds.',
    },
  ];

  return (
    <section className="py-20 md:py-32 bg-white border-b-3 border-black relative overflow-hidden">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 mb-3">
            <SmileySticker color="#FFC400" size={32} rotate={-4} expression="happy" />
            <span className="text-xs font-black uppercase tracking-widest text-neutral-800 bg-[#FCF8ED] border-2 border-black px-3 py-1 rounded-full shadow-[2px_2px_0px_#111111]">
              {isBR ? 'Arquitetura & Segurança' : 'Architecture & Security'}
            </span>
          </div>

          <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-neutral-900 leading-tight">
            {isBR ? (
              <>
                Feito para quem exige{' '}
                <span className="relative inline-block text-[#7448F5]">
                  privacidade e velocidade.
                  <HighlighterScribble color="#FFC400" />
                </span>
              </>
            ) : (
              <>
                Built for those who demand{' '}
                <span className="relative inline-block text-[#7448F5]">
                  privacy & speed.
                  <HighlighterScribble color="#FFC400" />
                </span>
              </>
            )}
          </h2>
          <p className="mt-3 text-base sm:text-lg font-bold text-neutral-600">
            {isBR
              ? 'Conheça os três pilares que tornam o Tucky a melhor alternativa moderna para guardar seus links.'
              : 'Discover the three core pillars that make Tucky the premier modern bookmarking vault.'}
          </p>
        </div>

        {/* 3 Information Pillars Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          {features.map((feat, idx) => (
            <div
              key={idx}
              className="rounded-3xl border-3 border-black bg-[#FCF8ED] p-7 shadow-[6px_6px_0px_#111111] flex flex-col justify-between transition-transform hover:-translate-y-1"
            >
              <div>
                <div
                  className="w-12 h-12 rounded-2xl border-2 border-black flex items-center justify-center mb-5 shadow-[3px_3px_0px_#111111]"
                  style={{ backgroundColor: feat.color }}
                >
                  {feat.icon}
                </div>
                <h3 className="text-xl font-black text-neutral-900 mb-2 leading-snug">
                  {feat.title}
                </h3>
                <p className="text-sm font-semibold text-neutral-600 leading-relaxed">
                  {feat.desc}
                </p>
              </div>

              <div className="mt-6 pt-4 border-t-2 border-black/10 flex items-center gap-2 text-xs font-black text-neutral-800">
                <Check size={16} className="text-[#35C96B]" strokeWidth={3} />
                <span>{isBR ? 'Disponível no Pro e Grátis' : 'Included in Pro & Free'}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Bottom Call to Action Banner */}
        <div className="rounded-3xl border-3 border-black bg-[#FFC400] p-6 sm:p-8 shadow-[8px_8px_0px_#111111] flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4 text-center sm:text-left">
            <div className="w-14 h-14 rounded-2xl border-2 border-black bg-white flex items-center justify-center shrink-0 shadow-[3px_3px_0px_#111111]">
              <TuckyMascot size={36} expression="happy" />
            </div>
            <div>
              <h4 className="text-lg sm:text-xl font-black text-neutral-900">
                {isBR ? 'Pronto para organizar sua internet?' : 'Ready to organize your internet?'}
              </h4>
              <p className="text-xs sm:text-sm font-bold text-neutral-800 mt-0.5">
                {isBR ? 'Crie sua conta em 5 segundos. Sem cartão de crédito.' : 'Create your account in 5 seconds. No credit card.'}
              </p>
            </div>
          </div>

          <button
            onClick={onGetStarted}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 rounded-2xl border-3 border-black bg-white text-sm font-black text-neutral-900 shadow-[4px_4px_0px_#111111] hover:bg-neutral-50 active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all cursor-pointer shrink-0"
          >
            <span>{isBR ? 'Começar Grátis Agora' : 'Start Free Now'}</span>
            <ArrowRight size={18} strokeWidth={3} />
          </button>
        </div>
      </div>
    </section>
  );
};


