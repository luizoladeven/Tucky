import React, { useState, useEffect, useRef } from "react";
import {
  Search, Lock, Zap, ArrowRight, Menu, X, ShieldCheck, Link2,
  Check, Mail, Smartphone, Plus, Play, Globe, MessageCircle, Layers,
} from "lucide-react";
import { api } from "../../services/api";
import {
  C,
  FONT_HEAD,
  FONT_HAND,
  STRINGS,
  NAV_ORDER,
  FOOTER_LINK_IDS,
  PROBLEM_META,
  STEPS_META,
  CONTRAST_COLORS,
  PLAYGROUND_COLORS,
  brutal,
  brutalFlat,
} from "./landingData";
import {
  PainMock,
  STEP_MOCKS,
  HeroDesktopIllustration,
  PainScatteredIllustration,
  SolutionLibraryIllustration,
  ProofBulkIllustration,
} from "./LandingMocks";

export interface LandingViewProps {
  onOpenLogin?: () => void;
  onGetStarted?: () => void;
  onLogin?: () => void;
  isBR?: boolean;
}

/* ---------------------------------------------------------------------- */
/*  LOGO                                                                   */
/* ---------------------------------------------------------------------- */

function Logo({ size = 36 }: { size?: number }) {
  return (
    <img
      src="/assets/aistudio/file_00000000a944820eaca1b2a1fb40b6bb_77434b5b.png"
      alt="Tucky"
      width={size}
      height={size}
      style={{ display: "block", objectFit: "contain" }}
    />
  );
}

/* ---------------------------------------------------------------------- */
/*  SCREENSHOT MOCKS                                                       */
/* ---------------------------------------------------------------------- */

function HomeShotMock() {
  return (
    <div className="w-full bg-[#FADCE8] text-neutral-900 overflow-hidden flex flex-col" style={{ borderRadius: 22, border: `2.5px solid ${C.black}` }}>
      {/* Top bar mockup */}
      <div className="flex items-center justify-between px-4 py-3 bg-white border-b-2 border-black">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-[#F26398] border-2 border-black flex items-center justify-center font-black text-xs">
            T
          </div>
          <span className="font-extrabold text-xs">Tucky Vault</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-[#F53B78] border border-black" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#F26398] border border-black" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#35C96B] border border-black" />
        </div>
      </div>

      {/* Search mockup */}
      <div className="p-3">
        <div className="flex items-center gap-2 px-3 py-2 bg-white rounded-xl border-2 border-black text-xs text-neutral-500 font-bold mb-3 shadow-[2px_2px_0px_#111111]">
          <Search size={13} />
          <span>Buscar entre 284 links salvos...</span>
        </div>

        {/* Collection items */}
        <div className="flex flex-col gap-2">
          <div className="p-2.5 bg-white rounded-xl border-2 border-black flex items-start gap-2.5 shadow-[2px_2px_0px_#111111]">
            <div className="w-8 h-8 rounded-lg bg-[#F53B78] border-2 border-black flex items-center justify-center text-white shrink-0 text-xs font-black">
              ★
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-black truncate">Receita Pistache do Reels</p>
              <p className="text-[10px] text-neutral-400 font-medium truncate">instagram.com/reel/C8a9f...</p>
              <div className="mt-1 flex gap-1">
                <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-[#F26398] border border-black">#receitas</span>
              </div>
            </div>
          </div>

          <div className="p-2.5 bg-white rounded-xl border-2 border-black flex items-start gap-2.5 shadow-[2px_2px_0px_#111111]">
            <div className="w-8 h-8 rounded-lg bg-[#4E82FF] border-2 border-black flex items-center justify-center text-white shrink-0 text-xs font-black">
              ⚡
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-black truncate">Guia Tipografia Brutalista</p>
              <p className="text-[10px] text-neutral-400 font-medium truncate">type-brutalist.design</p>
              <div className="mt-1 flex gap-1">
                <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-[#35C96B] border border-black">#design</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function CollectionShotMock() {
  return (
    <div className="w-full bg-[#FADCE8] text-neutral-900 overflow-hidden flex flex-col" style={{ borderRadius: 22, border: `2.5px solid ${C.black}` }}>
      <div className="px-4 py-3 bg-[#F26398] border-b-2 border-black flex items-center justify-between">
        <span className="text-xs font-black">📁 Coleção: Design & Tech</span>
        <span className="text-[10px] font-bold bg-white px-2 py-0.5 rounded-full border border-black">18 links</span>
      </div>
      <div className="p-3 flex flex-col gap-2">
        {["Figma Tokens 2026", "Tailwind Modern System", "React 19 Hooks Guide"].map((name, i) => (
          <div key={i} className="p-2 bg-white rounded-xl border-2 border-black flex items-center justify-between shadow-[2px_2px_0px_#111111]">
            <div className="flex items-center gap-2">
              <span className="text-xs">🔖</span>
              <span className="text-xs font-bold truncate">{name}</span>
            </div>
            <Check size={12} className="text-[#35C96B] shrink-0" strokeWidth={3} />
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/*  GLOBAL STYLE                                                           */
/* ---------------------------------------------------------------------- */

function GlobalStyle() {
  return (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&family=Caveat:wght@600;700&display=swap');

      @keyframes tucky-marquee {
        0% { transform: translateX(0); }
        100% { transform: translateX(-50%); }
      }
      .tucky-marquee-track { animation: tucky-marquee 22s linear infinite; }

      @keyframes tucky-fade-up {
        from { opacity: 0; transform: translateY(14px); }
        to { opacity: 1; transform: translateY(0); }
      }
      .tucky-fade-up { animation: tucky-fade-up 0.6s ease-out both; }

      @keyframes tucky-pop {
        0% { transform: scale(0.85); opacity: 0; }
        60% { transform: scale(1.03); opacity: 1; }
        100% { transform: scale(1); }
      }
      .tucky-pop { animation: tucky-pop 0.35s ease-out both; }

      @keyframes tucky-pulse-dot {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.35; }
      }
      .tucky-pulse-dot { animation: tucky-pulse-dot 1.6s ease-in-out infinite; }

      .tucky-hover-lift { transition: transform 0.15s ease, box-shadow 0.15s ease; }
      .tucky-hover-lift:hover { transform: translate(-3px, -3px); box-shadow: 7px 7px 0px var(--tucky-shadow, #111111); }
      .tucky-hover-lift:active { transform: translate(2px, 2px); box-shadow: 0px 0px 0px var(--tucky-shadow, #111111) !important; }

      .tucky-nav-link { transition: opacity 0.15s ease; }
      .tucky-nav-link:hover { opacity: 1 !important; }

      @keyframes tucky-typing-bounce {
        0%, 80%, 100% { transform: translateY(0); opacity: 0.5; }
        40% { transform: translateY(-4px); opacity: 1; }
      }
      .tucky-typing-dot {
        width: 7px; height: 7px; border-radius: 999px; background: currentColor;
        display: inline-block;
        animation: tucky-typing-bounce 1s infinite ease-in-out;
      }
    `}</style>
  );
}

/* ---------------------------------------------------------------------- */
/*  SHARED UI BITS                                                         */
/* ---------------------------------------------------------------------- */

function Badge({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="inline-flex items-center gap-2 px-4 py-1.5 text-xs sm:text-sm font-bold uppercase tracking-wide"
      style={brutal(C.surface, 999)}
    >
      {children}
    </div>
  );
}

function PrimaryButton({ children, onClick, disabled, style: extra = {} }: { children: React.ReactNode; onClick?: () => void; disabled?: boolean; style?: React.CSSProperties }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="tucky-hover-lift inline-flex items-center justify-center gap-2 px-6 py-3.5 font-bold text-sm sm:text-base cursor-pointer"
      style={{ ...brutal(C.black, 20), color: "#fff", ...extra }}
    >
      {children}
    </button>
  );
}

function StoreBadge({ icon, lineTop, lineBottom, onClick }: { icon: React.ReactNode; lineTop: string; lineBottom: string; onClick?: () => void }) {
  return (
    <button
      onClick={onClick}
      className="tucky-hover-lift inline-flex items-center gap-3 px-5 py-2.5 cursor-pointer"
      style={{ ...brutal(C.black, 14), color: "#fff" }}
    >
      {icon}
      <span className="text-left leading-tight">
        <span className="block text-neutral-300" style={{ fontSize: 10 }}>{lineTop}</span>
        <span className="block text-sm font-extrabold" style={{ marginTop: -1 }}>{lineBottom}</span>
      </span>
    </button>
  );
}

function AppStoreBadge({ lineTop = "Download on the", lineBottom = "App Store", ...props }: { lineTop?: string; lineBottom?: string; onClick?: () => void }) {
  return <StoreBadge icon={<Smartphone size={22} />} lineTop={lineTop} lineBottom={lineBottom} {...props} />;
}

function GooglePlayBadge({ lineTop = "Get it on", lineBottom = "Google Play", ...props }: { lineTop?: string; lineBottom?: string; onClick?: () => void }) {
  return <StoreBadge icon={<Play size={20} fill="#fff" />} lineTop={lineTop} lineBottom={lineBottom} {...props} />;
}

function Tooltip({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <div className="relative inline-flex group">
      {children}
      <div
        className="pointer-events-none absolute left-1/2 top-full mt-2 -translate-x-1/2 whitespace-nowrap px-3 py-1.5 text-xs font-bold opacity-0 group-hover:opacity-100 transition-opacity"
        style={{ ...brutal(C.surface, 10), zIndex: 50 }}
      >
        {label}
      </div>
    </div>
  );
}

function LangToggle({ lang, setLang }: { lang: "pt" | "en"; setLang: (l: "pt" | "en") => void }) {
  return (
    <button
      onClick={() => setLang(lang === "pt" ? "en" : "pt")}
      className="tucky-hover-lift inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold shrink-0 cursor-pointer"
      style={brutalFlat(C.surface, 999)}
      aria-label="Toggle language"
    >
      <Globe size={13} /> {lang === "pt" ? "PT-BR" : "EN"}
    </button>
  );
}

function SectionTitle({ eyebrow, title, sub, center = true }: { eyebrow?: string; title: string; sub?: string; center?: boolean }) {
  return (
    <div className={`max-w-2xl ${center ? "mx-auto text-center" : ""} mb-12`}>
      {eyebrow && (
        <p className="text-sm font-bold uppercase tracking-wide mb-3" style={{ color: C.pink }}>
          {eyebrow}
        </p>
      )}
      <h2 className="text-3xl sm:text-4xl font-extrabold mb-4 leading-tight" style={{ fontFamily: FONT_HEAD }}>
        {title}
      </h2>
      {sub && <p className="text-base sm:text-lg text-neutral-700">{sub}</p>}
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/*  TOP BAR + NAVBAR                                                       */
/* ---------------------------------------------------------------------- */

function TopBar({ t }: { t: typeof STRINGS.pt }) {
  return (
    <div style={{ background: "var(--landing-topbar-bg)", color: "var(--landing-topbar-text)", height: 38 }} className="overflow-hidden flex items-center select-none">
      <div className="flex whitespace-nowrap tucky-marquee-track">
        <span className="text-xs font-bold tracking-wide uppercase px-2">{t.topbar.repeat(4)}</span>
        <span className="text-xs font-bold tracking-wide uppercase px-2">{t.topbar.repeat(4)}</span>
      </div>
    </div>
  );
}

function Navbar({ page, setPage, onCTA, t, lang, setLang }: {
  page: string;
  setPage: (id: string) => void;
  onCTA: () => void;
  t: typeof STRINGS.pt;
  lang: "pt" | "en";
  setLang: (l: "pt" | "en") => void;
}) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    function onScroll() { setScrolled(window.scrollY > 10); }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  function go(id: string) { setPage(id); setOpen(false); }

  return (
    <div className="sticky z-40 px-3 sm:px-6" style={{ top: 38 }}>
      <div
        className="max-w-6xl mx-auto px-6 sm:px-8 h-16 flex items-center justify-between gap-3 transition-shadow"
        style={{
          marginTop: 14,
          background: C.cream,
          border: `3.5px solid ${C.black}`,
          borderRadius: 999,
          boxShadow: scrolled ? `5px 5px 0px ${C.black}` : "none",
        }}
      >
        <button onClick={() => go("inicio")} className="flex items-center gap-2 shrink-0 cursor-pointer">
          <Logo size={32} />
          <span className="text-lg font-extrabold" style={{ fontFamily: FONT_HEAD }}>tucky</span>
        </button>

        <nav className="hidden lg:flex items-center gap-5 xl:gap-6">
          {NAV_ORDER.map((id) => (
            <button key={id} onClick={() => go(id)} className="tucky-nav-link text-sm font-bold cursor-pointer" style={{ color: C.black, opacity: page === id ? 1 : 0.65 }}>
              {t.nav[id as keyof typeof t.nav]}
            </button>
          ))}
        </nav>

        <div className="hidden lg:flex items-center gap-3">
          <LangToggle lang={lang} setLang={setLang} />
          <Tooltip label={t.ctaTooltip}>
            <PrimaryButton onClick={onCTA}>{t.heroCtaPrimary} <ArrowRight size={16} /></PrimaryButton>
          </Tooltip>
        </div>

        <div className="lg:hidden flex items-center gap-2">
          <LangToggle lang={lang} setLang={setLang} />
          <button className="tucky-hover-lift p-2 cursor-pointer" style={brutalFlat(C.surface, 12)} onClick={() => setOpen((v) => !v)} aria-label="menu">
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {open && (
        <div className="lg:hidden max-w-6xl mx-auto mt-2 px-5 py-5 flex flex-col gap-1 tucky-pop" style={brutal(C.surface, 26)}>
          {NAV_ORDER.map((id) => (
            <button key={id} onClick={() => go(id)} className="text-left py-2.5 text-sm font-bold border-b cursor-pointer" style={{ borderColor: "#0000001a" }}>
              {t.nav[id as keyof typeof t.nav]}
            </button>
          ))}
          <div className="pt-3">
            <PrimaryButton onClick={() => { setOpen(false); onCTA(); }} style={{ width: "100%" }}>
              {t.heroCtaPrimary} <ArrowRight size={16} />
            </PrimaryButton>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/*  HERO                                                                   */
/* ---------------------------------------------------------------------- */

function Hero({ t, onCTA }: { t: typeof STRINGS.pt; onCTA: () => void }) {
  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-14 sm:pt-20 pb-16 grid lg:grid-cols-2 gap-12 items-center">
      <div className="tucky-fade-up">
        <Badge><Lock size={14} /> {t.heroBadge}</Badge>

        <h1
          className="mt-6 text-4xl sm:text-5xl lg:text-6xl font-extrabold"
          style={{ fontFamily: FONT_HEAD, lineHeight: 1.08 }}
        >
          {t.heroTitle[0]}
          <br />
          {t.heroTitle[1]}
        </h1>

        <p className="mt-6 text-base sm:text-lg text-neutral-700 max-w-md">{t.heroSub}</p>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <PrimaryButton onClick={onCTA}>{t.heroCtaPrimary} <ArrowRight size={16} /></PrimaryButton>
          <AppStoreBadge lineTop={t.appBadges.storeTop} lineBottom={t.appBadges.storeBottom} onClick={onCTA} />
        </div>

        <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-neutral-700">
          <span className="flex items-center gap-1.5"><Lock size={14} /> {t.heroMicrocopy[0]}</span>
          <span className="flex items-center gap-1.5"><ShieldCheck size={14} /> {t.heroMicrocopy[1]}</span>
          <span className="flex items-center gap-1.5"><Zap size={14} /> {t.heroMicrocopy[2]}</span>
        </div>
      </div>

      <div className="relative tucky-fade-up" style={{ animationDelay: "0.1s" }}>
        <HeroDesktopIllustration />
        <p
          className="hidden sm:block absolute text-2xl"
          style={{ fontFamily: FONT_HAND, color: C.pink, right: -8, bottom: -28, transform: "rotate(-6deg)" }}
        >
          {t.heroAnnotation}
        </p>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------------- */
/*  PROBLEM / SOLUTION / STEPS                                             */
/* ---------------------------------------------------------------------- */

function ProblemSection({ t }: { t: typeof STRINGS.pt }) {
  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
      <SectionTitle title={t.problemsTitle} />
      <div className="flex flex-col lg:flex-row gap-8 items-center">
        <div style={{ flex: "0 0 280px", width: "100%", maxWidth: 280 }} className="mx-auto lg:mx-0">
          <PainScatteredIllustration />
        </div>
        <div className="grid sm:grid-cols-3 gap-5" style={{ flex: 1, width: "100%" }}>
          {PROBLEM_META.map((m, i) => {
            const p = t.problems[i];
            const Icon = m.icon;
            return (
              <div key={i} className="p-6" style={brutal(C.surface, 26)}>
                <div className="w-11 h-11 rounded-full flex items-center justify-center mb-4" style={{ background: m.color }}>
                  <Icon size={20} color="#fff" />
                </div>
                <h3 className="font-extrabold text-lg mb-2" style={{ fontFamily: FONT_HEAD }}>{p.title}</h3>
                <p className="text-sm text-neutral-600 leading-relaxed">{p.text}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function SolutionSection({ t }: { t: typeof STRINGS.pt }) {
  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
      <SectionTitle title={t.solutionTitle} sub={t.solutionSub} />
      <div className="mx-auto max-w-sm">
        <SolutionLibraryIllustration />
      </div>
    </section>
  );
}

function StepsSection({ t, onCTA }: { t: typeof STRINGS.pt; onCTA: () => void }) {
  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
      <SectionTitle title={t.stepsTitle} />
      <div className="grid md:grid-cols-3 gap-5 mb-10">
        {STEPS_META.map((m, i) => {
          const s = t.steps[i];
          const Icon = m.icon;
          const Mock = STEP_MOCKS[i];
          return (
            <div key={m.n} className="p-6 flex flex-col" style={brutal(C.surface, 26)}>
              <div className="mb-5">
                <Mock />
              </div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-3xl font-extrabold text-neutral-200" style={{ fontFamily: FONT_HEAD }}>{m.n}</span>
                <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ background: m.color }}>
                  <Icon size={18} color={i === 0 ? C.accentText : "#FFFFFF"} />
                </div>
              </div>
              <h3 className="font-extrabold text-lg mb-2" style={{ fontFamily: FONT_HEAD }}>{s.title}</h3>
              <p className="text-sm text-neutral-600 leading-relaxed">{s.text}</p>
            </div>
          );
        })}
      </div>
      <div className="text-center">
        <PrimaryButton onClick={onCTA}>{t.stepsCta} <ArrowRight size={16} /></PrimaryButton>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------------- */
/*  CONTRAST — animated like a live chat                                   */
/* ---------------------------------------------------------------------- */

function ContrastSection({ t }: { t: typeof STRINGS.pt }) {
  const [state, setState] = useState<{ q: boolean; typing: boolean; a: boolean }[]>(() => t.contrast.map(() => ({ q: false, typing: false, a: false })));
  const sectionRef = useRef<HTMLElement>(null);
  const startedRef = useRef(false);
  const timers = useRef<NodeJS.Timeout[]>([]);

  useEffect(() => {
    setState(t.contrast.map(() => ({ q: false, typing: false, a: false })));
    startedRef.current = false;
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, [t]);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !startedRef.current) {
            startedRef.current = true;
            let delay = 250;
            t.contrast.forEach((_, i) => {
              timers.current.push(setTimeout(() => {
                setState((s) => { const n = [...s]; n[i] = { ...n[i], q: true }; return n; });
              }, delay));
              delay += 600;
              timers.current.push(setTimeout(() => {
                setState((s) => { const n = [...s]; n[i] = { ...n[i], typing: true }; return n; });
              }, delay));
              delay += 950;
              timers.current.push(setTimeout(() => {
                setState((s) => { const n = [...s]; n[i] = { ...n[i], typing: false, a: true }; return n; });
              }, delay));
              delay += 450;
            });
          }
        });
      },
      { threshold: 0.25 }
    );
    io.observe(el);
    return () => {
      io.disconnect();
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, [t]);

  return (
    <section ref={sectionRef} className="max-w-4xl mx-auto px-4 sm:px-6 py-16">
      <SectionTitle title={t.contrastTitle} />
      <div className="flex flex-col gap-6">
        {t.contrast.map((c, i) => {
          const color = CONTRAST_COLORS[i];
          const st = state[i] || { q: false, typing: false, a: false };
          return (
            <div key={i} className="flex flex-col gap-3" style={{ minHeight: 56 }}>
              {st.q && (
                <div className="self-start tucky-pop px-5 py-3" style={{ ...brutalFlat(C.surface, 20), maxWidth: "80%" }}>
                  <p className="text-sm font-semibold text-neutral-700">{c.q}</p>
                </div>
              )}
              {st.typing && (
                <div className="self-end tucky-pop px-5 py-3.5 flex items-center gap-1.5" style={{ ...brutal(color, 20), color: i === 0 ? C.accentText : "#FFFFFF" }}>
                  <span className="tucky-typing-dot" style={{ animationDelay: "0ms" }} />
                  <span className="tucky-typing-dot" style={{ animationDelay: "150ms" }} />
                  <span className="tucky-typing-dot" style={{ animationDelay: "300ms" }} />
                </div>
              )}
              {st.a && (
                <div className="self-end tucky-pop px-5 py-3 flex items-start gap-2" style={{ ...brutal(color, 20), maxWidth: "80%", color: i === 0 ? C.accentText : "#FFFFFF" }}>
                  <MessageCircle size={16} className="mt-0.5 shrink-0" color={i === 0 ? C.accentText : "#FFFFFF"} />
                  <p className="text-sm font-bold" style={{ color: i === 0 ? C.accentText : "#FFFFFF" }}>{c.a}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------------- */
/*  SOCIAL PROOF                                                           */
/* ---------------------------------------------------------------------- */

const STORE_RATING: { value: string; count: string } | null = null;
const TRUST_ICONS: Record<string, React.ComponentType<{ size?: number; color?: string }>> = {
  lock: Lock,
  shield: ShieldCheck,
  globe: Globe,
};

function SocialProofSection({ t }: { t: typeof STRINGS.pt }) {
  const sp = t.socialProof;
  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 py-16">
      <SectionTitle eyebrow={sp.eyebrow} title={sp.title} />

      <div className="grid sm:grid-cols-3 gap-4 mb-8">
        {sp.trust.map((item, i) => {
          const Icon = TRUST_ICONS[item.icon] || ShieldCheck;
          return (
            <div key={i} className="flex items-center gap-3 p-5" style={brutal(C.surface, 20)}>
              <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: C.yellow }}>
                <Icon size={18} color={C.accentText} />
              </div>
              <p className="text-sm font-bold">{item.text}</p>
            </div>
          );
        })}
      </div>

      <div className="grid md:grid-cols-12 gap-8 items-center p-6 sm:p-8" style={brutal(C.cream, 28)}>
        <div className="md:col-span-6 flex flex-col gap-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 self-start rounded-full bg-[#35C96B] text-black border-2 border-black font-extrabold text-xs">
            <Zap size={13} /> Sincronização Instantânea
          </div>
          <h3 className="text-2xl font-black leading-tight" style={{ fontFamily: FONT_HEAD }}>
            {sp.featureHighlight}
          </h3>
          <p className="text-sm text-neutral-700 leading-relaxed">
            Seus links, coleções e notas salvos com um toque e organizados sem complicação. Zero intermediários, zero anúncios e criptografia total.
          </p>
          <div className="pt-2">
            <div className="inline-block px-3.5 py-1.5 text-xs font-bold" style={brutalFlat(C.surface, 999)}>
              {sp.ratingFallback}
            </div>
          </div>
        </div>
        <div className="md:col-span-6 flex justify-center">
          <ProofBulkIllustration />
        </div>
      </div>
    </section>
  );
}

function PublicReviewsSection({ isBR }: { isBR: boolean }) {
  const [reviews, setReviews] = useState<any[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    api.getPublicReviews('landing')
      .then((list) => {
        if (Array.isArray(list)) {
          setReviews(list);
        }
      })
      .catch(() => {});
  }, []);

  // Tripled list for infinite seamless auto-scrolling loop whenever reviews exist
  const autoScrollReviews = reviews.length > 0 ? [
    ...reviews,
    ...reviews,
    ...reviews,
  ] : [];

  useEffect(() => {
    const el = scrollRef.current;
    if (!el || reviews.length === 0) return;

    let animId: number;
    let accumulatedScroll = el.scrollLeft;
    const scrollSpeed = 0.85;

    const loop = () => {
      if (!isPaused && el) {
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
  }, [isPaused, reviews.length]);

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
      <div className="text-center mb-10">
        <span className="text-xs font-black uppercase tracking-wider text-neutral-700 bg-pink-100 px-3.5 py-1 rounded-full border-2 border-black inline-block shadow-[2px_2px_0px_#000]">
          {isBR ? 'Avaliações Reais de Usuários' : 'Real User Reviews'}
        </span>
        <h2 className="text-2xl sm:text-3xl font-black mt-3" style={{ fontFamily: FONT_HEAD }}>
          {isBR ? 'O que quem usa o Tucky diz' : 'What Tucky users are saying'}
        </h2>
      </div>

      {reviews.length > 0 ? (
        <div
          ref={scrollRef}
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onTouchStart={() => setIsPaused(true)}
          onTouchEnd={() => {
            setTimeout(() => setIsPaused(false), 1200);
          }}
          className="flex gap-4 overflow-x-hidden pb-4 pt-1 cursor-grab active:cursor-grabbing select-none"
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          {autoScrollReviews.map((rev, index) => (
            <div
              key={`${rev.id}-${index}`}
              className="min-w-[280px] max-w-[280px] shrink-0 rounded-[22px] border-2.5 border-black bg-white p-5 shadow-[4px_4px_0px_#000000] flex flex-col justify-between transition-transform"
            >
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <div
                    className="relative shrink-0 h-12 w-12 rounded-full border-2 border-black overflow-hidden shadow-[2px_2px_0px_#000000] bg-neutral-100 flex items-center justify-center text-sm font-black select-none"
                    onContextMenu={(e) => e.preventDefault()}
                  >
                    {rev.avatarUrl ? (
                      <>
                        <img
                          src={rev.avatarUrl}
                          alt={rev.name}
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
                      (rev.name || 'U').charAt(0).toUpperCase()
                    )}
                  </div>
                  <div>
                    <div className="text-sm font-black text-neutral-900 leading-tight">
                      {rev.name}
                    </div>
                    <div className="text-xs font-semibold text-neutral-500 mt-0.5">
                      {rev.bio || (isBR ? 'Usuário Verificado' : 'Verified User')}
                    </div>
                  </div>
                </div>

                <div className="flex items-center text-[#E04B83] text-xs mb-3 tracking-wider">
                  {'★'.repeat(rev.rating || 5)}
                </div>

                <p className="text-sm font-medium text-neutral-800 leading-relaxed italic">
                  &ldquo;{rev.review}&rdquo;
                </p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="p-8 text-center max-w-md mx-auto rounded-[24px] border-3 border-black bg-white shadow-[4px_4px_0px_#000]">
          <div className="text-2xl mb-2">💗</div>
          <h3 className="font-black text-base text-neutral-900 mb-1">
            {isBR ? 'Sua avaliação pode estar aqui!' : 'Your review could be here!'}
          </h3>
          <p className="text-xs font-medium text-neutral-600">
            {isBR 
              ? 'Envie sua avaliação nas Configurações do app. Após a aprovação do admin com a opção de exibir na Landing Page, ela aparecerá em destaque aqui.'
              : 'Submit your review in app Settings. Once approved by admin to show on the Landing Page, it will be featured here.'}
          </p>
        </div>
      )}
    </section>
  );
}

/* ---------------------------------------------------------------------- */
/*  PLAYGROUND                                                             */
/* ---------------------------------------------------------------------- */

function CorePillarsSection({ isBR, onGetStarted }: { isBR: boolean; onGetStarted: () => void }) {
  const features = [
    {
      icon: <Lock size={22} className="text-white" />,
      color: "#F53B78",
      title: isBR ? "Criptografia Ponta-a-Ponta Real" : "True End-to-End Encryption",
      desc: isBR
        ? "Seus links, títulos e notas são cifrados diretamente no seu aparelho antes de irem para a nuvem. Nem nós temos acesso à sua chave."
        : "Your links, titles and notes are encrypted right on your device before touching the cloud. Even we cannot read them.",
    },
    {
      icon: <Zap size={22} style={{ color: "var(--landing-accent-text)" }} />,
      color: "var(--landing-accent)",
      title: isBR ? "Busca Instantânea Sub-0.03s" : "Sub-0.03s Instant Search",
      desc: isBR
        ? "Encontre qualquer conteúdo guardado em segundos, seja pesquisando pelo título do artigo, nome do vídeo ou tag (#receitas)."
        : "Find any saved content in seconds by searching title, video name or tag (#recipes).",
    },
    {
      icon: <Layers size={22} className="text-white" />,
      color: "#4E82FF",
      title: isBR ? "Organização em Lote sem Esforço" : "Effortless Batch Organization",
      desc: isBR
        ? "Selecione múltiplos links de uma vez só com um toque para mover, etiquetar ou limpar sua caixa de entrada em segundos."
        : "Select multiple links at once to move, tag or clean up your inbox in seconds.",
    },
  ];

  return (
    <section className="py-20 bg-white border-b-3 border-black relative overflow-hidden">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-neutral-900 leading-tight">
            {isBR ? "Feito para quem exige " : "Built for those who demand "}
            <span className="relative inline-block" style={{ color: C.pink }}>
              privacidade e velocidade.
            </span>
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-4xl mx-auto">
          {features.map((feat, idx) => (
            <div
              key={idx}
              className="rounded-2xl border-2 border-black p-5 shadow-[4px_4px_0px_#111111] flex flex-col justify-between"
              style={{ background: "var(--landing-bg)" }}
            >
              <div>
                <div
                  className="w-10 h-10 rounded-xl border-2 border-black flex items-center justify-center mb-3.5 shadow-[2px_2px_0px_#111111]"
                  style={{ backgroundColor: feat.color }}
                >
                  {feat.icon}
                </div>
                <h3 className="text-base font-black text-neutral-900 mb-1.5 leading-snug">
                  {feat.title}
                </h3>
                <p className="text-xs font-semibold text-neutral-600 leading-relaxed">
                  {feat.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}


/* ---------------------------------------------------------------------- */
/*  PRICING                                                                */
/* ---------------------------------------------------------------------- */

function Modal({ open, onClose, children }: { open: boolean; onClose: () => void; children: React.ReactNode }) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(17,17,17,0.55)" }}
      onClick={onClose}
    >
      <div className="tucky-pop w-full max-w-sm p-6 sm:p-7" style={brutal(C.surface, 26)} onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}

function PricingSection({ t, onCTA }: { t: typeof STRINGS.pt; onCTA: () => void }) {
  const p = t.pricing;
  const [yearly, setYearly] = useState(false);
  const [showDownsell, setShowDownsell] = useState(false);

  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 py-16">
      <SectionTitle eyebrow={p.eyebrow} title={p.title} sub={p.sub} />

      <div className="grid sm:grid-cols-2 gap-5">
        <div className="p-6 sm:p-7 flex flex-col" style={brutal(C.surface, 26)}>
          <h3 className="font-extrabold text-xl mb-1" style={{ fontFamily: FONT_HEAD }}>{p.free.name}</h3>
          <p className="mb-5">
            <span className="text-3xl font-extrabold">{p.free.price}</span>{" "}
            <span className="text-sm text-neutral-500 font-semibold">{p.free.period}</span>
          </p>
          <div className="flex flex-col gap-2.5 mb-6 flex-1">
            {p.free.features.map((f, i) => (
              <span key={i} className="flex items-center gap-2 text-sm font-semibold">
                <Check size={15} color={C.green} strokeWidth={3} /> {f}
              </span>
            ))}
          </div>
          <button
            onClick={() => setShowDownsell(true)}
            className="tucky-hover-lift w-full py-3 font-bold text-sm cursor-pointer"
            style={brutalFlat(C.cream, 16)}
          >
            {p.free.cta}
          </button>
        </div>

        <div className="p-6 sm:p-7 flex flex-col relative" style={brutal(C.black, 26, C.yellow)}>
          <span
            className="absolute -top-3 right-6 px-3 py-1 text-[11px] font-extrabold"
            style={{ background: C.yellow, border: `2.5px solid ${C.black}`, borderRadius: 999, color: C.accentText }}
          >
            {!yearly ? p.pro.badge : p.savingsBadge}
          </span>
          <h3 className="font-extrabold text-xl mb-3" style={{ color: "#fff", fontFamily: FONT_HEAD }}>{p.pro.name}</h3>

          <div className="inline-flex gap-1 p-1 mb-4 self-start" style={brutalFlat("rgba(0,0,0,0.28)", 999)}>
            <button
              onClick={() => setYearly(false)}
              className="px-3 py-1.5 text-xs font-bold rounded-full transition-colors cursor-pointer"
              style={{ background: !yearly ? "#fff" : "transparent", color: !yearly ? C.black : "#fff" }}
            >
              {p.toggleMonthly}
            </button>
            <button
              onClick={() => setYearly(true)}
              className="px-3 py-1.5 text-xs font-bold rounded-full transition-colors cursor-pointer"
              style={{ background: yearly ? "#fff" : "transparent", color: yearly ? C.black : "#fff" }}
            >
              {p.toggleYearly}
            </button>
          </div>

          <p className="mb-1">
            <span className="text-3xl font-extrabold" style={{ color: "#fff" }}>
              {!yearly ? p.pro.priceMonthly : p.pro.priceYearly}
            </span>{" "}
            <span className="text-sm font-semibold" style={{ color: "#ffffffaa" }}>
              {!yearly ? p.pro.periodMonthly : p.pro.periodYearly}
            </span>
          </p>
          <p className="text-xs font-bold mb-5" style={{ color: C.proHighlight, visibility: "visible" }}>
            {p.pro.yearlyNote}
          </p>

          <div className="flex flex-col gap-2.5 mb-6 flex-1">
            {p.pro.features.map((f, i) => (
              <span key={i} className="flex items-center gap-2 text-sm font-semibold" style={{ color: "#fff" }}>
                <Check size={15} color={C.proHighlight} strokeWidth={3} /> {f}
              </span>
            ))}
          </div>
          <PrimaryButton onClick={onCTA} style={{ width: "100%", background: C.yellow, color: C.accentText }}>
            {p.pro.cta} <ArrowRight size={16} />
          </PrimaryButton>
        </div>
      </div>

      <Modal open={showDownsell} onClose={() => setShowDownsell(false)}>
        <h3 className="font-extrabold text-lg mb-3" style={{ fontFamily: FONT_HEAD }}>{p.downsell.title}</h3>
        <p className="text-sm text-neutral-600 leading-relaxed mb-6">{p.downsell.body}</p>
        <div className="flex flex-col gap-2.5">
          <PrimaryButton onClick={() => { setShowDownsell(false); onCTA(); }} style={{ width: "100%" }}>
            {p.downsell.ctaPro}
          </PrimaryButton>
          <button onClick={() => { setShowDownsell(false); onCTA(); }} className="text-xs font-bold text-neutral-500 py-2 cursor-pointer">
            {p.downsell.ctaFree}
          </button>
        </div>
      </Modal>
    </section>
  );
}

/* ---------------------------------------------------------------------- */
/*  CONVERSION BANNER + FAQ                                                */
/* ---------------------------------------------------------------------- */

function ConversionBanner({ t }: { t: typeof STRINGS.pt }) {
  return (
    <section id="tucky-download" style={{ background: C.yellow, borderTop: `3.5px solid ${C.black}`, borderBottom: `3.5px solid ${C.black}` }}>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16 flex flex-col items-center text-center gap-6">
        <Logo size={64} />
        <h2 className="text-3xl sm:text-4xl font-extrabold leading-tight" style={{ fontFamily: FONT_HEAD, color: C.accentText }}>
          {t.bannerTitle[0]}
          <br />
          {t.bannerTitle[1]}
        </h2>
        <div className="flex flex-wrap justify-center gap-3">
          <AppStoreBadge lineTop={t.appBadges.storeTop} lineBottom={t.appBadges.storeBottom} />
          <GooglePlayBadge lineTop={t.appBadges.playTop} lineBottom={t.appBadges.playBottom} />
        </div>
      </div>
    </section>
  );
}

function FaqSection({ t }: { t: typeof STRINGS.pt }) {
  const [open, setOpen] = useState(0);
  return (
    <section className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
      <SectionTitle title={t.faqTitle} />
      <div className="flex flex-col gap-3">
        {t.faq.map((f, i) => (
          <div key={i} style={brutalFlat(C.surface, 18)} className="overflow-hidden tucky-hover-lift">
            <button onClick={() => setOpen(open === i ? -1 : i)} className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left cursor-pointer">
              <span className="font-bold text-sm sm:text-base">{f.q}</span>
              <span
                className="shrink-0 w-8 h-8 rounded-full flex items-center justify-center transition-transform"
                style={{ border: `2.5px solid ${C.black}`, transform: open === i ? "rotate(45deg)" : "rotate(0)" }}
              >
                <Plus size={16} />
              </span>
            </button>
            {open === i && <div className="px-5 pb-4 text-sm text-neutral-600 leading-relaxed">{f.a}</div>}
          </div>
        ))}
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------------- */
/*  GUIAS ÚTEIS                                                            */
/* ---------------------------------------------------------------------- */

function GuidesSection({ t, onOpenGuide, onSeeAll }: { t: typeof STRINGS.pt; onOpenGuide: (id: string) => void; onSeeAll: () => void }) {
  return (
    <section className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
      <div className="flex items-end justify-between mb-6 gap-4">
        <h2 className="text-2xl sm:text-3xl font-extrabold" style={{ fontFamily: FONT_HEAD }}>{t.guidesTitle}</h2>
        <button onClick={onSeeAll} className="text-sm font-bold underline underline-offset-4 shrink-0 hover:opacity-60 cursor-pointer">
          {t.guidesSeeAll}
        </button>
      </div>
      <div className="flex flex-col" style={{ borderTop: "1px solid #00000014" }}>
        {t.guides.map((g) => (
          <button
            key={g.postId}
            onClick={() => onOpenGuide(g.postId)}
            className="text-left py-4 flex flex-col gap-1 hover:opacity-70 cursor-pointer"
            style={{ borderBottom: "1px solid #00000014" }}
          >
            <span className="text-xs font-bold uppercase tracking-wide text-neutral-400">{g.category}</span>
            <span className="font-extrabold text-base sm:text-lg" style={{ fontFamily: FONT_HEAD }}>{g.title}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------------- */
/*  FOOTER                                                                 */
/* ---------------------------------------------------------------------- */

function Footer({ t, setPage }: { t: typeof STRINGS.pt; setPage: (id: string) => void }) {
  return (
    <footer style={{ borderTop: `3.5px solid ${C.black}`, background: C.cream }}>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 flex flex-col items-center text-center gap-5">
        <p className="text-xs text-neutral-500">{t.footerCopyright}</p>
        <div className="flex flex-wrap justify-center gap-x-6 gap-y-2">
          {FOOTER_LINK_IDS.map((id) => (
            <button key={id} onClick={() => setPage(id)} className="text-sm font-bold underline underline-offset-4 hover:opacity-60 cursor-pointer">
              {t.nav[id as keyof typeof t.nav]}
            </button>
          ))}
        </div>
      </div>
    </footer>
  );
}

/* ---------------------------------------------------------------------- */
/*  SIMPLE PAGE SHELL                                                      */
/* ---------------------------------------------------------------------- */

function PageShell({ eyebrow, title, sub, children }: { eyebrow?: string; title: string; sub?: string; children: React.ReactNode }) {
  return (
    <section className="max-w-3xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
      <SectionTitle eyebrow={eyebrow} title={title} sub={sub} center={false} />
      <div className="flex flex-col gap-6 text-sm sm:text-base text-neutral-700 leading-relaxed">{children}</div>
    </section>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode; key?: React.Key }) {
  return (
    <div className="p-6" style={brutal(C.surface, 24)}>
      <h3 className="font-extrabold text-base mb-2" style={{ fontFamily: FONT_HEAD }}>{title}</h3>
      <p className="text-sm text-neutral-600 leading-relaxed">{children}</p>
    </div>
  );
}

function NumBadge({ n }: { n: string }) {
  return (
    <span
      className="inline-flex items-center justify-center shrink-0 font-extrabold text-sm"
      style={{ width: 32, height: 32, background: C.yellow, color: C.accentText, border: `2.5px solid ${C.black}`, borderRadius: 10, fontFamily: FONT_HEAD }}
    >
      {n}
    </span>
  );
}

/* ---------------------------------------------------------------------- */
/*  PAGES                                                                  */
/* ---------------------------------------------------------------------- */

function SobrePage({ t }: { t: typeof STRINGS.pt }) {
  const p = t.pages.sobre;
  return (
    <PageShell eyebrow={p.eyebrow} title={p.title} sub={p.sub}>
      <div className="flex flex-col gap-3">
        <p className="text-sm font-bold" style={{ color: C.pink }}>{p.founderLine}</p>
        <div className="p-6" style={brutal(C.surface, 24)}>
          <p className="text-base sm:text-lg leading-relaxed">{p.quote}</p>
        </div>
      </div>

      {p.sections.map((sec, i) => (
        <div key={i} className="flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <NumBadge n={sec.n} />
            <h3 className="font-extrabold text-lg sm:text-xl" style={{ fontFamily: FONT_HEAD }}>{sec.title}</h3>
          </div>
          {"paragraphs" in sec && sec.paragraphs && sec.paragraphs.map((par, j) => <p key={j}>{par}</p>)}
          {"bullets" in sec && sec.bullets && (
            <div className="grid sm:grid-cols-3 gap-4">
              {sec.bullets.map((b, j) => <Block key={j} title={b.title}>{b.text}</Block>)}
            </div>
          )}
        </div>
      ))}
    </PageShell>
  );
}

function BlogPage({ t, selectedPost, setSelectedPost }: { t: typeof STRINGS.pt; selectedPost: string | null; setSelectedPost: (id: string | null) => void }) {
  const [posts, setPosts] = useState<any[]>(t.blogPosts || []);
  const [currentPost, setCurrentPost] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    console.log('Fetching public blog posts...');
    api.getPublicBlogPosts()
      .then((res) => {
        console.log('Blog posts loaded:', res);
        // Ensure res is treated as an object with a posts array
        const safeRes = res || { posts: [] };
        if (Array.isArray(safeRes.posts)) {
          setPosts(safeRes.posts);
        } else {
          setPosts([]);
        }
      })
      .catch((err) => {
        console.error('Error loading blog posts:', err);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (selectedPost) {
      setDetailLoading(true);
      api.getPublicBlogPost(selectedPost)
        .then((p) => {
          if (p) setCurrentPost(p);
        })
        .catch(() => {
          const fallback = posts.find((p) => p.id === selectedPost || p.slug === selectedPost);
          setCurrentPost(fallback || null);
        })
        .finally(() => setDetailLoading(false));
    } else {
      setCurrentPost(null);
    }
  }, [selectedPost, posts]);

  if (selectedPost) {
    if (detailLoading) {
      return (
        <PageShell eyebrow={t.blogEyebrow} title="Carregando artigo...">
          <div className="py-12 text-center text-sm font-bold text-neutral-500">Carregando...</div>
        </PageShell>
      );
    }
    const post = currentPost || posts.find((p) => p.id === selectedPost || p.slug === selectedPost);
    if (!post) {
      return (
        <PageShell eyebrow={t.blogEyebrow} title="Artigo não encontrado">
          <button onClick={() => setSelectedPost(null)} className="text-sm font-bold mb-2 self-start cursor-pointer" style={{ color: C.pink }}>
            {t.blogBack}
          </button>
        </PageShell>
      );
    }
    return (
      <PageShell eyebrow={post.category || post.date || "Blog"} title={post.title}>
        <button onClick={() => setSelectedPost(null)} className="text-sm font-bold mb-4 self-start cursor-pointer" style={{ color: C.pink }}>
          {t.blogBack}
        </button>
        {post.imageUrl && (
          <img src={post.imageUrl} alt={post.title} className="w-full h-64 object-cover rounded-2xl border-2 border-black mb-6 shadow-[4px_4px_0px_#111]" />
        )}
        <div className="space-y-4 text-base leading-relaxed text-neutral-800 font-medium break-words">
          {(post.content || post.body || "").split("\n\n").map((par: string, i: number) => <p key={i}>{par}</p>)}
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell eyebrow={t.blogEyebrow} title={t.blogTitle}>
      {loading ? (
        <div className="py-12 text-center text-sm font-bold text-neutral-500">Carregando artigos...</div>
      ) : posts.length === 0 ? (
        <div className="py-12 text-center text-sm font-bold text-neutral-500">Nenhum artigo publicado no momento.</div>
      ) : (
        <div className="flex flex-col gap-5">
          {posts.map((p) => (
            <button key={p.id || p.slug} onClick={() => setSelectedPost(p.slug || p.id)} className="text-left p-6 tucky-hover-lift cursor-pointer" style={brutal(C.surface, 24)}>
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-bold uppercase tracking-wide text-neutral-400">{p.date || new Date(p.publishedAt || p.createdAt || Date.now()).toLocaleDateString('pt-BR')}</p>
                {p.category && (
                  <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full border border-black bg-pink-100 text-pink-900">{p.category}</span>
                )}
              </div>
              <h3 className="font-extrabold text-lg mb-2" style={{ fontFamily: FONT_HEAD }}>{p.title}</h3>
              <p className="text-sm text-neutral-600 mb-3">{p.subtitle || p.excerpt || (p.content ? p.content.slice(0, 140) + '...' : '')}</p>
              <span className="text-sm font-bold flex items-center gap-1" style={{ color: C.pink }}>
                {t.blogReadMore} <ArrowRight size={14} />
              </span>
            </button>
          ))}
        </div>
      )}
    </PageShell>
  );
}

function TransparenciaPage({ t }: { t: typeof STRINGS.pt }) {
  const p = t.pages.transparencia;
  return (
    <PageShell eyebrow={p.eyebrow} title={p.title} sub={p.sub}>
      {p.blocks.map((b, i) => <Block key={i} title={b.title}>{b.text}</Block>)}
    </PageShell>
  );
}

function PrivacidadePage({ t }: { t: typeof STRINGS.pt }) {
  const p = t.pages.privacidade;
  return (
    <PageShell eyebrow={p.eyebrow} title={p.title} sub={p.sub}>
      {p.blocks.map((b, i) => <Block key={i} title={b.title}>{b.text}</Block>)}
    </PageShell>
  );
}

function TermosPage({ t }: { t: typeof STRINGS.pt }) {
  const p = t.pages.termos;
  return (
    <PageShell eyebrow={p.eyebrow} title={p.title} sub={p.sub}>
      {p.blocks.map((b, i) => <Block key={i} title={b.title}>{b.text}</Block>)}
    </PageShell>
  );
}

function SuportePage({ t }: { t: typeof STRINGS.pt }) {
  const p = t.pages.suporte;
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!msg.trim() || loading || sent) return;
    setLoading(true);
    setError(null);
    try {
      await api.sendPublicFeedback({ name: nome.trim() || undefined, email: email.trim() || undefined, message: msg.trim() });
      setSent(true);
    } catch (err: any) {
      setError(err.message || 'Falha ao enviar mensagem. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageShell eyebrow={p.eyebrow} title={p.title} sub={p.sub}>
      {sent ? (
        <div className="p-6 flex items-center gap-3" style={brutal(C.green, 24)}>
          <Check size={20} />
          <p className="font-bold text-sm">{p.sentMsg}</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-3" style={brutal(C.surface, 24)}>
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border-2 border-rose-500 text-xs font-bold text-rose-800">
              {error}
            </div>
          )}
          <input value={nome} onChange={(e) => setNome(e.target.value)} placeholder={p.placeholders.nome} className="px-4 py-3 text-sm outline-none" style={brutalFlat(C.cream, 14)} />
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={p.placeholders.email} className="px-4 py-3 text-sm outline-none" style={brutalFlat(C.cream, 14)} />
          <textarea value={msg} onChange={(e) => setMsg(e.target.value)} placeholder={p.placeholders.msg} rows={4} className="px-4 py-3 text-sm outline-none resize-none" style={brutalFlat(C.cream, 14)} />
          <PrimaryButton disabled={loading || !msg.trim()} style={{ alignSelf: "flex-start", opacity: (loading || !msg.trim()) ? 0.6 : 1 }}>
            <Mail size={16} /> {loading ? 'Enviando...' : p.sendBtn}
          </PrimaryButton>
        </form>
      )}
      <p className="text-sm text-neutral-600">
        {p.emailPrompt}{" "}
        <span className="font-bold" style={{ color: C.pink }}>{p.emailAddr}</span>.
      </p>
    </PageShell>
  );
}

/* ---------------------------------------------------------------------- */
/*  HOME                                                                   */
/* ---------------------------------------------------------------------- */

function HomePage({ t, onCTA, onOpenGuide, onSeeAllGuides }: {
  t: typeof STRINGS.pt;
  onCTA: () => void;
  onOpenGuide: (id: string) => void;
  onSeeAllGuides: () => void;
}) {
  const isBR = t === STRINGS.pt;
  return (
    <>
      <Hero t={t} onCTA={onCTA} />
      <ProblemSection t={t} />
      <SolutionSection t={t} />
      <StepsSection t={t} onCTA={onCTA} />
      <ContrastSection t={t} />
      <SocialProofSection t={t} />
      <PublicReviewsSection isBR={isBR} />
      <CorePillarsSection isBR={isBR} onGetStarted={onCTA} />
      <PricingSection t={t} onCTA={onCTA} />
      <ConversionBanner t={t} />
      <FaqSection t={t} />
      <GuidesSection t={t} onOpenGuide={onOpenGuide} onSeeAll={onSeeAllGuides} />
    </>
  );
}

/* ---------------------------------------------------------------------- */
/*  APP ROOT (Exported as LandingView & default)                            */
/* ---------------------------------------------------------------------- */

export const LandingView: React.FC<LandingViewProps> = ({
  onOpenLogin,
  onGetStarted,
  onLogin,
  isBR: propIsBR,
}) => {
  const [lang, setLang] = useState<"pt" | "en">(propIsBR === false ? "en" : "pt");
  const [page, setPage] = useState("inicio");
  const [selectedPost, setSelectedPost] = useState<string | null>(null);
  const t = STRINGS[lang];

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [page]);

  function changePage(id: string) {
    if (id !== "blog") setSelectedPost(null);
    setPage(id);
  }

  function openGuide(postId: string) {
    setSelectedPost(postId);
    setPage("blog");
  }

  function seeAllGuides() {
    setSelectedPost(null);
    setPage("blog");
  }

  function handleActionCTA() {
    if (onLogin || onOpenLogin || onGetStarted) {
      const fn = onGetStarted || onOpenLogin || onLogin;
      fn?.();
      return;
    }
    setPage("inicio");
    setTimeout(() => {
      document.getElementById("tucky-download")?.scrollIntoView({ behavior: "smooth" });
    }, 60);
  }

  return (
    <div style={{ background: "var(--landing-bg)", fontFamily: FONT_HEAD, color: C.black, minHeight: "100vh" }}>
      <GlobalStyle />
      <TopBar t={t} />
      <Navbar page={page} setPage={changePage} onCTA={handleActionCTA} t={t} lang={lang} setLang={setLang} />

      {page === "inicio" && (
        <HomePage t={t} onCTA={handleActionCTA} onOpenGuide={openGuide} onSeeAllGuides={seeAllGuides} />
      )}
      {page === "sobre" && <SobrePage t={t} />}
      {page === "blog" && <BlogPage t={t} selectedPost={selectedPost} setSelectedPost={setSelectedPost} />}
      {page === "transparencia" && <TransparenciaPage t={t} />}
      {page === "privacidade" && <PrivacidadePage t={t} />}
      {page === "termos" && <TermosPage t={t} />}
      {page === "suporte" && <SuportePage t={t} />}

      <Footer t={t} setPage={changePage} />
    </div>
  );
};

export default LandingView;
