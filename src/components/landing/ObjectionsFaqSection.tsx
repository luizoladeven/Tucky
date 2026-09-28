import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown, Sparkles, MessageCircleQuestion } from 'lucide-react';
import { TuckyMascot } from '../TuckyMascot';
import { HighlighterScribble, SmileySticker } from './LandingStickers';

interface ObjectionsFaqSectionProps {
  isBR: boolean;
}

export const ObjectionsFaqSection: React.FC<ObjectionsFaqSectionProps> = ({ isBR }) => {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const faqs = [
    {
      q: isBR
        ? '“Mas eu já uso os favoritos do meu navegador...”'
        : '“Doesn’t my browser already have bookmarks?”',
      a: isBR
        ? 'Quantos deles você reabriu nos últimos 6 meses? Seja sincero. Os favoritos de navegador são onde os links vão para morrer: pastas cinzas escondidas, sem thumbnails, sem tags e sem vida. O Tucky é onde os seus links vivem, ganham prévias e são encontrados em segundos.'
        : 'Be honest: how many of them have you opened in the last 6 months? Browser bookmarks are where links go to die: hidden grey menus, zero thumbnails, zero tags. Tucky is where links live, get instant previews, and are found in seconds.',
      badge: 'Favoritos vs Tucky',
      color: '#FFC400',
    },
    {
      q: isBR
        ? '“Por que não mandar o link para mim mesmo no WhatsApp?”'
        : '“Why not just text the link to myself on WhatsApp?”',
      a: isBR
        ? 'Porque uma conversa de WhatsApp é uma esteira infinita de mensagens. Tente encontrar um post específico de 7 meses atrás misturado com comprovantes de Pix, áudios e memes. No Tucky cada coisa tem sua pasta temática e busca por palavra-chave.'
        : 'Because a WhatsApp chat is a bottomless feed of random text. Try finding a specific video from 7 months ago mixed with receipts and voice memos. In Tucky, every link lives in its curated folder with instant search.',
      badge: 'WhatsApp vs Tucky',
      color: '#35C96B',
    },
    {
      q: isBR
        ? '“Dá para usar grátis de verdade ou é teste de 7 dias?”'
        : '“Is it truly free or a 7-day trial trap?”',
      a: isBR
        ? 'É grátis de verdade e para sempre. Você pode salvar links, criar coleções personalizadas, buscar tudo instantaneamente e usar no celular e no computador. O plano Pro existe apenas para quem quer subcoleções infinitas e deck reader expandido.'
        : 'It is 100% free forever. You can save links, create custom collections, use instant search, and sync on mobile and desktop without spending a cent. Pro exists purely for heavy users who want unlimited subcollections.',
      badge: 'Preço & Acesso',
      color: '#F53B78',
    },
    {
      q: isBR
        ? '“Funciona no iPhone e no Android?”'
        : '“Does it work on iPhone and Android?”',
      a: isBR
        ? 'Sim! O Tucky é um Progressive Web App (PWA) de última geração. Você pode adicionar à tela inicial do seu celular com 1 toque no Safari ou Chrome e usá-lo com a mesma fluidez e velocidade de um app nativo.'
        : 'Yes! Tucky is a modern Progressive Web App. You can tap "Add to Home Screen" in Safari or Chrome and launch it instantly with native speed and offline capabilities.',
      badge: 'Dispositivos',
      color: '#4E82FF',
    },
  ];

  return (
    <section id="objections" className="py-20 md:py-32 bg-[#FCF8ED] border-b-3 border-black relative overflow-hidden">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-14">
          <div className="inline-flex items-center gap-2 mb-3">
            <SmileySticker color="#7448F5" size={32} rotate={-8} expression="happy" />
            <span className="text-xs font-black uppercase tracking-widest text-neutral-800 bg-white border-2 border-black px-3 py-1 rounded-full shadow-[2px_2px_0px_#111111]">
              {isBR ? 'Perguntas Sinceras' : 'Honest Questions'}
            </span>
          </div>

          <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-neutral-900 leading-tight">
            {isBR ? (
              <>
                Tudo o que você queria saber{' '}
                <span className="relative inline-block text-[#F53B78]">
                  antes de começar.
                  <HighlighterScribble color="#FFC400" />
                </span>
              </>
            ) : (
              <>
                Everything you wondered{' '}
                <span className="relative inline-block text-[#F53B78]">
                  before jumping in.
                  <HighlighterScribble color="#FFC400" />
                </span>
              </>
            )}
          </h2>
        </div>

        {/* Accordion / Cards List */}
        <div className="space-y-4">
          {faqs.map((faq, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div
                key={idx}
                className="rounded-2xl border-3 border-black bg-white shadow-[4px_4px_0px_#111111] overflow-hidden transition-all"
              >
                <button
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  className="w-full text-left p-5 sm:p-6 flex items-center justify-between gap-4 cursor-pointer hover:bg-neutral-50"
                  aria-expanded={isOpen}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="text-[10px] font-black uppercase px-2.5 py-1 rounded-md border border-black shrink-0 hidden sm:inline-block"
                      style={{ backgroundColor: faq.color }}
                    >
                      {faq.badge}
                    </span>
                    <span className="text-base sm:text-lg font-black text-neutral-900 truncate">
                      {faq.q}
                    </span>
                  </div>
                  <div
                    className={`w-8 h-8 rounded-xl border-2 border-black flex items-center justify-center shrink-0 transition-transform ${
                      isOpen ? 'rotate-180 bg-[#FFC400]' : 'bg-neutral-100'
                    }`}
                  >
                    <ChevronDown size={18} strokeWidth={3} />
                  </div>
                </button>

                <AnimatePresence>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="px-5 sm:px-6 pb-6 pt-1 text-sm sm:text-base font-semibold text-neutral-700 border-t-2 border-dashed border-neutral-200 leading-relaxed">
                        <p>{faq.a}</p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
