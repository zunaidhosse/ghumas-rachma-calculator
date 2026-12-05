import { useCallback, useEffect, useState } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt: () => Promise<void>;
}

interface NavigatorWithStandalone extends Navigator {
  standalone?: boolean;
  getInstalledRelatedApps?: () => Promise<Array<{ platform: string; url?: string; id?: string }>>;
}

const DISMISS_STORAGE_KEY = 'pwa_install_dismissed_v1';
const INSTALLED_STORAGE_KEY = 'pwa_installed_v1';

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as NavigatorWithStandalone;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: minimal-ui)').matches ||
    nav.standalone === true ||
    document.referrer.startsWith('android-app://')
  );
}

function detectIOS(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent;
  const isAppleMobile = /iPhone|iPad|iPod/i.test(ua);
  const isIPadOS = window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1;
  return isAppleMobile || isIPadOS;
}

function readStorageFlag(key: string): boolean {
  try {
    return window.localStorage.getItem(key) === 'true';
  } catch {
    return false;
  }
}

function writeStorageFlag(key: string, value: boolean): void {
  try {
    if (value) {
      window.localStorage.setItem(key, 'true');
    } else {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage errors
  }
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState<boolean>(() => detectStandalone());
  const [isInstalled, setIsInstalled] = useState<boolean>(
    () => detectStandalone() || readStorageFlag(INSTALLED_STORAGE_KEY)
  );
  const [isIOS] = useState<boolean>(() => detectIOS());
  const [isDismissed, setIsDismissed] = useState<boolean>(() =>
    readStorageFlag(DISMISS_STORAGE_KEY)
  );
  const [isReadyToShow, setIsReadyToShow] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [showFallbackGuide, setShowFallbackGuide] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setIsReadyToShow(true);
    }, 700);

    const standaloneNow = detectStandalone();
    if (standaloneNow) {
      setIsStandalone(true);
      setIsInstalled(true);
      writeStorageFlag(INSTALLED_STORAGE_KEY, true);
    }

    // Check related installed apps where supported (Chrome Android)
    const nav = window.navigator as NavigatorWithStandalone;
    if (typeof nav.getInstalledRelatedApps === 'function') {
      nav
        .getInstalledRelatedApps()
        .then((apps) => {
          if (Array.isArray(apps) && apps.length > 0) {
            setIsInstalled(true);
            writeStorageFlag(INSTALLED_STORAGE_KEY, true);
          }
        })
        .catch(() => {
          // Ignore unsupported environments
        });
    }

    const mediaQuery = window.matchMedia('(display-mode: standalone)');
    const handleDisplayModeChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        setIsStandalone(true);
        setIsInstalled(true);
        setDeferredPrompt(null);
        setShowIOSGuide(false);
        setShowFallbackGuide(false);
        writeStorageFlag(INSTALLED_STORAGE_KEY, true);
      }
    };

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      // If browser fires beforeinstallprompt while not standalone, app is currently installable (not installed)
      if (!detectStandalone()) {
        writeStorageFlag(INSTALLED_STORAGE_KEY, false);
        setIsInstalled(false);
      }
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setShowIOSGuide(false);
      setShowFallbackGuide(false);
      writeStorageFlag(INSTALLED_STORAGE_KEY, true);
    };

    mediaQuery.addEventListener('change', handleDisplayModeChange);
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.clearTimeout(timer);
      mediaQuery.removeEventListener('change', handleDisplayModeChange);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const dismissAutoPrompt = useCallback(() => {
    setIsDismissed(true);
    writeStorageFlag(DISMISS_STORAGE_KEY, true);
  }, []);

  const triggerInstall = useCallback(async () => {
    if (isInstalled || isStandalone) return false;

    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      if (outcome === 'accepted') {
        setIsInstalled(true);
        writeStorageFlag(INSTALLED_STORAGE_KEY, true);
        return true;
      }
      dismissAutoPrompt();
      return false;
    }

    if (isIOS) {
      setShowIOSGuide(true);
      return false;
    }

    setShowFallbackGuide(true);
    return false;
  }, [deferredPrompt, dismissAutoPrompt, isIOS, isInstalled, isStandalone]);

  // Automatic install notification only appears when:
  // 1. Not already installed & not in standalone mode
  // 2. User hasn't tapped "Not Now"
  // 3. Either native prompt is ready (Android/Desktop) OR device is iOS Safari
  const showAutoNotification =
    isReadyToShow && !isInstalled && !isStandalone && !isDismissed && (Boolean(deferredPrompt) || isIOS);

  return {
    isInstallable: Boolean(deferredPrompt),
    isInstalled: isInstalled || isStandalone,
    isStandalone,
    isIOS,
    showAutoNotification,
    showIOSGuide,
    setShowIOSGuide,
    showFallbackGuide,
    setShowFallbackGuide,
    triggerInstall,
    dismissAutoPrompt,
  };
}
