import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Calendar,
  Link2,
  Folder,
  Layers,
  Bell,
  Share2,
  Tag,
  DownloadCloud,
  FolderTree,
  Check,
  Crown,
  CreditCard,
  ShieldCheck,
  Loader2,
  AlertTriangle,
  ExternalLink,
  ArrowLeft,
  Globe,
  ChevronDown,
} from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import { api } from '../services/api';
import { getStripe, StripeEmbeddedCheckout, initializeEmbeddedCheckout } from '../services/stripe';
import {
  SUPPORTED_BILLING_COUNTRIES,
  SupportedBillingCountry,
  getBillingPlanPricing,
} from '../config/billing';
import { PinkHeartIcon } from './PinkHeartIcon';
import { CharacterAvatar, CharacterType } from './CharacterAvatar';

interface PremiumModalProps {
  isOpen: boolean;
  onClose: () => void;
  isPro: boolean;
  onTogglePro: (pro: boolean) => void;
  onRestorePurchases?: () => void;
}

export const PremiumModal: React.FC<PremiumModalProps> = ({
  isOpen,
  onClose,
  isPro,
  onTogglePro,
  onRestorePurchases,
}) => {
  const [selectedPlan, setSelectedPlan] = useState<'monthly' | 'yearly'>('monthly');
  const [infoModal, setInfoModal] = useState<{ title: string; content: string } | null>(null);
  const [isCheckoutLoading, setIsCheckoutLoading] = useState(false);
  const [isPortalLoading, setIsPortalLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const { t, country } = useI18n();

  const [selectedCountry, setSelectedCountry] = useState<SupportedBillingCountry>(() => {
    return country === 'BR' ? 'BR' : 'US';
  });

  const [embeddedClientSecret, setEmbeddedClientSecret] = useState<string | null>(null);
  const [embeddedCheckoutInstance, setEmbeddedCheckoutInstance] = useState<StripeEmbeddedCheckout | null>(null);
  const [isSuccessPaid, setIsSuccessPaid] = useState(false);
  const checkoutContainerRef = useRef<HTMLDivElement | null>(null);

  const selectedCountryInfo = SUPPORTED_BILLING_COUNTRIES.find((c) => c.code === selectedCountry) || SUPPORTED_BILLING_COUNTRIES[0];
  const pricing = getBillingPlanPricing(selectedCountry);
  const isBR = selectedCountry === 'BR';
  const monthlyPriceStr = pricing.monthlyFormatted;
  const yearlyPriceStr = pricing.annualFormatted;
  const perMonthStr = pricing.annualMonthlyEquivalentFormatted;

  // Reset loading states if user returns to window/tab without completing checkout
  useEffect(() => {
    const handleReturn = () => {
      if (document.visibilityState === 'visible' || document.hasFocus?.()) {
        setIsCheckoutLoading(false);
        setIsPortalLoading(false);
      }
    };
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        setIsCheckoutLoading(false);
        setIsPortalLoading(false);
      }
    };

    window.addEventListener('focus', handleReturn);
    document.addEventListener('visibilitychange', handleReturn);
    window.addEventListener('pageshow', handlePageShow);

    return () => {
      window.removeEventListener('focus', handleReturn);
      document.removeEventListener('visibilitychange', handleReturn);
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) {
      setIsCheckoutLoading(false);
      setIsPortalLoading(false);
      setCheckoutError(null);
      if (embeddedCheckoutInstance) {
        try {
          embeddedCheckoutInstance.destroy();
        } catch {}
        setEmbeddedCheckoutInstance(null);
      }
      setEmbeddedClientSecret(null);
      setIsSuccessPaid(false);
    }
  }, [isOpen]);

  const handleBackFromEmbedded = () => {
    if (embeddedCheckoutInstance) {
      try {
        embeddedCheckoutInstance.destroy();
      } catch {}
      setEmbeddedCheckoutInstance(null);
    }
    setEmbeddedClientSecret(null);
    setCheckoutError(null);
  };

  // Mount Stripe Embedded Checkout when clientSecret is ready
  useEffect(() => {
    if (!embeddedClientSecret || !checkoutContainerRef.current) return;

    let activeInstance: StripeEmbeddedCheckout | null = null;
    let isMounted = true;

    const init = async () => {
      try {
        const stripe = await getStripe();
        if (!stripe) {
          throw new Error(
            isBR
              ? 'Chave pública do Stripe não configurada.'
              : 'Stripe publishable key is not configured.'
          );
        }

        if (!isMounted || !checkoutContainerRef.current) return;

        // Clear previous container content
        checkoutContainerRef.current.innerHTML = '';

        const checkout = await initializeEmbeddedCheckout(stripe, {
          clientSecret: embeddedClientSecret,
          onComplete: async () => {
            setIsSuccessPaid(true);
            const refreshEntitlement = async () => {
              try {
                const ent = await api.getBillingEntitlement();
                if (ent?.isPro) {
                  onTogglePro(true);
                  return true;
                }
              } catch {}
              return false;
            };

            const isUpdated = await refreshEntitlement();
            if (!isUpdated) {
              setTimeout(refreshEntitlement, 1200);
              setTimeout(refreshEntitlement, 2600);
              setTimeout(refreshEntitlement, 4500);
            }
          },
        });

        if (!isMounted) {
          checkout.destroy();
          return;
        }

        activeInstance = checkout;
        setEmbeddedCheckoutInstance(checkout);
        checkout.mount(checkoutContainerRef.current);
      } catch (err: any) {
        console.error('[Stripe Embedded Checkout Mount Error]:', err);
        setCheckoutError(err.message || 'Erro ao inicializar checkout do Stripe.');
        setEmbeddedClientSecret(null);
      }
    };

    init();

    return () => {
      isMounted = false;
      if (activeInstance) {
        try {
          activeInstance.destroy();
        } catch {}
      }
    };
  }, [embeddedClientSecret]);

  const handleStartCheckout = async () => {
    if (isPro) {
      handleOpenCustomerPortal();
      return;
    }

    if (isCheckoutLoading) return;

    setIsCheckoutLoading(true);
    setCheckoutError(null);
    try {
      const plan = selectedPlan === 'yearly' ? 'annual' : 'monthly';
      const session = await api.createCheckoutSession(plan, selectedCountry);

      const clientSecret = session.clientSecret || session.client_secret;
      if (clientSecret) {
        setEmbeddedClientSecret(clientSecret);
        return;
      }

      throw new Error(
        isBR
          ? 'Não foi possível gerar a sessão de checkout seguro do Stripe.'
          : 'Unable to initialize secure Stripe checkout session.'
      );
    } catch (err: any) {
      console.error('Checkout error:', err);
      setCheckoutError(
        err.message ||
          (isBR
            ? 'Falha ao conectar com o checkout. Verifique sua conexão e tente novamente.'
            : 'Failed to connect to checkout. Please check your connection and try again.')
      );
    } finally {
      setIsCheckoutLoading(false);
    }
  };

  const handleOpenCustomerPortal = async () => {
    if (isPortalLoading) return;

    setIsPortalLoading(true);
    setCheckoutError(null);
    try {
      const returnUrl = window.location.href;
      const session = await api.getCustomerPortalSession(returnUrl);
      if (session && session.url) {
        window.location.href = session.url;
      } else {
        throw new Error(
          isBR
            ? 'Não foi possível gerar a sessão do portal de assinaturas.'
            : 'Unable to initialize customer portal session.'
        );
      }
    } catch (err: any) {
      console.error('Customer Portal error:', err);
      setCheckoutError(
        err.message ||
          (isBR
            ? 'Falha ao abrir portal. Verifique sua conexão e tente novamente.'
            : 'Failed to open customer portal. Please try again.')
      );
    } finally {
      setIsPortalLoading(false);
    }
  };

  // Auto-scrolling Testimonials state and ref
  const testimonialsScrollRef = useRef<HTMLDivElement>(null);
  const [isTestimonialsPaused, setIsTestimonialsPaused] = useState(false);
  const [publicReviews, setPublicReviews] = useState<any[]>([]);

  useEffect(() => {
    if (isOpen) {
      api.getPublicReviews('plans')
        .then((list) => {
          if (Array.isArray(list)) {
            setPublicReviews(list);
          }
        })
        .catch(() => {});
    }
  }, [isOpen]);

  // Tripled list for infinite seamless auto-scrolling loop if at least 3 reviews exist
  const autoScrollTestimonials = publicReviews.length >= 3 ? [
    ...publicReviews,
    ...publicReviews,
    ...publicReviews,
  ] : publicReviews;

  // Auto-scroll effect: continuously scrolls horizontally, loops seamlessly, pauses on interaction
  useEffect(() => {
    const el = testimonialsScrollRef.current;
    if (!el || !isOpen || publicReviews.length < 3) return;

    let animId: number;
    let accumulatedScroll = el.scrollLeft;
    const scrollSpeed = 0.85; // smooth, readable speed

    const loop = () => {
      if (!isTestimonialsPaused && el) {
        accumulatedScroll += scrollSpeed;
        const oneThird = el.scrollWidth / 3;
        if (accumulatedScroll >= oneThird * 2) {
          accumulatedScroll -= oneThird;
        }
        el.scrollLeft = Math.round(accumulatedScroll);
      } else if (el) {
        accumulatedScroll = el.scrollLeft;
      }
      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [isTestimonialsPaused, isOpen, publicReviews.length]);

  // Comparison Rows
  const comparisonRows = [
    {
      id: 'saved-links',
      icon: <Link2 size={16} className="text-pink-700" strokeWidth={2.4} />,
      iconBg: 'bg-[#FFD2E4]',
      name: t.tableRowSavedLinks,
      free: t.tableRowSavedLinksFree,
      pro: t.tableRowSavedLinksPro,
      freeIsCheck: false,
      proIsCheck: false,
    },
    {
      id: 'collections',
      icon: <Folder size={16} className="text-emerald-700" strokeWidth={2.4} />,
      iconBg: 'bg-[#BBF7D0]',
      name: t.tableRowCollections,
      free: t.tableRowCollectionsFree,
      pro: t.tableRowCollectionsPro,
      freeIsCheck: false,
      proIsCheck: false,
    },
    {
      id: 'focus-mode',
      icon: <Layers size={16} className="text-teal-700" strokeWidth={2.4} />,
      iconBg: 'bg-[#99F6E4]',
      name: t.tableRowFocusMode,
      free: '',
      pro: '',
      freeIsCheck: true,
      proIsCheck: true,
    },
    {
      id: 'reminders',
      icon: <Bell size={16} className="text-rose-700" strokeWidth={2.4} />,
      iconBg: 'bg-[#FECDD3]',
      name: t.tableRowReminders,
      free: '',
      pro: '',
      freeIsCheck: true,
      proIsCheck: true,
    },
    {
      id: 'share-collections',
      icon: <Share2 size={16} className="text-blue-700" strokeWidth={2.4} />,
      iconBg: 'bg-[#BFDBFE]',
      name: t.tableRowShareCollections,
      free: '',
      pro: '',
      freeIsCheck: false,
      proIsCheck: true,
    },
    {
      id: 'tags-filters',
      icon: <Tag size={16} className="text-pink-700" strokeWidth={2.4} />,
      iconBg: 'bg-[#FBCFE8]',
      name: t.tableRowTagsFilters,
      free: '',
      pro: '',
      freeIsCheck: false,
      proIsCheck: true,
    },
    {
      id: 'export-backup',
      icon: <DownloadCloud size={16} className="text-purple-700" strokeWidth={2.4} />,
      iconBg: 'bg-[#E9D5FF]',
      name: t.tableRowExportBackup,
      free: '',
      pro: '',
      freeIsCheck: false,
      proIsCheck: true,
    },
    {
      id: 'subfolders',
      icon: <FolderTree size={16} className="text-indigo-700" strokeWidth={2.4} />,
      iconBg: 'bg-[#DDD6FE]',
      name: t.tableRowSubfolders,
      free: '',
      pro: '',
      freeIsCheck: false,
      proIsCheck: true,
    },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-0 select-none overflow-hidden">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/60 backdrop-blur-xs"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ y: '100%', opacity: 0.8 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0.8 }}
            transition={{ type: 'spring', damping: 30, stiffness: 340 }}
            className="tucky-plans-pink-surface relative w-full max-w-lg h-full sm:h-[92vh] sm:rounded-3xl border-0 sm:border-3 border-black bg-white flex flex-col shadow-[8px_8px_0px_#000000] overflow-hidden"
          >
            {/* Modal Content */}
            {embeddedClientSecret ? (
              <div className="flex-1 flex flex-col h-full bg-[#FFF8FB] overflow-hidden">
                {/* Embedded Checkout Header */}
                <div className="flex items-center justify-between p-4 border-b-2.5 border-black bg-[#FFF5F9]">
                  <button
                    type="button"
                    onClick={handleBackFromEmbedded}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 border-black bg-white text-xs font-black text-black shadow-[2px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all cursor-pointer hover:bg-neutral-50"
                  >
                    <ArrowLeft size={16} strokeWidth={2.5} />
                    <span>{isBR ? 'Planos' : 'Plans'}</span>
                  </button>

                  <div className="text-center px-2">
                    <div className="text-xs font-black text-neutral-900">
                      Tucky Pro {selectedPlan === 'yearly' ? (isBR ? 'Anual' : 'Annual') : (isBR ? 'Mensal' : 'Monthly')}
                    </div>
                    <div className="text-[11px] font-bold text-neutral-500">
                      {selectedCountryInfo.flag} {selectedCountryInfo.name} • {selectedPlan === 'yearly' ? yearlyPriceStr : monthlyPriceStr}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={onClose}
                    className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-black bg-white text-neutral-900 shadow-[2px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all cursor-pointer hover:bg-neutral-50"
                  >
                    <X size={18} strokeWidth={2.5} />
                  </button>
                </div>

                {/* Embedded Checkout Body */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-[#FFF2F7]">
                  {isSuccessPaid ? (
                    <div className="text-center py-12 px-4 space-y-4 max-w-sm mx-auto">
                      <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl border-3 border-black bg-[#22C55E] text-white shadow-[4px_4px_0px_#000]">
                        <Check size={36} strokeWidth={3.5} />
                      </div>
                      <h2 className="text-2xl font-black text-neutral-900">
                        {isBR ? 'Pagamento Concluído!' : 'Payment Completed!'}
                      </h2>
                      <p className="text-xs font-semibold text-neutral-600 leading-relaxed">
                        {isBR
                          ? 'Sua assinatura Tucky Pro foi ativada com sucesso pelo Stripe. Aproveite armazenamento ilimitado e recursos exclusivos!'
                          : 'Your Tucky Pro subscription has been activated successfully via Stripe!'}
                      </p>
                      <button
                        type="button"
                        onClick={onClose}
                        className="w-full rounded-2xl border-2.5 border-black bg-[#F26398] py-3 text-sm font-black text-white shadow-[3px_3px_0px_#000] cursor-pointer hover:bg-[#E04B83] transition-colors"
                      >
                        {isBR ? 'Começar a Usar Pro' : 'Start Using Pro'}
                      </button>
                    </div>
                  ) : (
                    <div className="tucky-stripe-box w-full max-w-md mx-auto bg-white rounded-2xl border-2.5 border-black p-4 sm:p-5 shadow-[4px_4px_0px_#000]">
                      <div className="flex items-center justify-between mb-3 pb-2.5 border-b-2 border-neutral-100">
                        <div className="flex items-center gap-2">
                          <ShieldCheck size={18} className="text-[#22C55E]" />
                          <span className="text-xs font-black text-neutral-800">
                            {isBR ? 'Checkout Seguro Stripe' : 'Secure Stripe Checkout'}
                          </span>
                        </div>
                        <span className="text-[11px] font-bold text-neutral-500">
                          {selectedCountryInfo.currency}
                        </span>
                      </div>
                      <div ref={checkoutContainerRef} id="stripe-embedded-checkout" className="min-h-[420px]" />
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <>
                {/* Top Close Button (floating over top-right) */}
                <div className="absolute top-4 right-4 z-20">
                  <button
                    onClick={onClose}
                    aria-label={t.close}
                    className="flex h-10 w-10 items-center justify-center rounded-2xl border-2.5 border-black bg-white text-neutral-900 shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all cursor-pointer"
                  >
                    <X size={20} strokeWidth={2.6} />
                  </button>
                </div>

                {/* Scrollable Content */}
                <div className="flex-1 overflow-y-auto pb-44 overscroll-contain">
                  {/* TOP HERO SECTION — Coquette Pink Aura & Official Logo */}
                  <div className="tucky-plans-pink-hero relative pt-8 px-5 pb-5 flex flex-col items-center text-center overflow-hidden">
                    <span className="tucky-gold-glint tucky-gold-glint-1 pointer-events-none absolute left-[12%] top-10 text-[#F26398]/85 text-sm" aria-hidden="true">✦</span>
                    <span className="tucky-gold-glint tucky-gold-glint-2 pointer-events-none absolute right-[14%] top-12 text-[#F5C542] text-xs" aria-hidden="true">✦</span>
                    <span className="tucky-gold-glint tucky-gold-glint-3 pointer-events-none absolute left-[22%] top-32 text-[#F99BC0] text-xs" aria-hidden="true">★</span>
                    <span className="tucky-gold-glint tucky-gold-glint-4 pointer-events-none absolute right-[20%] top-36 text-[#F26398]/80 text-[11px]" aria-hidden="true">✦</span>

                    {/* Official Tucky Logo Hero with Pink Halo */}
                    <div className="tucky-plans-logo-halo relative w-36 h-36 sm:w-40 sm:h-40 mb-3 mx-auto flex items-center justify-center rounded-full">
                      <img
                        src="/assets/aistudio/file_00000000a944820eaca1b2a1fb40b6bb_77434b5b.png"
                        alt="Tucky Pro"
                        className="relative z-10 w-28 h-28 sm:w-32 sm:h-32 object-contain pointer-events-none select-none animate-float-subtle drop-shadow-[0_10px_22px_rgba(242,99,152,0.45)]"
                        loading="eager"
                        decoding="async"
                        draggable={false}
                      />
                    </div>

                    {/* Main Headline */}
                    <h1 className="relative z-10 text-3xl sm:text-4xl font-black tracking-tight text-neutral-900 leading-tight">
                      {t.proV2ReadyTitle}
                    </h1>

                    {/* Subtitle */}
                    <p className="relative z-10 text-sm font-semibold text-neutral-600 max-w-sm mt-2 leading-relaxed">
                      {t.proV2ReadySubtitle}
                    </p>

                    {/* Active Subscription Status Badge if Pro */}
                    {isPro && (
                      <div className="relative z-10 mt-3.5 flex items-center gap-2 rounded-2xl border-2 border-black bg-[#F26398] px-4 py-2 shadow-[2px_2px_0px_#000000]">
                        <Crown size={18} className="fill-white text-white" />
                        <span className="text-xs font-black text-white uppercase tracking-wider">
                          {t.activeSubscription}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* PRICING PLANS SELECTOR */}
                  <div className="px-5 mt-5 space-y-4">
                    {/* Country & Currency Selector */}
                    <div className="flex items-center justify-between gap-2 bg-[#FFF5F9] p-3 rounded-2xl border-2 border-black shadow-[2px_2px_0px_#000]">
                      <div className="flex items-center gap-2">
                        <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-black bg-[#FFE4EF]">
                          <Globe size={15} strokeWidth={2.4} className="text-[#4A1D2F]" />
                        </div>
                        <span className="text-xs font-black text-neutral-900">
                          {isBR ? 'País & Moeda' : 'Country & Currency'}
                        </span>
                      </div>
                      <div className="relative">
                        <select
                          value={selectedCountry}
                          onChange={(e) => setSelectedCountry(e.target.value as SupportedBillingCountry)}
                          className="appearance-none rounded-xl border-2 border-black bg-white py-1.5 pl-3 pr-8 text-xs font-black text-neutral-900 shadow-[2px_2px_0px_#000] focus:outline-none cursor-pointer"
                        >
                          {SUPPORTED_BILLING_COUNTRIES.map((c) => (
                            <option key={c.code} value={c.code}>
                              {c.flag} {c.name} ({c.currency})
                            </option>
                          ))}
                        </select>
                        <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-neutral-900" />
                      </div>
                    </div>
                {/* 1. Monthly Plan */}
                <div
                  onClick={() => setSelectedPlan('monthly')}
                  className={`tucky-plan-card relative rounded-[22px] border-2.5 border-black transition-all cursor-pointer ${
                    selectedPlan === 'monthly'
                      ? 'is-selected bg-white shadow-[4px_4px_0px_#000000] ring-2 ring-[#F26398]'
                      : 'bg-[#FFF2F7] shadow-[2px_2px_0px_#000000] opacity-85 hover:opacity-100'
                  }`}
                >
                  {/* Badge over top-left */}
                  <div className="absolute -top-3.5 left-5 rounded-md border-2 border-black bg-[#22C55E] px-2.5 py-0.5 text-[10px] font-black tracking-wider text-black shadow-[1.5px_1.5px_0px_#000000] uppercase">
                    {t.monthlyBadge}
                  </div>

                  <div className="flex items-center justify-between p-4 pt-4.5">
                    {/* Left block with pink calendar icon */}
                    <div className="flex items-center gap-3.5">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-black bg-[#FF7262] shadow-[2px_2px_0px_#000000]">
                        <Calendar size={22} strokeWidth={2.4} className="text-black" />
                      </div>

                      {/* Radio & Title */}
                      <div className="flex items-start gap-3">
                        <div className="tucky-radio-ring mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-black bg-white">
                          {selectedPlan === 'monthly' && (
                            <div className="tucky-radio-dot h-2.5 w-2.5 rounded-full bg-black" />
                          )}
                        </div>
                        <div>
                          <div className="text-base font-black text-neutral-900 leading-tight">
                            {t.monthlyPlanTitle}
                          </div>
                          <div className="text-xs font-semibold text-neutral-500 mt-0.5">
                            {t.monthlyPlanPriceText}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Price */}
                    <div className="text-right shrink-0">
                      <span className="text-base sm:text-lg font-black text-neutral-900">
                        {monthlyPriceStr}
                      </span>
                      <span className="text-xs font-bold text-neutral-600">
                        {isBR ? ' / mês' : ' / month'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* 2. Yearly Plan */}
                <div
                  onClick={() => setSelectedPlan('yearly')}
                  className={`tucky-plan-card relative rounded-[22px] border-2.5 border-black transition-all cursor-pointer ${
                    selectedPlan === 'yearly'
                      ? 'is-selected bg-white shadow-[4px_4px_0px_#000000] ring-2 ring-[#F26398]'
                      : 'bg-[#FFF2F7] shadow-[2px_2px_0px_#000000] opacity-85 hover:opacity-100'
                  }`}
                >
                  {/* Badge over top-left */}
                  <div className="absolute -top-3.5 left-5 rounded-md border-2 border-black bg-[#F26398] px-2.5 py-0.5 text-[10px] font-black tracking-wider text-white shadow-[1.5px_1.5px_0px_#000000] uppercase">
                    {t.yearlyBadge}
                  </div>

                  <div className="flex items-center justify-between p-4 pt-4.5">
                    {/* Left block with blue crown icon */}
                    <div className="flex items-center gap-3.5">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-black bg-[#3B82F6] shadow-[2px_2px_0px_#000000]">
                        <Crown size={22} strokeWidth={2.4} className="text-black" />
                      </div>

                      {/* Radio & Title */}
                      <div className="flex items-start gap-3">
                        <div className="tucky-radio-ring mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-black bg-white">
                          {selectedPlan === 'yearly' && (
                            <div className="tucky-radio-dot h-2.5 w-2.5 rounded-full bg-black" />
                          )}
                        </div>
                        <div>
                          <div className="text-base font-black text-neutral-900 leading-tight">
                            {t.yearlyPlanTitle}
                          </div>
                          <div className="text-xs font-semibold text-neutral-500 mt-0.5">
                            {t.yearlyPlanPriceText}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Price & Monthly Subtext */}
                    <div className="text-right shrink-0">
                      <div>
                        <span className="text-base sm:text-lg font-black text-neutral-900">
                          {yearlyPriceStr}
                        </span>
                        <span className="text-xs font-bold text-neutral-600">
                          {isBR ? ' / ano' : ' / year'}
                        </span>
                      </div>
                      <div className="text-[11px] font-bold text-neutral-500">
                        {perMonthStr}
                        {isBR ? '/mês' : '/month'}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* COMPARISON TABLE: Free vs Pro */}
              <div className="px-5 mt-10">
                <div className="mb-3 text-left">
                  <h2 className="text-xl font-black tracking-tight text-neutral-900">
                    {t.freeVsProTitle}
                  </h2>
                  <p className="text-xs font-semibold text-neutral-500 mt-0.5">
                    {t.freeVsProSubtitle}
                  </p>
                </div>

                {/* Table Container */}
                <div className="rounded-2xl border-2.5 border-black overflow-hidden shadow-[3px_3px_0px_#000000] bg-white">
                  {/* Table Header */}
                  <div className="grid grid-cols-[1.4fr_1fr_1.2fr] border-b-2.5 border-black text-left">
                    <div className="p-3.5 bg-white border-r-2 border-black text-xs font-black text-neutral-900">
                      {t.featureColHeader}
                    </div>
                    <div className="tucky-table-free-head p-3.5 bg-[#FFE4EF] border-r-2 border-black text-center text-xs font-black text-neutral-900">
                      {t.freeColHeader}
                    </div>
                    <div className="tucky-table-pro-head p-3.5 bg-gradient-to-r from-[#FF7BB0] to-[#F26398] text-center text-xs font-black text-white">
                      {t.proColHeader}
                    </div>
                  </div>

                  {/* Table Rows */}
                  {comparisonRows.map((row, idx) => (
                    <div
                      key={row.id}
                      className={`grid grid-cols-[1.4fr_1fr_1.2fr] items-center ${
                        idx < comparisonRows.length - 1 ? 'border-b-2 border-black' : ''
                      }`}
                    >
                      {/* Feature Name & Icon */}
                      <div className="p-3 border-r-2 border-black flex items-center gap-2.5 bg-white min-h-[50px]">
                        <div
                          className={`tucky-table-icon-chip flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-black ${row.iconBg}`}
                        >
                          {row.icon}
                        </div>
                        <span className="text-xs font-bold text-neutral-900 leading-tight">
                          {row.name}
                        </span>
                      </div>

                      {/* Free Value */}
                      <div className="p-2.5 border-r-2 border-black flex items-center justify-center text-center bg-white min-h-[50px]">
                        {row.freeIsCheck ? (
                          <div className="flex h-5 w-5 items-center justify-center rounded-full bg-[#22C55E] text-white border border-black shadow-[1px_1px_0px_#000]">
                            <Check size={12} strokeWidth={3.2} />
                          </div>
                        ) : row.free ? (
                          <span className="text-xs font-bold text-neutral-800">{row.free}</span>
                        ) : null}
                      </div>

                      {/* Pro Value */}
                      <div className="tucky-table-pro-col p-2.5 flex items-center justify-center text-center bg-[#FFF5F9] min-h-[50px]">
                        {row.proIsCheck ? (
                          <div className="flex h-5 w-5 items-center justify-center rounded-full bg-[#22C55E] text-white border border-black shadow-[1px_1px_0px_#000]">
                            <Check size={12} strokeWidth={3.2} />
                          </div>
                        ) : (
                          <span className="text-xs font-black text-neutral-950">{row.pro}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* TESTIMONIALS / BEST FOR SECTION */}
              {publicReviews.length > 0 && (
                <div className="px-5 mt-10">
                  <div className="mb-4 text-left">
                    <div className="flex items-center gap-2">
                      <PinkHeartIcon size={24} />
                      <h2 className="text-xl font-black tracking-tight text-neutral-900">
                        {t.tuckiiBestForTitle}
                      </h2>
                    </div>
                    <p className="text-xs font-semibold text-neutral-500 mt-1">
                      {t.tuckiiBestForSubtitle}
                    </p>
                  </div>

                  {/* Horizontal Auto-scrolling Testimonial Cards */}
                  <div
                    ref={testimonialsScrollRef}
                    onMouseEnter={() => setIsTestimonialsPaused(true)}
                    onMouseLeave={() => setIsTestimonialsPaused(false)}
                    onTouchStart={() => setIsTestimonialsPaused(true)}
                    onTouchEnd={() => {
                      setTimeout(() => setIsTestimonialsPaused(false), 1200);
                    }}
                    className="flex gap-3.5 overflow-x-auto pb-4 pt-1 no-scrollbar cursor-grab active:cursor-grabbing select-none"
                    style={{ WebkitOverflowScrolling: 'touch' }}
                  >
                    {autoScrollTestimonials.map((item, index) => (
                      <div
                        key={`${item.id}-${index}`}
                        className="min-w-[250px] max-w-[270px] shrink-0 rounded-[22px] border-2.5 border-black bg-white p-4 shadow-[4px_4px_0px_#000000] flex flex-col justify-between transition-transform hover:-translate-y-0.5"
                      >
                        <div>
                          {/* Top Persona Header with Profile Photo & Details */}
                          <div className="flex items-center gap-3 mb-2.5">
                            <div
                              className="relative shrink-0 h-11 w-11 rounded-full border-2 border-black overflow-hidden shadow-[2px_2px_0px_#000000] bg-neutral-100 flex items-center justify-center text-xs font-black select-none"
                              onContextMenu={(e) => e.preventDefault()}
                            >
                              {item.avatarUrl ? (
                                <>
                                  <img
                                    src={item.avatarUrl}
                                    alt={item.name}
                                    referrerPolicy="no-referrer"
                                    draggable={false}
                                    onDragStart={(e) => e.preventDefault()}
                                    onContextMenu={(e) => e.preventDefault()}
                                    className="h-full w-full object-cover pointer-events-none select-none [-webkit-touch-callout:none]"
                                    onError={(e) => {
                                      e.currentTarget.style.display = 'none';
                                    }}
                                  />
                                  <div
                                    className="absolute inset-0 z-10 bg-transparent select-none [-webkit-touch-callout:none]"
                                    onContextMenu={(e) => e.preventDefault()}
                                    draggable={false}
                                  />
                                </>
                              ) : (
                                (item.name || 'U').charAt(0).toUpperCase()
                              )}
                            </div>
                            <div>
                              <div className="text-xs font-black text-neutral-900 leading-tight">
                                {item.name}
                              </div>
                              <div className="text-[11px] font-semibold text-neutral-500">
                                {item.bio || (isBR ? 'Usuário Verificado' : 'Verified User')}
                              </div>
                              {/* Stars */}
                              <div className="flex items-center text-[#E04B83] text-xs mt-0.5 tracking-wider">
                                {'★'.repeat(item.rating || 5)}
                              </div>
                            </div>
                          </div>

                          {/* Quote */}
                          <p className="text-xs font-semibold text-neutral-700 leading-relaxed italic">
                            &ldquo;{item.review}&rdquo;
                          </p>
                        </div>

                        {/* Bottom Pink Heart Icon in code */}
                        <div className="pt-3 mt-2 border-t border-black/10 flex items-center justify-between">
                          <PinkHeartIcon size={18} />
                          <span className="text-[10px] font-black uppercase tracking-wider text-neutral-400">
                            Tucky
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* FIXED BOTTOM STICKY BAR */}
            <div className="absolute bottom-0 left-0 right-0 z-30 border-t-2.5 border-black bg-[#FFF8FB]/95 backdrop-blur-md px-5 pt-3 pb-5 shadow-[0px_-4px_12px_rgba(242,99,152,0.12)]">
              {/* Error notice if checkout fails */}
              {checkoutError && (
                <div className="mb-2.5 flex items-center gap-2 rounded-xl border-2 border-rose-600 bg-rose-50 p-2.5 text-xs font-bold text-rose-800">
                  <AlertTriangle size={16} className="shrink-0 text-rose-600" />
                  <span className="flex-1">{checkoutError}</span>
                  <button
                    onClick={() => setCheckoutError(null)}
                    className="p-1 hover:text-black cursor-pointer"
                  >
                    <X size={14} />
                  </button>
                </div>
              )}

              {/* Cancel Anytime Indicator or Pro Status */}
              <div className="flex items-center justify-center gap-1.5 mb-2.5 text-xs font-black text-neutral-900">
                {isPro ? (
                  <>
                    <Crown size={14} className="fill-[#F26398] text-black" />
                    <span>{isBR ? 'Assinatura Tucky Pro Ativa' : 'Tucky Pro Subscription Active'}</span>
                  </>
                ) : (
                  <>
                    <div className="flex h-4 w-4 items-center justify-center rounded-full bg-[#22C55E] text-white">
                      <Check size={10} strokeWidth={3.5} />
                    </div>
                    <span>{t.cancelAnytime}</span>
                  </>
                )}
              </div>

              {/* Big Neo-Brutalist CTA Button */}
              {isPro ? (
                <button
                  type="button"
                  disabled={isPortalLoading}
                  onClick={handleOpenCustomerPortal}
                  className="tucky-manage-btn w-full rounded-2xl border-3 border-black bg-[#FFE3EF] py-4 px-4 text-base font-black text-[#4A1D2F] shadow-[4px_4px_0px_#000000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0px_#000000] hover:bg-[#FFD1E4] transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {isPortalLoading ? (
                    <>
                      <Loader2 size={18} className="animate-spin text-black" />
                      <span>{isBR ? 'Acessando Portal do Cliente...' : 'Opening Customer Portal...'}</span>
                    </>
                  ) : (
                    <>
                      <ExternalLink size={18} strokeWidth={2.5} />
                      <span>{t.manageSubscription}</span>
                    </>
                  )}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isCheckoutLoading}
                  onClick={handleStartCheckout}
                  className="w-full rounded-2xl border-3 border-black bg-gradient-to-r from-[#FF7BB0] via-[#F26398] to-[#E94B87] py-4 px-4 text-base font-black text-white shadow-[4px_4px_0px_#000000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0px_#000000] hover:brightness-105 transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {isCheckoutLoading ? (
                    <>
                      <Loader2 size={18} className="animate-spin text-black" />
                      <span>{isBR ? 'Iniciando checkout Stripe...' : 'Connecting to Stripe checkout...'}</span>
                    </>
                  ) : selectedPlan === 'monthly' ? (
                    <span>
                      {t.continueBtnPrefix} {monthlyPriceStr}
                      {isBR ? ' / mês' : ' / month'}
                    </span>
                  ) : (
                    <span>
                      {t.continueBtnPrefix} {yearlyPriceStr}
                      {isBR ? ' / ano' : ' / year'}
                    </span>
                  )}
                </button>
              )}

              {/* Fine Print Subtitle */}
              {!isPro && (
                <p className="text-[11px] font-semibold text-neutral-500 text-center mt-2">
                  {selectedPlan === 'monthly'
                    ? t.afterTrialText(monthlyPriceStr)
                    : t.yearlyBilledText(yearlyPriceStr, perMonthStr)}
                </p>
              )}

              {/* Footer Links: Terms | Privacy */}
              <div className="flex items-center justify-center gap-3 mt-2 text-[11px] font-bold text-neutral-500">
                <button
                  onClick={() =>
                    setInfoModal({
                      title: t.terms,
                      content: isBR
                        ? 'O Tucky Pro oferece acesso a armazenamento ilimitado de links e coleções, tags inteligentes, busca avançada e backup local seguro. A assinatura pode ser gerenciada e cancelada a qualquer momento antes da renovação através do portal seguro do Stripe.'
                        : 'Tucky Pro grants unlimited links, unlimited collections, tags, advanced search, and offline backups. Subscriptions can be managed and canceled at any time prior to renewal via the secure Stripe portal.',
                    })
                  }
                  className="hover:text-black underline cursor-pointer"
                >
                  {t.terms}
                </button>
                <span>|</span>
                <button
                  onClick={() =>
                    setInfoModal({
                      title: t.privacy,
                      content: isBR
                        ? 'Sua privacidade é nossa prioridade absoluta. Todos os seus dados, links e coleções pertencem exclusivamente a você e não são vendidos ou compartilhados com terceiros.'
                        : 'Your privacy is our top priority. All your saved links and collections belong entirely to you and are never shared or sold to third parties.',
                    })
                  }
                  className="hover:text-black underline cursor-pointer"
                >
                  {t.privacy}
                </button>
              </div>
            </div>
              </>
            )}

            {/* Terms / Privacy Sub-Modal */}
            {infoModal && (
              <div className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
                <div className="w-full max-w-sm rounded-2xl border-2.5 border-black bg-white p-5 shadow-[5px_5px_0px_#000000]">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-base font-black text-neutral-900">{infoModal.title}</h3>
                    <button
                      onClick={() => setInfoModal(null)}
                      className="flex h-7 w-7 items-center justify-center rounded-lg border border-black bg-neutral-100 cursor-pointer"
                    >
                      <X size={16} />
                    </button>
                  </div>
                  <p className="text-xs font-semibold text-neutral-600 leading-relaxed">
                    {infoModal.content}
                  </p>
                  <button
                    onClick={() => setInfoModal(null)}
                    className="w-full mt-4 rounded-xl border-2 border-black bg-[#F26398] py-2 text-xs font-black text-white shadow-[2px_2px_0px_#000000] cursor-pointer"
                  >
                    {t.ok}
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
