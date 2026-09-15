import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Calendar,
  Sparkles,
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
} from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import { TuckyPremiumIllustration } from './TuckyPremiumIllustration';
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
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [isSubscribing, setIsSubscribing] = useState(false);
  const [subscriptionSuccess, setSubscriptionSuccess] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const { t, config, country } = useI18n();

  const isBR = country === 'BR';
  const currencySym = config.currencySymbol || (isBR ? 'R$' : '$');
  const monthlyPriceStr = `${currencySym} ${config.monthlyPrice}`;
  const yearlyPriceStr = `${currencySym} ${config.yearlyPrice}`;
  const perMonthStr = `${currencySym} ${config.yearlyPerMonth}`;

  const handleUpgrade = () => {
    if (isPro) {
      onClose();
      return;
    }
    setSubscriptionSuccess(false);
    setShowCheckoutModal(true);
  };

  const handleConfirmSubscription = async () => {
    setIsSubscribing(true);
    try {
      await new Promise((res) => setTimeout(res, 1000));
      onTogglePro(true);
      setSubscriptionSuccess(true);
    } finally {
      setIsSubscribing(false);
    }
  };

  const handleDowngrade = () => {
    setShowCancelModal(true);
  };

  const handleConfirmCancel = () => {
    onTogglePro(false);
    setShowCancelModal(false);
    onClose();
  };

  // Auto-scrolling Testimonials state and ref
  const testimonialsScrollRef = useRef<HTMLDivElement>(null);
  const [isTestimonialsPaused, setIsTestimonialsPaused] = useState(false);

  // Testimonials / Personas with real profile photos and character types
  const testimonials: Array<{
    id: string;
    name: string;
    characterType: CharacterType;
    role: string;
    quote: string;
    stars: number;
    avatarUrl: string;
  }> = [
    {
      id: 'entrepreneur',
      name: country === 'BR' ? 'Marcus Silva' : 'Marcus Vance',
      characterType: 'entrepreneur',
      role: t.roleEntrepreneur,
      quote: t.quoteEntrepreneur,
      stars: 5,
      avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    },
    {
      id: 'creator',
      name: country === 'BR' ? 'Clara Menezes' : 'Clara Hayes',
      characterType: 'creator',
      role: t.roleContentCreator,
      quote: t.quoteContentCreator,
      stars: 5,
      avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
    },
    {
      id: 'developer',
      name: country === 'BR' ? 'Lucas Andrade' : 'Lucas Thorne',
      characterType: 'developer',
      role: t.roleDeveloper,
      quote: t.quoteDeveloper,
      stars: 5,
      avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    },
    {
      id: 'designer',
      name: country === 'BR' ? 'Sofia Rocha' : 'Sofia Chen',
      characterType: 'designer',
      role: t.roleDesigner,
      quote: t.quoteDesigner,
      stars: 5,
      avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    },
  ];

  // Tripled list for infinite seamless auto-scrolling loop
  const autoScrollTestimonials = [
    ...testimonials,
    ...testimonials,
    ...testimonials,
  ];

  // Auto-scroll effect: continuously scrolls horizontally, loops seamlessly, pauses on interaction
  useEffect(() => {
    const el = testimonialsScrollRef.current;
    if (!el || !isOpen) return;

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
  }, [isTestimonialsPaused, isOpen]);

  // Comparison Rows
  const comparisonRows = [
    {
      id: 'saved-links',
      icon: <Link2 size={16} className="text-amber-700" strokeWidth={2.4} />,
      iconBg: 'bg-[#FEF08A]',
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
            className="relative w-full max-w-lg h-full sm:h-[92vh] sm:rounded-3xl border-0 sm:border-3 border-black bg-white flex flex-col shadow-[8px_8px_0px_#000000] overflow-hidden"
          >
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
              {/* TOP HERO SECTION */}
              <div className="relative pt-6 px-5 pb-2 flex flex-col items-center text-center">
                {/* Pure Code Premium Mascot Illustration with Golden Crown & Folders */}
                <div className="w-full max-w-xs mb-2">
                  <TuckyPremiumIllustration />
                </div>

                {/* Main Headline */}
                <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-neutral-900 leading-tight">
                  {t.proV2ReadyTitle}
                </h1>

                {/* Subtitle */}
                <p className="text-sm font-semibold text-neutral-600 max-w-sm mt-2 leading-relaxed">
                  {t.proV2ReadySubtitle}
                </p>

                {/* Active Subscription Status Badge if Pro */}
                {isPro && (
                  <div className="mt-3.5 flex items-center gap-2 rounded-2xl border-2 border-black bg-[#FDC835] px-4 py-2 shadow-[2px_2px_0px_#000000]">
                    <Crown size={18} className="fill-black text-black" />
                    <span className="text-xs font-black text-black uppercase tracking-wider">
                      {t.activeSubscription}
                    </span>
                  </div>
                )}
              </div>

              {/* PRICING PLANS SELECTOR */}
              <div className="px-5 mt-6 space-y-4">
                {/* 1. Monthly Plan */}
                <div
                  onClick={() => setSelectedPlan('monthly')}
                  className={`relative rounded-[22px] border-2.5 border-black transition-all cursor-pointer ${
                    selectedPlan === 'monthly'
                      ? 'bg-white shadow-[4px_4px_0px_#000000] ring-2 ring-black'
                      : 'bg-[#FAF8F5] shadow-[2px_2px_0px_#000000] opacity-80 hover:opacity-100'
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
                        <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-black bg-white">
                          {selectedPlan === 'monthly' && (
                            <div className="h-2.5 w-2.5 rounded-full bg-black" />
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
                  className={`relative rounded-[22px] border-2.5 border-black transition-all cursor-pointer ${
                    selectedPlan === 'yearly'
                      ? 'bg-white shadow-[4px_4px_0px_#000000] ring-2 ring-black'
                      : 'bg-[#FAF8F5] shadow-[2px_2px_0px_#000000] opacity-80 hover:opacity-100'
                  }`}
                >
                  {/* Badge over top-left */}
                  <div className="absolute -top-3.5 left-5 rounded-md border-2 border-black bg-[#FDC835] px-2.5 py-0.5 text-[10px] font-black tracking-wider text-black shadow-[1.5px_1.5px_0px_#000000] uppercase">
                    {t.yearlyBadge}
                  </div>

                  <div className="flex items-center justify-between p-4 pt-4.5">
                    {/* Left block with blue sparkles icon */}
                    <div className="flex items-center gap-3.5">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-black bg-[#3B82F6] shadow-[2px_2px_0px_#000000]">
                        <Sparkles size={22} strokeWidth={2.4} className="text-black" />
                      </div>

                      {/* Radio & Title */}
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-black bg-white">
                          {selectedPlan === 'yearly' && (
                            <div className="h-2.5 w-2.5 rounded-full bg-black" />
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
                    <div className="p-3.5 bg-[#CBE4FF] border-r-2 border-black text-center text-xs font-black text-neutral-900">
                      {t.freeColHeader}
                    </div>
                    <div className="p-3.5 bg-[#FFE588] text-center text-xs font-black text-neutral-900">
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
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-black ${row.iconBg}`}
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
                      <div className="p-2.5 flex items-center justify-center text-center bg-[#FFFDF5] min-h-[50px]">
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
                          <div className="relative shrink-0 h-11 w-11 rounded-full border-2 border-black overflow-hidden shadow-[2px_2px_0px_#000000] bg-neutral-100">
                            <img
                              src={item.avatarUrl}
                              alt={item.name}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                              }}
                            />
                            <div className="absolute inset-0 -z-10 flex items-center justify-center">
                              <CharacterAvatar type={item.characterType} size={42} />
                            </div>
                          </div>
                          <div>
                            <div className="text-xs font-black text-neutral-900 leading-tight">
                              {item.name}
                            </div>
                            <div className="text-[11px] font-semibold text-neutral-500">
                              {item.role}
                            </div>
                            {/* Stars */}
                            <div className="flex items-center text-[#F59E0B] text-xs mt-0.5 tracking-wider">
                              {'★'.repeat(item.stars)}
                            </div>
                          </div>
                        </div>

                        {/* Quote */}
                        <p className="text-xs font-semibold text-neutral-700 leading-relaxed italic">
                          &ldquo;{item.quote}&rdquo;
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
            </div>

            {/* FIXED BOTTOM STICKY BAR */}
            <div className="absolute bottom-0 left-0 right-0 z-30 border-t-2.5 border-black bg-white/95 backdrop-blur-md px-5 pt-3 pb-5 shadow-[0px_-4px_12px_rgba(0,0,0,0.05)]">
              {/* Cancel Anytime Indicator */}
              <div className="flex items-center justify-center gap-1.5 mb-2.5 text-xs font-black text-neutral-900">
                <div className="flex h-4 w-4 items-center justify-center rounded-full bg-[#22C55E] text-white">
                  <Check size={10} strokeWidth={3.5} />
                </div>
                <span>{t.cancelAnytime}</span>
              </div>

              {/* Big Yellow Neo-Brutalist CTA Button */}
              <button
                onClick={handleUpgrade}
                className="w-full rounded-2xl border-3 border-black bg-[#FDC835] py-4 px-4 text-base font-black text-black shadow-[4px_4px_0px_#000000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0px_#000000] hover:bg-[#ffcf3d] transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                {isPro ? (
                  <>
                    <Crown size={18} className="fill-black" />
                    <span>{t.keepProActive}</span>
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

              {/* Fine Print Subtitle */}
              <p className="text-[11px] font-semibold text-neutral-500 text-center mt-2">
                {selectedPlan === 'monthly'
                  ? t.afterTrialText(monthlyPriceStr)
                  : t.yearlyBilledText(yearlyPriceStr, perMonthStr)}
              </p>

              {/* Footer Links: Terms | Privacy (Restore Purchases removed as requested) */}
              <div className="flex items-center justify-center gap-3 mt-2 text-[11px] font-bold text-neutral-500">
                <button
                  onClick={() =>
                    setInfoModal({
                      title: t.terms,
                      content: isBR
                        ? 'O Tucky Pro oferece acesso a armazenamento ilimitado de links e coleções, tags inteligentes, busca avançada e backup local seguro. A assinatura pode ser cancelada a qualquer momento nas configurações da sua conta antes da renovação.'
                        : 'Tucky Pro grants unlimited links, unlimited collections, tags, advanced search, and offline backups. Subscriptions can be canceled at any time prior to renewal in your account settings.',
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
                    className="w-full mt-4 rounded-xl border-2 border-black bg-[#FDC835] py-2 text-xs font-black text-black shadow-[2px_2px_0px_#000000] cursor-pointer"
                  >
                    {t.ok}
                  </button>
                </div>
              </div>
            )}

            {/* SUBSCRIPTION CHECKOUT SHEET / MODAL */}
            {showCheckoutModal && (
              <div className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
                <motion.div
                  initial={{ opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.94 }}
                  className="w-full max-w-sm rounded-3xl border-3 border-black bg-white p-5 shadow-[6px_6px_0px_#000000]"
                >
                  {subscriptionSuccess ? (
                    /* SUCCESS STATE */
                    <div className="text-center py-2">
                      <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border-2.5 border-black bg-[#FDC835] shadow-[3px_3px_0px_#000000]">
                        <Crown size={30} className="fill-black text-black" />
                      </div>
                      <h3 className="text-lg font-black text-neutral-900 mb-1.5">
                        {t.subscriptionActivated}
                      </h3>
                      <p className="text-xs font-semibold text-neutral-600 mb-5 leading-relaxed">
                        {t.subscriptionActivatedDesc}
                      </p>
                      <button
                        onClick={() => {
                          setShowCheckoutModal(false);
                          setSubscriptionSuccess(false);
                          onClose();
                        }}
                        className="w-full rounded-2xl border-2.5 border-black bg-[#22C55E] py-3.5 text-sm font-black text-white shadow-[3px_3px_0px_#000000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0px_#000000] cursor-pointer"
                      >
                        {t.ok}
                      </button>
                    </div>
                  ) : (
                    /* CHECKOUT DETAILS */
                    <div>
                      <div className="flex items-center justify-between mb-3 border-b-2 border-black/10 pb-3">
                        <div className="flex items-center gap-2">
                          <Crown size={18} className="fill-[#FDC835] text-black" />
                          <h3 className="text-base font-black text-neutral-900">
                            {t.confirmSubscriptionTitle}
                          </h3>
                        </div>
                        <button
                          disabled={isSubscribing}
                          onClick={() => setShowCheckoutModal(false)}
                          className="flex h-7 w-7 items-center justify-center rounded-lg border border-black bg-neutral-100 hover:bg-neutral-200 transition-colors cursor-pointer"
                        >
                          <X size={16} />
                        </button>
                      </div>

                      {/* Plan Summary Box */}
                      <div className="rounded-2xl border-2 border-black bg-[#FAF6EE] p-3.5 mb-3 shadow-[2px_2px_0px_#000000]">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-black text-neutral-900">
                            {selectedPlan === 'monthly' ? t.monthlyPlanName : t.yearlyPlanName}
                          </span>
                          <span className="text-xs font-black text-neutral-900">
                            {selectedPlan === 'monthly' ? `${monthlyPriceStr}/mo` : `${yearlyPriceStr}/yr`}
                          </span>
                        </div>
                        <p className="text-[11px] font-semibold text-neutral-600">
                          {selectedPlan === 'monthly'
                            ? t.afterTrialText(monthlyPriceStr)
                            : t.yearlyBilledText(yearlyPriceStr, perMonthStr)}
                        </p>
                      </div>

                      {/* Payment Method / Store Billing Badge */}
                      <div className="flex items-center justify-between rounded-xl border border-black bg-neutral-50 px-3 py-2.5 mb-3 text-xs font-bold text-neutral-700">
                        <div className="flex items-center gap-2">
                          <CreditCard size={16} className="text-neutral-700" />
                          <span>{t.paymentMethod}</span>
                        </div>
                        <div className="flex items-center gap-1 text-[11px] font-semibold text-neutral-600">
                          <ShieldCheck size={14} className="text-[#22C55E]" />
                          <span>{t.appStoreOrPlayBilling}</span>
                        </div>
                      </div>

                      {/* Disclosures */}
                      <div className="rounded-xl bg-neutral-100/80 p-2.5 mb-4 text-[10px] font-semibold text-neutral-500 leading-snug">
                        <p className="mb-1">{t.trialDisclosure}</p>
                        <p>{t.billingDisclosure}</p>
                      </div>

                      {/* Confirm Subscribe Button */}
                      <button
                        disabled={isSubscribing}
                        onClick={handleConfirmSubscription}
                        className="w-full rounded-2xl border-2.5 border-black bg-[#FDC835] py-3.5 text-sm font-black text-black shadow-[3px_3px_0px_#000000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0px_#000000] hover:bg-[#ffcf3d] transition-all cursor-pointer flex items-center justify-center gap-2 mb-2 disabled:opacity-60"
                      >
                        {isSubscribing ? (
                          <>
                            <Loader2 size={16} className="animate-spin" />
                            <span>{t.authorizingSubscription}</span>
                          </>
                        ) : (
                          <>
                            <Crown size={16} className="fill-black" />
                            <span>{t.startTrialAndSubscribeBtn}</span>
                          </>
                        )}
                      </button>

                      {/* Cancel Checkout button */}
                      <button
                        disabled={isSubscribing}
                        onClick={() => setShowCheckoutModal(false)}
                        className="w-full py-1.5 text-center text-xs font-bold text-neutral-500 hover:text-black cursor-pointer"
                      >
                        {t.cancel}
                      </button>
                    </div>
                  )}
                </motion.div>
              </div>
            )}

            {/* CONFIRM CANCEL SUBSCRIPTION MODAL */}
            {showCancelModal && (
              <div className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
                <motion.div
                  initial={{ opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.94 }}
                  className="w-full max-w-sm rounded-3xl border-3 border-black bg-white p-5 shadow-[6px_6px_0px_#000000]"
                >
                  <div className="flex items-center gap-2 text-rose-600 mb-2">
                    <AlertTriangle size={20} strokeWidth={2.5} />
                    <h3 className="text-base font-black text-neutral-900">
                      {t.cancelSubscription}
                    </h3>
                  </div>
                  <p className="text-xs font-semibold text-neutral-600 leading-relaxed mb-4">
                    {t.cancelSubscriptionConfirm}
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setShowCancelModal(false)}
                      className="flex-1 rounded-xl border-2 border-black bg-neutral-100 py-2.5 text-xs font-black text-neutral-800 shadow-[2px_2px_0px_#000000] hover:bg-white cursor-pointer"
                    >
                      {t.cancel}
                    </button>
                    <button
                      onClick={handleConfirmCancel}
                      className="flex-1 rounded-xl border-2 border-black bg-rose-500 py-2.5 text-xs font-black text-white shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] cursor-pointer"
                    >
                      {t.cancelSubscription}
                    </button>
                  </div>
                </motion.div>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
