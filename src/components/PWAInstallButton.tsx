import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        aria-label="Install Cobra King App"
        className={`flex items-center gap-1.5 rounded-lg border border-sky-300/40 bg-sky-500/20 hover:bg-sky-500/35 text-white font-semibold shadow-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 ${
          compact ? 'h-9 px-2.5 text-[11px]' : 'h-10 px-3.5 text-xs'
        }`}
      >
        <Download className="w-3.5 h-3.5 text-sky-200 shrink-0" />
        <span>{isIOS ? 'Install on iOS' : 'Install App'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 text-left"
          onClick={() => setShowGuide(false)}
          onMouseDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-[#0B2349] border border-white/20 p-5 shadow-2xl text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-sky-500/20 border border-sky-300/30 flex items-center justify-center shrink-0">
                  <Smartphone className="w-4 h-4 text-sky-200" />
                </div>
                <h3 className="font-display text-lg font-bold leading-tight">
                  {isIOS ? 'Install on iPhone / iPad' : 'Install Cobra King'}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close install instructions"
                onClick={() => setShowGuide(false)}
                className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/15 flex items-center justify-center text-sky-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-3.5 space-y-2 text-sm text-sky-100/90 list-decimal list-inside">
                <li>
                  Open this page in <strong>Safari</strong> (outside preview frame).
                </li>
                <li>
                  Tap the <strong>Share</strong> icon in the browser bar.
                </li>
                <li>
                  Scroll down and tap <strong>Add to Home Screen</strong>.
                </li>
              </ol>
            ) : (
              <ol className="mt-3.5 space-y-2 text-sm text-sky-100/90 list-decimal list-inside">
                <li>
                  Open the app link directly in <strong>Chrome / Edge</strong>.
                </li>
                <li>
                  Tap the browser menu (<strong>⋮</strong>) or address-bar install icon.
                </li>
                <li>
                  Choose <strong>Install app</strong> or <strong>Add to Home screen</strong> to play fullscreen offline.
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full h-10 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#052014] font-bold text-sm transition-colors"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed top-3 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-lg bg-amber-600/95 border border-amber-200/40 px-3 py-1.5 text-xs font-semibold text-white shadow-lg">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Offline Mode — Playing with cached app files</span>
    </div>
  );
};
