import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import type { Lang } from '../types';
import { BrandLogo } from './BrandLogo';

interface SplashScreenProps {
  lang: Lang;
  onComplete: () => void;
}

const PROGRESS_DURATION_MS = 1450;
const AUTO_FADE_DELAY_MS = 1800;
const EXIT_TRANSITION_MS = 480;

const SPLASH_COPY = {
  uz: {
    dialogLabel: 'Xavfsiz Ustoz yuklaniş ekrani',
    brandTag: 'NGMK • SANOAT XAVFSIZLIGI EKOTIZIMI',
    statusText: 'AI Uskuna Atlasi yuklanmoqda... • 3D Fizika dvigateli tayyorlanmoqda...',
    readyText: 'Tizim tayyor • Barcha modullar faol',
    enterButton: 'Tizimga Kiriş',
    enterAria: 'Yuklaniş ekranini ötkazib yuboriş va tizimga kiriş',
    team: '404 Sleep Not Found / Kraken · ISO 12100',
  },
  ru: {
    dialogLabel: 'Экран загрузки Xavfsiz Ustoz',
    brandTag: 'НГМК • ЭКОСИСТЕМА ПРОМБЕЗОПАСНОСТИ',
    statusText: 'Загрузка AI-атласа оборудования... • Подготовка 3D-физики...',
    readyText: 'Система готова • Все модули активны',
    enterButton: 'Войти в систему',
    enterAria: 'Пропустить заставку и войти в систему',
    team: '404 Sleep Not Found / Kraken · ISO 12100',
  },
} as const;

export function SplashScreen({ lang, onComplete }: SplashScreenProps) {
  const [progress, setProgress] = useState(0);
  const [exiting, setExiting] = useState(false);
  const dismissedRef = useRef(false);
  const exitTimerRef = useRef<number | null>(null);

  const dismiss = useCallback(() => {
    if (dismissedRef.current) return;
    dismissedRef.current = true;
    setProgress(100);
    setExiting(true);
    exitTimerRef.current = window.setTimeout(() => {
      onComplete();
    }, EXIT_TRANSITION_MS);
  }, [onComplete]);

  useEffect(() => {
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const ratio = Math.min(1, elapsed / PROGRESS_DURATION_MS);
      // Smooth cubic ease-out curve from 0% to 100%
      const eased = 1 - Math.pow(1 - ratio, 3);
      setProgress(Math.round(eased * 100));

      if (ratio < 1 && !dismissedRef.current) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    const autoFadeId = window.setTimeout(() => {
      dismiss();
    }, AUTO_FADE_DELAY_MS);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(autoFadeId);
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }
    };
  }, [dismiss]);

  const c = SPLASH_COPY[lang];
  const isReady = progress >= 100;
  const ringRadius = 74;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - progress / 100);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={c.dialogLabel}
      className={`dark fixed inset-0 z-[9999] flex flex-col items-center justify-center overflow-hidden bg-[#0B1120] text-slate-100 px-6 transition-all duration-500 ease-out ${
        exiting ? 'opacity-0 scale-105 pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      {/* Subtle Blueprint Technical Grid */}
      <div
        aria-hidden="true"
        className="hero-blueprint-grid pointer-events-none absolute inset-0 opacity-90"
        style={{
          maskImage:
            'radial-gradient(ellipse 75% 75% at 50% 50%, #000 35%, transparent 100%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 75% 75% at 50% 50%, #000 35%, transparent 100%)',
        }}
      />

      {/* Ambient Radial Safety Amber Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-[420px] w-[420px] rounded-full bg-amber-500/14 blur-[96px]"
      />

      {/* Precision Frame Corner Brackets */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-5 left-5 sm:top-8 sm:left-8 h-5 w-5 border-t-2 border-l-2 border-amber-500/50"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-5 right-5 sm:top-8 sm:right-8 h-5 w-5 border-t-2 border-r-2 border-amber-500/50"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-5 left-5 sm:bottom-8 sm:left-8 h-5 w-5 border-b-2 border-l-2 border-amber-500/50"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-5 right-5 sm:bottom-8 sm:right-8 h-5 w-5 border-b-2 border-r-2 border-amber-500/50"
      />

      {/* Centerpiece Stack */}
      <div className="relative z-10 flex flex-col items-center text-center max-w-md w-full">
        {/* Rotating Radar / Gear Progress Ring + Custom Inline SVG Logo */}
        <div className="relative h-44 w-44 sm:h-48 sm:w-48 flex items-center justify-center mb-7">
          {/* Outer dashed gear-tick orbit (slow spin) */}
          <svg
            viewBox="0 0 200 200"
            className="absolute inset-0 h-full w-full animate-gear-slow"
            fill="none"
            aria-hidden="true"
          >
            <circle
              cx="100"
              cy="100"
              r="92"
              stroke="#F59E0B"
              strokeOpacity="0.28"
              strokeWidth="1.5"
              strokeDasharray="3 9"
            />
            <circle
              cx="100"
              cy="100"
              r="84"
              stroke="#F59E0B"
              strokeOpacity="0.22"
              strokeWidth="4"
              strokeDasharray="10 18"
            />
          </svg>

          {/* Counter-rotating radar sweep arc */}
          <svg
            viewBox="0 0 200 200"
            className="absolute inset-0 h-full w-full splash-radar-spin"
            fill="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="splashRadarGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#F59E0B" stopOpacity="0" />
                <stop offset="70%" stopColor="#F59E0B" stopOpacity="0.65" />
                <stop offset="100%" stopColor="#FDE68A" stopOpacity="1" />
              </linearGradient>
            </defs>
            <circle
              cx="100"
              cy="100"
              r="65"
              stroke="url(#splashRadarGrad)"
              strokeWidth="2.25"
              strokeLinecap="round"
              strokeDasharray="95 320"
            />
          </svg>

          {/* Active 0% -> 100% Amber Progress Ring */}
          <svg
            viewBox="0 0 180 180"
            className="absolute inset-2 h-[calc(100%-16px)] w-[calc(100%-16px)] -rotate-90 drop-shadow-[0_0_16px_rgba(245,158,11,0.55)]"
            fill="none"
            aria-hidden="true"
          >
            <circle
              cx="90"
              cy="90"
              r={ringRadius}
              stroke="#1E293B"
              strokeWidth="3.5"
            />
            <circle
              cx="90"
              cy="90"
              r={ringRadius}
              stroke="#F59E0B"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray={ringCircumference}
              strokeDashoffset={ringOffset}
            />
          </svg>

          {/* Inner Glass Core with Custom BrandLogo */}
          <div className="relative flex h-28 w-28 sm:h-30 sm:w-30 items-center justify-center rounded-full bg-[#111827]/90 border border-amber-500/30 shadow-[0_0_38px_-6px_rgba(245,158,11,0.45)]">
            <BrandLogo size={72} />
          </div>
        </div>

        {/* Brand Wordmark */}
        <p className="font-mono text-[10px] sm:text-[11px] font-semibold tracking-[0.22em] text-amber-400/90 mb-1.5">
          {c.brandTag}
        </p>
        <p className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight uppercase text-slate-50 mb-6">
          XAVFSIZ <span className="text-amber-400">USTOZ</span>
        </p>

        {/* Smooth Progress Bar (0% -> 100%) */}
        <div className="w-full space-y-2.5 mb-6">
          <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
            <span className="text-slate-400">SYSTEM BOOT</span>
            <span className={isReady ? 'text-emerald-400 font-bold' : 'text-amber-400 font-semibold'}>
              {progress}%
            </span>
          </div>
          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
            aria-label={c.statusText}
            className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800/90 ring-1 ring-slate-700/70"
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-600 via-amber-400 to-yellow-200 shadow-[0_0_14px_rgba(245,158,11,0.8)] transition-[width] duration-75 ease-linear"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="font-mono text-[11px] leading-relaxed text-slate-300/90 min-h-[2rem] flex items-center justify-center">
            {isReady ? c.readyText : c.statusText}
          </p>
        </div>

        {/* Skip / Enter Button — lights up brightly at 100% */}
        <button
          type="button"
          onClick={dismiss}
          aria-label={c.enterAria}
          className={`group inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold tracking-tight transition-all duration-300 cursor-pointer ${
            isReady
              ? 'bg-gradient-to-b from-amber-400 to-amber-500 text-slate-950 font-bold border border-amber-300 shadow-[0_0_28px_-2px_rgba(245,158,11,0.85)] hover:from-amber-300 hover:to-amber-400'
              : 'bg-slate-900/70 text-slate-300 border border-slate-700/80 hover:border-amber-500/60 hover:text-amber-300'
          }`}
        >
          <span>{c.enterButton}</span>
          <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
        </button>
      </div>

      {/* Quiet Footer Tag */}
      <p className="absolute bottom-5 sm:bottom-7 font-mono text-[10px] tracking-wider text-slate-500">
        {c.team}
      </p>
    </div>
  );
}
