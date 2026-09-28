import React from 'react';
import { LogIn, ArrowRight, Sparkles } from 'lucide-react';
import { TuckyMascot } from '../TuckyMascot';

interface LandingNavbarProps {
  isBR: boolean;
  onToggleLocale: () => void;
  onOpenLogin: () => void;
  onGetStarted: () => void;
}

export const LandingNavbar: React.FC<LandingNavbarProps> = ({
  isBR,
  onToggleLocale,
  onOpenLogin,
  onGetStarted,
}) => {
  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="sticky top-0 z-50 bg-[#FCF8ED]/95 backdrop-blur-md border-b-2 border-black transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <a
          href="#top"
          className="flex items-center gap-2.5 group cursor-pointer focus:outline-hidden"
          title="Tucky"
        >
          <div className="w-10 h-10 rounded-xl border-2 border-black bg-[#FFC400] shadow-[2px_2px_0px_#111111] flex items-center justify-center group-hover:-rotate-3 transition-transform">
            <TuckyMascot size={26} expression="happy" />
          </div>
          <div className="flex flex-col">
            <span className="text-xl font-black tracking-tight text-neutral-900 leading-none">
              Tucky
            </span>
            <span className="text-[10px] font-black uppercase tracking-wider text-neutral-500">
              {isBR ? 'Memória Digital' : 'Digital Vault'}
            </span>
          </div>
        </a>

        {/* Desktop Navigation Links */}
        <nav className="hidden md:flex items-center gap-6 lg:gap-8 text-xs font-black uppercase tracking-wider text-neutral-800">
          <button
            onClick={() => scrollTo('story')}
            className="hover:text-[#F53B78] transition-colors cursor-pointer"
          >
            {isBR ? 'A História' : 'The Story'}
          </button>
          <button
            onClick={() => scrollTo('dialogue')}
            className="hover:text-[#7448F5] transition-colors cursor-pointer"
          >
            {isBR ? 'O Diálogo' : 'The Chat'}
          </button>
          <button
            onClick={() => scrollTo('features')}
            className="hover:text-[#4E82FF] transition-colors cursor-pointer"
          >
            {isBR ? 'Mecânicas' : 'Mechanics'}
          </button>
          <button
            onClick={() => scrollTo('pricing')}
            className="hover:text-[#35C96B] transition-colors cursor-pointer"
          >
            {isBR ? 'Preço Justo' : 'Fair Price'}
          </button>
          <button
            onClick={() => scrollTo('objections')}
            className="hover:text-neutral-500 transition-colors cursor-pointer"
          >
            FAQ
          </button>
        </nav>

        {/* Right side controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Language toggle */}
          <button
            onClick={onToggleLocale}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border-2 border-black bg-white text-xs font-black shadow-[2px_2px_0px_#111111] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all hover:bg-neutral-100 cursor-pointer"
            title={isBR ? 'Switch to English' : 'Mudar para Português'}
            aria-label="Toggle language"
          >
            <span className={isBR ? 'text-black' : 'text-neutral-400'}>PT</span>
            <span className="text-neutral-300">/</span>
            <span className={!isBR ? 'text-black' : 'text-neutral-400'}>EN</span>
          </button>

          {/* Login button */}
          <button
            onClick={onOpenLogin}
            className="flex items-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl border-2 border-black bg-white text-xs font-black text-neutral-900 shadow-[2px_2px_0px_#111111] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all hover:bg-neutral-50 cursor-pointer"
          >
            <LogIn size={14} strokeWidth={2.5} />
            <span>{isBR ? 'Entrar' : 'Sign In'}</span>
          </button>

          {/* Get Started CTA */}
          <button
            onClick={onGetStarted}
            className="flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-xl border-2 border-black bg-[#FFC400] text-xs font-black text-neutral-900 shadow-[2px_2px_0px_#111111] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all hover:bg-[#ffd033] cursor-pointer"
          >
            <span className="hidden xs:inline">{isBR ? 'Começar grátis' : 'Start free'}</span>
            <span className="xs:hidden">{isBR ? 'Criar' : 'Join'}</span>
            <ArrowRight size={14} strokeWidth={3} />
          </button>
        </div>
      </div>
    </header>
  );
};
