import { useEffect, useState } from 'react';

export type PWAInstallOutcome = 'accepted' | 'dismissed' | 'unavailable';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

let globalDeferredPrompt: BeforeInstallPromptEvent | null = null;
let globalIsInstalled = false;

if (typeof window !== 'undefined') {
  // Capture the native beforeinstallprompt early and keep it ready for user click
  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    globalDeferredPrompt = e as BeforeInstallPromptEvent;
    (window as any).__tuckyDeferredPrompt = e;
    window.dispatchEvent(new CustomEvent('tucky:pwa-prompt-ready'));
  });

  window.addEventListener('appinstalled', () => {
    globalIsInstalled = true;
    globalDeferredPrompt = null;
    delete (window as any).__tuckyDeferredPrompt;
    try {
      localStorage.setItem('pwa-installed', 'true');
    } catch {}
    window.dispatchEvent(new CustomEvent('tucky:pwa-installed'));
  });
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(() => {
    return (
      globalDeferredPrompt ||
      (typeof window !== 'undefined' ? (window as any).__tuckyDeferredPrompt : null) ||
      null
    );
  });

  const [isInstalled, setIsInstalled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      globalIsInstalled ||
      localStorage.getItem('pwa-installed') === 'true' ||
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true
    );
  });
  const [isIOS, setIsIOS] = useState<boolean>(false);
  const [isInIframe, setIsInIframe] = useState<boolean>(false);

  useEffect(() => {
    // Check if app is in standalone mode (already installed as PWA)
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true ||
      localStorage.getItem('pwa-installed') === 'true';
    if (isStandalone) {
      setIsInstalled(true);
    }

    // Detect iOS
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIOSDevice =
      /iphone|ipad|ipod/.test(userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    setIsIOS(isIOSDevice);

    // Detect if embedded in an iframe
    try {
      setIsInIframe(window.self !== window.top);
    } catch {
      setIsInIframe(true);
    }

    const handlePromptReady = () => {
      const activePrompt =
        globalDeferredPrompt ||
        (typeof window !== 'undefined' ? (window as any).__tuckyDeferredPrompt : null) ||
        null;
      setDeferredPrompt(activePrompt);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      globalDeferredPrompt = null;
      if (typeof window !== 'undefined') {
        delete (window as any).__tuckyDeferredPrompt;
      }
    };

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      globalDeferredPrompt = e as BeforeInstallPromptEvent;
      if (typeof window !== 'undefined') {
        (window as any).__tuckyDeferredPrompt = e;
      }
      setDeferredPrompt(globalDeferredPrompt);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('tucky:pwa-prompt-ready', handlePromptReady);
    window.addEventListener('appinstalled', handleAppInstalled);
    window.addEventListener('tucky:pwa-installed', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('tucky:pwa-prompt-ready', handlePromptReady);
      window.removeEventListener('appinstalled', handleAppInstalled);
      window.removeEventListener('tucky:pwa-installed', handleAppInstalled);
    };
  }, []);

  const install = async (): Promise<PWAInstallOutcome> => {
    const promptEvent =
      deferredPrompt ||
      globalDeferredPrompt ||
      (typeof window !== 'undefined' ? (window as any).__tuckyDeferredPrompt : null);

    if (!promptEvent) {
      return 'unavailable';
    }

    // Immediately clear event references to avoid duplicate / illegal subsequent calls
    setDeferredPrompt(null);
    globalDeferredPrompt = null;
    if (typeof window !== 'undefined') {
      delete (window as any).__tuckyDeferredPrompt;
    }

    try {
      // Must be called directly within user interaction
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;

      if (choice?.outcome === 'accepted') {
        setIsInstalled(true);
        try {
          localStorage.setItem('pwa-installed', 'true');
        } catch {}
        return 'accepted';
      }

      return 'dismissed';
    } catch (err) {
      console.warn('[PWA] Native install prompt error:', err);
      return 'unavailable';
    }
  };

  const isInstallable =
    !isInstalled &&
    Boolean(
      deferredPrompt ||
      globalDeferredPrompt ||
      (typeof window !== 'undefined' && (window as any).__tuckyDeferredPrompt)
    );

  return {
    isInstallable,
    isInstalled,
    isIOS,
    isInIframe,
    install,
  };
}
