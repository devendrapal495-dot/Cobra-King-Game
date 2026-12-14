import React, { useEffect, useRef, useState } from 'react';
import { loadPreferences, savePreferences } from './game/helpers';
import { soundEngine } from './utils/sound';
import { WormsArenaHandle, WormsZoneArena } from './components/WormsZoneArena';
import { OfflineIndicator } from './components/PWAInstallButton';
import wormsLogo from './assets/images/worms_zone_logo_1797146811367.jpg';
import { enterLandscapeFullscreen } from './utils/fullscreen';

type SplashStage = 'loading' | 'brand' | 'fade' | 'done';

export default function App() {
  const initialPrefs = useRef(loadPreferences());
  const wormsRef = useRef<WormsArenaHandle | null>(null);

  const [splashStage, setSplashStage] = useState<SplashStage>('loading');
  const [muted, setMuted] = useState<boolean>(initialPrefs.current.muted);

  useEffect(() => {
    soundEngine.setMuted(muted);
    savePreferences({ muted });
  }, [muted]);

  useEffect(() => {
    const tBrand = window.setTimeout(() => setSplashStage('brand'), 650);
    const tFade = window.setTimeout(() => setSplashStage('fade'), 2050);
    const tDone = window.setTimeout(() => setSplashStage('done'), 2400);
    return () => {
      window.clearTimeout(tBrand);
      window.clearTimeout(tFade);
      window.clearTimeout(tDone);
    };
  }, []);

  useEffect(() => {
    const onFirstTouch = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        void enterLandscapeFullscreen();
      }
    };
    window.addEventListener('pointerdown', onFirstTouch, { once: true, passive: true });
    return () => window.removeEventListener('pointerdown', onFirstTouch);
  }, []);

  useEffect(() => {
    const onMuteKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === 'm' || e.key === 'M') {
        setMuted((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onMuteKey);
    return () => window.removeEventListener('keydown', onMuteKey);
  }, []);

  return (
    <>
      <OfflineIndicator />
      <WormsZoneArena
        ref={wormsRef}
        muted={muted}
        onToggleMute={() => setMuted((prev) => !prev)}
        onStateChange={() => {}}
      />

      {splashStage !== 'done' && (
        <div
          onClick={() => {
            if (window.matchMedia('(pointer: coarse)').matches) {
              void enterLandscapeFullscreen();
            }
            setSplashStage('done');
          }}
          role="status"
          aria-label="Loading Cobra King"
          className={`fixed inset-0 z-50 flex flex-col items-center justify-center transition-colors duration-300 cursor-pointer select-none ${
            splashStage === 'fade'
              ? 'bg-black'
              : 'bg-gradient-to-b from-[#D59607] via-[#C68903] to-[#A76E00]'
          }`}
        >
          {splashStage === 'loading' && (
            <div className="flex flex-col items-center gap-4">
              <div className="w-8 h-8 rounded-md bg-slate-950 border-2 border-white/90 shadow-lg flex items-center justify-center animate-pulse">
                <span className="w-2.5 h-2.5 rounded-xs bg-white" />
              </div>
            </div>
          )}

          {splashStage === 'brand' && (
            <div className="animate-splash-pop flex items-center gap-3.5 px-5 py-4 rounded-xl border-[3px] border-slate-950 bg-[#D99B0A] shadow-2xl">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg overflow-hidden border-[3px] border-slate-950 bg-slate-950 shrink-0">
                <img
                  src={wormsLogo}
                  alt="Cobra King"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex flex-col text-left leading-none">
                <span className="font-display text-2xl sm:text-3xl font-black tracking-tight text-slate-950 uppercase">
                  Cobra
                </span>
                <span className="font-display text-2xl sm:text-3xl font-black tracking-tight text-slate-950 uppercase">
                  King
                </span>
              </div>
            </div>
          )}

          {splashStage !== 'fade' && (
            <div className="absolute bottom-7 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 w-44">
              <div className="w-full h-1.5 rounded-full bg-black/25 overflow-hidden">
                <div className="h-full bg-slate-950/80 rounded-full animate-splash-bar" />
              </div>
              <span className="font-mono-tabular text-[11px] font-bold tracking-[0.25em] text-slate-950/85 uppercase">
                Loading...
              </span>
            </div>
          )}
        </div>
      )}
    </>
  );
}
