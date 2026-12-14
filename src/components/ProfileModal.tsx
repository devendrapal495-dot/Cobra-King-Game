import React, { useEffect, useState } from 'react';
import {
  Check,
  Globe,
  Palette,
  Pencil,
  Plus,
  Share2,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import { WormSkin } from '../game/wormsTypes';

export interface PlayerProfileStats {
  gamesPlayed: number;
  wormsDefeated: number;
  bestSurvivalMs: number;
  totalPlayTimeMs: number;
}

function formatDurationShort(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs > 0) return `${hrs}h ${mins}m`;
  return `${mins}m ${secs}s`;
}

interface ProfileModalProps {
  playerName: string;
  selectedSkin: WormSkin;
  bestScore: number;
  totalCoins: number;
  unlockedSkinsCount: number;
  totalSkinsCount: number;
  stats: PlayerProfileStats;
  onSaveName: (nextName: string) => void;
  onResetStats: () => void;
  onOpenCoinShop: () => void;
  onOpenSkins: () => void;
  onClose: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  playerName,
  selectedSkin,
  bestScore,
  totalCoins,
  unlockedSkinsCount,
  totalSkinsCount,
  stats,
  onSaveName,
  onResetStats,
  onOpenCoinShop,
  onOpenSkins,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'dossier' | 'trophies'>('dossier');
  const [draftName, setDraftName] = useState(playerName);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setDraftName(playerName);
  }, [playerName]);

  const showNotice = (msg: string) => {
    setStatusNotice(msg);
    window.setTimeout(() => setStatusNotice(null), 2200);
  };

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draftName.trim().slice(0, 18) || 'Player';
    setDraftName(cleaned);
    onSaveName(cleaned);
    showNotice(`Name saved as "${cleaned}"`);
  };

  const handleShare = async () => {
    const summary = `Cobra King — ${playerName || 'Player'} | Best Score: ${bestScore.toLocaleString()} | Worms Defeated: ${stats.wormsDefeated}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Cobra King Profile', text: summary });
        return;
      }
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(summary);
        showNotice('Profile stats copied!');
        return;
      }
    } catch {
      // Ignore user cancel
    }
    showNotice('Share ready!');
  };

  const achievements = [
    {
      id: 'first_blood',
      title: 'Arena Hunter',
      desc: 'Defeat 5 worms in battle',
      progress: Math.min(5, stats.wormsDefeated),
      target: 5,
    },
    {
      id: 'score_5k',
      title: 'Heavyweight Cobra',
      desc: 'Reach 5,000 Best Score',
      progress: Math.min(5000, bestScore),
      target: 5000,
    },
    {
      id: 'survivor',
      title: 'Iron Survivor',
      desc: 'Survive 3 minutes in a single run',
      progress: Math.min(180, Math.floor(stats.bestSurvivalMs / 1000)),
      target: 180,
    },
    {
      id: 'collector',
      title: 'Skin Collector',
      desc: 'Unlock 6 different worm skins',
      progress: Math.min(6, unlockedSkinsCount),
      target: 6,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-40 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
      onMouseDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
    >
      <div
        className="w-full max-w-4xl max-h-[90dvh] rounded-2xl border-2 border-sky-300/40 bg-[#1B3A7A] shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header + Tabs */}
        <div className="px-4 sm:px-5 pt-3 pb-0 bg-gradient-to-b from-[#234894] to-[#1A3978] border-b-4 border-[#3B82F6] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-end gap-2 sm:gap-3">
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-amber-300 pb-2.5 pr-1 drop-shadow">
              Profile
            </h2>

            <button
              type="button"
              onClick={() => setActiveTab('dossier')}
              className={`h-10 px-3.5 sm:px-5 rounded-t-xl flex items-center gap-2 text-xs sm:text-sm font-bold transition-colors ${
                activeTab === 'dossier'
                  ? 'bg-[#3B82F6] text-amber-200'
                  : 'bg-[#122959]/80 text-sky-200 hover:bg-[#183570]'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-amber-400 border border-amber-700 flex items-center justify-center">
                <span className="w-2.5 h-2.5 rounded-full bg-white" />
              </span>
              <span>Dossier</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('trophies')}
              className={`h-10 px-3.5 sm:px-4 rounded-t-xl flex items-center gap-1.5 text-xs sm:text-sm font-bold transition-colors ${
                activeTab === 'trophies'
                  ? 'bg-[#3B82F6] text-amber-200'
                  : 'bg-[#122959]/80 text-sky-200 hover:bg-[#183570]'
              }`}
            >
              <Trophy className="w-4 h-4 text-amber-300" />
              <span>Trophies</span>
            </button>
          </div>

          <div className="flex items-center gap-2 pb-2">
            <button
              type="button"
              onClick={onOpenCoinShop}
              aria-label="Open Coin Shop"
              className="h-9 pl-3 pr-1 rounded-xl bg-slate-950/80 hover:bg-slate-950 border border-amber-400/50 flex items-center gap-2 shadow transition-colors"
            >
              <span className="w-4 h-4 rounded-full bg-gradient-to-br from-yellow-300 to-amber-500 border border-amber-700 shrink-0" />
              <span className="font-mono-tabular text-sm font-bold text-amber-200">
                {totalCoins.toLocaleString()}
              </span>
              <span className="w-6 h-6 rounded-lg bg-gradient-to-b from-sky-400 to-blue-600 border border-sky-200/70 flex items-center justify-center text-white">
                <Plus className="w-3.5 h-3.5 stroke-[3]" />
              </span>
            </button>

            <button
              type="button"
              aria-label="Close Profile"
              onClick={onClose}
              className="w-9 h-9 rounded-xl border-2 border-amber-200/80 bg-gradient-to-b from-amber-400 to-orange-500 hover:brightness-110 flex items-center justify-center text-white shadow"
            >
              <X className="w-4 h-4 stroke-[3]" />
            </button>
          </div>
        </div>

        {/* Royal Blue Quilted Body */}
        <div
          className="flex-1 overflow-y-auto p-4 sm:p-6"
          style={{
            backgroundColor: '#1B49A3',
            backgroundImage:
              'radial-gradient(circle at 20% 20%, rgba(255,255,255,0.08) 0%, transparent 55%), repeating-linear-gradient(45deg, rgba(11,35,88,0.22) 0px, rgba(11,35,88,0.22) 18px, transparent 18px, transparent 36px)',
          }}
        >
          {statusNotice && (
            <div className="mb-3 px-3.5 py-2 rounded-xl bg-emerald-500/25 border border-emerald-300/70 text-emerald-100 text-xs font-semibold text-center shadow">
              {statusNotice}
            </div>
          )}

          {activeTab === 'dossier' ? (
            <div className="flex flex-col md:flex-row items-stretch gap-5">
              {/* LEFT PANEL: Avatar + Editable Name Bar + Actions */}
              <div className="w-full md:w-[300px] shrink-0 flex flex-col justify-between gap-4">
                <div className="flex flex-col gap-3">
                  {/* Avatar + Golden-bordered Name Input */}
                  <div className="flex items-start gap-3">
                    <div className="w-20 h-20 rounded-xl bg-gradient-to-b from-amber-300 to-orange-500 p-1 shadow-xl shrink-0">
                      <div className="w-full h-full rounded-[9px] bg-[#F59E0B] flex items-center justify-center">
                        <span
                          className="w-13 h-13 rounded-full border-2 border-black/25 shadow-inner flex items-center justify-center"
                          style={{ backgroundColor: selectedSkin.colors[0] }}
                        >
                          <span className="flex flex-col items-center gap-1">
                            <span className="flex gap-1.5">
                              <span className="w-3.5 h-3.5 rounded-full bg-white flex items-center justify-center border border-slate-900/20">
                                <span className="w-1.5 h-1.5 rounded-full bg-slate-950" />
                              </span>
                              <span className="w-3.5 h-3.5 rounded-full bg-white flex items-center justify-center border border-slate-900/20">
                                <span className="w-1.5 h-1.5 rounded-full bg-slate-950" />
                              </span>
                            </span>
                            <span className="w-4 h-2 rounded-b-full bg-rose-500 border border-slate-950/60" />
                          </span>
                        </span>
                      </div>
                    </div>

                    {/* Editable Name Field matching the golden bar */}
                    <form onSubmit={handleSaveName} className="flex-1 flex flex-col gap-2">
                      <label
                        htmlFor="dossier-name-input"
                        className="text-[11px] font-bold text-amber-200/90 flex items-center gap-1 text-left"
                      >
                        <Pencil className="w-3 h-3" />
                        <span>Change Name</span>
                      </label>
                      <input
                        id="dossier-name-input"
                        type="text"
                        maxLength={18}
                        value={draftName}
                        onChange={(e) => setDraftName(e.target.value)}
                        placeholder="Enter name"
                        className="w-full h-9 px-3 rounded-lg bg-[#09204A] border-2 border-amber-300/80 text-sm font-bold text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-300 shadow-inner"
                      />
                      <button
                        type="submit"
                        className="h-8 px-3 rounded-lg border border-emerald-200/80 bg-gradient-to-b from-[#4ADE80] to-[#16A34A] hover:brightness-110 active:scale-[0.98] text-white font-bold text-xs shadow flex items-center justify-center gap-1.5"
                      >
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                        <span>Save Name</span>
                      </button>
                    </form>
                  </div>

                  {/* Info Rows (No Level option) */}
                  <div className="flex flex-col gap-2 pt-1">
                    <div className="h-9 px-3 rounded-lg bg-[#0E2B66]/85 border border-sky-300/20 flex items-center justify-between text-xs">
                      <span className="flex items-center gap-2 text-sky-200">
                        <Globe className="w-4 h-4 text-sky-300" />
                        <span>Profile Name</span>
                      </span>
                      <span className="font-bold text-white truncate max-w-[140px]">
                        {playerName || 'Player'}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenSkins();
                      }}
                      className="h-9 px-3 rounded-lg bg-[#0E2B66]/85 hover:bg-[#133882] border border-sky-300/20 flex items-center justify-between text-xs transition-colors"
                    >
                      <span className="flex items-center gap-2 text-sky-200">
                        <Palette className="w-4 h-4 text-amber-300" />
                        <span>Active Worm</span>
                      </span>
                      <span className="font-bold text-amber-200">{selectedSkin.name}</span>
                    </button>
                  </div>
                </div>

                {/* Bottom Action Buttons: Red Reset + Blue Share */}
                <div className="flex flex-col gap-2">
                  {confirmReset ? (
                    <div className="rounded-xl bg-rose-950/90 border border-rose-400/60 p-2.5 flex items-center justify-between gap-2 text-xs">
                      <span className="text-rose-100 font-semibold">Reset stats?</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setConfirmReset(false)}
                          className="h-7 px-2.5 rounded-md bg-white/15 text-white font-semibold"
                        >
                          No
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onResetStats();
                            setConfirmReset(false);
                            showNotice('Profile stats reset.');
                          }}
                          className="h-7 px-2.5 rounded-md bg-rose-500 text-white font-bold"
                        >
                          Yes
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        aria-label="Reset Profile Stats"
                        onClick={() => setConfirmReset(true)}
                        className="h-11 rounded-xl border-2 border-rose-200/70 bg-gradient-to-b from-rose-400 to-rose-600 hover:brightness-110 active:scale-[0.98] flex items-center justify-center text-white shadow-lg transition-all"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Share Profile"
                        onClick={handleShare}
                        className="h-11 rounded-xl border-2 border-sky-200/70 bg-gradient-to-b from-sky-400 to-blue-600 hover:brightness-110 active:scale-[0.98] flex items-center justify-center text-white shadow-lg transition-all"
                      >
                        <Share2 className="w-5 h-5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* RIGHT PANEL: 6 Sky-Blue Stat Cards (3x2 Grid) */}
              <div className="flex-1 grid grid-cols-2 sm:grid-cols-3 gap-3">
                {/* 1. Best Score */}
                <div className="rounded-2xl border-2 border-white/85 bg-gradient-to-b from-[#9ED7FF] via-[#6AB7F7] to-[#4A94DF] p-3 shadow-xl flex flex-col items-center justify-between min-h-[145px]">
                  <div className="text-xs font-extrabold text-amber-200 drop-shadow-[0_1px_1px_rgba(15,23,42,0.85)] text-center">
                    Best Score
                  </div>
                  <svg viewBox="0 0 80 70" className="w-16 h-14 drop-shadow-md">
                    <path
                      d="M28,24 C28,12 52,12 52,24"
                      fill="none"
                      stroke="#1D4ED8"
                      strokeWidth="7"
                      strokeLinecap="round"
                    />
                    <rect x="20" y="23" width="40" height="36" rx="14" fill="#3B82F6" stroke="#1E3A8A" strokeWidth="2" />
                    <text
                      x="40"
                      y="46"
                      textAnchor="middle"
                      fill="#DBEAFE"
                      fontSize="12"
                      fontWeight="900"
                    >
                      MAX
                    </text>
                  </svg>
                  <div className="font-mono-tabular text-lg font-black text-white drop-shadow-[0_2px_2px_rgba(15,23,42,0.9)]">
                    {bestScore.toLocaleString()}
                  </div>
                </div>

                {/* 2. Best Survival Time */}
                <div className="rounded-2xl border-2 border-white/85 bg-gradient-to-b from-[#9ED7FF] via-[#6AB7F7] to-[#4A94DF] p-3 shadow-xl flex flex-col items-center justify-between min-h-[145px]">
                  <div className="text-xs font-extrabold text-amber-200 drop-shadow-[0_1px_1px_rgba(15,23,42,0.85)] text-center">
                    Best Survival Time
                  </div>
                  <svg viewBox="0 0 80 70" className="w-16 h-14 drop-shadow-md">
                    <circle cx="24" cy="20" r="8" fill="#F97316" stroke="#9A3412" strokeWidth="2" />
                    <circle cx="56" cy="20" r="8" fill="#F97316" stroke="#9A3412" strokeWidth="2" />
                    <circle cx="40" cy="40" r="22" fill="#FACC15" stroke="#B45309" strokeWidth="3" />
                    <circle cx="40" cy="40" r="16" fill="#FEF9C3" />
                    <line x1="40" y1="40" x2="40" y2="29" stroke="#DC2626" strokeWidth="3" strokeLinecap="round" />
                    <line x1="40" y1="40" x2="49" y2="44" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
                  </svg>
                  <div className="font-mono-tabular text-lg font-black text-white drop-shadow-[0_2px_2px_rgba(15,23,42,0.9)]">
                    {formatDurationShort(stats.bestSurvivalMs)}
                  </div>
                </div>

                {/* 3. Worms defeated */}
                <div className="rounded-2xl border-2 border-white/85 bg-gradient-to-b from-[#9ED7FF] via-[#6AB7F7] to-[#4A94DF] p-3 shadow-xl flex flex-col items-center justify-between min-h-[145px]">
                  <div className="text-xs font-extrabold text-amber-200 drop-shadow-[0_1px_1px_rgba(15,23,42,0.85)] text-center">
                    Worms defeated
                  </div>
                  <svg viewBox="0 0 80 70" className="w-16 h-14 drop-shadow-md">
                    <circle cx="40" cy="31" r="19" fill="#F8FAFC" stroke="#475569" strokeWidth="2" />
                    <rect x="30" y="45" width="20" height="12" rx="4" fill="#E2E8F0" stroke="#475569" strokeWidth="2" />
                    <ellipse cx="32" cy="32" rx="5.5" ry="6.5" fill="#1E293B" />
                    <ellipse cx="48" cy="32" rx="5.5" ry="6.5" fill="#1E293B" />
                    <polygon points="40,38 37,43 43,43" fill="#334155" />
                  </svg>
                  <div className="font-mono-tabular text-lg font-black text-white drop-shadow-[0_2px_2px_rgba(15,23,42,0.9)]">
                    {stats.wormsDefeated.toLocaleString()}
                  </div>
                </div>

                {/* 4. Games Played */}
                <div className="rounded-2xl border-2 border-white/85 bg-gradient-to-b from-[#9ED7FF] via-[#6AB7F7] to-[#4A94DF] p-3 shadow-xl flex flex-col items-center justify-between min-h-[145px]">
                  <div className="text-xs font-extrabold text-amber-200 drop-shadow-[0_1px_1px_rgba(15,23,42,0.85)] text-center">
                    Games Played
                  </div>
                  <svg viewBox="0 0 80 70" className="w-16 h-14 drop-shadow-md">
                    <path
                      d="M18,30 C16,20 30,20 34,25 L46,25 C50,20 64,20 62,30 L66,48 C67,56 57,58 53,51 L48,44 L32,44 L27,51 C23,58 13,56 14,48 Z"
                      fill="#A855F7"
                      stroke="#581C87"
                      strokeWidth="2.5"
                    />
                    <rect x="24" y="30" width="8" height="3" rx="1" fill="#FDE047" />
                    <rect x="26.5" y="27.5" width="3" height="8" rx="1" fill="#FDE047" />
                    <circle cx="52" cy="30" r="2.3" fill="#4ADE80" />
                    <circle cx="56" cy="34" r="2.3" fill="#F43F5E" />
                    <circle cx="48" cy="34" r="2.3" fill="#38BDF8" />
                  </svg>
                  <div className="font-mono-tabular text-lg font-black text-white drop-shadow-[0_2px_2px_rgba(15,23,42,0.9)]">
                    {stats.gamesPlayed.toLocaleString()}
                  </div>
                </div>

                {/* 5. Total Play Time */}
                <div className="rounded-2xl border-2 border-white/85 bg-gradient-to-b from-[#9ED7FF] via-[#6AB7F7] to-[#4A94DF] p-3 shadow-xl flex flex-col items-center justify-between min-h-[145px]">
                  <div className="text-xs font-extrabold text-amber-200 drop-shadow-[0_1px_1px_rgba(15,23,42,0.85)] text-center">
                    Total Play Time
                  </div>
                  <svg viewBox="0 0 80 70" className="w-16 h-14 drop-shadow-md">
                    <rect x="23" y="10" width="34" height="6" rx="3" fill="#D97706" stroke="#78350F" strokeWidth="1.5" />
                    <rect x="23" y="54" width="34" height="6" rx="3" fill="#D97706" stroke="#78350F" strokeWidth="1.5" />
                    <path d="M27,16 L53,16 L43,35 L53,54 L27,54 L37,35 Z" fill="#BAE6FD" stroke="#0284C7" strokeWidth="2" />
                    <polygon points="31,52 49,52 40,42" fill="#FACC15" />
                    <polygon points="32,20 48,20 40,29" fill="#FDE047" />
                  </svg>
                  <div className="font-mono-tabular text-lg font-black text-white drop-shadow-[0_2px_2px_rgba(15,23,42,0.9)]">
                    {formatDurationShort(stats.totalPlayTimeMs)}
                  </div>
                </div>

                {/* 6. Worms collected */}
                <div className="rounded-2xl border-2 border-white/85 bg-gradient-to-b from-[#9ED7FF] via-[#6AB7F7] to-[#4A94DF] p-3 shadow-xl flex flex-col items-center justify-between min-h-[145px]">
                  <div className="text-xs font-extrabold text-amber-200 drop-shadow-[0_1px_1px_rgba(15,23,42,0.85)] text-center">
                    Worms collected
                  </div>
                  <svg viewBox="0 0 80 70" className="w-16 h-14 drop-shadow-md">
                    <g transform="rotate(10 46 36)">
                      <rect x="30" y="16" width="28" height="38" rx="5" fill="#22C55E" stroke="#14532D" strokeWidth="2" />
                      <circle cx="44" cy="35" r="7" fill="#FACC15" />
                    </g>
                    <g transform="rotate(-10 34 36)">
                      <rect x="20" y="15" width="28" height="38" rx="5" fill="#7E22CE" stroke="#FEF08A" strokeWidth="2" />
                      <circle cx="34" cy="34" r="8" fill="#FACC15" />
                      <circle cx="32" cy="32" r="2" fill="#0F172A" />
                      <circle cx="36" cy="32" r="2" fill="#0F172A" />
                    </g>
                  </svg>
                  <div className="font-mono-tabular text-lg font-black text-white drop-shadow-[0_2px_2px_rgba(15,23,42,0.9)]">
                    {unlockedSkinsCount}/{totalSkinsCount}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {achievements.map((ach) => {
                const done = ach.progress >= ach.target;
                const pct = Math.round((ach.progress / ach.target) * 100);
                return (
                  <div
                    key={ach.id}
                    className={`rounded-2xl border-2 p-4 flex items-center gap-3 shadow-lg ${
                      done
                        ? 'border-amber-300 bg-gradient-to-r from-[#234C9E] to-[#1D3E84]'
                        : 'border-white/25 bg-[#0E2B66]/80'
                    }`}
                  >
                    <div
                      className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border ${
                        done
                          ? 'bg-amber-400 border-amber-200 text-slate-950'
                          : 'bg-slate-900/70 border-white/15 text-sky-300'
                      }`}
                    >
                      <Trophy className="w-6 h-6" />
                    </div>
                    <div className="flex-1 text-left">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-sm text-white">{ach.title}</span>
                        <span className="font-mono-tabular text-xs font-bold text-amber-200">
                          {ach.progress}/{ach.target}
                        </span>
                      </div>
                      <p className="text-xs text-sky-100/75 mt-0.5">{ach.desc}</p>
                      <div className="mt-2 h-2 rounded-full bg-slate-950/70 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            done ? 'bg-emerald-400' : 'bg-sky-400'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
