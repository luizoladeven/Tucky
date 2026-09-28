import React from 'react';
import { motion } from 'motion/react';
import { MessageSquare, ArrowRight, Sparkles, Folder, ExternalLink, Tag } from 'lucide-react';
import { TuckyMascot } from '../TuckyMascot';
import { HighlighterScribble, SmileySticker, StickerBadge } from './LandingStickers';

interface DialogueSectionProps {
  isBR: boolean;
  onGetStarted: () => void;
}

export const DialogueSection: React.FC<DialogueSectionProps> = ({ isBR, onGetStarted }) => {
  return (
    <section id="dialogue" className="py-20 md:py-32 bg-white border-b-3 border-black relative overflow-hidden">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section title */}
        <div className="text-center mb-14">
          <div className="inline-flex items-center gap-2 mb-3">
            <SmileySticker color="#35C96B" size={30} rotate={10} expression="wink" />
            <span className="text-xs font-black uppercase tracking-widest text-neutral-800 bg-[#FCF8ED] border-2 border-black px-3 py-1 rounded-full shadow-[2px_2px_0px_#111111]">
              {isBR ? 'O Diálogo • Vida Real' : 'The Chat • Real Life'}
            </span>
          </div>

          <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-neutral-900">
            {isBR ? (
              <>
                Como você conversa com o{' '}
                <span className="relative inline-block text-[#7448F5]">
                  Tucky
                  <HighlighterScribble color="#FFC400" />
                </span>
              </>
            ) : (
              <>
                How you chat with{' '}
                <span className="relative inline-block text-[#7448F5]">
                  Tucky
                  <HighlighterScribble color="#FFC400" />
                </span>
              </>
            )}
          </h2>
          <p className="mt-3 text-base sm:text-lg font-bold text-neutral-600 max-w-lg mx-auto">
            {isBR
              ? 'Uma relação saudável entre o seu cérebro e a internet.'
              : 'A healthy relationship between your brain and the open web.'}
          </p>
        </div>

        {/* Chat Bubbles Container (Inspired by Brainstorm dialogue bubbles) */}
        <div className="space-y-4 sm:space-y-6">
          {/* Bubble 1: You (Right side, Electric Blue `#4E82FF`) */}
          <div className="flex justify-end">
            <div className="max-w-[85%] sm:max-w-md rounded-3xl rounded-tr-xs border-3 border-black bg-[#4E82FF] text-white p-4 sm:p-5 shadow-[4px_4px_0px_#111111]">
              <span className="text-[11px] font-black tracking-wider uppercase opacity-85 block mb-1">
                {isBR ? 'Você (às 14:22)' : 'You (at 2:22 PM)'}
              </span>
              <p className="text-base sm:text-lg font-black leading-snug">
                {isBR ? 'Achei! Preciso daquele link.' : 'Found it! I need that link.'}
              </p>
            </div>
          </div>

          {/* Bubble 2: Tucky (Left side, Bright Green `#35C96B`) */}
          <div className="flex justify-start items-start gap-2.5 sm:gap-3">
            <div className="w-10 h-10 rounded-2xl border-2 border-black bg-[#FFC400] flex items-center justify-center shrink-0 shadow-[2px_2px_0px_#111111] mt-1">
              <TuckyMascot size={26} expression="happy" />
            </div>
            <div className="max-w-[85%] sm:max-w-md rounded-3xl rounded-tl-xs border-3 border-black bg-[#35C96B] text-neutral-900 p-4 sm:p-5 shadow-[4px_4px_0px_#111111]">
              <span className="text-[11px] font-black tracking-wider uppercase text-neutral-800 block mb-1">
                Tucky
              </span>
              <p className="text-base sm:text-lg font-black leading-snug">
                {isBR ? 'Opa! O quê exatamente? 👀' : 'Hey! What exactly? 👀'}
              </p>
            </div>
          </div>

          {/* Bubble 3: You (Right side) */}
          <div className="flex justify-end">
            <div className="max-w-[85%] sm:max-w-md rounded-3xl rounded-tr-xs border-3 border-black bg-[#4E82FF] text-white p-4 sm:p-5 shadow-[4px_4px_0px_#111111]">
              <span className="text-[11px] font-black tracking-wider uppercase opacity-85 block mb-1">
                {isBR ? 'Você' : 'You'}
              </span>
              <p className="text-base sm:text-lg font-black leading-snug">
                {isBR
                  ? 'Aquele artigo sobre tipografia que salvei numa terça-feira de madrugada no Twitter.'
                  : 'That article about typography I saved on a random Tuesday night on Twitter.'}
              </p>
            </div>
          </div>

          {/* Bubble 4: Tucky with Result Card (Left side) */}
          <div className="flex justify-start items-start gap-2.5 sm:gap-3">
            <div className="w-10 h-10 rounded-2xl border-2 border-black bg-[#FFC400] flex items-center justify-center shrink-0 shadow-[2px_2px_0px_#111111] mt-1">
              <TuckyMascot size={26} expression="happy" />
            </div>
            <div className="max-w-[90%] sm:max-w-lg rounded-3xl rounded-tl-xs border-3 border-black bg-white p-4 sm:p-5 shadow-[5px_5px_0px_#111111]">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-black tracking-wider uppercase text-[#7448F5]">
                  Tucky • {isBR ? 'Busca em 0.03s' : 'Found in 0.03s'}
                </span>
                <span className="text-[10px] font-black bg-[#FFC400] px-2 py-0.5 rounded-full border border-black">
                  {isBR ? 'Na mão!' : 'Got it!'}
                </span>
              </div>

              <p className="text-sm font-bold text-neutral-800 mb-3">
                {isBR
                  ? 'Qual dos 847? Brincadeira, tá aqui: Coleção "Design & Type" > Subcoleção "Inspirações".'
                  : 'Which of the 847? Just kidding, here it is: Collection "Design & Type" > Subcollection "Inspo".'}
              </p>

              {/* Embedded Result Card */}
              <div className="rounded-2xl border-2 border-black bg-[#FCF8ED] p-3 flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl border-2 border-black bg-[#7448F5] text-white flex items-center justify-center shrink-0 shadow-[1px_1px_0px_#111111]">
                  <Folder size={20} strokeWidth={2.5} />
                </div>
                <div className="min-w-0 flex-1">
                  <span className="block text-xs font-black text-neutral-900 truncate">
                    Typography Trends 2026 • Brutalist & Editorial
                  </span>
                  <span className="block text-[11px] font-semibold text-neutral-500 truncate">
                    type-specimens.org/curation/1942
                  </span>
                  <div className="mt-1 flex items-center gap-1.5">
                    <span className="text-[10px] font-black px-1.5 py-0.5 rounded-md bg-[#35C96B] border border-black">
                      #type
                    </span>
                    <span className="text-[10px] font-bold text-neutral-500">
                      {isBR ? 'Salvo há 18 dias' : 'Saved 18 days ago'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bubble 5: You (Right side, Pink `#F53B78`) */}
          <div className="flex justify-end">
            <div className="max-w-[85%] sm:max-w-md rounded-3xl rounded-tr-xs border-3 border-black bg-[#F53B78] text-white p-4 sm:p-5 shadow-[4px_4px_0px_#111111]">
              <span className="text-[11px] font-black tracking-wider uppercase opacity-85 block mb-1">
                {isBR ? 'Você' : 'You'}
              </span>
              <p className="text-base sm:text-lg font-black leading-snug">
                {isBR ? 'Caraca. Eu te amo. 😭' : 'Damn. I love you. 😭'}
              </p>
            </div>
          </div>

          {/* Bubble 6: Tucky closing punchline */}
          <div className="flex justify-start items-start gap-2.5 sm:gap-3">
            <div className="w-10 h-10 rounded-2xl border-2 border-black bg-[#FFC400] flex items-center justify-center shrink-0 shadow-[2px_2px_0px_#111111] mt-1">
              <TuckyMascot size={26} expression="happy" />
            </div>
            <div className="max-w-[85%] sm:max-w-md rounded-3xl rounded-tl-xs border-3 border-black bg-[#FFC400] text-neutral-900 p-4 sm:p-5 shadow-[4px_4px_0px_#111111]">
              <span className="text-[11px] font-black tracking-wider uppercase text-neutral-800 block mb-1">
                Tucky
              </span>
              <p className="text-base sm:text-lg font-black leading-snug">
                {isBR
                  ? 'Eu sei. Agora fecha essas 80 abas que seu celular tá fritando. 😂'
                  : 'I know. Now close those 80 open tabs before your phone melts. 😂'}
              </p>
            </div>
          </div>
        </div>

        {/* Action button inside narrative */}
        <div className="mt-12 text-center">
          <button
            onClick={onGetStarted}
            className="inline-flex items-center gap-2.5 px-8 py-4 rounded-2xl border-3 border-black bg-[#35C96B] text-base md:text-lg font-black text-neutral-900 shadow-[4px_4px_0px_#111111] hover:bg-[#30b560] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer group"
          >
            <span>{isBR ? 'Quero essa paz mental grátis' : 'I want this peace of mind for free'}</span>
            <ArrowRight size={20} strokeWidth={3} className="group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
      </div>
    </section>
  );
};
