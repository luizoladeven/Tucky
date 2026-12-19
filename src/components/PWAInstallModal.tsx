import React, { useState } from 'react';
import {
  Download,
  Smartphone,
  Share2,
  PlusSquare,
  MoreVertical,
  ExternalLink,
  CheckCircle2,
  X,
  ShieldCheck,
  Zap,
  WifiOff,
} from 'lucide-react';
import { TuckyMascot } from './TuckyMascot';
import type { PWAInstallOutcome } from '../hooks/usePWAInstall';

interface PWAInstallModalProps {
  isOpen: boolean;
  onClose: () => void;
  isInstallable: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  isInIframe: boolean;
  onInstall: () => Promise<PWAInstallOutcome | boolean>;
  isBR: boolean;
}

export const PWAInstallModal: React.FC<PWAInstallModalProps> = ({
  isOpen,
  onClose,
  isInstallable,
  isInstalled,
  isIOS,
  isInIframe,
  onInstall,
  isBR,
}) => {
  const [activeTab, setActiveTab] = useState<'android' | 'ios'>(isIOS ? 'ios' : 'android');
  const [isInstalling, setIsInstalling] = useState(false);

  if (!isOpen) return null;

  const handleDirectInstall = async () => {
    setIsInstalling(true);
    try {
      const outcome = await onInstall();
      if (outcome === 'accepted' || outcome === 'dismissed' || outcome === true) {
        onClose();
      }
    } finally {
      setIsInstalling(false);
    }
  };

  const handleOpenInNewTab = () => {
    const currentUrl = window.location.href;
    window.open(currentUrl, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl border-3 border-black bg-white p-5 md:p-6 shadow-[6px_6px_0px_#000000]">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-xl border-2 border-black bg-neutral-100 hover:bg-neutral-200 active:scale-95 transition-all text-neutral-800 cursor-pointer"
        >
          <X size={18} strokeWidth={2.5} />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border-2.5 border-black bg-[#FFF8FB] shadow-[2px_2px_0px_#000000] overflow-hidden p-1 shrink-0">
            <img
              src="/assets/aistudio/file_00000000a944820eaca1b2a1fb40b6bb_77434b5b.png"
              alt="Tucky App Logo"
              className="w-full h-full object-contain"
              referrerPolicy="no-referrer"
            />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h3 className="text-base font-black text-neutral-900">
                {isBR ? 'Baixar App no Celular' : 'Download App to Phone'}
              </h3>
              <span className="tucky-pwa-badge rounded-md border border-black bg-black px-1.5 py-0.5 text-[9px] font-black uppercase text-[#F26398]">
                PWA
              </span>
            </div>
            <p className="text-[11px] font-bold text-neutral-500">
              {isBR ? 'Instalação direta e sem loja de apps' : 'Direct install with no app store needed'}
            </p>
          </div>
        </div>

        {/* Highlight Perks Banner */}
        <div className="tucky-pwa-perks mb-4 grid grid-cols-3 gap-2 rounded-2xl border-2 border-black bg-[#FFFBEA] p-2.5">
          <div className="flex flex-col items-center text-center p-1">
            <Zap size={16} className="text-pink-700 mb-1" />
            <span className="text-[10px] font-black text-neutral-900">
              {isBR ? 'Ultra Rápido' : 'Ultra Fast'}
            </span>
            <span className="text-[9px] font-semibold text-neutral-500">
              {isBR ? 'Tela cheia' : 'Fullscreen'}
            </span>
          </div>
          <div className="flex flex-col items-center text-center p-1 border-x border-neutral-200">
            <WifiOff size={16} className="text-pink-700 mb-1" />
            <span className="text-[10px] font-black text-neutral-900">
              {isBR ? '100% Offline' : '100% Offline'}
            </span>
            <span className="text-[9px] font-semibold text-neutral-500">
              {isBR ? 'No aparelho' : 'On device'}
            </span>
          </div>
          <div className="flex flex-col items-center text-center p-1">
            <ShieldCheck size={16} className="text-pink-700 mb-1" />
            <span className="text-[10px] font-black text-neutral-900">
              {isBR ? 'Leve & Seguro' : 'Safe & Light'}
            </span>
            <span className="text-[9px] font-semibold text-neutral-500">
              {isBR ? '0 MB de lixo' : 'No bloat'}
            </span>
          </div>
        </div>

        {/* Already Installed Notice */}
        {isInstalled && (
          <div className="tucky-installed-box mb-4 flex items-center gap-3 rounded-2xl border-2 border-emerald-600 bg-emerald-50 p-3 text-emerald-900">
            <CheckCircle2 size={22} className="text-emerald-600 shrink-0" />
            <div>
              <div className="text-xs font-black">
                {isBR ? 'Tucky já está instalado!' : 'Tucky is already installed!'}
              </div>
              <div className="text-[10px] font-medium text-emerald-800">
                {isBR
                  ? 'Você já está rodando a versão instalada no aparelho.'
                  : 'You are already running the installed version on your device.'}
              </div>
            </div>
          </div>
        )}

        {/* Direct One-Click Install Button (if browser prompt is primed) */}
        {isInstallable && !isInstalled && (
          <button
            onClick={handleDirectInstall}
            disabled={isInstalling}
            className="mb-4 flex w-full items-center justify-center gap-2 rounded-2xl border-2.5 border-black bg-[#F26398] py-3.5 text-xs font-black text-white shadow-[3px_3px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] hover:bg-[#E04B83] transition-all cursor-pointer"
          >
            <Download size={18} strokeWidth={2.5} />
            <span>
              {isInstalling
                ? isBR
                  ? 'Instalando...'
                  : 'Installing...'
                : isBR
                ? 'Instalar Agora no Celular'
                : 'Install Now on Phone'}
            </span>
          </button>
        )}

        {/* Open In New Tab Button (Crucial for iframes or preview mode) */}
        {isInIframe && (
          <div className="mb-4 rounded-2xl border-2 border-dashed border-neutral-300 bg-neutral-50 p-3">
            <div className="text-[11px] font-bold text-neutral-600 mb-2">
              {isBR
                ? '💡 Dica: Para instalar no celular com o prompt nativo do navegador, abra o app fora da janela de teste:'
                : '💡 Tip: To install on your phone with the native prompt, open the app outside the test window:'}
            </div>
            <button
              onClick={handleOpenInNewTab}
              className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-black bg-white py-2.5 text-xs font-black text-neutral-900 shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] hover:bg-neutral-100 cursor-pointer"
            >
              <ExternalLink size={16} strokeWidth={2.5} />
              <span>
                {isBR ? 'Abrir no Navegador para Baixar' : 'Open in Browser to Download'}
              </span>
            </button>
          </div>
        )}

        {/* Platform Selection Tabs */}
        <div className="mb-3 flex rounded-xl border-2 border-black bg-neutral-100 p-1">
          <button
            onClick={() => setActiveTab('android')}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-black transition-all cursor-pointer ${
              activeTab === 'android'
                ? 'tucky-tab-active bg-[#F26398] text-white shadow-[1.5px_1.5px_0px_#000000]'
                : 'tucky-tab-idle text-neutral-600 hover:text-neutral-900'
            }`}
          >
            <Smartphone size={15} />
            <span>Android / Chrome</span>
          </button>
          <button
            onClick={() => setActiveTab('ios')}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-black transition-all cursor-pointer ${
              activeTab === 'ios'
                ? 'tucky-tab-active bg-[#F26398] text-white shadow-[1.5px_1.5px_0px_#000000]'
                : 'tucky-tab-idle text-neutral-600 hover:text-neutral-900'
            }`}
          >
            <span> iPhone / iPad</span>
          </button>
        </div>

        {/* Step-by-Step Instructions */}
        {activeTab === 'android' ? (
          <div className="space-y-2.5">
            <div className="flex items-start gap-3 rounded-2xl border-2 border-black bg-neutral-50 p-3">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border-1.5 border-black bg-[#F26398] text-xs font-black text-white">
                1
              </div>
              <div className="text-xs text-neutral-800">
                <div className="font-black text-neutral-900">
                  {isBR ? 'Abra no Google Chrome' : 'Open in Google Chrome'}
                </div>
                <div className="text-[11px] text-neutral-600 mt-0.5">
                  {isBR
                    ? 'Acesse o Tucky pelo navegador Chrome no seu smartphone Android.'
                    : 'Access Tucky through Chrome on your Android smartphone.'}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border-2 border-black bg-neutral-50 p-3">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border-1.5 border-black bg-[#F26398] text-xs font-black text-white">
                2
              </div>
              <div className="text-xs text-neutral-800">
                <div className="font-black text-neutral-900 flex items-center gap-1.5">
                  <span>{isBR ? 'Toque nos 3 pontinhos' : 'Tap the 3 dots'}</span>
                  <span className="inline-flex items-center rounded-md border border-black bg-neutral-200 px-1 py-0.5 text-[10px]">
                    <MoreVertical size={12} />
                  </span>
                </div>
                <div className="text-[11px] text-neutral-600 mt-0.5">
                  {isBR
                    ? 'Fica no canto superior direito da tela do seu navegador.'
                    : 'Located at the top-right corner of the Chrome screen.'}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border-2 border-black bg-neutral-50 p-3">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border-1.5 border-black bg-[#F26398] text-xs font-black text-white">
                3
              </div>
              <div className="text-xs text-neutral-800">
                <div className="font-black text-neutral-900">
                  {isBR
                    ? 'Toque em "Instalar aplicativo"'
                    : 'Tap "Install app" or "Add to Home"'}
                </div>
                <div className="text-[11px] text-neutral-600 mt-0.5">
                  {isBR
                    ? 'Ou "Adicionar à tela inicial". O ícone do Tucky será adicionado à sua gaveta de apps!'
                    : 'Or "Add to Home screen". Tucky will be added right to your app drawer!'}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            <div className="flex items-start gap-3 rounded-2xl border-2 border-black bg-neutral-50 p-3">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border-1.5 border-black bg-[#F26398] text-xs font-black text-white">
                1
              </div>
              <div className="text-xs text-neutral-800">
                <div className="font-black text-neutral-900">
                  {isBR ? 'Abra no Safari da Apple' : 'Open in Apple Safari'}
                </div>
                <div className="text-[11px] text-neutral-600 mt-0.5">
                  {isBR
                    ? 'No iPhone e iPad, use sempre o navegador padrão Safari.'
                    : 'On iPhone and iPad, ensure you are in the default Safari browser.'}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border-2 border-black bg-neutral-50 p-3">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border-1.5 border-black bg-[#F26398] text-xs font-black text-white">
                2
              </div>
              <div className="text-xs text-neutral-800">
                <div className="font-black text-neutral-900 flex items-center gap-1.5">
                  <span>{isBR ? 'Toque em Compartilhar' : 'Tap Share'}</span>
                  <span className="inline-flex items-center rounded-md border border-black bg-neutral-200 px-1 py-0.5 text-[10px]">
                    <Share2 size={12} />
                  </span>
                </div>
                <div className="text-[11px] text-neutral-600 mt-0.5">
                  {isBR
                    ? 'É o ícone do quadrado com uma seta para cima na barra inferior do Safari.'
                    : 'The square icon with an arrow pointing up on the bottom toolbar.'}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border-2 border-black bg-neutral-50 p-3">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border-1.5 border-black bg-[#F26398] text-xs font-black text-white">
                3
              </div>
              <div className="text-xs text-neutral-800">
                <div className="font-black text-neutral-900 flex items-center gap-1.5">
                  <span>{isBR ? 'Adicionar à Tela de Início' : 'Add to Home Screen'}</span>
                  <span className="inline-flex items-center rounded-md border border-black bg-neutral-200 px-1 py-0.5 text-[10px]">
                    <PlusSquare size={12} />
                  </span>
                </div>
                <div className="text-[11px] text-neutral-600 mt-0.5">
                  {isBR
                    ? 'Role para baixo na lista de opções e toque em "Adicionar à Tela de Início", depois em "Adicionar".'
                    : 'Scroll down and tap "Add to Home Screen", then tap "Add" in the top right.'}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Footer info & Close */}
        <div className="mt-5 pt-3 border-t border-neutral-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img
              src="/assets/aistudio/file_00000000a944820eaca1b2a1fb40b6bb_77434b5b.png"
              alt="Tucky"
              className="w-6 h-6 object-contain shrink-0"
              referrerPolicy="no-referrer"
            />
            <span className="text-[10px] font-bold text-neutral-500">
              {isBR ? 'Pronto para uso instantâneo' : 'Ready for instant use'}
            </span>
          </div>

          <button
            onClick={onClose}
            className="rounded-xl border-2 border-black bg-neutral-100 px-4 py-2 text-xs font-black text-neutral-800 hover:bg-neutral-200 active:scale-95 transition-all cursor-pointer"
          >
            {isBR ? 'Entendi' : 'Got it'}
          </button>
        </div>
      </div>
    </div>
  );
};
