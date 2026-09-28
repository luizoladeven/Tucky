import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Sparkles, Check, Send } from 'lucide-react';
import { TuckyMascot } from '../TuckyMascot';
import { HighlighterScribble, SmileySticker, StarSticker, StickerBadge } from './LandingStickers';

interface ConversationalFormSectionProps {
  isBR: boolean;
  onGetStarted: () => void;
}

export const ConversationalFormSection: React.FC<ConversationalFormSectionProps> = ({
  isBR,
  onGetStarted,
}) => {
  const [name, setName] = useState('');
  const [source, setSource] = useState('Instagram');
  const [topic, setTopic] = useState(isBR ? 'Receitas' : 'Recipes');
  const [email, setEmail] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);

  const sources = ['Instagram', 'WhatsApp', 'Twitter / X', 'TikTok', 'Chrome'];
  const topics = isBR
    ? ['Receitas', 'Design & UI', 'Dev & Código', 'Estudos & Livros', 'Ferramentas de IA']
    : ['Recipes', 'Design & UI', 'Dev & Code', 'Books & Study', 'AI Tools'];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitted(true);
    setTimeout(() => {
      onGetStarted();
    }, 600);
  };

  return (
    <section className="py-20 md:py-32 bg-white border-b-3 border-black relative overflow-hidden">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-12">
          <div className="inline-flex items-center gap-2 mb-3">
            <SmileySticker color="#FFC400" size={32} rotate={12} expression="wink" />
            <span className="text-xs font-black uppercase tracking-widest text-neutral-800 bg-[#FCF8ED] border-2 border-black px-3 py-1 rounded-full shadow-[2px_2px_0px_#111111]">
              {isBR ? 'Junte-se à Revolução' : 'Join The Movement'}
            </span>
          </div>

          <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-neutral-900 leading-tight">
            {isBR ? (
              <>
                Bora tuckar seus links{' '}
                <span className="relative inline-block text-[#35C96B]">
                  juntos?
                  <HighlighterScribble color="#FFC400" />
                </span>
              </>
            ) : (
              <>
                Ready to tuck your links{' '}
                <span className="relative inline-block text-[#35C96B]">
                  together?
                  <HighlighterScribble color="#FFC400" />
                </span>
              </>
            )}
          </h2>
          <p className="mt-3 text-base sm:text-lg font-bold text-neutral-600">
            {isBR
              ? 'Complete a frase abaixo e comece a limpar a sua bagunça digital agora:'
              : 'Complete the sentence below and start clearing your digital clutter right now:'}
          </p>
        </div>

        {/* Conversational Form Card (Inspired by Brainstorm form in screenshot 1) */}
        <div className="rounded-3xl border-3 border-black bg-[#FCF8ED] p-6 sm:p-10 shadow-[8px_8px_0px_#111111] relative">
          <form onSubmit={handleSubmit} className="space-y-6 text-lg sm:text-2xl font-black text-neutral-900 leading-loose">
            <div className="flex flex-wrap items-center gap-2">
              <span>{isBR ? 'Oi! Meu nome é' : 'Hi! My name is'}</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={isBR ? 'seu nome ou apelido' : 'your name or nickname'}
                className="px-3.5 py-1 text-base sm:text-xl font-black rounded-xl border-2 border-black bg-white shadow-[2px_2px_0px_#111111] placeholder:text-neutral-400 placeholder:font-bold focus:outline-hidden focus:bg-[#FFC400]/20 min-w-[180px] max-w-full"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span>{isBR ? 'e eu costumo perder links principalmente no' : 'and I usually lose links mostly on'}</span>
              <select
                value={source}
                onChange={(e) => setSource(e.target.value)}
                className="px-3.5 py-1.5 text-sm sm:text-lg font-black rounded-xl border-2 border-black bg-[#F53B78] text-white shadow-[2px_2px_0px_#111111] focus:outline-hidden cursor-pointer"
              >
                {sources.map((s) => (
                  <option key={s} value={s} className="text-black bg-white">
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span>{isBR ? 'Quero começar organizando minha coleção de' : 'I want to start by organizing my collection of'}</span>
              <select
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="px-3.5 py-1.5 text-sm sm:text-lg font-black rounded-xl border-2 border-black bg-[#4E82FF] text-white shadow-[2px_2px_0px_#111111] focus:outline-hidden cursor-pointer"
              >
                {topics.map((t) => (
                  <option key={t} value={t} className="text-black bg-white">
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span>{isBR ? 'Meu e-mail para receber meu cofre gratuito é' : 'My email to access my free vault is'}</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={isBR ? 'seu@email.com' : 'you@example.com'}
                className="px-3.5 py-1 text-base sm:text-xl font-black rounded-xl border-2 border-black bg-white shadow-[2px_2px_0px_#111111] placeholder:text-neutral-400 placeholder:font-bold focus:outline-hidden focus:bg-[#35C96B]/20 min-w-[220px] max-w-full"
              />
            </div>

            {/* Submit button */}
            <div className="pt-6 border-t-2 border-black flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-xs font-bold text-neutral-600">
                <TuckyMascot size={24} expression="happy" />
                <span>{isBR ? 'Pronto para criar sua biblioteca em 1 segundo.' : 'Ready to create your vault in 1 second.'}</span>
              </div>

              <button
                type="submit"
                className="w-full sm:w-auto flex items-center justify-center gap-2.5 px-8 py-4 rounded-2xl border-3 border-black bg-[#FFC400] text-base font-black text-neutral-900 shadow-[4px_4px_0px_#111111] hover:bg-[#ffd23d] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer group"
              >
                <span>{isSubmitted ? (isBR ? 'Entrando...' : 'Entering...') : (isBR ? 'Salvar Meu Lugar no Tucky' : 'Claim My Vault in Tucky')}</span>
                <ArrowRight size={18} strokeWidth={3} className="group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
};
