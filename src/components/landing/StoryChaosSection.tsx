import React from 'react';
import { motion } from 'motion/react';
import { TuckyMascot } from '../TuckyMascot';
import { HighlighterScribble, SmileySticker, StarSticker, StickerBadge } from './LandingStickers';
import { MessageSquare, Smartphone, Globe, Camera, Layers, CheckCircle2, AlertTriangle, ArrowRight } from 'lucide-react';

interface StoryChaosSectionProps {
  isBR: boolean;
  onGetStarted: () => void;
}

export const StoryChaosSection: React.FC<StoryChaosSectionProps> = ({ isBR, onGetStarted }) => {
  return (
    <section id="story" className="relative py-20 md:py-32 bg-[#FCF8ED] border-b-3 border-black overflow-hidden">
      {/* Decorative large watermark words */}
      <div className="absolute top-10 left-1/2 -translate-x-1/2 text-center pointer-events-none select-none opacity-5 font-black text-7xl md:text-9xl uppercase tracking-tighter whitespace-nowrap">
        {isBR ? 'O GRANDE CAOS' : 'THE DIGITAL CHAOS'}
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16 md:mb-24">
          <div className="inline-flex items-center gap-2 mb-4">
            <SmileySticker color="#FFC400" size={32} rotate={-6} expression="open" />
            <span className="text-xs md:text-sm font-black uppercase tracking-widest text-neutral-800 bg-white border-2 border-black px-3 py-1 rounded-full shadow-[2px_2px_0px_#111111]">
              {isBR ? 'Cena 01 • O Ciclo Infinito' : 'Scene 01 • The Infinite Cycle'}
            </span>
          </div>

          <h2 className="text-3xl sm:text-5xl md:text-6xl font-black tracking-tight text-neutral-900 leading-tight">
            {isBR ? (
              <>
                Você: <span className="text-[#F53B78]">"Vou ver depois."</span>
                <br />
                Você, 4 meses depois:{' '}
                <span className="relative inline-block">
                  "Onde foi parar?"
                  <HighlighterScribble color="#35C96B" />
                </span>
              </>
            ) : (
              <>
                You: <span className="text-[#F53B78]">"I'll check this later."</span>
                <br />
                You, 4 months later:{' '}
                <span className="relative inline-block">
                  "Where did it go?"
                  <HighlighterScribble color="#35C96B" />
                </span>
              </>
            )}
          </h2>
          <p className="mt-4 text-base sm:text-lg font-bold text-neutral-600 max-w-xl mx-auto">
            {isBR
              ? 'A história mais repetida da história da internet humana. Todo santo dia.'
              : 'The most repeated story in human internet history. Every single day.'}
          </p>
        </div>

        {/* Story Grid Progression (Scenes) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8 mb-16">
          {/* Card 1: The Spark */}
          <div className="relative rounded-3xl border-3 border-black bg-white p-6 shadow-[5px_5px_0px_#111111] flex flex-col justify-between hover:-translate-y-1 transition-transform">
            <div className="w-8 h-8 rounded-full border-2 border-black bg-[#FFC400] font-black text-xs flex items-center justify-center mb-4">
              01
            </div>
            <div>
              <span className="text-xs font-black uppercase tracking-wider text-neutral-500 block mb-1">
                {isBR ? '23:42 da noite' : '11:42 PM'}
              </span>
              <h3 className="text-xl font-black text-neutral-900 mb-2">
                {isBR ? 'Você encontrou ouro.' : 'You found pure gold.'}
              </h3>
              <p className="text-sm font-semibold text-neutral-600 leading-relaxed">
                {isBR
                  ? 'Um vídeo ensinando algo inacreditável, uma ferramenta de IA que mudaria seu trabalho ou uma receita que você jura que vai cozinhar no sábado.'
                  : 'An unbelievable tutorial video, an AI tool that would transform your work, or a recipe you swear you will cook on Saturday.'}
              </p>
            </div>
            <div className="mt-6 pt-4 border-t-2 border-dashed border-neutral-300 flex items-center justify-between text-xs font-black text-neutral-700">
              <span>{isBR ? 'Sentimento:' : 'Feeling:'}</span>
              <span className="text-[#35C96B]">✨ {isBR ? 'Inspirado' : 'Inspired'}</span>
            </div>
          </div>

          {/* Card 2: The False Illusion */}
          <div className="relative rounded-3xl border-3 border-black bg-white p-6 shadow-[5px_5px_0px_#111111] flex flex-col justify-between hover:-translate-y-1 transition-transform">
            <div className="w-8 h-8 rounded-full border-2 border-black bg-[#4E82FF] text-white font-black text-xs flex items-center justify-center mb-4">
              02
            </div>
            <div>
              <span className="text-xs font-black uppercase tracking-wider text-neutral-500 block mb-1">
                {isBR ? 'O ato impulsivo' : 'The reflex'}
              </span>
              <h3 className="text-xl font-black text-neutral-900 mb-2">
                {isBR ? '"Vou salvar aqui."' : '"I\'ll save it right here."'}
              </h3>
              <p className="text-sm font-semibold text-neutral-600 leading-relaxed">
                {isBR
                  ? 'Você aperta a bandeirinha do Insta. Manda o link no grupo de WhatsApp com você mesmo. Tira um print que se perde entre 4.000 fotos da galeria.'
                  : 'You hit the Insta bookmark icon. You text the link to yourself in WhatsApp. You snap a screenshot that sinks beneath 4,000 photos in your camera roll.'}
              </p>
            </div>
            <div className="mt-6 pt-4 border-t-2 border-dashed border-neutral-300 flex items-center justify-between text-xs font-black text-neutral-700">
              <span>{isBR ? 'Solução improvisada:' : 'Improvised fix:'}</span>
              <span className="text-[#F53B78]">💬 Zap pra si mesmo</span>
            </div>
          </div>

          {/* Card 3: The Black Hole */}
          <div className="relative rounded-3xl border-3 border-black bg-white p-6 shadow-[5px_5px_0px_#111111] flex flex-col justify-between hover:-translate-y-1 transition-transform">
            <div className="w-8 h-8 rounded-full border-2 border-black bg-[#F53B78] text-white font-black text-xs flex items-center justify-center mb-4">
              03
            </div>
            <div>
              <span className="text-xs font-black uppercase tracking-wider text-neutral-500 block mb-1">
                {isBR ? 'O cemitério de conteúdo' : 'The content graveyard'}
              </span>
              <h3 className="text-xl font-black text-neutral-900 mb-2">
                {isBR ? 'O Triângulo das Bermudas.' : 'The Bermuda Triangle.'}
              </h3>
              <p className="text-sm font-semibold text-neutral-600 leading-relaxed">
                {isBR
                  ? 'Quando você finalmente precisa daquele conteúdo, começa a gincana: estava no Telegram? No Twitter? No histórico do Chrome de 3 semanas atrás?'
                  : 'When you finally need that link, the scavenger hunt begins: Was it in Telegram? Bookmarks? A browser tab? In a note titled "Sem título 4"?' }
              </p>
            </div>
            <div className="mt-6 pt-4 border-t-2 border-dashed border-neutral-300 flex items-center justify-between text-xs font-black text-neutral-700">
              <span>{isBR ? 'Resultado:' : 'Outcome:'}</span>
              <span className="text-red-500">❌ {isBR ? 'Desistiu de procurar' : 'Gave up searching'}</span>
            </div>
          </div>
        </div>

        {/* Chaotic Collage of fragmented apps vs Tucky Solution */}
        <div className="relative rounded-3xl border-3 border-black bg-neutral-900 text-[#FCF8ED] p-6 sm:p-10 shadow-[8px_8px_0px_#111111] overflow-hidden">
          {/* Background sticker */}
          <div className="absolute -right-4 -bottom-4 opacity-20 pointer-events-none">
            <TuckyMascot size={180} />
          </div>

          <div className="relative z-10 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F53B78] text-white border-2 border-white text-xs font-black uppercase tracking-wider mb-4">
              <AlertTriangle size={14} />
              <span>{isBR ? 'Verdade incômoda' : 'Harsh truth'}</span>
            </div>

            <h3 className="text-2xl sm:text-4xl font-black tracking-tight leading-snug">
              {isBR
                ? 'Seu WhatsApp não deveria ser o seu banco de dados.'
                : 'Your WhatsApp DMs should not be your personal database.'}
            </h3>

            <p className="mt-3 text-sm sm:text-base font-medium text-neutral-300 leading-relaxed">
              {isBR
                ? 'Você não precisa parar de consumir conteúdo incrível na internet. Você só precisa de uma memória externa confiável para guardar o que realmente vale a pena.'
                : 'You do not need to stop consuming great internet content. You just need a trustworthy external brain to keep what truly matters.'}
            </p>

            {/* Chaotic badges pills list */}
            <div className="mt-6 flex flex-wrap gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-white/20 bg-white/10 text-xs font-bold text-neutral-300">
                💬 {isBR ? 'Mensagens pra você mesmo' : 'DMs to yourself'}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-white/20 bg-white/10 text-xs font-bold text-neutral-300">
                📑 {isBR ? '87 abas abertas no mobile' : '87 mobile browser tabs'}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-white/20 bg-white/10 text-xs font-bold text-neutral-300">
                📸 {isBR ? 'Prints esquecidos na galeria' : 'Forgotten screenshots'}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-white/20 bg-white/10 text-xs font-bold text-neutral-300">
                🔖 {isBR ? 'Favoritos enterrados do navegador' : 'Buried browser bookmarks'}
              </span>
            </div>

            {/* Transition to Tucky Resolution */}
            <div className="mt-8 pt-6 border-t-2 border-white/15 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl border-2 border-white bg-[#FFC400] flex items-center justify-center shadow-[2px_2px_0px_#FFFFFF]">
                  <TuckyMascot size={32} expression="happy" />
                </div>
                <div>
                  <span className="block text-sm font-black text-[#FFC400]">
                    {isBR ? 'Calma. O Tucky resolve.' : 'Relax. Tucky has your back.'}
                  </span>
                  <span className="text-xs font-bold text-neutral-400">
                    {isBR ? 'Salve em 1 clique. Ache em 1 segundo.' : 'Save in 1 click. Find in 1 second.'}
                  </span>
                </div>
              </div>

              <button
                onClick={onGetStarted}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl border-2 border-white bg-[#35C96B] text-black text-xs font-black shadow-[3px_3px_0px_#FFFFFF] hover:bg-[#32b862] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all cursor-pointer"
              >
                <span>{isBR ? 'Experimentar grátis' : 'Try it for free'}</span>
                <ArrowRight size={14} strokeWidth={3} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
