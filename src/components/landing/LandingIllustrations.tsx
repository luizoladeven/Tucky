import React from "react";
import {
  Check,
  Search,
  Share2,
  Trash2,
  Folder,
  Plus,
  Settings,
  Bookmark,
  Pin,
  Tag,
  ExternalLink,
  Smartphone,
  Play,
  Mail,
  MessageCircle,
  Globe,
  Radio,
} from "lucide-react";
import { C, brutal, brutalFlat, FONT_HEAD } from "./landingData";

/* ==========================================================================
   1. HERO DESKTOP ILLUSTRATION (matches hero-desktop.webp)
   ========================================================================== */
export function HeroDesktopIllustration() {
  return (
    <div className="relative w-full max-w-[420px] mx-auto select-none">
      {/* Background colorful decorative circles */}
      <div
        className="absolute -top-6 -right-6 w-36 h-36 rounded-full -z-10 pointer-events-none"
        style={{ background: "#F53B78", opacity: 0.95 }}
      />
      <div
        className="absolute -bottom-8 -right-8 w-44 h-44 rounded-full -z-10 pointer-events-none"
        style={{ background: "#7448F5", opacity: 0.95 }}
      />

      {/* Floating App Badges on Left with Dotted Connector Lines */}
      <div className="hidden sm:flex flex-col gap-3 absolute -left-16 top-1/2 -translate-y-1/2 z-20 pointer-events-none">
        <div className="w-11 h-11 rounded-2xl flex items-center justify-center bg-black border-2 border-black shadow-[3px_3px_0px_#111]">
          <span className="text-white font-black text-xs">♪</span>
        </div>
        <div className="w-11 h-11 rounded-2xl flex items-center justify-center bg-gradient-to-tr from-[#FF543E] via-[#F53B78] to-[#9B37FD] border-2 border-black shadow-[3px_3px_0px_#111]">
          <span className="text-white font-black text-xs">📸</span>
        </div>
        <div className="w-11 h-11 rounded-2xl flex items-center justify-center bg-[#FF0000] border-2 border-black shadow-[3px_3px_0px_#111]">
          <Play size={15} fill="#fff" color="#fff" />
        </div>
        <div className="w-11 h-11 rounded-2xl flex items-center justify-center bg-[#4E82FF] border-2 border-black shadow-[3px_3px_0px_#111]">
          <Globe size={18} color="#fff" />
        </div>
        <div className="w-11 h-11 rounded-2xl flex items-center justify-center bg-[#35C96B] border-2 border-black shadow-[3px_3px_0px_#111]">
          <MessageCircle size={18} color="#fff" />
        </div>
      </div>

      {/* Phone Frame */}
      <div
        className="w-full bg-white text-black overflow-hidden"
        style={{
          border: `4px solid ${C.black}`,
          borderRadius: 36,
          boxShadow: `7px 7px 0px ${C.black}`,
        }}
      >
        {/* Status bar */}
        <div className="flex items-center justify-between px-6 pt-3.5 pb-2">
          <span className="font-extrabold text-xs tracking-tight">09:27</span>
          <div className="w-16 h-4 rounded-full bg-black mx-auto" />
          <div className="flex items-center gap-1.5 text-xs font-bold">
            <span className="text-[10px]">87%</span>
          </div>
        </div>

        {/* Top App Bar */}
        <div className="flex items-center justify-between px-5 py-2">
          <div className="w-8 h-8 rounded-xl border-2 border-black flex items-center justify-center bg-white shadow-[2px_2px_0px_#111]">
            <Settings size={15} />
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-8 h-8 rounded-xl border-2 border-black flex items-center justify-center bg-white shadow-[2px_2px_0px_#111]">
              <Bookmark size={14} />
            </div>
            <div className="w-8 h-8 rounded-xl border-2 border-black flex items-center justify-center bg-white shadow-[2px_2px_0px_#111]">
              <Search size={14} />
            </div>
          </div>
        </div>

        {/* Title */}
        <div className="px-5 pt-2 pb-3">
          <h3 className="text-xl sm:text-2xl font-black leading-tight" style={{ fontFamily: FONT_HEAD }}>
            Save now.
            <br />
            Find anytime.
          </h3>

          {/* Quick save box */}
          <div className="mt-3 flex items-center gap-2">
            <div className="flex-1 flex items-center justify-between px-3.5 py-2.5 rounded-xl border-2 border-black bg-white shadow-[2px_2px_0px_#111]">
              <span className="text-xs text-neutral-400 font-bold flex items-center gap-1.5">
                <span className="text-neutral-900 font-black">#</span> Paste link to save
              </span>
              <ExternalLink size={13} className="text-neutral-400" />
            </div>
            <div className="w-10 h-10 rounded-xl border-2 border-black bg-[var(--landing-accent)] text-[var(--landing-accent-text)] flex items-center justify-center shadow-[2px_2px_0px_#111] shrink-0 font-black">
              <Plus size={20} strokeWidth={3} />
            </div>
          </div>
        </div>

        {/* Collections section */}
        <div className="px-5 pb-5 pt-1">
          <p className="text-xs font-black mb-2.5 text-neutral-800">My Collections</p>

          <div className="grid grid-cols-2 gap-2.5">
            {/* Unsorted */}
            <div className="p-3 rounded-2xl border-2 border-black bg-white shadow-[3px_3px_0px_#111] flex flex-col justify-between min-h-[78px]">
              <div className="flex items-center justify-between">
                <div className="w-7 h-7 rounded-lg bg-neutral-200 border border-black flex items-center justify-center">
                  <Folder size={14} />
                </div>
                <span className="text-[10px] font-bold text-neutral-500">1 link</span>
              </div>
              <p className="text-xs font-black mt-2">Unsorted</p>
            </div>

            {/* Must watch */}
            <div className="p-3 rounded-2xl border-2 border-black bg-white shadow-[3px_3px_0px_#111] flex flex-col justify-between min-h-[78px]">
              <div className="flex items-center justify-between">
                <div className="w-7 h-7 rounded-lg bg-[#35C96B] border border-black flex items-center justify-center text-white">
                  ⚡
                </div>
                <span className="text-[10px] font-bold text-neutral-500">57 links</span>
              </div>
              <p className="text-xs font-black mt-2">Must watch</p>
            </div>

            {/* Learning & Research */}
            <div className="p-3 rounded-2xl border-2 border-black bg-white shadow-[3px_3px_0px_#111] flex flex-col justify-between min-h-[78px]">
              <div className="flex items-center justify-between">
                <div className="w-7 h-7 rounded-lg bg-[#F26398] border border-black flex items-center justify-center">
                  📖
                </div>
                <span className="text-[10px] font-bold text-neutral-500">24 links</span>
              </div>
              <p className="text-xs font-black mt-2 leading-tight">Learning & Research</p>
            </div>

            {/* Coffee & Chill Spots */}
            <div className="p-3 rounded-2xl border-2 border-black bg-white shadow-[3px_3px_0px_#111] flex flex-col justify-between min-h-[78px]">
              <div className="flex items-center justify-between">
                <div className="w-7 h-7 rounded-lg bg-[#35C96B] border border-black flex items-center justify-center">
                  ☕
                </div>
                <span className="text-[10px] font-bold text-neutral-500">7 links</span>
              </div>
              <p className="text-xs font-black mt-2 leading-tight">Coffee & Chill Spots</p>
            </div>

            {/* Travel plan */}
            <div className="p-3 rounded-2xl border-2 border-black bg-white shadow-[3px_3px_0px_#111] flex flex-col justify-between min-h-[78px]">
              <div className="flex items-center justify-between">
                <div className="w-7 h-7 rounded-lg bg-[#F53B78] border border-black flex items-center justify-center text-white">
                  ✈️
                </div>
                <span className="text-[10px] font-bold text-neutral-500">13 links</span>
              </div>
              <p className="text-xs font-black mt-2">Travel plan</p>
            </div>

            {/* Weekend Recipes */}
            <div className="p-3 rounded-2xl border-2 border-black bg-white shadow-[3px_3px_0px_#111] flex flex-col justify-between min-h-[78px]">
              <div className="flex items-center justify-between">
                <div className="w-7 h-7 rounded-lg bg-[#7448F5] border border-black flex items-center justify-center text-white">
                  💜
                </div>
                <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-[#F53B78] text-white">NEW</span>
              </div>
              <p className="text-xs font-black mt-2">Weekend Recipes</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ==========================================================================
   2. PAIN SCATTERED ILLUSTRATION (matches pain-scattered-final.webp)
   ========================================================================== */
export function PainScatteredIllustration() {
  return (
    <div
      className="relative w-full max-w-[320px] mx-auto p-4 overflow-hidden"
      style={{
        background: "var(--landing-bg)",
        border: `3.5px solid ${C.black}`,
        borderRadius: 28,
        boxShadow: `6px 6px 0px ${C.black}`,
      }}
    >
      <div className="flex flex-col gap-2.5">
        {/* TikTok Popup Card */}
        <div className="p-2.5 bg-white rounded-2xl border-2 border-black shadow-[3px_3px_0px_#111] relative">
          <div className="flex items-center justify-between mb-1.5">
            <div className="flex items-center gap-1.5">
              <span className="w-4 h-4 rounded-md bg-black text-white text-[10px] flex items-center justify-center font-bold">♪</span>
              <span className="text-[11px] font-black">TikTok</span>
            </div>
            <span className="text-[10px] text-neutral-400 font-bold">✕</span>
          </div>
          <p className="text-xs font-bold text-neutral-900 leading-tight">Sunset picnic over the hills</p>
        </div>

        {/* Instagram Saved Card */}
        <div className="p-2.5 bg-white rounded-2xl border-2 border-black shadow-[3px_3px_0px_#111] relative">
          <div className="flex items-center justify-between mb-1.5">
            <div className="flex items-center gap-1.5">
              <span className="w-4 h-4 rounded-md bg-[#F53B78] text-white text-[10px] flex items-center justify-center">📷</span>
              <span className="text-[11px] font-black">Instagram Saved</span>
            </div>
            <span className="text-[10px] text-neutral-400 font-bold">✕</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5 mt-1">
            <div className="h-10 rounded-lg bg-[#FFE6AF] border border-black flex items-center justify-center text-xs">🪑</div>
            <div className="h-10 rounded-lg bg-[#C1F3CE] border border-black flex items-center justify-center text-xs">🪴</div>
            <div className="h-10 rounded-lg bg-[#BEE3FF] border border-black flex items-center justify-center text-xs">🏖️</div>
          </div>
        </div>

        {/* YouTube Card */}
        <div className="p-2.5 bg-white rounded-2xl border-2 border-black shadow-[3px_3px_0px_#111]">
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-1.5">
              <span className="w-4 h-4 rounded-md bg-[#FF0000] text-white text-[9px] flex items-center justify-center font-black">▶</span>
              <span className="text-[11px] font-black">YouTube</span>
            </div>
            <span className="text-[10px] text-neutral-400 font-bold">✕</span>
          </div>
          <p className="text-xs font-bold text-neutral-900 leading-tight">Minimal desk setup tour</p>
        </div>

        {/* Chrome Tab Card */}
        <div className="p-2.5 bg-[#7448F5] text-white rounded-2xl border-2 border-black shadow-[3px_3px_0px_#111]">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] font-black flex items-center gap-1">🌐 10 Best Coffee Shops</span>
            <span className="text-[10px] text-neutral-200 font-bold">✕</span>
          </div>
          <p className="text-[10px] font-mono text-neutral-100 truncate">cityguide.com/coffee</p>
        </div>

        {/* WhatsApp Self-DM Card */}
        <div className="p-2.5 bg-[#F26398] rounded-2xl border-2 border-black shadow-[3px_3px_0px_#111]">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] font-black flex items-center gap-1">💬 You (self-DM)</span>
            <span className="text-[10px] font-bold">✕</span>
          </div>
          <p className="text-xs font-bold leading-tight">Book that cabin in the mountains</p>
          <span className="text-[9px] font-bold text-neutral-700 block text-right mt-1">9:41 PM ✓✓</span>
        </div>
      </div>
    </div>
  );
}

/* ==========================================================================
   3. SOLUTION LIBRARY ILLUSTRATION (matches solution-library.webp)
   ========================================================================== */
export function SolutionLibraryIllustration() {
  return (
    <div className="relative w-full max-w-[340px] mx-auto select-none">
      {/* Background circles */}
      <div
        className="absolute -top-6 -left-6 w-36 h-36 rounded-full -z-10 pointer-events-none"
        style={{ background: "#F53B78", opacity: 0.9 }}
      />
      <div
        className="absolute -bottom-6 -right-6 w-40 h-40 rounded-full -z-10 pointer-events-none"
        style={{ background: "#7448F5", opacity: 0.9 }}
      />

      <div
        className="w-full bg-[var(--landing-accent)] text-[var(--landing-accent-text)] overflow-hidden"
        style={{
          border: `4px solid ${C.black}`,
          borderRadius: 36,
          boxShadow: `7px 7px 0px ${C.black}`,
        }}
      >
        {/* Status bar */}
        <div className="flex items-center justify-between px-6 pt-3 pb-1">
          <span className="font-extrabold text-xs">15:56</span>
          <div className="w-14 h-3.5 rounded-full bg-black mx-auto" />
          <span className="text-xs font-black">●●●</span>
        </div>

        {/* Main Phone Canvas */}
        <div className="p-3.5 bg-white text-black m-2 rounded-[28px] border-2 border-black">
          {/* Search bar */}
          <div className="flex items-center justify-between px-3 py-2 rounded-xl border-2 border-black bg-white shadow-[2px_2px_0px_#111] mb-3">
            <div className="flex items-center gap-2 text-xs font-bold text-neutral-500">
              <Search size={13} className="text-black" />
              <span>Find collections or links...</span>
            </div>
            <span className="text-[10px] font-black text-neutral-400">Cancel</span>
          </div>

          {/* Your Library Stats banner */}
          <div className="p-3 rounded-2xl bg-[var(--landing-accent)] text-[var(--landing-accent-text)] border-2 border-black shadow-[3px_3px_0px_#111] mb-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-black tracking-wide">YOUR LIBRARY</span>
              <span className="text-[9px] font-bold bg-white text-black px-2 py-0.5 rounded-md border border-black">View all</span>
            </div>
            <div className="grid grid-cols-4 gap-1 text-center">
              <div className="p-1">
                <p className="text-sm font-black">8</p>
                <p className="text-[9px] font-bold opacity-85">Collections</p>
              </div>
              <div className="p-1">
                <p className="text-sm font-black">32</p>
                <p className="text-[9px] font-bold opacity-85">Links</p>
              </div>
              <div className="p-1">
                <p className="text-sm font-black">7</p>
                <p className="text-[9px] font-bold opacity-85">Pinned</p>
              </div>
              <div className="p-1">
                <p className="text-sm font-black">2</p>
                <p className="text-[9px] font-bold opacity-85">Tags</p>
              </div>
            </div>
          </div>

          {/* Grid of Saved Items */}
          <div className="grid grid-cols-2 gap-2">
            {/* Card 1 */}
            <div className="p-2 rounded-xl border-2 border-black bg-white shadow-[2px_2px_0px_#111] flex flex-col justify-between">
              <div className="h-14 rounded-lg bg-[#FFE6AF] border border-black mb-1.5 flex items-center justify-center font-bold text-xs overflow-hidden relative">
                <span className="absolute top-1 left-1 text-[8px] font-black bg-[#F26398] px-1 rounded border border-black">NEW</span>
                🏔️
              </div>
              <p className="text-[10px] font-black truncate">Switzerland Inspo</p>
              <span className="text-[8px] font-bold text-neutral-400">TikTok</span>
            </div>

            {/* Card 2 */}
            <div className="p-2 rounded-xl border-2 border-black bg-white shadow-[2px_2px_0px_#111] flex flex-col justify-between">
              <div className="h-14 rounded-lg bg-[#C1F3CE] border border-black mb-1.5 flex items-center justify-center font-bold text-xs overflow-hidden relative">
                <span className="absolute top-1 right-1 text-[8px] font-black bg-[#F26398] px-1 rounded border border-black">📌</span>
                💰
              </div>
              <p className="text-[10px] font-black truncate">$0 → $16K in 31 Days</p>
              <span className="text-[8px] font-bold text-neutral-400">X (Twitter)</span>
            </div>

            {/* Card 3 */}
            <div className="p-2 rounded-xl border-2 border-black bg-white shadow-[2px_2px_0px_#111] flex flex-col justify-between">
              <div className="h-14 rounded-lg bg-[#E6DBFF] border border-black mb-1.5 flex items-center justify-center font-bold text-xs overflow-hidden relative">
                <span className="absolute top-1 left-1 text-[8px] font-black bg-[#F26398] px-1 rounded border border-black">NEW</span>
                📈
              </div>
              <p className="text-[10px] font-black truncate">Eddie Henrique | Mentor</p>
              <span className="text-[8px] font-bold text-neutral-400">Threads</span>
            </div>

            {/* Card 4 */}
            <div className="p-2 rounded-xl border-2 border-black bg-white shadow-[2px_2px_0px_#111] flex flex-col justify-between">
              <div className="h-14 rounded-lg bg-[#FFD6E2] border border-black mb-1.5 flex items-center justify-center font-bold text-xs overflow-hidden relative">
                <span className="absolute top-1 left-1 text-[8px] font-black bg-[#F26398] px-1 rounded border border-black">NEW</span>
                🤖
              </div>
              <p className="text-[10px] font-black truncate">r/micro_saas build</p>
              <span className="text-[8px] font-bold text-neutral-400">Reddit</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ==========================================================================
   4. WORKFLOW STEP 1: SHARE SHEET (matches workflow-share.webp)
   ========================================================================== */
export function WorkflowShareIllustration() {
  return (
    <div
      className="w-full p-3 text-black"
      style={{
        background: "var(--landing-bg)",
        border: `3px solid ${C.black}`,
        borderRadius: 22,
        boxShadow: `4px 4px 0px ${C.black}`,
      }}
    >
      {/* Top Preview Card */}
      <div className="flex items-center gap-2.5 p-2 bg-white rounded-xl border-2 border-black shadow-[2px_2px_0px_#111] mb-3">
        <div className="w-10 h-10 rounded-lg bg-[#FFE6AF] border border-black flex items-center justify-center text-sm shrink-0">
          🥑
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-black truncate">Easy Avocado Toast Recipe</p>
          <p className="text-[10px] text-neutral-400 font-bold truncate">instagram.com</p>
        </div>
        <span className="text-[10px] font-bold text-neutral-400">✕</span>
      </div>

      {/* Contacts Row */}
      <div className="flex items-center justify-around py-1 mb-3">
        {["Alice", "Bob", "Chloe", "Dan"].map((name, i) => (
          <div key={i} className="flex flex-col items-center gap-1">
            <div className="w-7 h-7 rounded-full bg-neutral-200 border border-black flex items-center justify-center text-[10px] font-bold">
              {name[0]}
            </div>
            <span className="text-[9px] font-bold text-neutral-600">{name}</span>
          </div>
        ))}
      </div>

      {/* App Icons Row with TUCKY Highlighted */}
      <div className="grid grid-cols-4 gap-2 items-center text-center pt-1 pb-2 border-t-2 border-black/10">
        <div className="flex flex-col items-center gap-1">
          <div className="w-9 h-9 rounded-xl bg-blue-500 border border-black flex items-center justify-center text-white text-xs">
            <Radio size={14} />
          </div>
          <span className="text-[9px] font-bold text-neutral-600">AirDrop</span>
        </div>

        <div className="flex flex-col items-center gap-1">
          <div className="w-9 h-9 rounded-xl bg-green-500 border border-black flex items-center justify-center text-white text-xs">
            <MessageCircle size={14} />
          </div>
          <span className="text-[9px] font-bold text-neutral-600">Messages</span>
        </div>

        <div className="flex flex-col items-center gap-1">
          <div className="w-9 h-9 rounded-xl bg-blue-400 border border-black flex items-center justify-center text-white text-xs">
            <Mail size={14} />
          </div>
          <span className="text-[9px] font-bold text-neutral-600">Mail</span>
        </div>

        {/* TUCKY - HERO BADGE */}
        <div className="flex flex-col items-center gap-1 relative scale-110">
          <div className="w-10 h-10 rounded-xl bg-[#F26398] border-2 border-[#F53B78] flex items-center justify-center shadow-[3px_3px_0px_#F53B78] animate-bounce">
            <Bookmark size={18} className="text-black" fill="#F26398" />
          </div>
          <span className="text-[10px] font-black text-[#F53B78]">Tucky</span>
        </div>
      </div>
    </div>
  );
}

/* ==========================================================================
   5. WORKFLOW STEP 2: ORGANIZE (matches workflow-organize.webp)
   ========================================================================== */
export function WorkflowOrganizeIllustration() {
  return (
    <div
      className="w-full p-3 text-black"
      style={{
        background: "var(--landing-bg)",
        border: `3px solid ${C.black}`,
        borderRadius: 22,
        boxShadow: `4px 4px 0px ${C.black}`,
      }}
    >
      {/* 3 Top Folder Tabs */}
      <div className="grid grid-cols-3 gap-1.5 mb-3">
        <div className="p-2 rounded-xl bg-[var(--landing-accent)] text-[var(--landing-accent-text)] border-2 border-black shadow-[2px_2px_0px_#111] flex flex-col justify-between">
          <span className="text-xs">📁</span>
          <div>
            <p className="text-[10px] font-black truncate">Recipes</p>
            <p className="text-[8px] font-bold opacity-85">31 links</p>
          </div>
        </div>

        <div className="p-2 rounded-xl bg-[#4E82FF] text-white border-2 border-black shadow-[2px_2px_0px_#111] flex flex-col justify-between">
          <span className="text-xs">📖</span>
          <div>
            <p className="text-[10px] font-black truncate">Travel Plans</p>
            <p className="text-[8px] font-bold text-blue-100">12 links</p>
          </div>
        </div>

        <div className="p-2 rounded-xl bg-[#35C96B] text-white border-2 border-black shadow-[2px_2px_0px_#111] flex flex-col justify-between">
          <span className="text-xs">⭐</span>
          <div>
            <p className="text-[10px] font-black truncate">Weekend</p>
            <p className="text-[8px] font-bold text-green-100">8 links</p>
          </div>
        </div>
      </div>

      {/* Link Card with selected checkmark */}
      <div className="p-2.5 bg-white rounded-xl border-2 border-black shadow-[2px_2px_0px_#111] flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[#FFE6AF] border border-black flex items-center justify-center text-xs">
            🌲
          </div>
          <div>
            <p className="text-xs font-black leading-tight">Cozy Cabin Getaway</p>
            <span className="text-[9px] text-neutral-400 font-bold">Instagram</span>
          </div>
        </div>
        <div className="w-5 h-5 rounded-md bg-[#F26398] border-2 border-black flex items-center justify-center">
          <Check size={12} strokeWidth={3} />
        </div>
      </div>

      {/* Bottom Batch Actions Dock */}
      <div className="flex items-center justify-between px-3 py-2 bg-white rounded-xl border-2 border-black shadow-[2px_2px_0px_#111]">
        <span className="text-[10px] font-black flex items-center gap-1">
          <Folder size={11} /> Move
        </span>
        <span className="text-[10px] font-black flex items-center gap-1">
          <Share2 size={11} /> Share
        </span>
        <span className="text-[10px] font-black text-[#F53B78] flex items-center gap-1">
          <Trash2 size={11} /> Delete
        </span>
      </div>
    </div>
  );
}

/* ==========================================================================
   6. WORKFLOW STEP 3: SEARCH (matches workflow-search.webp)
   ========================================================================== */
export function WorkflowSearchIllustration() {
  return (
    <div
      className="w-full p-3 text-black relative"
      style={{
        background: "var(--landing-bg)",
        border: `3px solid ${C.black}`,
        borderRadius: 22,
        boxShadow: `4px 4px 0px ${C.black}`,
      }}
    >
      {/* Search query box */}
      <div className="flex items-center justify-between px-3 py-2 bg-white rounded-xl border-2 border-black shadow-[2px_2px_0px_#111] mb-2.5">
        <div className="flex items-center gap-1.5 text-xs font-black">
          <Search size={13} />
          <span>easy dinner recipes</span>
        </div>
        <span className="text-[10px] text-neutral-400 font-bold">✕</span>
      </div>

      {/* Filter pills */}
      <div className="flex items-center gap-1.5 mb-3 overflow-x-auto">
        <span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-[#F26398] border border-black">All</span>
        <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-white border border-black text-neutral-600">Article</span>
        <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-white border border-black text-neutral-600">Video</span>
        <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-white border border-black text-neutral-600">Image</span>
      </div>

      {/* Results grid */}
      <div className="flex flex-col gap-2">
        <div className="p-2 bg-white rounded-xl border-2 border-black shadow-[2px_2px_0px_#111] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-sm">🍝</span>
            <div>
              <p className="text-xs font-black truncate">Creamy Garlic Parmesan Pasta</p>
              <span className="text-[9px] font-black text-[#F53B78]">TikTok • 20 Min</span>
            </div>
          </div>
          <span className="text-xs">📌</span>
        </div>

        <div className="p-2 bg-white rounded-xl border-2 border-black shadow-[2px_2px_0px_#111] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-sm">🍣</span>
            <div>
              <p className="text-xs font-black truncate">Sheet Pan Salmon & Veggies</p>
              <span className="text-[9px] font-black text-[#35C96B]">Instagram • Healthy</span>
            </div>
          </div>
          <span className="text-xs">📌</span>
        </div>
      </div>

      {/* Found In Seconds Badge */}
      <div
        className="absolute -right-2 -bottom-2 px-2.5 py-1 rounded-xl bg-[#4E82FF] text-white border-2 border-black font-black text-[9px] uppercase tracking-wider shadow-[2px_2px_0px_#111]"
        style={{ transform: "rotate(-4deg)" }}
      >
        Found in seconds ⚡
      </div>
    </div>
  );
}

/* ==========================================================================
   7. PROOF BULK SELECTION (matches proof-bulk.webp)
   ========================================================================== */
export function ProofBulkIllustration() {
  return (
    <div
      className="w-full max-w-[340px] mx-auto bg-white p-3.5 text-black"
      style={{
        border: `3.5px solid ${C.black}`,
        borderRadius: 28,
        boxShadow: `6px 6px 0px ${C.black}`,
      }}
    >
      {/* Top batch actions bar */}
      <div className="flex items-center justify-between mb-3 pb-2 border-b-2 border-neutral-100">
        <span className="text-xs font-black">6 selected</span>
        <div className="flex items-center gap-1">
          <span className="text-[9px] font-bold px-2 py-1 bg-neutral-100 border border-black rounded-lg">All</span>
          <span className="text-[9px] font-bold px-2 py-1 bg-neutral-100 border border-black rounded-lg">Move</span>
          <span className="text-[9px] font-black px-2 py-1 bg-[#F53B78] text-white border border-black rounded-lg">Delete</span>
        </div>
      </div>

      {/* Grid of items */}
      <div className="grid grid-cols-2 gap-2">
        {[
          { title: "Garlic Parmesan Pasta", app: "TikTok", icon: "🍝" },
          { title: "Shrimp Fettuccine", app: "TikTok", icon: "🍤" },
          { title: "Honey Chipotle Wrap", app: "TikTok", icon: "🌯" },
          { title: "Dinner Ideas for Week", app: "TikTok", icon: "🥗" },
        ].map((item, i) => (
          <div key={i} className="p-2 rounded-xl border-2 border-black bg-white shadow-[2px_2px_0px_#111] relative">
            <div className="w-4 h-4 rounded-full bg-[var(--landing-accent)] text-[var(--landing-accent-text)] border border-black flex items-center justify-center absolute top-1.5 left-1.5 z-10">
              <Check size={9} strokeWidth={3} />
            </div>
            <div className="h-12 rounded-lg border border-black mb-1.5 flex items-center justify-center text-sm" style={{ background: "var(--landing-bg)" }}>
              {item.icon}
            </div>
            <p className="text-[10px] font-black truncate">{item.title}</p>
            <span className="text-[8px] font-bold text-neutral-400">{item.app}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
