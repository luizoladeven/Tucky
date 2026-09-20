import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, FolderHeart, Tags, Cloud, LogIn } from 'lucide-react';
import { TuckyMascot } from '../TuckyMascot';
import { useI18n } from '../../context/I18nContext';

interface LandingViewProps {
  onOpenLogin?: () => void;
  onGetStarted?: () => void;
  onLogin?: () => void;
  isBR?: boolean;
}

export const LandingView: React.FC<LandingViewProps> = ({
  onOpenLogin,
  onGetStarted,
  onLogin,
  isBR: propIsBR,
}) => {
  const { locale, setLocale } = useI18n();
  const isBR = propIsBR ?? (locale === 'pt-BR');
  const handleOpenAuth = onLogin || onOpenLogin || (() => {});
  const handleGetStarted = onGetStarted || handleOpenAuth;

  return (
    <div className="min-h-screen bg-[#FAF6EE] text-neutral-900 font-sans selection:bg-amber-200">
      {/* Header */}
      <header className="px-6 py-4 flex items-center justify-between max-w-6xl mx-auto">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-black bg-[#FDC835] shadow-[2px_2px_0px_#000000]">
            <TuckyMascot size={24} expression="happy" />
          </div>
          <span className="text-xl font-black tracking-tight">Tucky</span>
        </div>
        <div className="flex items-center gap-4">
          <button onClick={() => setLocale(isBR ? 'en-US' : 'pt-BR')} className="text-xs font-black hover:underline cursor-pointer">
            {isBR ? 'EN' : 'PT'}
          </button>
          <button onClick={handleOpenAuth} className="flex items-center gap-2 rounded-xl border-2 border-black bg-white px-4 py-2 text-xs font-black shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all hover:bg-neutral-50 cursor-pointer">
            <LogIn size={16} />
            {isBR ? 'Entrar' : 'Sign In'}
          </button>
        </div>
      </header>

      {/* Hero */}
      <main className="max-w-6xl mx-auto px-6 py-16 md:py-24 flex flex-col md:flex-row items-center gap-12">
        <div className="flex-1 space-y-6">
          <motion.h1 
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            className="text-5xl md:text-6xl lg:text-7xl font-black leading-[1.1] tracking-tight"
          >
            {isBR ? 'Sua internet,' : 'Your internet,'} <br/>
            <span className="text-[#FDC835] drop-shadow-[2px_2px_0px_#000000]">{isBR ? 'organizada.' : 'organized.'}</span>
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            className="text-lg md:text-xl font-medium text-neutral-600 max-w-md"
          >
            {isBR ? 'Salve links, crie coleções e encontre tudo num piscar de olhos. O lugar mais aconchegante para os seus favoritos.' : 'Save links, create collections, and find everything in a blink. The coziest place for your bookmarks.'}
          </motion.p>
          <motion.div 
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
          >
            <button onClick={handleGetStarted} className="mt-4 flex items-center gap-2 rounded-2xl border-3 border-black bg-[#FDC835] px-8 py-4 text-base font-black shadow-[4px_4px_0px_#000000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all hover:bg-[#ffcf40] cursor-pointer">
              {isBR ? 'Começar a usar' : 'Start using Tucky'}
              <ArrowRight size={20} strokeWidth={3} />
            </button>
          </motion.div>
        </div>

        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.3 }}
          className="flex-1 relative w-full"
        >
          <div className="absolute inset-0 bg-[#FDC835] rounded-3xl blur-3xl opacity-20 transform translate-x-4 translate-y-4"></div>
          <div className="rounded-3xl border-4 border-black bg-white p-2 shadow-[8px_8px_0px_#000000] relative overflow-hidden">
            {/* Fake UI for illustration */}
            <div className="border-2 border-black rounded-2xl bg-[#FAF6EE] h-80 p-4 flex flex-col gap-4">
              <div className="flex items-center justify-between mb-2 border-b-2 border-black/10 pb-3">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-rose-400 border border-black"></div>
                  <div className="w-3 h-3 rounded-full bg-amber-400 border border-black"></div>
                  <div className="w-3 h-3 rounded-full bg-emerald-400 border border-black"></div>
                </div>
                <div className="h-6 w-32 bg-white border border-black rounded-full"></div>
              </div>
              <div className="flex gap-4 h-full">
                <div className="w-1/3 hidden md:flex border-2 border-black rounded-xl bg-white p-3 flex-col gap-3">
                  <div className="h-4 w-3/4 bg-neutral-200 rounded-lg"></div>
                  <div className="h-10 w-full bg-[#FDC835] border-2 border-black rounded-lg"></div>
                  <div className="h-10 w-full bg-neutral-100 border-2 border-black rounded-lg"></div>
                  <div className="h-10 w-full bg-neutral-100 border-2 border-black rounded-lg"></div>
                </div>
                <div className="flex-1 border-2 border-black rounded-xl bg-white p-4 flex flex-col gap-3">
                   <div className="h-6 w-1/2 bg-neutral-200 rounded-lg mb-2"></div>
                   <div className="h-20 w-full bg-indigo-50 border-2 border-black rounded-xl"></div>
                   <div className="h-20 w-full bg-rose-50 border-2 border-black rounded-xl"></div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </main>

      {/* Features */}
      <section className="border-t-4 border-black bg-white py-16">
        <div className="max-w-6xl mx-auto px-6 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="rounded-2xl border-3 border-black p-6 bg-rose-50 shadow-[4px_4px_0px_#000000]">
            <div className="w-12 h-12 bg-white border-2 border-black rounded-xl flex items-center justify-center mb-4 shadow-[2px_2px_0px_#000000]">
              <FolderHeart className="text-rose-500" size={24} />
            </div>
            <h3 className="text-lg font-black mb-2">{isBR ? 'Coleções Visuais' : 'Visual Collections'}</h3>
            <p className="text-sm font-medium text-neutral-700">{isBR ? 'Organize seus links em pastas coloridas com ícones.' : 'Organize your links into colorful folders with icons.'}</p>
          </div>
          <div className="rounded-2xl border-3 border-black p-6 bg-indigo-50 shadow-[4px_4px_0px_#000000]">
            <div className="w-12 h-12 bg-white border-2 border-black rounded-xl flex items-center justify-center mb-4 shadow-[2px_2px_0px_#000000]">
              <Tags className="text-indigo-500" size={24} />
            </div>
            <h3 className="text-lg font-black mb-2">{isBR ? 'Tags Inteligentes' : 'Smart Tags'}</h3>
            <p className="text-sm font-medium text-neutral-700">{isBR ? 'Encontre qualquer coisa instantaneamente usando tags.' : 'Find anything instantly using custom tags.'}</p>
          </div>
          <div className="rounded-2xl border-3 border-black p-6 bg-emerald-50 shadow-[4px_4px_0px_#000000]">
            <div className="w-12 h-12 bg-white border-2 border-black rounded-xl flex items-center justify-center mb-4 shadow-[2px_2px_0px_#000000]">
              <Cloud className="text-emerald-500" size={24} />
            </div>
            <h3 className="text-lg font-black mb-2">{isBR ? 'Na Nuvem' : 'In the Cloud'}</h3>
            <p className="text-sm font-medium text-neutral-700">{isBR ? 'Seus dados salvos com segurança, acesse de qualquer lugar.' : 'Your data safely stored, access it from anywhere.'}</p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t-4 border-black bg-[#FAF6EE] py-8">
        <div className="max-w-6xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <TuckyMascot size={20} expression="happy" />
            <span className="text-sm font-black tracking-tight">Tucky App</span>
          </div>
          <p className="text-xs font-semibold text-neutral-500">
            {isBR ? 'Feito com carinho para organizar sua web.' : 'Crafted with care to organize your web.'}
          </p>
        </div>
      </footer>
    </div>
  );
};
