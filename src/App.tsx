import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookmarkCheck,
  Check,
  Copy,
  Download,
  ExternalLink,
  History,
  LifeBuoy,
  Moon,
  QrCode,
  RotateCcw,
  Ruler,
  Settings,
  Shapes,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { PWAManager } from './components/PWAManager';
import { usePWAInstall } from './hooks/usePWAInstall';

type Theme = 'dark' | 'light';
type SetStatus = 'idle' | 'saved';
type ActiveModal = 'none' | 'settings' | 'history' | 'share';

interface Segment {
  key: string;
  value: number;
  isGhumas: boolean;
}

interface CalculationResult {
  L: number;
  R: number;
  ghumas: number;
  count: number;
  ghumasCount: number;
  adjustedTotal: number;
  extraPerRachma: number;
  totalExtraGhumas: number;
  diagramTotal: number;
  segments: Segment[];
}

interface HistoryEntry {
  id: string;
  createdAt: number;
  total: string;
  buttonSize: string;
  rachmaCount: string;
  ghumas: number;
  ghumasCount: number;
  diagramTotal: number;
}

const DEFAULT_TOTAL = '100';
const DEFAULT_BUTTON_SIZE = '16';
const DEFAULT_RACHMA_COUNT = '2';
const HISTORY_STORAGE_KEY = 'ghumas_rachma_history_v1';
const HELPLINE_URL = 'https://zunaidhosse.github.io/My-contact/';
const SHARE_APP_URL = 'https://zunaidhosse.github.io/ghumas-rachma-calculator/';

const fmt = (n: number): string => Number(n.toFixed(4)).toString();

function loadHistory(): HistoryEntry[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [theme, setTheme] = useState<Theme>('dark');
  const [total, setTotal] = useState<string>(DEFAULT_TOTAL);
  const [buttonSize, setButtonSize] = useState<string>(DEFAULT_BUTTON_SIZE);
  const [rachmaCount, setRachmaCount] = useState<string>(DEFAULT_RACHMA_COUNT);
  const [setStatus, setSetStatus] = useState<SetStatus>('idle');
  const [activeModal, setActiveModal] = useState<ActiveModal>('none');
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory());
  const [shareLinkCopied, setShareLinkCopied] = useState(false);

  const pwa = usePWAInstall();
  const setTimerRef = useRef<number | null>(null);
  const shareCopyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#0b0a13' : '#f3f1f9');
    }
  }, [theme]);

  useEffect(() => {
    try {
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage quota errors
    }
  }, [history]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && activeModal !== 'none') {
        setActiveModal('none');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeModal]);

  useEffect(() => {
    return () => {
      if (setTimerRef.current !== null) window.clearTimeout(setTimerRef.current);
      if (shareCopyTimerRef.current !== null) window.clearTimeout(shareCopyTimerRef.current);
    };
  }, []);

  const calculation = useMemo<{
    result: CalculationResult | null;
    error: string;
  }>(() => {
    const L = Number(total);
    const R = Number(buttonSize);
    const count = Number(rachmaCount);

    const valid =
      total.trim() !== '' &&
      buttonSize.trim() !== '' &&
      rachmaCount.trim() !== '' &&
      Number.isFinite(L) &&
      Number.isFinite(R) &&
      Number.isInteger(count) &&
      L > 0 &&
      R >= 0 &&
      count >= 1 &&
      count <= 100;

    if (!valid) {
      return {
        result: null,
        error: 'সঠিক মোট লম্বা, রাচমার সাইজ এবং রাচমার সংখ্যা দিন। রাচমার সংখ্যা কমপক্ষে ১ হতে হবে।',
      };
    }

    const adjustedTotal = L + 5;
    const extraPerRachma = count > 2 ? 1.5 : 0;
    const totalExtraGhumas = count * extraPerRachma;
    const ghumasCount = count + 1;
    const ghumas = (adjustedTotal - count * R + totalExtraGhumas) / ghumasCount;

    if (ghumas < 0) {
      return {
        result: null,
        error: 'এই মাপের জন্য মোট লম্বা যথেষ্ট নয়। রাচমার সাইজ বা সংখ্যা কমিয়ে দিন।',
      };
    }

    const segments: Segment[] = [];
    for (let i = 0; i < ghumasCount; i++) {
      segments.push({ key: `g-${i}`, value: ghumas, isGhumas: true });
      if (i < count) {
        segments.push({ key: `r-${i}`, value: R, isGhumas: false });
      }
    }

    return {
      result: {
        L,
        R,
        ghumas,
        count,
        ghumasCount,
        adjustedTotal,
        extraPerRachma,
        totalExtraGhumas,
        diagramTotal: adjustedTotal + totalExtraGhumas,
        segments,
      },
      error: '',
    };
  }, [total, buttonSize, rachmaCount]);

  const clearSetFeedback = () => {
    if (setTimerRef.current !== null) {
      window.clearTimeout(setTimerRef.current);
      setTimerRef.current = null;
    }
    if (setStatus !== 'idle') {
      setSetStatus('idle');
    }
  };

  const handleReset = () => {
    setTotal(DEFAULT_TOTAL);
    setButtonSize(DEFAULT_BUTTON_SIZE);
    setRachmaCount(DEFAULT_RACHMA_COUNT);
    clearSetFeedback();
  };

  const handleSet = () => {
    const x = calculation.result;
    if (!x) return;

    const newEntry: HistoryEntry = {
      id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
      createdAt: Date.now(),
      total: fmt(x.L),
      buttonSize: fmt(x.R),
      rachmaCount: String(x.count),
      ghumas: x.ghumas,
      ghumasCount: x.ghumasCount,
      diagramTotal: x.diagramTotal,
    };

    setHistory((prev) => [newEntry, ...prev].slice(0, 50));
    setSetStatus('saved');
    if (setTimerRef.current !== null) {
      window.clearTimeout(setTimerRef.current);
    }
    setTimerRef.current = window.setTimeout(() => {
      setSetStatus('idle');
    }, 2200);
  };

  const handleLoadHistoryEntry = (entry: HistoryEntry) => {
    setTotal(entry.total);
    setButtonSize(entry.buttonSize);
    setRachmaCount(entry.rachmaCount);
    clearSetFeedback();
    setActiveModal('none');
  };

  const handleDeleteHistoryEntry = (id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearHistory = () => {
    setHistory([]);
  };

  const handleCopyShareLink = async () => {
    let success = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(SHARE_APP_URL);
        success = true;
      }
    } catch {
      success = false;
    }

    if (!success) {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = SHARE_APP_URL;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        success = document.execCommand('copy');
        document.body.removeChild(textarea);
      } catch {
        success = false;
      }
    }

    if (success) {
      setShareLinkCopied(true);
      if (shareCopyTimerRef.current !== null) {
        window.clearTimeout(shareCopyTimerRef.current);
      }
      shareCopyTimerRef.current = window.setTimeout(() => {
        setShareLinkCopied(false);
      }, 2200);
    }
  };

  const formatTime = (ts: number) => {
    try {
      return new Intl.DateTimeFormat('bn-BD', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(ts));
    } catch {
      return new Date(ts).toLocaleString();
    }
  };

  const { result, error } = calculation;

  return (
    <div className="min-h-screen w-full px-3 py-4 sm:px-6 sm:py-7 lg:px-8">
      <div className="mx-auto w-full max-w-5xl">
        {/* Top Bar */}
        <header className="mb-5 flex items-center justify-between gap-8 px-1">
          <h1 className="text-lg font-bold tracking-tight text-[var(--text)] whitespace-nowrap shrink-0 sm:text-xl">
            ঘুমাস · রাচমা
          </h1>

          <button
            type="button"
            onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
            aria-label="থিম পরিবর্তন করুন"
            title={theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
            className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-2xl border border-[var(--line)] bg-[var(--surface)] text-[var(--text)] shadow-sm backdrop-blur-xl transition-transform duration-150 hover:border-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] active:scale-95"
          >
            {theme === 'dark' ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
          </button>
        </header>

        {/* Main Grid */}
        <main className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-5">
          {/* Input Panel */}
          <section className="relative overflow-hidden rounded-[24px] border border-[var(--line)] bg-[var(--surface)] p-5 shadow-[var(--shadow)] backdrop-blur-2xl sm:p-6 lg:col-span-6">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />

            <div className="mb-5 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setActiveModal((prev) => (prev === 'settings' ? 'none' : 'settings'))}
                aria-label="সেটিংস মেনু"
                title="সেটিংস"
                className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--accentGlow)] text-[var(--accent)] transition duration-150 hover:border-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] active:scale-95"
              >
                <Settings className="h-[18px] w-[18px]" />
              </button>
              <h2 className="text-[17px] font-bold text-[var(--text)]">মাপের তথ্য</h2>
            </div>

            <div className="space-y-4">
              <div>
                <label htmlFor="total" className="mb-2 block text-[13px] font-semibold text-[var(--muted)]">
                  মোট লম্বা
                </label>
                <div className="relative">
                  <input
                    id="total"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="any"
                    value={total}
                    onChange={(e) => {
                      setTotal(e.target.value);
                      clearSetFeedback();
                    }}
                    placeholder="যেমন 100"
                    className="font-display-num block h-14 w-full rounded-2xl border border-[var(--line)] bg-[var(--input-bg)] pl-4 pr-14 text-[18px] font-semibold text-[var(--text)] outline-none transition duration-150 focus:border-[var(--accent)] focus:ring-4 focus:ring-[var(--accentGlow)] sm:h-[58px] sm:text-[19px]"
                  />
                  <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs font-medium text-[var(--muted)]">
                    সেমি
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:gap-4">
                <div className="min-w-0">
                  <label htmlFor="buttonSize" className="mb-2 block text-[13px] font-semibold text-[var(--muted)]">
                    রাচমার সাইজ
                  </label>
                  <div className="relative">
                    <input
                      id="buttonSize"
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="any"
                      value={buttonSize}
                      onChange={(e) => {
                        setButtonSize(e.target.value);
                        clearSetFeedback();
                      }}
                      className="font-display-num block h-14 w-full rounded-2xl border border-[var(--line)] bg-[var(--input-bg)] pl-3.5 pr-12 text-[17px] font-semibold text-[var(--text)] outline-none transition duration-150 focus:border-[var(--accent)] focus:ring-4 focus:ring-[var(--accentGlow)] sm:h-[58px] sm:pl-4 sm:pr-14 sm:text-[19px]"
                    />
                    <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-[var(--muted)] sm:right-4">
                      সেমি
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11px] text-[var(--muted2)]">প্রতিটি রাচমার মাপ</p>
                </div>

                <div className="min-w-0">
                  <label htmlFor="rachmaCount" className="mb-2 block text-[13px] font-semibold text-[var(--muted)]">
                    কয়টি রাচমা হবে?
                  </label>
                  <input
                    id="rachmaCount"
                    type="number"
                    inputMode="numeric"
                    min="1"
                    max="100"
                    step="1"
                    value={rachmaCount}
                    onChange={(e) => {
                      setRachmaCount(e.target.value);
                      clearSetFeedback();
                    }}
                    placeholder="সংখ্যা"
                    className="font-display-num block h-14 w-full rounded-2xl border border-[var(--line)] bg-[var(--input-bg)] px-3.5 text-[17px] font-semibold text-[var(--text)] outline-none transition duration-150 focus:border-[var(--accent)] focus:ring-4 focus:ring-[var(--accentGlow)] sm:h-[58px] sm:px-4 sm:text-[19px]"
                  />
                  <p className="mt-1.5 text-[11px] text-[var(--muted2)]">রাচমার সংখ্যা</p>
                </div>
              </div>

              {error ? (
                <div
                  role="alert"
                  aria-live="polite"
                  className="pt-1 text-xs font-medium leading-relaxed text-[var(--danger)]"
                >
                  {error}
                </div>
              ) : null}
            </div>
          </section>

          {/* Result Panel */}
          <section
            className="relative flex flex-col justify-between overflow-hidden rounded-[24px] border border-[var(--line)] p-5 shadow-[var(--shadow)] backdrop-blur-2xl sm:p-6 lg:col-span-6"
            style={{
              background:
                'linear-gradient(135deg, rgba(104, 79, 183, 0.19), var(--surface) 58%, rgba(41, 160, 129, 0.1))',
            }}
          >
            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />

            <div>
              <div className="mb-5 flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--accentGlow)] text-[var(--accent)]">
                  <Ruler className="h-[18px] w-[18px]" />
                </span>
                <h2 className="text-[17px] font-bold text-[var(--text)]">ঘুমাসের হিসাব</h2>
              </div>

              <div className="text-[13px] font-semibold text-[var(--muted)]">প্রতিটি ঘুমাসের মাপ</div>
              <div className="mt-1 mb-5 flex items-baseline gap-2.5">
                <strong className="font-display-num text-[clamp(38px,8vw,52px)] font-extrabold leading-none tracking-[-0.045em] text-[var(--green)]">
                  {result ? fmt(result.ghumas) : '—'}
                </strong>
                <span className="text-sm font-medium text-[var(--muted)]">সেমি</span>
              </div>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="min-w-0 rounded-2xl border border-[var(--line)] bg-[var(--surface2)] px-4 py-3.5">
                  <span className="block text-[11px] font-medium text-[var(--muted)]">
                    {result ? `${result.count}টি রাচমার মোট` : 'রাচমার মোট'}
                  </span>
                  <strong className="font-display-num mt-1 block break-words text-[17px] font-bold text-[var(--text)] sm:text-[20px]">
                    {result ? `${fmt(result.count * result.R)} সেমি` : '—'}
                  </strong>
                </div>

                <div className="min-w-0 rounded-2xl border border-[var(--line)] bg-[var(--surface2)] px-4 py-3.5">
                  <span className="block text-[11px] font-medium text-[var(--muted)]">
                    {result ? `${result.ghumasCount}টি ঘুমাসের মোট` : 'ঘুমাসের মোট'}
                  </span>
                  <strong className="font-display-num mt-1 block break-words text-[17px] font-bold text-[var(--text)] sm:text-[20px]">
                    {result ? `${fmt(result.ghumasCount * result.ghumas)} সেমি` : '—'}
                  </strong>
                </div>
              </div>

              {result ? (
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 px-0.5 text-xs text-[var(--muted2)]">
                  <span>হিসাবের মোট: {fmt(result.adjustedTotal)} সেমি</span>
                  <span aria-hidden="true">·</span>
                  <span>অতিরিক্ত: {fmt(result.totalExtraGhumas)} সেমি</span>
                </div>
              ) : null}
            </div>
          </section>

          {/* Visual Diagram & Actions Panel */}
          <section className="relative overflow-hidden rounded-[24px] border border-[var(--line)] bg-[var(--surface)] p-5 shadow-[var(--shadow)] backdrop-blur-2xl sm:p-6 lg:col-span-12">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />

            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--accentGlow)] text-[var(--accent)]">
                  <Shapes className="h-[18px] w-[18px]" />
                </span>
                <h2 className="text-[17px] font-bold text-[var(--text)]">মাপের চিত্র</h2>
              </div>

              <div className="font-display-num text-base font-bold text-[var(--text)] sm:text-lg">
                <span className="mr-1.5 text-xs font-medium text-[var(--muted)]">মোট মাপ:</span>
                {result ? `${fmt(result.diagramTotal)} সেমি` : '—'}
              </div>
            </div>

            {/* Proportional Strip Diagram */}
            <div className="overflow-x-auto pb-2">
              {result ? (
                <div
                  className="flex h-[96px] w-full min-w-[300px] items-stretch gap-1 sm:h-[112px] sm:gap-1.5 lg:h-[124px]"
                  role="img"
                  aria-label="ঘুমাস এবং রাচমার আনুপাতিক মাপের চিত্র"
                >
                  {result.segments.map((seg) => (
                    <div
                      key={seg.key}
                      title={`${seg.isGhumas ? 'ঘুমাস' : 'রাচমা'}: ${fmt(seg.value)} সেমি`}
                      style={{ flex: Math.max(seg.value, 0.001) }}
                      className={`flex min-w-0 flex-col items-center justify-center overflow-hidden rounded-xl px-1 py-1.5 text-center transition-all duration-200 sm:rounded-[14px] ${
                        seg.isGhumas ? 'ghumas-segment' : 'rachma-segment'
                      }`}
                    >
                      <span className="font-display-num whitespace-nowrap text-[clamp(11px,2.2vw,16px)] font-extrabold leading-tight">
                        {fmt(seg.value)}
                      </span>
                      <small className="mt-0.5 whitespace-nowrap text-[11px] font-medium opacity-90">
                        {seg.isGhumas ? 'ঘুমাস' : 'রাচমা'}
                      </small>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex h-[96px] w-full items-center justify-center rounded-2xl border border-dashed border-[var(--line)] text-sm text-[var(--muted)] sm:h-[112px]">
                  সঠিক মাপ দিলে এখানে আনুপাতিক চিত্র দেখা যাবে
                </div>
              )}
            </div>

            {/* Legend & Actions */}
            <div className="mt-4 flex flex-col gap-4 border-t border-[var(--line)] pt-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-5 text-xs font-medium text-[var(--muted)]">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-[3px] bg-[#249b78]" aria-hidden="true" />
                  <span>ঘুমাস</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-[3px] bg-[#bd9145]" aria-hidden="true" />
                  <span>রাচমা</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:flex sm:items-center">
                <button
                  type="button"
                  onClick={handleSet}
                  disabled={!result}
                  className="inline-flex h-[50px] min-w-[44px] cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-2xl bg-gradient-to-r from-[#9674ed] to-[#6947c7] px-5 text-sm font-bold text-white shadow-[0_9px_23px_rgba(117,83,211,0.28)] transition duration-150 hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {setStatus === 'saved' ? (
                    <>
                      <Check className="h-4 w-4 shrink-0" />
                      <span>সেট হয়েছে ✓</span>
                    </>
                  ) : (
                    <>
                      <BookmarkCheck className="h-4 w-4 shrink-0" />
                      <span>সেট</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex h-[50px] min-w-[44px] cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-2xl border border-[var(--line)] bg-[var(--surface2)] px-5 text-sm font-bold text-[var(--text)] transition duration-150 hover:border-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] active:scale-[0.97]"
                >
                  <RotateCcw className="h-4 w-4 shrink-0" />
                  <span>রিসেট করুন</span>
                </button>
              </div>
            </div>
          </section>
        </main>
      </div>

      {/* Settings Menu Modal */}
      {activeModal === 'settings' && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-3 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setActiveModal('none')}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="settings-modal-title"
            className="w-full max-w-sm rounded-[24px] border border-[var(--line)] bg-[var(--surface2)] p-5 shadow-[var(--shadow)] backdrop-blur-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <Settings className="h-5 w-5 text-[var(--accent)]" />
                <h2 id="settings-modal-title" className="text-base font-bold text-[var(--text)]">
                  সেটিংস
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal('none')}
                aria-label="বন্ধ করুন"
                className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--surface)] text-[var(--text)] transition hover:border-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => setActiveModal('history')}
                className="flex min-h-[52px] w-full cursor-pointer items-center justify-between rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-4 py-3 text-left text-sm font-semibold text-[var(--text)] transition hover:border-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] active:scale-[0.99]"
              >
                <span className="flex items-center gap-3">
                  <History className="h-4 w-4 text-[var(--accent)]" />
                  <span>হিস্টরি</span>
                </span>
                <span className="font-display-num text-xs font-medium text-[var(--muted)]">
                  {history.length} টি
                </span>
              </button>

              <a
                href={HELPLINE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[52px] w-full items-center justify-between rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-4 py-3 text-left text-sm font-semibold text-[var(--text)] transition hover:border-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] active:scale-[0.99]"
              >
                <span className="flex items-center gap-3">
                  <LifeBuoy className="h-4 w-4 text-[var(--green)]" />
                  <span>হেল্প লাইন</span>
                </span>
                <ExternalLink className="h-4 w-4 text-[var(--muted)]" />
              </a>

              <button
                type="button"
                onClick={() => setActiveModal('share')}
                className="flex min-h-[52px] w-full cursor-pointer items-center justify-between rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-4 py-3 text-left text-sm font-semibold text-[var(--text)] transition hover:border-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] active:scale-[0.99]"
              >
                <span className="flex items-center gap-3">
                  <QrCode className="h-4 w-4 text-[var(--gold)]" />
                  <span>Apps Share</span>
                </span>
                <span className="text-xs font-medium text-[var(--muted)]">QR কোড</span>
              </button>

              {!pwa.isInstalled && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveModal('none');
                    void pwa.triggerInstall();
                  }}
                  className="flex min-h-[52px] w-full cursor-pointer items-center justify-between rounded-2xl border border-[var(--accent)]/40 bg-[var(--accentGlow)] px-4 py-3 text-left text-sm font-bold text-[var(--text)] transition hover:border-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] active:scale-[0.99]"
                >
                  <span className="flex items-center gap-3">
                    <Download className="h-4 w-4 text-[var(--accent)]" />
                    <span>অ্যাপ ইনস্টল করুন</span>
                  </span>
                  <span className="font-display-num text-xs font-semibold text-[var(--accent)]">
                    Install
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* History Modal */}
      {activeModal === 'history' && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-3 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setActiveModal('none')}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="history-modal-title"
            className="flex max-h-[85vh] w-full max-w-lg flex-col rounded-[24px] border border-[var(--line)] bg-[var(--surface2)] p-5 shadow-[var(--shadow)] backdrop-blur-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <History className="h-5 w-5 text-[var(--accent)]" />
                <h2 id="history-modal-title" className="text-base font-bold text-[var(--text)]">
                  সংরক্ষিত হিস্টরি
                </h2>
              </div>

              <div className="flex items-center gap-2">
                {history.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearHistory}
                    className="min-h-[44px] cursor-pointer rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--danger)] transition hover:border-[var(--danger)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--danger)]"
                  >
                    সব মুছুন
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setActiveModal('none')}
                  aria-label="বন্ধ করুন"
                  className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--surface)] text-[var(--text)] transition hover:border-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 space-y-2.5 overflow-y-auto pr-0.5">
              {history.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[var(--line)] px-4 py-10 text-center text-sm text-[var(--muted)]">
                  এখনো কোনো মাপ সেট করা হয়নি। মাপ দিয়ে &ldquo;সেট&rdquo; বাটনে চাপলে এখানে জমা থাকবে।
                </div>
              ) : (
                history.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-3.5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-[11px] text-[var(--muted2)]">{formatTime(item.createdAt)}</div>
                      <div className="font-display-num mt-1 text-base font-bold text-[var(--green)]">
                        ঘুমাস: {fmt(item.ghumas)} সেমি
                      </div>
                      <div className="font-display-num mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-[var(--muted)]">
                        <span>মোট: {item.total} সেমি</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          রাচমা: {item.buttonSize} × {item.rachmaCount}
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleLoadHistoryEntry(item)}
                        className="min-h-[44px] cursor-pointer rounded-xl bg-[var(--accentGlow)] px-3.5 text-xs font-bold text-[var(--accent)] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                      >
                        ব্যবহার করুন
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteHistoryEntry(item.id)}
                        aria-label="মুছে ফেলুন"
                        className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-[var(--line)] text-[var(--muted)] transition hover:border-[var(--danger)] hover:text-[var(--danger)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--danger)]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Apps Share QR Code Modal */}
      {activeModal === 'share' && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-3 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setActiveModal('none')}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="share-modal-title"
            className="w-full max-w-sm rounded-[24px] border border-[var(--line)] bg-[var(--surface2)] p-5 shadow-[var(--shadow)] backdrop-blur-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <QrCode className="h-5 w-5 text-[var(--gold)]" />
                <h2 id="share-modal-title" className="text-base font-bold text-[var(--text)]">
                  Apps Share
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal('none')}
                aria-label="বন্ধ করুন"
                className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--surface)] text-[var(--text)] transition hover:border-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-col items-center text-center">
              <div className="rounded-2xl bg-white p-4 shadow-sm">
                <QRCodeSVG
                  value={SHARE_APP_URL}
                  size={210}
                  level="M"
                  bgColor="#ffffff"
                  fgColor="#151225"
                />
              </div>

              <p className="mt-4 text-xs font-medium text-[var(--muted)]">
                স্ক্যান করে অ্যাপসটি শেয়ার বা ওপেন করুন
              </p>
              <p className="mt-1 break-all font-display-num text-xs text-[var(--muted2)]">
                {SHARE_APP_URL}
              </p>

              <div className="mt-4 grid w-full grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleCopyShareLink}
                  className="inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 text-xs font-bold text-[var(--text)] transition hover:border-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                >
                  {shareLinkCopied ? <Check className="h-4 w-4 text-[var(--green)]" /> : <Copy className="h-4 w-4" />}
                  <span>{shareLinkCopied ? 'কপি হয়েছে' : 'লিংক কপি'}</span>
                </button>

                <a
                  href={SHARE_APP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#9674ed] to-[#6947c7] px-3 text-xs font-bold text-white transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                >
                  <ExternalLink className="h-4 w-4" />
                  <span>ওপেন করুন</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      <PWAManager
        isInstalled={pwa.isInstalled}
        isIOS={pwa.isIOS}
        showAutoNotification={pwa.showAutoNotification}
        showIOSGuide={pwa.showIOSGuide}
        setShowIOSGuide={pwa.setShowIOSGuide}
        showFallbackGuide={pwa.showFallbackGuide}
        setShowFallbackGuide={pwa.setShowFallbackGuide}
        onInstallNow={pwa.triggerInstall}
        onDismissAuto={pwa.dismissAutoPrompt}
      />
    </div>
  );
}
