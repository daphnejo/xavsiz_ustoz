import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Mic,
  RotateCcw,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { Equipment, Lang, ModuleId } from '../types';
import { BrandLogo } from './BrandLogo';
import { EquipmentImage } from './EquipmentVisual';

const NATIVE_DEMO_SRC = '/demo.mp4';
const DRIVE_FALLBACK_URL =
  'https://drive.google.com/file/d/1MUV1pjwGexjXo-eHolBAWAxoWS7Q_0yQ/preview';

interface HomeModuleProps {
  lang: Lang;
  equipment: Equipment[];
  equipmentCount: number;
  normalizedCount: number;
  approvedNormCount: number;
  confirmedMatchesCount: number;
  pendingMatchesCount: number;
  workersCount: number;
  avgSafetyScore: number;
  onNavigate: (target: ModuleId) => void;
  onOpenMachineInSimulator: (equipmentId: string) => void;
}

type VideoMode = 'native' | 'local' | 'drive';

const HOME_COPY = {
  uz: {
    eyebrow: 'NGMK · SANOAT XAVFSIZLIGI',
    title: 'Xavfsiz Ustoz',
    subtitle:
      'NGMK uskunalari uçun AI asosidagi aqlli xavfsizlik va 3D LOTO trening platformasi.',
    ctaPrimary: '3D Simulyatorni Sinab Köriş',
    ctaSecondary: 'Çalkaş Excelni Tekşiriş',
    unmute: 'Ovozni yoqiş',
    mute: 'Ovozni öçiriş',
    uploadMp4: 'Lokal .mp4 yuklaş',
    useDrive: 'Google Drive orqali köriş',
    panelCta: 'Master & İşçi Paneli (Ovozli AI)',
    driveTitle: 'Xavfsiz Ustoz demo videosi',
    stepsAria: 'Uç bosqiçli işlaş jarayoni',
    steps: [
      {
        num: '01',
        title: 'Excel & Katalog AI',
        desc: 'Çalkaş uskuna nomlarini 1 soniyada tozalaydi.',
        target: 'normalization' as ModuleId,
      },
      {
        num: '02',
        title: 'Muhandis Tasdiği',
        desc: 'Faqat mutaxassis tasdiqlagan uskuna ta’limga ötadi.',
        target: 'enterprise' as ModuleId,
      },
      {
        num: '03',
        title: '3D Xavfsiz Ustoz',
        desc: 'Xodim real xavfni 3D stanokda xavfsiz maşq qiladi.',
        target: 'simulator' as ModuleId,
      },
    ],
    metricsAria: 'Asosiy samaradorlik körsatkiçlari',
    metrics: [
      { value: '70%', label: 'Bazadagi dublikatlarni avtomatik tozalaş' },
      { value: '100%', label: 'Human-in-the-Loop muhandis nazorati' },
      { value: '3D WebGL', label: 'Real vaqtdagi LOTO xavfsizlik simulyatori' },
      { value: 'ISO 12100', label: 'Xalqaro sanoat xavfsizligi standarti' },
    ],
    featuredTitle: 'Asosiy NGMK Uskunalari',
    featuredSubtitle: 'Uskunani tanlang va 3D LOTO xavfsizlik missiyasini darhol boşlang.',
    featuredViewAll: 'Barcha uskunalar',
    hazardHigh: 'Yuqori xavf',
    startTraining: '3D Treningni Boşlaş',
    featuredMachines: [
      {
        id: 'eq_jaw_crusher',
        title: 'Jağli maydalagiç (SMD-110)',
        workshop: 'Birlamçi maydalaş sexi',
        alt: 'NGMK birlamçi maydalaş sexi uçun Jağli maydalagiç SMD-110 sanoat uskunasi',
      },
      {
        id: 'eq_belt_conveyor',
        title: 'Tasmali konveyer (1200mm)',
        workshop: 'Ruda taşiş tizimi',
        alt: 'NGMK ruda taşiş tizimi uçun 1200 mm Tasmali konveyer sanoat uskunasi',
      },
      {
        id: 'eq_ball_mill',
        title: 'Şarli tegirmon (MŞR)',
        workshop: 'Maydalaş va boyitiş sexi',
        alt: 'NGMK maydalaş va boyitiş sexi uçun Şarli tegirmon MŞR sanoat uskunasi',
      },
    ],
  },
  ru: {
    eyebrow: 'НГМК · ПРОМБЕЗОПАСНОСТЬ',
    title: 'Xavfsiz Ustoz',
    subtitle:
      'Интеллектуальная AI-платформа безопасности и 3D LOTO-тренажёр для оборудования НГМК.',
    ctaPrimary: 'Попробовать 3D-симулятор',
    ctaSecondary: 'Проверить Excel-инвентарь',
    unmute: 'Включить звук',
    mute: 'Выключить звук',
    uploadMp4: 'Загрузить локальный .mp4',
    useDrive: 'Открыть через Google Drive',
    panelCta: 'Панель Мастер & Рабочий (AI)',
    driveTitle: 'Демо-видео Xavfsiz Ustoz',
    stepsAria: 'Три этапа работы платформы',
    steps: [
      {
        num: '01',
        title: 'Excel и Каталог AI',
        desc: 'Очищает разрозненные названия оборудования за 1 секунду.',
        target: 'normalization' as ModuleId,
      },
      {
        num: '02',
        title: 'Подтверждение инженера',
        desc: 'В обучение попадает только утверждённое экспертом оборудование.',
        target: 'enterprise' as ModuleId,
      },
      {
        num: '03',
        title: '3D Xavfsiz Ustoz',
        desc: 'Сотрудник безопасно отрабатывает реальные риски на 3D-станке.',
        target: 'simulator' as ModuleId,
      },
    ],
    metricsAria: 'Ключевые показатели эффективности',
    metrics: [
      { value: '70%', label: 'Автоматическая очистка дубликатов в базе' },
      { value: '100%', label: 'Инженерный контроль Human-in-the-Loop' },
      { value: '3D WebGL', label: 'LOTO-симулятор безопасности в реальном времени' },
      { value: 'ISO 12100', label: 'Международный стандарт промбезопасности' },
    ],
    featuredTitle: 'Основное оборудование НГМК',
    featuredSubtitle: 'Выберите агрегат и сразу запустите 3D LOTO-тренировку.',
    featuredViewAll: 'Все агрегаты',
    hazardHigh: 'Высокий риск',
    startTraining: 'Начать 3D-тренинг',
    featuredMachines: [
      {
        id: 'eq_jaw_crusher',
        title: 'Щековая дробилка (СМД-110)',
        workshop: 'Цех первичного дробления',
        alt: 'Промышленная щековая дробилка СМД-110 для цеха первичного дробления НГМК',
      },
      {
        id: 'eq_belt_conveyor',
        title: 'Ленточный конвейер (1200мм)',
        workshop: 'Система транспортировки руды',
        alt: 'Промышленный ленточный конвейер 1200 мм для транспортировки руды НГМК',
      },
      {
        id: 'eq_ball_mill',
        title: 'Шаровая мельница (МШР)',
        workshop: 'Цех измельчения и обогащения',
        alt: 'Промышленная шаровая мельница МШР для цеха измельчения и обогащения НГМК',
      },
    ],
  },
} as const;

export function HomeModule({
  lang,
  equipment,
  onNavigate,
  onOpenMachineInSimulator,
}: HomeModuleProps) {
  const c = HOME_COPY[lang];
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [videoMode, setVideoMode] = useState<VideoMode>('native');
  const [localVideoUrl, setLocalVideoUrl] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(true);

  useEffect(() => {
    return () => {
      if (localVideoUrl) URL.revokeObjectURL(localVideoUrl);
    };
  }, [localVideoUrl]);

  const handleToggleSound = () => {
    setIsMuted((prev) => {
      const next = !prev;
      if (videoRef.current) {
        videoRef.current.muted = next;
        if (!next && videoRef.current.paused) {
          videoRef.current.play().catch(() => {});
        }
      }
      return next;
    });
  };

  const handleVideoError = () => {
    if (videoMode === 'native') {
      setVideoMode('drive');
    }
  };

  const handleLocalMp4Select = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (localVideoUrl) URL.revokeObjectURL(localVideoUrl);
    const url = URL.createObjectURL(file);
    setLocalVideoUrl(url);
    setVideoMode('local');
    setIsMuted(true);
    e.target.value = '';
  };

  const handleSwitchToDrive = () => {
    if (localVideoUrl) {
      URL.revokeObjectURL(localVideoUrl);
      setLocalVideoUrl(null);
    }
    setVideoMode('drive');
  };

  const activeVideoSrc =
    videoMode === 'local' && localVideoUrl ? localVideoUrl : NATIVE_DEMO_SRC;

  return (
    <div className="space-y-12 sm:space-y-16 py-2 sm:py-6">
      {/* 1. ULTRA-CLEAN MINIMALIST SPLIT HERO */}
      <section
        aria-labelledby="hero-heading"
        className="grid grid-cols-1 lg:grid-cols-[5fr_7fr] gap-8 lg:gap-12 items-center"
      >
        {/* Left: Brand, Punchy Title, 1-Sentence Value Prop, 2 Action Buttons */}
        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 text-xs font-mono font-semibold tracking-wider text-amber-600 dark:text-amber-400">
            <BrandLogo size={22} />
            <span>{c.eyebrow}</span>
          </div>

          <h1
            id="hero-heading"
            className="font-display font-extrabold tracking-tight text-slate-900 dark:text-slate-50 leading-[1.04]"
            style={{ fontSize: 'clamp(2.5rem, 4.6vw, 4rem)' }}
          >
            {c.title}
          </h1>

          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-md">
            {c.subtitle}
          </p>

          <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('simulator')}
              aria-label={c.ctaPrimary}
              className="group inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-bold tracking-tight transition-colors cursor-pointer whitespace-nowrap shadow-sm"
            >
              <span>{c.ctaPrimary}</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('normalization')}
              aria-label={c.ctaSecondary}
              className="inline-flex items-center justify-center px-6 py-3.5 rounded-xl bg-transparent hover:bg-slate-100 dark:hover:bg-slate-800/70 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              {c.ctaSecondary}
            </button>
          </div>
        </div>

        {/* Right: Auto-Playing Native HTML5 Video with Floating Sound Toggle & Smart Fallback */}
        <div className="space-y-2.5">
          <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-lg dark:shadow-[0_24px_60px_-20px_rgba(0,0,0,0.75)]">
            {videoMode === 'drive' ? (
              <iframe
                src={DRIVE_FALLBACK_URL}
                title={c.driveTitle}
                allow="autoplay; fullscreen"
                allowFullScreen
                className="w-full h-full border-0 rounded-2xl bg-slate-950"
              />
            ) : (
              <>
                <video
                  id="heroVideo"
                  ref={videoRef}
                  key={activeVideoSrc}
                  src={activeVideoSrc}
                  autoPlay
                  muted={isMuted}
                  loop
                  playsInline
                  onError={handleVideoError}
                  className="w-full h-full object-cover rounded-2xl"
                />
                <button
                  type="button"
                  onClick={handleToggleSound}
                  aria-pressed={!isMuted}
                  aria-label={isMuted ? c.unmute : c.mute}
                  className="absolute bottom-3.5 right-3.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-950/75 hover:bg-slate-950/90 backdrop-blur-md border border-white/15 text-slate-100 text-xs font-medium transition-colors cursor-pointer"
                >
                  {isMuted ? (
                    <VolumeX className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  )}
                  <span>{isMuted ? c.unmute : c.mute}</span>
                </button>
              </>
            )}
          </div>

          {/* Video Action Bar: Master & Worker Voice AI CTA + Discreet Local MP4 Fallback */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-0.5 text-xs">
            <button
              type="button"
              onClick={() => onNavigate('panel')}
              aria-label={c.panelCta}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/12 hover:bg-emerald-500 text-emerald-700 dark:text-emerald-300 hover:text-slate-950 border border-emerald-500/35 hover:border-emerald-500 font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Mic className="w-3.5 h-3.5 shrink-0" />
              <span>{c.panelCta}</span>
            </button>

            <div className="flex items-center gap-3 text-slate-500 dark:text-slate-400">
              <input
                ref={fileInputRef}
                type="file"
                accept="video/mp4"
                aria-label={c.uploadMp4}
                onChange={handleLocalMp4Select}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label={c.uploadMp4}
                className="inline-flex items-center gap-1.5 hover:text-amber-600 dark:hover:text-amber-400 transition-colors cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{c.uploadMp4}</span>
              </button>
              {videoMode === 'local' && (
                <button
                  type="button"
                  onClick={handleSwitchToDrive}
                  aria-label={c.useDrive}
                  className="inline-flex items-center gap-1.5 hover:text-amber-600 dark:hover:text-amber-400 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{c.useDrive}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 2. SIMPLE 3-STEP VISUAL BAR */}
      <section aria-label={c.stepsAria}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          {c.steps.map((step) => (
            <article key={step.num} className="flex">
              <button
                type="button"
                onClick={() => onNavigate(step.target)}
                aria-label={`${step.num}. ${step.title} — ${step.desc}`}
                className="group w-full text-left rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-amber-500/70 dark:hover:border-amber-400/60 p-6 sm:p-7 flex flex-col justify-between gap-4 transition-colors cursor-pointer"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-display font-extrabold font-mono tabular-nums text-3xl sm:text-4xl text-amber-600 dark:text-amber-400 leading-none">
                    {step.num}
                  </span>
                  <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-transform group-hover:translate-x-0.5 shrink-0" />
                </div>

                <div className="space-y-1.5">
                  <h2 className="font-display text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50">
                    {step.title}
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              </button>
            </article>
          ))}
        </div>
      </section>

      {/* 3. KEY IMPACT METRICS STRIP (4 Clean Glassmorphic Stat Boxes in 1 Row) */}
      <section aria-label={c.metricsAria}>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {c.metrics.map((metric) => (
            <div
              key={metric.value}
              className="rounded-2xl bg-white/75 dark:bg-[#111827]/70 backdrop-blur-md border border-slate-200/90 dark:border-slate-800/90 px-5 py-6 sm:px-6 sm:py-7 flex flex-col justify-between gap-2 shadow-xs dark:shadow-none"
            >
              <p className="font-display font-extrabold font-mono tabular-nums text-2xl sm:text-3xl tracking-tight text-amber-600 dark:text-amber-400">
                {metric.value}
              </p>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-snug">
                {metric.label}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. FEATURED NGMK MACHINERY PREVIEW */}
      <section aria-labelledby="featured-machinery-heading" className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1">
            <h2
              id="featured-machinery-heading"
              className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50"
            >
              {c.featuredTitle}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {c.featuredSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('catalog')}
            aria-label={c.featuredViewAll}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400 hover:text-amber-500 transition-colors cursor-pointer self-start sm:self-auto whitespace-nowrap"
          >
            <span>{c.featuredViewAll}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {c.featuredMachines.map((item) => {
            const eq = equipment.find((e) => e.id === item.id);
            return (
              <article
                key={item.id}
                className="group overflow-hidden rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-amber-500/70 dark:hover:border-amber-400/60 flex flex-col justify-between transition-colors shadow-xs dark:shadow-none"
              >
                {/* High-Resolution Machinery Photo */}
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100 dark:bg-[#0B1120] border-b border-slate-200 dark:border-slate-800">
                  {eq && (
                    <EquipmentImage
                      equipment={eq}
                      alt={item.alt}
                      cadLabel={eq.modelCode}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  )}
                  <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-rose-600/90 dark:bg-rose-500/90 backdrop-blur-sm text-white text-[11px] font-semibold tracking-tight shadow-sm">
                    <AlertTriangle className="w-3 h-3 shrink-0" />
                    <span>{c.hazardHigh}</span>
                  </span>
                </div>

                {/* Card Body */}
                <div className="p-5 sm:p-6 flex flex-col justify-between flex-1 gap-5">
                  <div className="space-y-1">
                    <h3 className="font-display text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50">
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                      {item.workshop}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenMachineInSimulator(item.id)}
                    aria-label={`${c.startTraining} — ${item.title}`}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500/12 hover:bg-amber-500 text-amber-800 dark:text-amber-300 hover:text-slate-950 border border-amber-500/35 hover:border-amber-500 text-xs sm:text-sm font-bold tracking-tight transition-colors cursor-pointer"
                  >
                    <span>{c.startTraining}</span>
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 shrink-0" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
