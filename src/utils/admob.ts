import { Capacitor, PluginListenerHandle } from '@capacitor/core';
import {
  AdMob,
  AdMobBannerSize,
  BannerAdPluginEvents,
  BannerAdPosition,
  BannerAdSize,
} from '@capacitor-community/admob';

export const ADMOB_APP_ID = 'ca-app-pub-1133447970595283~1072594733';
export const ADMOB_HOME_BANNER_ID = 'ca-app-pub-1133447970595283/7833765000';

let initialized = false;
let initializingPromise: Promise<void> | null = null;
let bannerActive = false;

async function ensureAdMobInitialized(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) {
    return false;
  }
  if (initialized) {
    return true;
  }
  if (!initializingPromise) {
    initializingPromise = (async () => {
      try {
        await AdMob.initialize({
          initializeForTesting: false,
        });
        initialized = true;
      } catch {
        initialized = false;
      } finally {
        initializingPromise = null;
      }
    })();
  }
  await initializingPromise;
  return initialized;
}

export async function showHomeBanner(): Promise<void> {
  if (!Capacitor.isNativePlatform()) {
    return;
  }
  const ready = await ensureAdMobInitialized();
  if (!ready) {
    return;
  }
  try {
    if (bannerActive) {
      await AdMob.resumeBanner();
      return;
    }
    await AdMob.showBanner({
      adId: ADMOB_HOME_BANNER_ID,
      adSize: BannerAdSize.ADAPTIVE_BANNER,
      position: BannerAdPosition.BOTTOM_CENTER,
      margin: 0,
      isTesting: false,
    });
    bannerActive = true;
  } catch {
    bannerActive = false;
  }
}

export async function hideHomeBanner(): Promise<void> {
  if (!Capacitor.isNativePlatform() || !bannerActive) {
    return;
  }
  try {
    await AdMob.hideBanner();
  } catch {
    // Ignore when no banner is currently attached
  }
}

export async function removeHomeBanner(): Promise<void> {
  if (!Capacitor.isNativePlatform() || !bannerActive) {
    return;
  }
  bannerActive = false;
  try {
    await AdMob.removeBanner();
  } catch {
    // Ignore
  }
}

export function subscribeBannerHeight(onHeight: (heightPx: number) => void): () => void {
  if (!Capacitor.isNativePlatform()) {
    return () => {};
  }

  let sizeHandle: PluginListenerHandle | null = null;
  let failedHandle: PluginListenerHandle | null = null;
  let disposed = false;

  void (async () => {
    try {
      const h1 = await AdMob.addListener(
        BannerAdPluginEvents.SizeChanged,
        (size: AdMobBannerSize) => {
          if (!disposed) {
            onHeight(Math.max(0, size.height || 0));
          }
        }
      );
      if (disposed) {
        await h1.remove();
      } else {
        sizeHandle = h1;
      }

      const h2 = await AdMob.addListener(BannerAdPluginEvents.FailedToLoad, () => {
        if (!disposed) {
          onHeight(0);
        }
      });
      if (disposed) {
        await h2.remove();
      } else {
        failedHandle = h2;
      }
    } catch {
      // Ignore listener setup errors outside native runtime
    }
  })();

  return () => {
    disposed = true;
    void sizeHandle?.remove();
    void failedHandle?.remove();
  };
}
