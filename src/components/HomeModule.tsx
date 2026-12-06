import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  ArrowRight,
  Box,
  CheckCircle2,
  ChevronRight,
  Cpu,
  Database,
  ExternalLink,
  FileSpreadsheet,
  Lock,
  RotateCcw,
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

type GovernanceStage = 0 | 1 | 2;

const HOME_COPY = {
  uz: {
    pillBadge: 'NGMK SANOAT XAVFSIZLIGI EKOTIZIMI • AI v2.6',
    headlineLead: 'Xavfsiz Ustoz: Har Bir Stanok Uçun ',
    headlineAccent: 'Aqlli Himoya',
    subheadline:
      'Sun’iy intellekt çalkaş zavod Excel inventarlarini 1 soniyada kanonik uskunalar bazasiga aylantiradi va har bir işçi uçun şaxsiylaştirilgan 3D LOTO xavfsizlik simulyatsiyalarini yaratadi.',
    ctaPrimary: '3D Simulyatorni Işga Tuşiriş',
    ctaSecondary: 'Çalkaş Excelni Tekşiriş',
    trustItems: [
      'ISO 12100 Standarti',
      'Human-in-the-Loop Nazorati',
      '3D WebGL Fizika',
    ],
    videoLiveLabel: 'LIVE SYSTEM DEMO',
    videoOfflineLabel: 'OFLAYN MP4 REJIM',
    videoChannel: 'CH-01 · 1080P · GMZ-2',
    openFullscreen: 'Töliq ekran',
    uploadMp4: 'Lokal MP4 yuklaş (Oflayn zaxira)',
    restoreDrive: 'Drive videoga qaytiş',
    bentoKicker: 'PLATFORMA MODULLARI',
    bentoTitle: 'Birlaşgan sanoat xavfsizligi arxitekturasi',
    card1: {
      kicker: 'MODUL 02 · FUZZY + SEMANTIK AI',
      title: 'AI Inventar Normalizatsiya',
      desc: 'Kirill, qisqartma va xato yozilgan Excel nomlarini bir soniyada yagona kanonik uskuna turiga birlaştiradi.',
      accuracyBadge: '99.4% aniqlik',
      rawLabel: 'ÇALKAŞ EXCEL',
      canonicalLabel: 'KANONIK TUR',
      canonicalSub: 'Jağli maydalagiç · SMD-110',
      action: 'Normalizatsiyani oçiş',
    },
    card2: {
      kicker: 'MODUL 03 · XAVFSIZLIK QALQONI',
      title: 'Human-in-the-Loop Qalqoni',
      desc: 'AI taklifini bosib tekşiring — muhandis tasdiqlamagunça uskuna öqitişga ötmaydi.',
      stages: [
        {
          short: 'Draft',
          label: 'Qoralama (AI taklifi)',
          status: 'Simulyator uçun yopiq · Tasdiq kutilmoqda',
        },
        {
          short: 'Muhandis Tasdiği',
          label: 'TB muhandisi tekşiruvi',
          status: 'Audit jurnaliga muhrlandi · B. Xolmatov',
        },
        {
          short: 'Ta’limga Ruxsat',
          label: '3D treningga ruxsat berildi',
          status: 'Jonli 3D LOTO missiyasida faol',
        },
      ],
      action: 'Korxona Moslaş',
    },
    card3: {
      kicker: 'MODUL 04 · THREE.JS WEBGL',
      title: '3D LOTO Trening Simulyatori',
      desc: 'Rubilnikni öçiriş, qizil LOTO qulfini osiş va tiqilgan rudani tozalaşni jonli 3D stanokda maşq qiling.',
      metricValue: '0%',
      metricLabel: 'Real Xavf',
      action: '3D sahnaga kiriş',
    },
    card4: {
      kicker: 'END-TO-END TELEMETRIYA',
      title: '4 Bosqiçli Işlaş Zanjiri',
      desc: 'Istalgan bosqiçni bosib töğridan-töğri jonli modulga öting.',
      steps: [
        { num: '1', label: 'Excel/PDF Yuklaş', target: 'catalog' as ModuleId },
        { num: '2', label: 'AI Kanonizatsiya', target: 'normalization' as ModuleId },
        { num: '3', label: 'Muhandis Tasdiği', target: 'enterprise' as ModuleId },
        { num: '4', label: '3D Simulyatsiya', target: 'simulator' as ModuleId },
      ],
    },
    units: {
      rows: 'qator',
      approved: 'tasdiq',
      confirmed: 'tasdiqlangan',
      pending: 'kutilmoqda',
      equipment: 'uskuna',
      workers: 'işçi',
      readiness: 'reyting',
    },
    telemetry: [
      { value: '70%', label: 'Dublikatlarni Tozalaş', sub: 'Excel bazasida' },
      { value: '3x', label: 'Tezroq TB Öqitiş', sub: '3D amaliyot bilan' },
      { value: '100%', label: 'Muhandis Nazorati', sub: 'Human-in-the-Loop' },
      { value: '24/7', label: 'Real Vaqt Audit', sub: 'Har bir qaror qayd etiladi' },
    ],
  },
  ru: {
    pillBadge: 'ЭКОСИСТЕМА ПРОМБЕЗОПАСНОСТИ НГМК • AI v2.6',
    headlineLead: 'Xavfsiz Ustoz: Умная Защита для ',
    headlineAccent: 'Каждого Станка',
    subheadline:
      'Искусственный интеллект за 1 секунду превращает разрозненные заводские Excel-списки в канонический каталог и строит персональные 3D LOTO-симуляции для каждого работника.',
    ctaPrimary: 'Запустить 3D-симулятор',
    ctaSecondary: 'Проверить Excel-инвентарь',
    trustItems: [
      'Стандарт ISO 12100',
      'Контроль Human-in-the-Loop',
      '3D WebGL Физика',
    ],
    videoLiveLabel: 'LIVE SYSTEM DEMO',
    videoOfflineLabel: 'ОФЛАЙН MP4 РЕЖИМ',
    videoChannel: 'CH-01 · 1080P · ГМЗ-2',
    openFullscreen: 'На весь экран',
    uploadMp4: 'Загрузить MP4 (Офлайн-резерв)',
    restoreDrive: 'Вернуть Drive видео',
    bentoKicker: 'МОДУЛИ ПЛАТФОРМЫ',
    bentoTitle: 'Единая архитектура промышленной безопасности',
    card1: {
      kicker: 'МОДУЛЬ 02 · FUZZY + СЕМАНТИЧЕСКИЙ AI',
      title: 'AI-нормализация инвентаря',
      desc: 'Объединяет сокращения, опечатки и дубликаты из Excel в единые канонические типы оборудования за секунду.',
      accuracyBadge: '99.4% точность',
      rawLabel: 'СЫРОЙ EXCEL',
      canonicalLabel: 'КАНОНИЧЕСКИЙ ТИП',
      canonicalSub: 'Щековая дробилка · СМД-110',
      action: 'Открыть нормализацию',
    },
    card2: {
      kicker: 'МОДУЛЬ 03 · ЩИТ БЕЗОПАСНОСТИ',
      title: 'Щит Human-in-the-Loop',
      desc: 'Нажмите на этап — без утверждения инженера ТБ агрегат не попадает в обучение.',
      stages: [
        {
          short: 'Draft',
          label: 'Черновик (прогноз AI)',
          status: 'Заблокировано · Ожидает проверки',
        },
        {
          short: 'Проверка ТБ',
          label: 'Подпись инженера ТБ',
          status: 'Записано в журнал аудита · Б. Холматов',
        },
        {
          short: 'Допуск',
          label: 'Допущено к 3D-обучению',
          status: 'Активно в 3D LOTO-симуляторе',
        },
      ],
      action: 'Подбор для цехов',
    },
    card3: {
      kicker: 'МОДУЛЬ 04 · THREE.JS WEBGL',
      title: '3D LOTO-симулятор',
      desc: 'Отрабатывайте отключение рубильника, установку замка LOTO и расклинку руды на живой 3D-модели.',
      metricValue: '0%',
      metricLabel: 'Реальный риск',
      action: 'Открыть 3D-сцену',
    },
    card4: {
      kicker: 'СКВОЗНАЯ ТЕЛЕМЕТРИЯ',
      title: '4-этапная цепочка работы',
      desc: 'Нажмите на любой этап для мгновенного перехода в рабочий модуль.',
      steps: [
        { num: '1', label: 'Загрузка Excel/PDF', target: 'catalog' as ModuleId },
        { num: '2', label: 'AI-канонизация', target: 'normalization' as ModuleId },
        { num: '3', label: 'Подпись инженера', target: 'enterprise' as ModuleId },
        { num: '4', label: '3D-симуляция', target: 'simulator' as ModuleId },
      ],
    },
    units: {
      rows: 'строк',
      approved: 'подтв.',
      confirmed: 'подтверждено',
      pending: 'ожидает',
      equipment: 'ед.',
      workers: 'работн.',
      readiness: 'рейтинг',
    },
    telemetry: [
      { value: '70%', label: 'Очистка дубликатов', sub: 'в базах Excel' },
      { value: '3x', label: 'Быстрее обучение ТБ', sub: 'с 3D-практикой' },
      { value: '100%', label: 'Контроль инженера', sub: 'Human-in-the-Loop' },
      { value: '24/7', label: 'Аудит в реальном времени', sub: 'каждое действие в логе' },
    ],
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
  const [govStage, setGovStage] = useState<GovernanceStage>(1);

  useEffect(() => {
    return () => {
      if (localVideoUrl) URL.revokeObjectURL(localVideoUrl);
    };
  }, [localVideoUrl]);

  const handleMp4Change = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (localVideoUrl) URL.revokeObjectURL(localVideoUrl);
    setLocalVideoUrl(URL.createObjectURL(file));
    setLocalVideoName(file.name);
    e.target.value = '';
  };

  const handleRestoreDrive = () => {
    if (localVideoUrl) URL.revokeObjectURL(localVideoUrl);
    setLocalVideoUrl(null);
    setLocalVideoName(null);
  };

  const pipelineIcons = [Database, Sparkles, ShieldCheck, Box];
  const pipelineMetrics = [
    `${equipmentCount} ${c.units.equipment}`,
    `${normalizedCount} ${c.units.rows}`,
    `${confirmedMatchesCount} ${c.units.approved}`,
    `${avgSafetyScore}% ${c.units.readiness}`,
  ];

  const activeGov = c.card2.stages[govStage];

  return (
    <div className="space-y-12 sm:space-y-16">
      {/* 1. ASYMMETRIC SPLIT-SCREEN CINEMATIC HERO (45% Left / 55% Right) */}
      <section
        aria-labelledby="hero-heading"
        className="relative overflow-hidden rounded-2xl border border-slate-200/90 dark:border-slate-800/90 bg-white/80 dark:bg-[#0D1424]/85 px-5 py-8 sm:px-9 sm:py-12 lg:px-11 lg:py-14"
      >
        {/* Subtle Animated Blueprint Technical Grid */}
        <div
          aria-hidden="true"
          className="hero-blueprint-grid pointer-events-none absolute inset-0 opacity-90 dark:opacity-100"
          style={{
            maskImage:
              'radial-gradient(ellipse 85% 85% at 50% 40%, #000 50%, transparent 100%)',
            WebkitMaskImage:
              'radial-gradient(ellipse 85% 85% at 50% 40%, #000 50%, transparent 100%)',
          }}
        />

        {/* Ambient Radial Safety Amber/Gold Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 -left-24 h-80 w-80 rounded-full bg-amber-400/15 dark:bg-amber-500/12 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 right-6 h-96 w-96 rounded-full bg-amber-500/10 dark:bg-amber-500/10 blur-3xl"
        />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-[9fr_11fr] gap-9 lg:gap-11 items-center">
          {/* LEFT COLUMN (45% width) */}
          <div className="space-y-6">
            {/* Glowing Status Pill Badge with SVG Brand Logo */}
            <div className="inline-flex items-center gap-2.5 pl-2 pr-3.5 py-1.5 rounded-full bg-amber-500/10 dark:bg-amber-500/[0.11] border border-amber-500/40 dark:border-amber-400/35 shadow-[0_0_24px_-6px_rgba(245,158,11,0.45)] max-w-full">
              <BrandLogo size={20} />
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-amber-500 dark:bg-amber-400 shrink-0"
              />
              <span className="text-[10px] sm:text-[11px] font-mono font-semibold tracking-wider text-amber-800 dark:text-amber-300 truncate">
                {c.pillBadge}
              </span>
            </div>

            {/* Bold Oversized Hero Headline with Gradient Highlight */}
            <h1
              id="hero-heading"
              className="font-display font-extrabold tracking-tight text-slate-900 dark:text-slate-50 leading-[1.07]"
              style={{ fontSize: 'clamp(2.05rem, 3.55vw, 3.25rem)' }}
            >
              {c.headlineLead}
              <span className="bg-gradient-to-r from-amber-700 via-amber-600 to-amber-500 dark:from-amber-400 dark:via-amber-300 dark:to-yellow-200 bg-clip-text text-transparent">
                {c.headlineAccent}
              </span>
            </h1>

            {/* High-Impact Subtitle */}
            <p className="text-sm sm:text-[15.5px] text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
              {c.subheadline}
            </p>

            {/* Primary Glowing Amber CTA + Glassmorphic Secondary CTA */}
            <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('simulator')}
                aria-label={c.ctaPrimary}
                className="group inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-gradient-to-b from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 text-sm font-bold tracking-tight transition-all cursor-pointer whitespace-nowrap shadow-[0_0_28px_-4px_rgba(245,158,11,0.55)] hover:shadow-[0_0_38px_-2px_rgba(245,158,11,0.75)]"
              >
                <span>{c.ctaPrimary}</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('normalization')}
                aria-label={c.ctaSecondary}
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-white/80 dark:bg-slate-900/65 hover:bg-slate-100 dark:hover:bg-slate-800/80 backdrop-blur-md border border-slate-300/90 dark:border-slate-700/80 text-slate-900 dark:text-slate-100 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <FileSpreadsheet className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <span>{c.ctaSecondary}</span>
              </button>
            </div>

            {/* Mini Trust Strip */}
            <div className="pt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] font-mono text-slate-500 dark:text-slate-400">
              {c.trustItems.map((item, i) => (
                <span key={item} className="inline-flex items-center gap-2">
                  {i > 0 && (
                    <span aria-hidden="true" className="text-amber-500/60">
                      •
                    </span>
                  )}
                  <span>{item}</span>
                </span>
              ))}
            </div>
          </div>

          {/* RIGHT COLUMN (55% width) — Floating Glassmorphic Telemetry Monitor */}
          <div className="space-y-3">
            <div className="relative p-1.5 sm:p-2 rounded-2xl bg-slate-100/90 dark:bg-slate-900/75 backdrop-blur-md border border-slate-300/80 dark:border-slate-700/80 shadow-[0_24px_60px_-20px_rgba(15,23,42,0.22)] dark:shadow-[0_28px_72px_-18px_rgba(0,0,0,0.85),0_0_56px_-18px_rgba(245,158,11,0.24)]">
              {/* Precision Industrial Corner Brackets */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-px -left-px h-4 w-4 rounded-tl-2xl border-t-2 border-l-2 border-amber-500"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-px -right-px h-4 w-4 rounded-tr-2xl border-t-2 border-r-2 border-amber-500"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-px -left-px h-4 w-4 rounded-bl-2xl border-b-2 border-l-2 border-amber-500"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-px -right-px h-4 w-4 rounded-br-2xl border-b-2 border-r-2 border-amber-500"
              />

              {/* Monitor Telemetry Bezel Header */}
              <div className="px-3 py-2 flex items-center justify-between gap-2 text-[10px] sm:text-[11px] font-mono">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    aria-hidden="true"
                    className={`h-2 w-2 rounded-full shrink-0 ${
                      localVideoUrl ? 'bg-emerald-500' : 'bg-amber-500'
                    }`}
                  />
                  <span className="font-bold tracking-wider text-slate-800 dark:text-slate-100">
                    {localVideoUrl ? c.videoOfflineLabel : c.videoLiveLabel}
                  </span>
                  {localVideoName && (
                    <span className="text-slate-500 truncate max-w-[140px] sm:max-w-[200px]">
                      · {localVideoName}
                    </span>
                  )}
                </div>
                <span className="text-slate-500 dark:text-slate-400 shrink-0 tabular-nums">
                  {c.videoChannel}
                </span>
              </div>

              {/* 16:9 Responsive Video Viewport */}
              <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-slate-950 ring-1 ring-slate-900/10 dark:ring-white/10">
                {localVideoUrl ? (
                  <video
                    key={localVideoUrl}
                    src={localVideoUrl}
                    autoPlay
                    controls
                    playsInline
                    className="w-full h-full object-contain bg-black"
                  />
                ) : (
                  <iframe
                    src={DRIVE_EMBED_URL}
                    title="Xavfsiz Ustoz Live System Demo"
                    allow="autoplay; fullscreen"
                    allowFullScreen
                    className="w-full h-full border-0 bg-slate-950"
                  />
                )}
              </div>
            </div>

            {/* Compact Sleek Control Bar Beneath Monitor */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={DRIVE_VIEW_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${c.openFullscreen} — Google Drive demo video`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white/90 dark:bg-[#111827]/90 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  <span>{c.openFullscreen}</span>
                </a>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="video/mp4"
                  aria-label={c.uploadMp4}
                  onChange={handleMp4Change}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  aria-label={c.uploadMp4}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white/90 dark:bg-[#111827]/90 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>{c.uploadMp4}</span>
                </button>
              </div>

              {localVideoUrl && (
                <button
                  type="button"
                  onClick={handleRestoreDrive}
                  aria-label={c.restoreDrive}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-amber-600 dark:hover:text-amber-400 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{c.restoreDrive}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 2. ASYMMETRIC BENTO-GRID ARCHITECTURE (Modern 2026 SaaS Grid) */}
      <section aria-labelledby="bento-heading" className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div className="space-y-1">
            <p className="text-xs font-mono font-semibold tracking-wider text-amber-600 dark:text-amber-400">
              {c.bentoKicker}
            </p>
            <h2
              id="bento-heading"
              className="text-xl sm:text-2xl font-display font-bold tracking-tight text-slate-900 dark:text-slate-50"
            >
              {c.bentoTitle}
            </h2>
          </div>
          <p className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
            NGMK GMZ-2 · 404 Sleep Not Found / Kraken
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* LARGE CARD 1 (Span 2 cols): AI Inventar Normalizatsiya */}
          <article className="lg:col-span-2 flex">
            <button
              type="button"
              onClick={() => onNavigate('normalization')}
              aria-label={`${c.card1.title} — ${c.card1.action}`}
              className="group w-full text-left relative overflow-hidden rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-amber-500/70 dark:hover:border-amber-400/60 p-6 sm:p-7 flex flex-col justify-between gap-6 transition-all cursor-pointer shadow-xs dark:shadow-none hover:shadow-[0_0_40px_-14px_rgba(245,158,11,0.3)]"
            >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1.5 max-w-lg">
                <p className="text-[11px] font-mono text-amber-600 dark:text-amber-400 tracking-wide">
                  {c.card1.kicker}
                </p>
                <h3 className="text-lg sm:text-xl font-display font-bold text-slate-900 dark:text-slate-50">
                  {c.card1.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {c.card1.desc}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-500/12 border border-emerald-300 dark:border-emerald-500/35 text-emerald-700 dark:text-emerald-300 text-xs font-mono font-semibold tabular-nums shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {c.card1.accuracyBadge}
              </span>
            </div>

            {/* Visual Mini-Preview: Messy strings collapsing into eq_jaw_crusher */}
            <div className="rounded-xl bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800/90 p-4 sm:p-5">
              <div className="grid grid-cols-1 md:grid-cols-[1fr_72px_1fr] gap-3 items-center">
                {/* Messy Excel Inputs */}
                <div className="space-y-2">
                  <p className="text-[10px] font-mono tracking-wider text-rose-600 dark:text-rose-400">
                    {c.card1.rawLabel}
                  </p>
                  <div className="space-y-1.5 font-mono text-[11px]">
                    <div className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-between gap-2">
                      <span className="truncate">щек. дробилка СМД</span>
                      <span className="text-[10px] text-slate-400">#01</span>
                    </div>
                    <div className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-between gap-2">
                      <span className="truncate">jaw crush. 110</span>
                      <span className="text-[10px] text-slate-400">#04</span>
                    </div>
                    <div className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-between gap-2">
                      <span className="truncate">ДРОБ. ЩЕКОВ. цех-1</span>
                      <span className="text-[10px] text-slate-400">#12</span>
                    </div>
                  </div>
                </div>

                {/* Custom SVG Bezier Collapse Micro-Illustration */}
                <div className="hidden md:flex items-center justify-center">
                  <svg
                    viewBox="0 0 72 96"
                    className="w-[72px] h-[96px] overflow-visible"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M0 16 C36 16, 36 48, 68 48"
                      stroke="#F59E0B"
                      strokeOpacity="0.55"
                      strokeWidth="1.75"
                    />
                    <path
                      d="M0 48 L68 48"
                      stroke="#F59E0B"
                      strokeOpacity="0.85"
                      strokeWidth="2"
                    />
                    <path
                      d="M0 80 C36 80, 36 48, 68 48"
                      stroke="#F59E0B"
                      strokeOpacity="0.55"
                      strokeWidth="1.75"
                    />
                    <circle cx="38" cy="48" r="10" className="fill-amber-500/15 stroke-amber-500" strokeWidth="1.5" />
                    <path d="M63 43 L70 48 L63 53" stroke="#10B981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>

                {/* Canonical Output Node */}
                <div className="space-y-2">
                  <p className="text-[10px] font-mono tracking-wider text-emerald-600 dark:text-emerald-400">
                    {c.card1.canonicalLabel}
                  </p>
                  <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-500/[0.08] border border-emerald-400/60 dark:border-emerald-500/40 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-slate-900 dark:text-slate-50">
                        <Cpu className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        eq_jaw_crusher
                      </span>
                      <span className="font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums">
                        OKED B07
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {c.card1.canonicalSub}
                    </p>
                    <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400 tabular-nums pt-0.5">
                      LOTO-CR-01 · {normalizedCount} {c.units.rows} · {approvedNormCount} {c.units.approved}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs font-semibold text-amber-600 dark:text-amber-400">
              <span>{c.card1.action}</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </div>
            </button>
          </article>

          {/* CARD 2 (Span 1 col): Human-in-the-Loop Qalqoni (Interactive Toggle) */}
          <article className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-emerald-500/60 dark:hover:border-emerald-400/50 p-6 flex flex-col justify-between gap-5 transition-all shadow-xs dark:shadow-none hover:shadow-[0_0_40px_-14px_rgba(16,185,129,0.28)]">
            <div className="space-y-1.5">
              <p className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 tracking-wide">
                {c.card2.kicker}
              </p>
              <h3 className="text-lg font-display font-bold text-slate-900 dark:text-slate-50">
                {c.card2.title}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {c.card2.desc}
              </p>
            </div>

            {/* Interactive 3-Stage Governance Stepper */}
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-2">
                {c.card2.stages.map((st, idx) => {
                  const stageIdx = idx as GovernanceStage;
                  const active = govStage === stageIdx;
                  const passed = govStage > stageIdx;
                  return (
                    <button
                      key={st.short}
                      type="button"
                      onClick={() => setGovStage(stageIdx)}
                      aria-pressed={active}
                      aria-label={`${st.short}: ${st.label}`}
                      className={`w-full px-3 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer ${
                        active
                          ? idx === 0
                            ? 'bg-amber-50 dark:bg-amber-500/12 border-amber-400 dark:border-amber-500/60 text-amber-900 dark:text-amber-200 font-semibold'
                            : 'bg-emerald-50 dark:bg-emerald-500/12 border-emerald-400 dark:border-emerald-500/60 text-emerald-900 dark:text-emerald-200 font-semibold'
                          : passed
                          ? 'bg-slate-50 dark:bg-[#0B1120]/70 border-emerald-300/60 dark:border-emerald-500/30 text-slate-700 dark:text-slate-300'
                          : 'bg-slate-50 dark:bg-[#0B1120]/50 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2 truncate">
                        <span className="font-mono text-[10px] opacity-75">0{idx + 1}</span>
                        <span className="truncate">{st.short}</span>
                      </span>
                      {idx === 0 ? (
                        <Lock className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-amber-600 dark:text-amber-400' : 'text-slate-400'}`} />
                      ) : (
                        <ShieldCheck
                          className={`w-3.5 h-3.5 shrink-0 ${
                            active || passed
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-slate-400'
                          }`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="px-3 py-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 text-[11px]">
                <p className="font-medium text-slate-800 dark:text-slate-200">
                  {activeGov.label}
                </p>
                <p className="font-mono text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {activeGov.status}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('enterprise')}
              aria-label={`${c.card2.title} — ${c.card2.action}`}
              className="group pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs font-semibold text-emerald-600 dark:text-emerald-400 cursor-pointer"
            >
              <span className="font-mono tabular-nums text-[11px]">
                {confirmedMatchesCount} {c.units.approved} · {pendingMatchesCount} {c.units.pending}
              </span>
              <span className="inline-flex items-center gap-1">
                {c.card2.action}
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </button>
          </article>

          {/* CARD 3 (Span 1 col): 3D LOTO Trening Simulyatori (Rotating Gear Micro-Illustration) */}
          <article className="flex">
            <button
              type="button"
              onClick={() => onNavigate('simulator')}
              aria-label={`${c.card3.title} — ${c.card3.action}`}
              className="group w-full text-left relative overflow-hidden rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-amber-500/70 dark:hover:border-amber-400/60 p-6 flex flex-col justify-between gap-5 transition-all cursor-pointer shadow-xs dark:shadow-none hover:shadow-[0_0_40px_-14px_rgba(245,158,11,0.3)]"
            >
            <div className="space-y-1.5">
              <p className="text-[11px] font-mono text-amber-600 dark:text-amber-400 tracking-wide">
                {c.card3.kicker}
              </p>
              <h3 className="text-lg font-display font-bold text-slate-900 dark:text-slate-50">
                {c.card3.title}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {c.card3.desc}
              </p>
            </div>

            {/* Rotating 3D-Style Precision Gear SVG + 0% Real Xavf Metric */}
            <div className="relative rounded-xl bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 p-4 flex items-center justify-between gap-4 overflow-hidden">
              <div className="space-y-0.5 relative z-10">
                <p className="text-3xl font-display font-extrabold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                  {c.card3.metricValue}
                </p>
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  {c.card3.metricLabel}
                </p>
                <p className="text-[10px] font-mono text-slate-500 tabular-nums pt-0.5">
                  {workersCount} {c.units.workers} · {avgSafetyScore}% {c.units.readiness}
                </p>
              </div>

              <div className="relative h-20 w-20 shrink-0 flex items-center justify-center">
                {/* Outer dashed telemetry orbit ring */}
                <svg
                  viewBox="0 0 88 88"
                  className="absolute inset-0 w-full h-full animate-gear-reverse"
                  fill="none"
                  aria-hidden="true"
                >
                  <circle
                    cx="44"
                    cy="44"
                    r="40"
                    stroke="#F59E0B"
                    strokeOpacity="0.35"
                    strokeWidth="1.25"
                    strokeDasharray="6 6"
                  />
                </svg>
                {/* Rotating precision metallic gear */}
                <svg
                  viewBox="0 0 64 64"
                  className="w-14 h-14 animate-gear-slow text-amber-500"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M28 6 H36 L37.6 12.6 A19.5 19.5 0 0 1 43.2 14.9 L49 11.4 L54.6 17 L51.1 22.8 A19.5 19.5 0 0 1 53.4 28.4 L60 30 V38 L53.4 39.6 A19.5 19.5 0 0 1 51.1 45.2 L54.6 51 L49 56.6 L43.2 53.1 A19.5 19.5 0 0 1 37.6 55.4 L36 62 H28 L26.4 55.4 A19.5 19.5 0 0 1 20.8 53.1 L15 56.6 L9.4 51 L12.9 45.2 A19.5 19.5 0 0 1 10.6 39.6 L4 38 V30 L10.6 28.4 A19.5 19.5 0 0 1 12.9 22.8 L9.4 17 L15 11.4 L20.8 14.9 A19.5 19.5 0 0 1 26.4 12.6 Z"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    fill="currentColor"
                    fillOpacity="0.14"
                  />
                  <circle cx="32" cy="34" r="9.5" stroke="currentColor" strokeWidth="2.5" />
                  <circle cx="32" cy="34" r="3" fill="#10B981" />
                </svg>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs font-semibold text-amber-600 dark:text-amber-400">
              <span>{c.card3.action}</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </div>
            </button>
          </article>

          {/* LARGE CARD 4 (Span 2 cols): 4 Bosqiçli Işlaş Zanjiri */}
          <article className="lg:col-span-2 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-6 sm:p-7 flex flex-col justify-between gap-6 shadow-xs dark:shadow-none">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="space-y-1">
                <p className="text-[11px] font-mono text-amber-600 dark:text-amber-400 tracking-wide">
                  {c.card4.kicker}
                </p>
                <h3 className="text-lg sm:text-xl font-display font-bold text-slate-900 dark:text-slate-50">
                  {c.card4.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                  {c.card4.desc}
                </p>
              </div>
              <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500 tabular-nums">
                01 ➔ 04
              </span>
            </div>

            {/* Horizontal Connected Telemetry Pipeline */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
              {c.card4.steps.map((step, idx) => {
                const Icon = pipelineIcons[idx];
                return (
                  <div key={step.num} className="relative flex items-stretch">
                    <button
                      type="button"
                      onClick={() => onNavigate(step.target)}
                      aria-label={`${step.num}. ${step.label} (${pipelineMetrics[idx]})`}
                      className="group w-full text-left rounded-xl bg-slate-50 dark:bg-[#0B1120] hover:bg-amber-50/70 dark:hover:bg-[#161F31] border border-slate-200 dark:border-slate-800 hover:border-amber-500/70 dark:hover:border-amber-400/60 p-4 flex flex-col justify-between gap-3.5 transition-all cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-amber-500/15 text-amber-700 dark:text-amber-400 font-mono text-xs font-bold">
                          {step.num}
                        </span>
                        <Icon className="w-4 h-4 text-slate-500 dark:text-slate-400 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors" />
                      </div>

                      <p className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-snug">
                        {step.label}
                      </p>

                      <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-1 text-[10px] font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                        <span className="truncate">{pipelineMetrics[idx]}</span>
                        <ChevronRight className="w-3 h-3 shrink-0 transition-transform group-hover:translate-x-0.5" />
                      </div>
                    </button>

                    {/* Subtle Connector Arrow on xl desktop */}
                    {idx < 3 && (
                      <span
                        aria-hidden="true"
                        className="hidden xl:flex absolute -right-2.5 top-1/2 -translate-y-1/2 z-10 h-4 w-4 items-center justify-center rounded-full bg-white dark:bg-[#111827] border border-slate-300 dark:border-slate-700 text-amber-500"
                      >
                        <ChevronRight className="w-2.5 h-2.5" />
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </article>
        </div>
      </section>

      {/* 3. LIVE IMPACT TELEMETRY COUNTER STRIP */}
      <section
        aria-label={lang === 'uz' ? 'Asosiy samaradorlik körsatkiçlari' : 'Ключевые показатели эффективности'}
        className="rounded-2xl bg-white/85 dark:bg-[#111827]/80 backdrop-blur-md border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs dark:shadow-none"
      >
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800">
          {c.telemetry.map((m, i) => (
            <div
              key={m.label}
              className={`px-6 py-6 sm:py-7 space-y-1 ${
                i % 2 === 1 ? 'border-l border-slate-200 dark:border-slate-800 lg:border-l-0' : ''
              }`}
            >
              <p className="text-3xl sm:text-4xl font-display font-extrabold font-mono tabular-nums tracking-tight bg-gradient-to-b from-slate-900 to-slate-600 dark:from-amber-300 dark:to-amber-500 bg-clip-text text-transparent">
                {m.value}
              </p>
              <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100">
                {m.label}
              </p>
              <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                {m.sub}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
