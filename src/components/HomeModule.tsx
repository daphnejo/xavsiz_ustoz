import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  ArrowRight,
  Box,
  CheckCircle2,
  Database,
  ExternalLink,
  FileSpreadsheet,
  Film,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import type { Lang, ModuleId } from '../types';
import { BrandLogo } from './BrandLogo';

const DRIVE_EMBED_URL =
  'https://drive.google.com/file/d/1MUV1pjwGexjXo-eHolBAWAxoWS7Q_0yQ/preview?autoplay=1&mute=1';
const DRIVE_VIEW_URL =
  'https://drive.google.com/file/d/1MUV1pjwGexjXo-eHolBAWAxoWS7Q_0yQ/view';

interface HomeModuleProps {
  lang: Lang;
  equipmentCount: number;
  normalizedCount: number;
  approvedNormCount: number;
  confirmedMatchesCount: number;
  pendingMatchesCount: number;
  workersCount: number;
  avgSafetyScore: number;
  onNavigate: (target: ModuleId) => void;
}

const HOME_COPY = {
  uz: {
    kicker: 'NGMK · OKED B07 · 404 Sleep Not Found / Kraken',
    headline: 'Xavfsiz Ustoz — Sanoat Xavfsizligi va Uskunalar Intellektual Atlasi',
    subheadline:
      'Çalkaş Excel inventarlarini 1 soniyada kanonik uskunalar bazasiga aylantiradi, muhandis tasdiği orqali nazorat qiladi va işçilarni real vaqtli 3D LOTO simulyatorida xavfsiz tayyorlaydi.',
    ctaPrimary: '3D Simulyatorni Boşlaş',
    ctaSecondary: 'Çalkaş Excelni Tekşiriş',
    videoBadgeLive: 'AI DEMO VIDEO',
    videoBadgeOffline: 'OFLAYN MP4',
    videoMeta: '16:9 · NGMK GMZ-2 MVP',
    openFullscreen: 'Töliq ekranda köriş',
    uploadMp4: 'Lokal MP4 yuklaş (Oflayn zaxira)',
    restoreDrive: 'Google Drive videoga qaytiş',
    impactKicker: 'MUAMMO VA YEÇIM',
    impactTitle: 'Sanoat xavfsizligidagi 3 ta asosiy tösiq va real natija',
    problemTag: 'MUAMMO',
    solutionTag: 'YEÇIM',
    comparisons: [
      {
        index: '01',
        metric: '70%',
        metricAfter: '1 soniya',
        problem: 'Zavodlardagi uskunalarning 70% bazasida dublikat nomlar bor',
        solution:
          'AI Normalizatsiya — 18 ta çalkaş yozuvni 1 soniyada kanonik turga birlaştiradi.',
      },
      {
        index: '02',
        metric: 'TB test',
        metricAfter: '3D LOTO',
        problem: 'Formal TB testlari real xavfdan himoya qilmaydi',
        solution:
          'Interaktiv 3D LOTO Simulyator — işçi xavfni 3D stanokda xavfsiz sinab köradi.',
      },
      {
        index: '03',
        metric: 'AI xavfi',
        metricAfter: '100% nazorat',
        problem: 'AI xato qilsa, inson hayotiga xavf bor',
        solution:
          'Qat’iy inson nazorati — muhandis tasdiqlamagunça öqitişga ötmaydi.',
      },
    ],
    flowKicker: 'ARXITEKTURA OQIMI',
    flowTitle: 'Platforma Qanday Işlaydi?',
    flowSubtitle:
      'Har bir bosqiç jonli tizim bilan boğlangan. Istalgan kartani bosib töğridan-töğri işçi modulga öting.',
    openModule: 'Modulni oçiş',
    steps: [
      {
        num: '01',
        target: 'catalog' as ModuleId,
        title: 'Excel / Pasport Yuklaş',
        desc: 'Texnik pasport va qöllanmalardan xavflar, ŞHV hamda LOTO kodlarini ajratib oliş.',
      },
      {
        num: '02',
        target: 'normalization' as ModuleId,
        title: 'AI Normalizatsiya',
        desc: 'Kirill, qisqartma va dublikat nomlarni kanonik uskuna turlariga birlaştiriş.',
      },
      {
        num: '03',
        target: 'enterprise' as ModuleId,
        title: 'Muhandis Tasdiği',
        desc: 'Inson nazorati ostida sex uskunalarini tasdiqlaş va audit jurnaliga yoziş.',
      },
      {
        num: '04',
        target: 'simulator' as ModuleId,
        title: '3D Xavfsiz Ustoz Treningi',
        desc: 'Tasdiqlangan 3D stanoklarda LOTO qulflaş amaliyoti va AI Ustoz baholaşi.',
      },
    ],
    units: {
      equipment: 'ta uskuna',
      rows: 'ta qator',
      approved: 'tasdiq',
      confirmed: 'tasdiqlangan',
      pending: 'kutilmoqda',
      workers: 'işçi',
      rating: 'ört. reyting',
    },
  },
  ru: {
    kicker: 'НГМК · ОКЭД B07 · 404 Sleep Not Found / Kraken',
    headline: 'Xavfsiz Ustoz — Интеллектуальный Атлас Оборудования и Безопасности',
    subheadline:
      'Преобразует разрозненные Excel-списки в канонический каталог за 1 секунду, обеспечивает строгую проверку инженером и обучает персонал в интерактивном 3D LOTO-симуляторе.',
    ctaPrimary: 'Запустить 3D-симулятор',
    ctaSecondary: 'Проверить Excel-инвентарь',
    videoBadgeLive: 'AI DEMO VIDEO',
    videoBadgeOffline: 'ОФЛАЙН MP4',
    videoMeta: '16:9 · НГМК ГМЗ-2 MVP',
    openFullscreen: 'Открыть на весь экран',
    uploadMp4: 'Загрузить MP4 (Офлайн-резерв)',
    restoreDrive: 'Вернуть Google Drive видео',
    impactKicker: 'ПРОБЛЕМА И РЕШЕНИЕ',
    impactTitle: '3 ключевых вызова промышленной безопасности и наш результат',
    problemTag: 'ПРОБЛЕМА',
    solutionTag: 'РЕШЕНИЕ',
    comparisons: [
      {
        index: '01',
        metric: '70%',
        metricAfter: '1 секунда',
        problem: 'До 70% заводских баз оборудования содержат дубликаты и опечатки',
        solution:
          'AI-нормализация — объединяет 18 грязных записей в канонические типы за 1 секунду.',
      },
      {
        index: '02',
        metric: 'Тесты ТБ',
        metricAfter: '3D LOTO',
        problem: 'Формальные бумажные тесты не защищают от реальных аварий',
        solution:
          'Интерактивный 3D LOTO-симулятор — работник безопасно отрабатывает риски на 3D-станке.',
      },
      {
        index: '03',
        metric: 'Риск AI',
        metricAfter: '100% контроль',
        problem: 'Ошибка искусственного интеллекта несёт угрозу жизни человека',
        solution:
          'Строгий контроль человека — без подтверждения инженера оборудование не идёт в обучение.',
      },
    ],
    flowKicker: 'АРХИТЕКТУРА ПЛАТФОРМЫ',
    flowTitle: 'Как работает платформа?',
    flowSubtitle:
      'Все этапы синхронизированы в реальном времени. Нажмите на любой шаг, чтобы открыть модуль.',
    openModule: 'Открыть модуль',
    steps: [
      {
        num: '01',
        target: 'catalog' as ModuleId,
        title: 'Загрузка паспортов / Excel',
        desc: 'Извлечение рисков, СИЗ и кодов LOTO из технических паспортов и инструкций.',
      },
      {
        num: '02',
        target: 'normalization' as ModuleId,
        title: 'AI-нормализация',
        desc: 'Сопоставление сокращений, опечаток и дубликатов с каноническими типами.',
      },
      {
        num: '03',
        target: 'enterprise' as ModuleId,
        title: 'Подтверждение инженера',
        desc: 'Контроль экспертом ТБ привязки агрегатов к цехам и запись в журнал аудита.',
      },
      {
        num: '04',
        target: 'simulator' as ModuleId,
        title: '3D-тренинг Xavfsiz Ustoz',
        desc: 'Практика блокировки LOTO на 3D-моделях и оценка действий AI-наставником.',
      },
    ],
    units: {
      equipment: 'ед. техники',
      rows: 'строк',
      approved: 'подтв.',
      confirmed: 'подтверждено',
      pending: 'ожидает',
      workers: 'работников',
      rating: 'ср. рейтинг',
    },
  },
} as const;

export function HomeModule({
  lang,
  equipmentCount,
  normalizedCount,
  approvedNormCount,
  confirmedMatchesCount,
  pendingMatchesCount,
  workersCount,
  avgSafetyScore,
  onNavigate,
}: HomeModuleProps) {
  const c = HOME_COPY[lang];
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [localVideoUrl, setLocalVideoUrl] = useState<string | null>(null);
  const [localVideoName, setLocalVideoName] = useState<string | null>(null);

  // Cleanly revoke blob URL when replaced or unmounted
  useEffect(() => {
    return () => {
      if (localVideoUrl) {
        URL.revokeObjectURL(localVideoUrl);
      }
    };
  }, [localVideoUrl]);

  const handleMp4Change = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (localVideoUrl) {
      URL.revokeObjectURL(localVideoUrl);
    }
    const url = URL.createObjectURL(file);
    setLocalVideoUrl(url);
    setLocalVideoName(file.name);
    e.target.value = '';
  };

  const handleRestoreDrive = () => {
    if (localVideoUrl) {
      URL.revokeObjectURL(localVideoUrl);
    }
    setLocalVideoUrl(null);
    setLocalVideoName(null);
  };

  const stepIcons = [Database, Sparkles, ShieldCheck, Box];
  const stepLiveStats: string[] = [
    `${equipmentCount} ${c.units.equipment}`,
    `${normalizedCount} ${c.units.rows} · ${approvedNormCount} ${c.units.approved}`,
    `${confirmedMatchesCount} ${c.units.confirmed} · ${pendingMatchesCount} ${c.units.pending}`,
    `${workersCount} ${c.units.workers} · ${avgSafetyScore}% ${c.units.rating}`,
  ];

  return (
    <div className="space-y-14 sm:space-y-16">
      {/* 1. SPLIT 2-COLUMN HERO WITH AUTO-PLAY GOOGLE DRIVE VIDEO SHOWCASE */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center pt-1 sm:pt-3">
        {/* Left: Mission Copy & Primary CTAs */}
        <div className="lg:col-span-5 space-y-6">
          <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xs dark:shadow-none">
            <BrandLogo size={26} />
            <div className="leading-tight">
              <span className="block font-display text-[11px] font-extrabold tracking-wider uppercase text-slate-900 dark:text-slate-50">
                XAVFSIZ USTOZ
              </span>
              <span className="block text-[10px] font-mono text-amber-600 dark:text-amber-400">
                {c.kicker}
              </span>
            </div>
          </div>

          <h1
            className="font-display font-bold tracking-tight text-slate-900 dark:text-slate-50 leading-[1.12]"
            style={{ fontSize: 'clamp(1.9rem, 3.1vw, 2.9rem)' }}
          >
            {c.headline}
          </h1>

          <p className="text-sm sm:text-[15px] text-slate-600 dark:text-slate-300 leading-relaxed">
            {c.subheadline}
          </p>

          <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row gap-3 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('simulator')}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shadow-xs"
            >
              <Box className="w-4 h-4 shrink-0" />
              <span>{c.ctaPrimary}</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('normalization')}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-white dark:bg-[#111827] hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              <FileSpreadsheet className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>{c.ctaSecondary}</span>
            </button>
          </div>

          {/* Quiet Live Trust Strip */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 grid grid-cols-3 gap-4 font-mono tabular-nums">
            <div>
              <p className="text-lg font-bold text-slate-900 dark:text-slate-50">
                {equipmentCount}
              </p>
              <p className="text-[11px] font-sans text-slate-500 dark:text-slate-400">
                3D / Atlas
              </p>
            </div>
            <div>
              <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
                {confirmedMatchesCount}
              </p>
              <p className="text-[11px] font-sans text-slate-500 dark:text-slate-400">
                {c.units.confirmed}
              </p>
            </div>
            <div>
              <p className="text-lg font-bold text-amber-600 dark:text-amber-400">
                {avgSafetyScore}%
              </p>
              <p className="text-[11px] font-sans text-slate-500 dark:text-slate-400">
                {c.units.rating}
              </p>
            </div>
          </div>
        </div>

        {/* Right: Industrial 16:9 Video Frame + Offline Pitch Fallback Bar */}
        <div className="lg:col-span-7 space-y-3">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden shadow-sm dark:shadow-none">
            {/* Compact Top Video Frame Header */}
            <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50 dark:bg-[#0D1526]">
              <div className="flex items-center gap-2 min-w-0">
                <Film className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                <span className="text-[11px] font-mono font-semibold tracking-wider text-amber-700 dark:text-amber-400">
                  {localVideoUrl ? c.videoBadgeOffline : c.videoBadgeLive}
                </span>
                {localVideoName && (
                  <span className="text-[11px] font-mono text-slate-500 truncate max-w-[180px] sm:max-w-[240px]">
                    · {localVideoName}
                  </span>
                )}
              </div>
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 shrink-0">
                {c.videoMeta}
              </span>
            </div>

            {/* Responsive 16:9 Video Player */}
            <div className="relative aspect-video w-full bg-slate-950 p-1.5 sm:p-2">
              {localVideoUrl ? (
                <video
                  key={localVideoUrl}
                  src={localVideoUrl}
                  autoPlay
                  controls
                  playsInline
                  className="w-full h-full rounded-lg bg-black object-contain"
                />
              ) : (
                <iframe
                  src={DRIVE_EMBED_URL}
                  title="Xavfsiz Ustoz AI Demo Video"
                  allow="autoplay; fullscreen"
                  allowFullScreen
                  className="w-full h-full rounded-lg border-0 bg-slate-950"
                />
              )}
            </div>
          </div>

          {/* Fallback & Offline Bar directly below video player */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 px-1">
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={DRIVE_VIEW_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-white dark:bg-[#111827] hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap"
              >
                <ExternalLink className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <span>{c.openFullscreen}</span>
              </a>

              <input
                ref={fileInputRef}
                type="file"
                accept="video/mp4"
                onChange={handleMp4Change}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-white dark:bg-[#111827] hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>{c.uploadMp4}</span>
              </button>
            </div>

            {localVideoUrl && (
              <button
                type="button"
                onClick={handleRestoreDrive}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-amber-600 dark:hover:text-amber-400 transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{c.restoreDrive}</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 2. PROBLEM VS. SOLUTION IMPACT METRICS (3-COLUMN STRIP) */}
      <section className="space-y-6 border-t border-slate-200 dark:border-slate-800 pt-10 sm:pt-12">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs font-mono font-medium text-amber-600 dark:text-amber-400 tracking-wide">
            {c.impactKicker}
          </p>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            {c.impactTitle}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {c.comparisons.map((item) => (
            <article
              key={item.index}
              className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4 shadow-xs dark:shadow-none"
            >
              {/* Metric transition header */}
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800 font-mono tabular-nums">
                <span className="text-xs text-slate-400 dark:text-slate-500">
                  {item.index}
                </span>
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <span className="text-rose-600 dark:text-rose-400">
                    {item.metric}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400 dark:text-slate-600" />
                  <span className="text-emerald-600 dark:text-emerald-400">
                    {item.metricAfter}
                  </span>
                </div>
              </div>

              {/* Problem */}
              <div className="space-y-1.5">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold text-rose-600 dark:text-rose-400 tracking-wide">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  {c.problemTag}
                </p>
                <p className="text-sm font-medium text-slate-800 dark:text-slate-200 leading-snug">
                  {item.problem}
                </p>
              </div>

              {/* Solution */}
              <div className="pt-3 border-t border-dashed border-slate-200 dark:border-slate-800 space-y-1.5">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold text-emerald-600 dark:text-emerald-400 tracking-wide">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {c.solutionTag}
                </p>
                <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed">
                  {item.solution}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 3. INTERACTIVE 4-STEP ARCHITECTURE FLOW ("Platforma Qanday Işlaydi?") */}
      <section className="space-y-6 border-t border-slate-200 dark:border-slate-800 pt-10 sm:pt-12">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs font-mono font-medium text-amber-600 dark:text-amber-400 tracking-wide">
            {c.flowKicker}
          </p>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            {c.flowTitle}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {c.flowSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {c.steps.map((step, idx) => {
            const Icon = stepIcons[idx];
            return (
              <div key={step.num} className="relative flex items-stretch">
                <button
                  type="button"
                  onClick={() => onNavigate(step.target)}
                  className="group w-full text-left bg-white dark:bg-[#111827] hover:bg-amber-50/40 dark:hover:bg-[#161F31] border border-slate-200 dark:border-slate-800 hover:border-amber-400 dark:hover:border-amber-500/60 rounded-xl p-5 flex flex-col justify-between gap-4 transition-colors cursor-pointer shadow-xs dark:shadow-none"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-amber-600 dark:text-amber-400">
                        {step.num}
                      </span>
                      <div className="p-2 rounded-lg bg-slate-100 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-amber-400 group-hover:border-amber-400/50 transition-colors">
                        <Icon className="w-4 h-4" />
                      </div>
                    </div>

                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50 leading-snug">
                      {step.title}
                    </h3>

                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {step.desc}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                    <p className="text-[11px] font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                      {stepLiveStats[idx]}
                    </p>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-600 dark:text-amber-400">
                      <span>{c.openModule}</span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
