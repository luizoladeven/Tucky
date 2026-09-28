import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Menu, X, ArrowRight, Sparkles, LogIn } from 'lucide-react';
import { TuckyMascot } from '../TuckyMascot';

interface MobileFloatingMenuProps {
  isBR: boolean;
  onGetStarted: () => void;
  onOpenLogin: () => void;
}

export const MobileFloatingMenu: React.FC<MobileFloatingMenuProps> = ({
  isBR,
  onGetStarted,
  onOpenLogin,
}) => {
  const [isOpen, setIsOpen] = useState(false);

  const scrollTo = (id: string) => {
    setIsOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="md:hidden fixed bottom-5 left-1/2 -translate-x-1/2 z-40">
      {/* Floating Pill Button (Brainstorm style Menu ∷) */}
      <div className="flex items-center gap-2 p-1.5 rounded-full border-3 border-black bg-white shadow-[4px_4px_0px_#111111]">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-1.5 px-4 py-2 rounded-full border-2 border-black bg-[#FCF8ED] text-xs font-black text-neutral-900 active:scale-95 transition-all cursor-pointer"
        >
          {isOpen ? <X size={14} strokeWidth={3} /> : <span className="text-base font-mono">∷</span>}
          <span>{isBR ? 'Menu' : 'Menu'}</span>
        </button>

        <button
          onClick={onGetStarted}
          className="flex items-center gap-1 px-4 py-2 rounded-full border-2 border-black bg-[#FFC400] text-xs font-black text-neutral-900 active:scale-95 transition-all cursor-pointer"
        >
          <span>{isBR ? 'Começar' : 'Start'}</span>
          <ArrowRight size={14} strokeWidth={3} />
        </button>
      </div>

      {/* Expanded Menu Modal */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-20 left-4 right-4 rounded-3xl border-3 border-black bg-[#FCF8ED] p-5 shadow-[8px_8px_0px_#111111] z-50 max-w-sm mx-auto"
          >
            <div className="flex items-center justify-between pb-3 border-b-2 border-black mb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl border-2 border-black bg-[#FFC400] flex items-center justify-center">
                  <TuckyMascot size={20} expression="happy" />
                </div>
                <span className="text-sm font-black">Tucky</span>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="w-7 h-7 rounded-full border-2 border-black bg-white flex items-center justify-center"
              >
                <X size={14} strokeWidth={3} />
              </button>
            </div>

            <div className="space-y-1.5 font-black text-sm">
              <button
                onClick={() => scrollTo('story')}
                className="w-full text-left px-3 py-2 rounded-xl hover:bg-neutral-200 transition-colors cursor-pointer"
              >
                01. {isBR ? 'A História do Caos' : 'The Story of Chaos'}
              </button>
              <button
                onClick={() => scrollTo('dialogue')}
                className="w-full text-left px-3 py-2 rounded-xl hover:bg-neutral-200 transition-colors cursor-pointer"
              >
                02. {isBR ? 'O Diálogo com Tucky' : 'Chatting with Tucky'}
              </button>
              <button
                onClick={() => scrollTo('features')}
                className="w-full text-left px-3 py-2 rounded-xl hover:bg-neutral-200 transition-colors cursor-pointer"
              >
                03. {isBR ? 'Mecânicas Principais' : 'Core Features'}
              </button>
              <button
                onClick={() => scrollTo('pricing')}
                className="w-full text-left px-3 py-2 rounded-xl hover:bg-neutral-200 transition-colors cursor-pointer"
              >
                04. {isBR ? 'Preço Justo (Grátis & Pro)' : 'Fair Pricing (Free & Pro)'}
              </button>
              <button
                onClick={() => scrollTo('objections')}
                className="w-full text-left px-3 py-2 rounded-xl hover:bg-neutral-200 transition-colors cursor-pointer"
              >
                05. FAQ
              </button>
            </div>

            <div className="mt-4 pt-3 border-t-2 border-black flex items-center gap-2">
              <button
                onClick={() => {
                  setIsOpen(false);
                  onOpenLogin();
                }}
                className="flex-1 py-2.5 rounded-xl border-2 border-black bg-white text-xs font-black text-center shadow-[2px_2px_0px_#111111]"
              >
                {isBR ? 'Fazer Login' : 'Sign In'}
              </button>
              <button
                onClick={() => {
                  setIsOpen(false);
                  onGetStarted();
                }}
                className="flex-1 py-2.5 rounded-xl border-2 border-black bg-[#35C96B] text-xs font-black text-center shadow-[2px_2px_0px_#111111]"
              >
                {isBR ? 'Criar Grátis' : 'Join Free'}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
