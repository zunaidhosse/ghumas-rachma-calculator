import { useEffect, useState } from 'react';
import { Download, PlusSquare, RefreshCw, Share, Smartphone, WifiOff, X } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';

interface PWAManagerProps {
  isInstalled: boolean;
  isIOS: boolean;
  showAutoNotification: boolean;
  showIOSGuide: boolean;
  setShowIOSGuide: (open: boolean) => void;
  showFallbackGuide: boolean;
  setShowFallbackGuide: (open: boolean) => void;
  onInstallNow: () => Promise<boolean>;
  onDismissAuto: () => void;
}

export function PWAManager({
  isInstalled,
  isIOS,
  showAutoNotification,
  showIOSGuide,
  setShowIOSGuide,
  showFallbackGuide,
  setShowFallbackGuide,
  onInstallNow,
  onDismissAuto,
}: PWAManagerProps) {
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [iconError, setIconError] = useState(false);

  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      // Periodically check for app updates while open
      window.setInterval(() => {
        registration.update().catch(() => {});
      }, 60 * 60 * 1000);
    },
  });

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return (
    <>
      {/* Offline Mode Status Banner */}
      {!isOnline && (
        <div
          role="status"
          aria-live="polite"
          className="fixed left-1/2 top-3 z-50 flex -translate-x-1/2 items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--surface2)] px-3.5 py-2 text-xs font-semibold text-[var(--gold)] shadow-[var(--shadow)] backdrop-blur-xl"
        >
          <WifiOff className="h-3.5 w-3.5 shrink-0" />
          <span className="whitespace-nowrap">অফলাইন মোড — ক্যাশ থেকে চলছে</span>
        </div>
      )}

      {/* App Update Available Notification */}
      {needRefresh && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-x-3 top-3 z-50 mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl border border-[var(--accent)] bg-[var(--surface2)] p-3.5 shadow-[var(--shadow)] backdrop-blur-2xl"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accentGlow)] text-[var(--accent)]">
              <RefreshCw className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-[var(--text)]">নতুন আপডেট পাওয়া গেছে</p>
              <p className="truncate text-xs text-[var(--muted)]">সর্বশেষ সংস্করণ চালু করতে আপডেট করুন</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => updateServiceWorker(true)}
              className="min-h-[40px] cursor-pointer whitespace-nowrap rounded-xl bg-gradient-to-r from-[#9674ed] to-[#6947c7] px-3.5 text-xs font-bold text-white transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              আপডেট করুন
            </button>
            <button
              type="button"
              onClick={() => setNeedRefresh(false)}
              aria-label="আপডেট বার্তা বন্ধ করুন"
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-[var(--line)] text-[var(--muted)] transition hover:text-[var(--text)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Automatic Premium Install Notification */}
      {!isInstalled && showAutoNotification && !showIOSGuide && !showFallbackGuide && (
        <aside
          aria-label="অ্যাপ ইনস্টল নোটিফিকেশন"
          className="fixed inset-x-3 bottom-3 z-40 mx-auto max-w-md rounded-[22px] border border-[var(--line)] bg-[var(--surface2)] p-4 shadow-[var(--shadow)] backdrop-blur-2xl sm:bottom-5"
        >
          <div className="flex items-start gap-3.5">
            <div className="h-12 w-12 shrink-0 overflow-hidden rounded-2xl border border-[var(--line)] bg-[#151225]">
              {!iconError ? (
                <img
                  src="./pwa-192x192.png"
                  alt="ঘুমাস · রাচমা আইকন"
                  referrerPolicy="no-referrer"
                  onError={() => setIconError(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#2c2157] to-[#6947c7] text-white">
                  <Smartphone className="h-5 w-5" />
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <h3 className="font-display-num text-[15px] font-bold leading-snug text-[var(--text)]">
                Install Our App
              </h3>
              <p className="mt-0.5 text-xs leading-relaxed text-[var(--muted)]">
                দ্রুত ও অফলাইন সুবিধাসহ হোম স্ক্রিন থেকে ব্যবহার করতে অ্যাপটি ইনস্টল করুন।
              </p>

              <div className="mt-3 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    void onInstallNow();
                  }}
                  className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-gradient-to-r from-[#9674ed] to-[#6947c7] px-4 text-xs font-bold text-white shadow-[0_6px_18px_rgba(117,83,211,0.3)] transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] active:scale-[0.98]"
                >
                  <Download className="h-3.5 w-3.5 shrink-0" />
                  <span>Install Now</span>
                </button>

                <button
                  type="button"
                  onClick={onDismissAuto}
                  className="inline-flex min-h-[44px] cursor-pointer items-center justify-center whitespace-nowrap rounded-xl border border-[var(--line)] bg-[var(--surface)] px-4 text-xs font-semibold text-[var(--muted)] transition hover:border-[var(--accent)] hover:text-[var(--text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] active:scale-[0.98]"
                >
                  Not Now
                </button>
              </div>
            </div>
          </div>
        </aside>
      )}

      {/* iPhone / iOS Safari Installation Guide Modal */}
      {!isInstalled && showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-3 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            className="w-full max-w-sm rounded-[24px] border border-[var(--line)] bg-[var(--surface2)] p-5 shadow-[var(--shadow)] backdrop-blur-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accentGlow)] text-[var(--accent)]">
                  <Smartphone className="h-5 w-5" />
                </span>
                <div>
                  <h2 id="ios-install-title" className="text-base font-bold text-[var(--text)]">
                    iPhone / iPad-এ ইনস্টল করুন
                  </h2>
                  <p className="text-[11px] text-[var(--muted)]">Safari ব্রাউজার নির্দেশিকা</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="বন্ধ করুন"
                className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--surface)] text-[var(--text)] transition hover:border-[var(--accent)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-sm text-[var(--text)]">
              <div className="flex items-start gap-3 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-3.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accentGlow)] text-[var(--accent)]">
                  <Share className="h-4 w-4" />
                </span>
                <div>
                  <p className="font-semibold">১. Share বাটনে ট্যাপ করুন</p>
                  <p className="mt-0.5 text-xs text-[var(--muted)]">
                    Safari-এর নিচে (বা উপরে) থাকা Share আইকনে চাপ দিন।
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-3.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accentGlow)] text-[var(--accent)]">
                  <PlusSquare className="h-4 w-4" />
                </span>
                <div>
                  <p className="font-semibold">২. Add to Home Screen বেছে নিন</p>
                  <p className="mt-0.5 text-xs text-[var(--muted)]">
                    তালিকা থেকে &ldquo;Add to Home Screen&rdquo; অপশনে ট্যাপ করুন।
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-4 py-3 text-center text-xs font-semibold text-[var(--green)]">
                Share → Add to Home Screen → Add
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setShowIOSGuide(false);
                if (isIOS) onDismissAuto();
              }}
              className="mt-4 min-h-[46px] w-full cursor-pointer rounded-xl bg-gradient-to-r from-[#9674ed] to-[#6947c7] text-sm font-bold text-white transition hover:brightness-105"
            >
              বুঝেছি
            </button>
          </div>
        </div>
      )}

      {/* Generic Browser Fallback Install Modal (when triggered manually from Settings without beforeinstallprompt) */}
      {!isInstalled && showFallbackGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-3 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setShowFallbackGuide(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="fallback-install-title"
            className="w-full max-w-sm rounded-[24px] border border-[var(--line)] bg-[var(--surface2)] p-5 shadow-[var(--shadow)] backdrop-blur-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Download className="h-5 w-5 text-[var(--accent)]" />
                <h2 id="fallback-install-title" className="text-base font-bold text-[var(--text)]">
                  অ্যাপ ইনস্টল নির্দেশিকা
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowFallbackGuide(false)}
                aria-label="বন্ধ করুন"
                className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--surface)] text-[var(--text)] transition hover:border-[var(--accent)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs leading-relaxed text-[var(--muted)]">
              এই ব্রাউজারটি সরাসরি স্বয়ংক্রিয় ইনস্টল পপআপ না দিলে ব্রাউজারের মেনু (⋮ বা Share) থেকে{' '}
              <strong className="text-[var(--text)]">&ldquo;Install App&rdquo;</strong> অথবা{' '}
              <strong className="text-[var(--text)]">&ldquo;Add to Home Screen&rdquo;</strong> নির্বাচন করে ইনস্টল করুন।
            </p>

            <button
              type="button"
              onClick={() => setShowFallbackGuide(false)}
              className="mt-4 min-h-[46px] w-full cursor-pointer rounded-xl bg-gradient-to-r from-[#9674ed] to-[#6947c7] text-sm font-bold text-white transition hover:brightness-105"
            >
              ঠিক আছে
            </button>
          </div>
        </div>
      )}
    </>
  );
}
