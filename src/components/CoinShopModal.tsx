import React, { useState } from 'react';
import { Check, FlaskConical, Percent, Sparkles, X } from 'lucide-react';
import { PowerUpType, WORM_SKINS, WormSkinId } from '../game/wormsTypes';

export interface CoinPack {
  id: string;
  coins: number;
  priceLabel: string;
  tier: 'stack' | 'medium' | 'large' | 'pouch' | 'sack' | 'chest';
  badge?: 'top' | 'profit2x';
}

const COIN_PACKS: CoinPack[] = [
  { id: 'pack_300', coins: 300, priceLabel: '₹10.00', tier: 'stack' },
  { id: 'pack_1250', coins: 1250, priceLabel: '₹35.00', tier: 'medium' },
  { id: 'pack_7000', coins: 7000, priceLabel: '₹200.00', tier: 'large' },
  { id: 'pack_16000', coins: 16000, priceLabel: '₹390.00', tier: 'pouch', badge: 'top' },
  { id: 'pack_50000', coins: 50000, priceLabel: '₹1,000.00', tier: 'sack', badge: 'profit2x' },
  { id: 'pack_125000', coins: 125000, priceLabel: '₹1,950.00', tier: 'chest' },
];

interface SkinBundle {
  id: string;
  title: string;
  skinIds: WormSkinId[];
  cost: number;
}

const SKIN_BUNDLES: SkinBundle[] = [
  {
    id: 'nations_trio',
    title: 'Nations Trio (India · Pakistan · China)',
    skinIds: ['india', 'pakistan', 'china'],
    cost: 13500,
  },
  {
    id: 'starter_trio',
    title: 'Color Glow Bundle',
    skinIds: ['amber', 'cobalt', 'plum'],
    cost: 1200,
  },
  {
    id: 'prism_pack',
    title: 'Prism & Blaze Bundle',
    skinIds: ['inferno', 'cyber', 'rainbow'],
    cost: 3500,
  },
];

const BOOSTER_ITEMS: {
  type: PowerUpType;
  name: string;
  desc: string;
  cost: number;
  color: string;
}[] = [
  {
    type: 'magnet',
    name: 'Extra Magnet Charge',
    desc: 'Pull nearby fruits & coins toward your snake',
    cost: 15,
    color: 'from-sky-400 to-blue-600',
  },
  {
    type: 'speed',
    name: 'Extra Speed Charge',
    desc: 'Burst forward without losing mass',
    cost: 15,
    color: 'from-emerald-400 to-teal-600',
  },
  {
    type: 'zoom',
    name: 'Extra Zoom Out Charge',
    desc: 'See wider arena view to dodge threats',
    cost: 15,
    color: 'from-amber-400 to-orange-600',
  },
];

function CoinPackIllustration({ tier }: { tier: CoinPack['tier'] }) {
  if (tier === 'stack') {
    return (
      <svg viewBox="0 0 90 64" className="w-16 h-12 drop-shadow-md">
        <ellipse cx="30" cy="48" rx="14" ry="5" fill="#D97706" />
        <ellipse cx="30" cy="44" rx="14" ry="5" fill="#FACC15" stroke="#B45309" strokeWidth="1.5" />
        <ellipse cx="52" cy="46" rx="14" ry="5" fill="#D97706" />
        <ellipse cx="52" cy="40" rx="14" ry="5" fill="#FDE047" stroke="#B45309" strokeWidth="1.5" />
        <ellipse cx="52" cy="34" rx="14" ry="5" fill="#FACC15" stroke="#B45309" strokeWidth="1.5" />
        <ellipse cx="52" cy="28" rx="14" ry="5" fill="#FEF08A" stroke="#B45309" strokeWidth="1.5" />
      </svg>
    );
  }
  if (tier === 'medium' || tier === 'large') {
    const count = tier === 'large' ? 6 : 4;
    return (
      <svg viewBox="0 0 90 64" className="w-16 h-12 drop-shadow-md">
        {Array.from({ length: count }).map((_, i) => (
          <g key={i} transform={`translate(${24 + (i % 3) * 18}, ${48 - Math.floor(i / 2) * 8})`}>
            <ellipse rx="13" ry="5" fill="#D97706" />
            <ellipse cy="-4" rx="13" ry="5" fill="#FDE047" stroke="#B45309" strokeWidth="1.5" />
          </g>
        ))}
        <circle cx="30" cy="39" r="9" fill="#FACC15" stroke="#92400E" strokeWidth="1.5" />
      </svg>
    );
  }
  if (tier === 'pouch') {
    return (
      <svg viewBox="0 0 90 64" className="w-16 h-12 drop-shadow-md">
        <path d="M22,26 Q18,52 44,54 Q68,52 62,26 Z" fill="#9A3412" stroke="#451A03" strokeWidth="2" />
        <ellipse cx="42" cy="24" rx="18" ry="8" fill="#FACC15" stroke="#92400E" strokeWidth="1.5" />
        <circle cx="36" cy="22" r="5.5" fill="#FEF08A" stroke="#B45309" strokeWidth="1.2" />
        <circle cx="48" cy="21" r="5.5" fill="#FDE047" stroke="#B45309" strokeWidth="1.2" />
        <ellipse cx="64" cy="46" rx="10" ry="4" fill="#FACC15" stroke="#B45309" strokeWidth="1.4" />
      </svg>
    );
  }
  if (tier === 'sack') {
    return (
      <svg viewBox="0 0 90 64" className="w-16 h-12 drop-shadow-md">
        <path d="M24,22 Q16,54 45,56 Q74,54 64,22 Q54,18 45,20 Q36,18 24,22 Z" fill="#DC2626" stroke="#7F1D1D" strokeWidth="2" />
        <ellipse cx="44" cy="18" rx="14" ry="6" fill="#FACC15" stroke="#92400E" strokeWidth="1.5" />
        <rect x="33" y="21" width="22" height="4.5" rx="2" fill="#F59E0B" />
        <circle cx="24" cy="48" r="6" fill="#FDE047" stroke="#B45309" strokeWidth="1.2" />
        <circle cx="66" cy="46" r="6" fill="#FACC15" stroke="#B45309" strokeWidth="1.2" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 90 64" className="w-16 h-12 drop-shadow-md">
      <rect x="20" y="26" width="50" height="28" rx="4" fill="#B91C1C" stroke="#450A0A" strokeWidth="2" />
      <path d="M18,26 L24,10 L66,10 L72,26 Z" fill="#EF4444" stroke="#450A0A" strokeWidth="2" />
      <ellipse cx="45" cy="26" rx="22" ry="7" fill="#FDE047" stroke="#B45309" strokeWidth="1.5" />
      <rect x="41" y="28" width="8" height="10" rx="2" fill="#FACC15" stroke="#78350F" strokeWidth="1.5" />
      <circle cx="22" cy="52" r="5.5" fill="#FDE047" stroke="#B45309" strokeWidth="1.2" />
      <circle cx="68" cy="52" r="5.5" fill="#FACC15" stroke="#B45309" strokeWidth="1.2" />
    </svg>
  );
}

interface CoinShopModalProps {
  totalCoins: number;
  unlockedSkinIds: WormSkinId[];
  boosterStock: Record<PowerUpType, number>;
  onClose: () => void;
  onAddCoins: (amount: number) => void;
  onUnlockBundle: (skinIds: WormSkinId[], cost: number) => void;
  onBuyBooster: (type: PowerUpType, cost: number) => void;
}

export const CoinShopModal: React.FC<CoinShopModalProps> = ({
  totalCoins,
  unlockedSkinIds,
  boosterStock,
  onClose,
  onAddCoins,
  onUnlockBundle,
  onBuyBooster,
}) => {
  const [activeTab, setActiveTab] = useState<'coins' | 'deals' | 'boosters'>('coins');
  const [pendingPack, setPendingPack] = useState<CoinPack | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 2400);
  };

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
        {/* Top Shop Header & Navigation Tabs */}
        <div className="px-4 sm:px-5 pt-3 pb-0 bg-gradient-to-b from-[#234894] to-[#1A3978] border-b-4 border-[#3B82F6] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-end gap-2 sm:gap-3">
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-amber-300 pb-2.5 pr-1 drop-shadow">
              Shop
            </h2>

            <button
              type="button"
              onClick={() => setActiveTab('deals')}
              className={`h-10 px-3 sm:px-4 rounded-t-xl flex items-center gap-1.5 text-xs sm:text-sm font-bold transition-colors ${
                activeTab === 'deals'
                  ? 'bg-[#3B82F6] text-amber-200'
                  : 'bg-[#122959]/80 text-sky-200 hover:bg-[#183570]'
              }`}
            >
              <Percent className="w-4 h-4 text-rose-300" />
              <span>Deals</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('coins')}
              className={`h-10 px-3.5 sm:px-5 rounded-t-xl flex items-center gap-1.5 text-xs sm:text-sm font-bold transition-colors ${
                activeTab === 'coins'
                  ? 'bg-[#3B82F6] text-amber-200'
                  : 'bg-[#122959]/80 text-sky-200 hover:bg-[#183570]'
              }`}
            >
              <span className="w-4 h-4 rounded-full bg-gradient-to-br from-yellow-300 to-amber-500 border border-amber-700 shrink-0" />
              <span>Coins</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('boosters')}
              className={`h-10 px-3 sm:px-4 rounded-t-xl flex items-center gap-1.5 text-xs sm:text-sm font-bold transition-colors ${
                activeTab === 'boosters'
                  ? 'bg-[#3B82F6] text-amber-200'
                  : 'bg-[#122959]/80 text-sky-200 hover:bg-[#183570]'
              }`}
            >
              <FlaskConical className="w-4 h-4 text-emerald-300" />
              <span>Boosters</span>
            </button>
          </div>

          <div className="flex items-center gap-2.5 pb-2">
            <div className="h-9 px-3 rounded-xl bg-slate-950/80 border border-amber-400/50 flex items-center gap-2 shadow">
              <span className="w-4 h-4 rounded-full bg-gradient-to-br from-yellow-300 to-amber-500 border border-amber-700 shrink-0" />
              <span className="font-mono-tabular text-sm font-bold text-amber-200">
                {totalCoins.toLocaleString()}
              </span>
            </div>

            <button
              type="button"
              aria-label="Close Shop"
              onClick={onClose}
              className="w-9 h-9 rounded-xl border-2 border-amber-200/80 bg-gradient-to-b from-amber-400 to-orange-500 hover:brightness-110 flex items-center justify-center text-white shadow"
            >
              <X className="w-4 h-4 stroke-[3]" />
            </button>
          </div>
        </div>

        {/* Purple Treasure Vault Body */}
        <div className="flex-1 overflow-y-auto bg-gradient-to-br from-[#6B21A8] via-[#7E22CE] to-[#4C1D95] p-4 sm:p-5 relative">
          {notice && (
            <div className="mb-3 px-3.5 py-2 rounded-xl bg-emerald-500/25 border border-emerald-300/70 text-emerald-100 text-xs font-semibold flex items-center justify-center gap-2 shadow">
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>{notice}</span>
            </div>
          )}

          {activeTab === 'coins' && (
            <div className="flex flex-col md:flex-row items-stretch gap-4">
              {/* Left Treasure Vault Illustration */}
              <div className="hidden md:flex w-56 shrink-0 rounded-2xl border border-purple-300/20 bg-gradient-to-b from-[#4C1D95]/70 to-[#2E1065]/90 p-3 flex-col items-center justify-end relative overflow-hidden">
                <svg viewBox="0 0 220 260" className="w-full h-full">
                  <defs>
                    <radialGradient id="vaultGlow" cx="50%" cy="52%" r="52%">
                      <stop offset="0%" stopColor="#FDE047" stopOpacity="0.9" />
                      <stop offset="55%" stopColor="#F97316" stopOpacity="0.45" />
                      <stop offset="100%" stopColor="#4C1D95" stopOpacity="0" />
                    </radialGradient>
                  </defs>
                  {/* Stone Vault Arch */}
                  <path
                    d="M25,230 L25,115 A85,85 0 0,1 195,115 L195,230 Z"
                    fill="#3B0764"
                    stroke="#6B21A8"
                    strokeWidth="12"
                  />
                  <circle cx="110" cy="135" r="90" fill="url(#vaultGlow)" />
                  {/* Heavy Circular Vault Door */}
                  <circle cx="145" cy="126" r="44" fill="#64748B" stroke="#334155" strokeWidth="6" />
                  <circle cx="145" cy="126" r="16" fill="#94A3B8" stroke="#1E293B" strokeWidth="3" />
                  {/* Coin Mound */}
                  <ellipse cx="110" cy="222" rx="95" ry="26" fill="#F59E0B" />
                  <ellipse cx="105" cy="215" rx="75" ry="19" fill="#FACC15" />
                  <circle cx="75" cy="202" r="10" fill="#FDE047" stroke="#B45309" strokeWidth="2" />
                  <circle cx="122" cy="198" r="10" fill="#FACC15" stroke="#B45309" strokeWidth="2" />
                  <circle cx="148" cy="206" r="10" fill="#FEF08A" stroke="#B45309" strokeWidth="2" />
                  {/* Stitched Coin Sack */}
                  <path
                    d="M40,162 Q28,225 75,228 Q116,225 104,162 Q86,154 72,158 Q56,154 40,162 Z"
                    fill="#9A3412"
                    stroke="#451A03"
                    strokeWidth="3"
                  />
                  <ellipse cx="72" cy="154" rx="18" ry="7" fill="#7C2D12" />
                </svg>
              </div>

              {/* Right 6 Coin Pack Cards */}
              <div className="flex-1 grid grid-cols-2 sm:grid-cols-3 gap-3">
                {COIN_PACKS.map((pack) => (
                  <div
                    key={pack.id}
                    className="relative rounded-2xl border-2 border-[#FEF08A] bg-gradient-to-b from-[#FDE047] via-[#FBBF24] to-[#EA580C] p-3 shadow-xl flex flex-col items-center justify-between gap-2"
                  >
                    {pack.badge === 'top' && (
                      <div className="absolute -top-1.5 -left-1.5 px-2.5 py-0.5 rounded-md bg-rose-600 border border-white text-[10px] font-black text-white tracking-wider shadow -rotate-12">
                        TOP
                      </div>
                    )}
                    {pack.badge === 'profit2x' && (
                      <div className="absolute -bottom-1.5 -left-1.5 px-2 py-1 rounded-lg bg-fuchsia-700 border border-amber-200 text-[9.5px] font-black text-yellow-200 leading-none text-center shadow">
                        ×2
                        <br />
                        PROFIT
                      </div>
                    )}

                    <CoinPackIllustration tier={pack.tier} />

                    <div className="font-display text-xl sm:text-2xl font-black text-white drop-shadow-[0_2px_2px_rgba(120,53,15,0.95)] font-mono-tabular">
                      {pack.coins.toLocaleString()}
                    </div>

                    <button
                      type="button"
                      onClick={() => setPendingPack(pack)}
                      className="w-full h-9 rounded-xl border-2 border-emerald-100/80 bg-gradient-to-b from-[#4ADE80] to-[#16A34A] hover:brightness-110 active:scale-[0.97] text-white font-bold text-sm shadow-md transition-all"
                    >
                      {pack.priceLabel}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'deals' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {SKIN_BUNDLES.map((bundle) => {
                const alreadyOwned = bundle.skinIds.every((id) => unlockedSkinIds.includes(id));
                const canAfford = totalCoins >= bundle.cost;
                return (
                  <div
                    key={bundle.id}
                    className="rounded-2xl border-2 border-amber-200/80 bg-slate-950/60 p-4 flex flex-col items-center justify-between gap-3 shadow-xl"
                  >
                    <div className="text-sm font-bold text-white text-center">{bundle.title}</div>
                    <div className="flex items-center justify-center gap-2">
                      {bundle.skinIds.map((id) => {
                        const s = WORM_SKINS.find((sk) => sk.id === id);
                        if (!s) return null;
                        return (
                          <span
                            key={id}
                            title={s.name}
                            className="w-9 h-9 rounded-full border-2 border-white/60 shadow"
                            style={{
                              background: `linear-gradient(135deg, ${s.colors[0]}, ${s.colors[1]})`,
                            }}
                          />
                        );
                      })}
                    </div>
                    {alreadyOwned ? (
                      <div className="w-full h-9 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 font-bold text-xs flex items-center justify-center gap-1.5">
                        <Check className="w-4 h-4" />
                        <span>Owned</span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => {
                          onUnlockBundle(bundle.skinIds, bundle.cost);
                          showNotice(`Unlocked ${bundle.title}!`);
                        }}
                        className={`w-full h-9 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all ${
                          canAfford
                            ? 'bg-gradient-to-b from-[#4ADE80] to-[#16A34A] text-white border border-emerald-200 hover:brightness-105'
                            : 'bg-slate-800 text-slate-400 cursor-not-allowed border border-white/10'
                        }`}
                      >
                        <span className="w-3.5 h-3.5 rounded-full bg-gradient-to-br from-yellow-300 to-amber-500 border border-amber-700" />
                        <span className="font-mono-tabular">
                          {bundle.cost.toLocaleString()} Coins
                        </span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'boosters' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {BOOSTER_ITEMS.map((item) => {
                const count = boosterStock[item.type] ?? 0;
                const canAfford = totalCoins >= item.cost;
                return (
                  <div
                    key={item.type}
                    className="rounded-2xl border-2 border-sky-300/40 bg-slate-950/60 p-4 flex flex-col items-center justify-between gap-3 text-center shadow-xl"
                  >
                    <div
                      className={`w-12 h-12 rounded-full bg-gradient-to-b ${item.color} border-2 border-white/70 flex items-center justify-center shadow-lg font-mono-tabular text-sm font-extrabold text-white`}
                    >
                      {count}
                    </div>
                    <div>
                      <div className="text-sm font-bold text-white">{item.name}</div>
                      <p className="mt-1 text-xs text-sky-100/75">{item.desc}</p>
                    </div>
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => {
                        onBuyBooster(item.type, item.cost);
                        showNotice(`Added +1 ${item.name}`);
                      }}
                      className={`w-full h-9 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all ${
                        canAfford
                          ? 'bg-gradient-to-b from-[#4ADE80] to-[#16A34A] text-white border border-emerald-200 hover:brightness-105'
                          : 'bg-slate-800 text-slate-400 cursor-not-allowed border border-white/10'
                      }`}
                    >
                      <span className="w-3.5 h-3.5 rounded-full bg-gradient-to-br from-yellow-300 to-amber-500 border border-amber-700" />
                      <span className="font-mono-tabular">{item.cost} Coins</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Honest Preview Top-Up Confirmation Sheet */}
          {pendingPack && (
            <div className="mt-4 rounded-xl border border-amber-300/70 bg-slate-950/85 p-3.5 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-2xl">
              <div className="text-left">
                <div className="text-sm font-bold text-white">
                  {pendingPack.coins.toLocaleString()} Coins · {pendingPack.priceLabel}
                </div>
                <p className="text-xs text-sky-200/80">
                  Preview mode top-up — no real payment is charged.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setPendingPack(null)}
                  className="h-9 px-3 rounded-lg border border-white/20 text-xs font-semibold text-white hover:bg-white/10"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onAddCoins(pendingPack.coins);
                    showNotice(`Added +${pendingPack.coins.toLocaleString()} coins!`);
                    setPendingPack(null);
                  }}
                  className="h-9 px-4 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#052014] text-xs font-bold shadow"
                >
                  Claim {pendingPack.coins.toLocaleString()} Coins
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
