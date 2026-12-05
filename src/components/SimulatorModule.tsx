import { useEffect, useMemo, useRef, useState } from 'react';
import Chart from 'chart.js/auto';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Lock,
  MessageSquare,
  RotateCcw,
  Send,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { PPE_LABELS, SEVERITY_LABELS, UI_TEXT } from '../data/i18n';
import type {
  ChatMessage,
  EmergencyOption,
  Equipment,
  Lang,
  Worker,
  Workshop,
  WorkshopMatch,
} from '../types';
import { evaluateInstructorMessage } from '../utils/fuzzyEngine';
import { EquipmentImage, PpeIcon, WorkerAvatar } from './EquipmentVisual';

interface SimulatorModuleProps {
  lang: Lang;
  theme: 'dark' | 'light';
  equipment: Equipment[];
  workshops: Workshop[];
  workshopMatches: WorkshopMatch[];
  workers: Worker[];
  focusWorkshopId?: string | null;
  onEvaluateWorker: (
    workerId: string,
    equipmentId: string,
    scoreDelta: number,
    isSafe: boolean,
    summary: string
  ) => void;
  onGoToEnterprise: () => void;
}

export function SimulatorModule({
  lang,
  theme,
  equipment,
  workshops,
  workshopMatches,
  workers,
  focusWorkshopId,
  onEvaluateWorker,
  onGoToEnterprise,
}: SimulatorModuleProps) {
  const t = UI_TEXT[lang].simulator;

  const [selectedWorkerId, setSelectedWorkerId] = useState<string>(workers[0]?.id || 'w_alisher');
  const [selectedEqId, setSelectedEqId] = useState<string>('');
  const [selectedOption, setSelectedOption] = useState<EmergencyOption | null>(null);
  const [timeLeft, setTimeLeft] = useState<number>(30);
  const [timerActive, setTimerActive] = useState<boolean>(true);
  const [chatInput, setChatInput] = useState<string>('');
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [chartMode, setChartMode] = useState<'workshop' | 'worker'>('workshop');

  const chartCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartInstanceRef = useRef<Chart | null>(null);

  // If navigated from Module 3 with a specific workshop, pick its first worker
  useEffect(() => {
    if (!focusWorkshopId) return;
    const matchWorker = workers.find((w) => w.workshopId === focusWorkshopId);
    if (matchWorker) {
      setSelectedWorkerId(matchWorker.id);
    }
  }, [focusWorkshopId, workers]);

  const activeWorker = useMemo(
    () => workers.find((w) => w.id === selectedWorkerId) || workers[0],
    [workers, selectedWorkerId]
  );

  // Live Confirmed Equipment assigned ONLY to activeWorker's workshop from Module 3
  const confirmedEquipment = useMemo(() => {
    const confirmedIds = new Set(
      workshopMatches
        .filter((m) => m.workshopId === activeWorker.workshopId && m.decision === 'confirmed')
        .map((m) => m.equipmentId)
    );
    return equipment.filter((eq) => confirmedIds.has(eq.id));
  }, [workshopMatches, activeWorker.workshopId, equipment]);

  // Keep selectedEqId valid in real time if an item is rejected in Module 3!
  useEffect(() => {
    if (confirmedEquipment.length === 0) {
      setSelectedEqId('');
      return;
    }
    if (!confirmedEquipment.some((e) => e.id === selectedEqId)) {
      setSelectedEqId(confirmedEquipment[0].id);
      setSelectedOption(null);
      setTimeLeft(confirmedEquipment[0].emergencyCase.timeLimitSec);
      setTimerActive(true);
      setChatHistory([]);
    }
  }, [confirmedEquipment, selectedEqId]);

  const activeEq = useMemo(
    () => confirmedEquipment.find((e) => e.id === selectedEqId) || null,
    [confirmedEquipment, selectedEqId]
  );

  // Countdown Timer
  useEffect(() => {
    if (!activeEq || !timerActive || selectedOption) return;
    if (timeLeft <= 0) {
      setTimerActive(false);
      return;
    }
    const id = window.setInterval(() => {
      setTimeLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeEq, timerActive, selectedOption, timeLeft]);

  const handleSelectEquipment = (eq: Equipment) => {
    setSelectedEqId(eq.id);
    setSelectedOption(null);
    setTimeLeft(eq.emergencyCase.timeLimitSec);
    setTimerActive(true);
    setChatHistory([]);
  };

  const handleRestartCase = () => {
    if (!activeEq) return;
    setSelectedOption(null);
    setTimeLeft(activeEq.emergencyCase.timeLimitSec);
    setTimerActive(true);
  };

  const handleChooseOption = (opt: EmergencyOption) => {
    if (!activeEq || selectedOption) return;
    setSelectedOption(opt);
    setTimerActive(false);
    onEvaluateWorker(
      activeWorker.id,
      activeEq.id,
      opt.scoreDelta,
      opt.isCorrect,
      `${activeWorker.name} → ${activeEq.modelCode} (${opt.scoreDelta >= 0 ? '+' : ''}${opt.scoreDelta})`
    );
  };

  const handleSendChat = (textOverride?: string) => {
    const text = (textOverride ?? chatInput).trim();
    if (!text || !activeEq) return;

    const now = new Date();
    const ts = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    const userMsg: ChatMessage = {
      id: `msg_u_${Date.now()}`,
      sender: 'worker',
      text,
      timestamp: ts,
    };

    const result = evaluateInstructorMessage(text, activeEq, lang, PPE_LABELS);
    const botMsg: ChatMessage = {
      id: `msg_b_${Date.now() + 1}`,
      sender: 'instructor',
      text: result.reply,
      verdict: result.verdict,
      citations: result.citations,
      scoreDelta: result.scoreDelta !== 0 ? result.scoreDelta : undefined,
      timestamp: ts,
    };

    setChatHistory((prev) => [...prev, userMsg, botMsg]);
    setChatInput('');

    if (result.scoreDelta !== 0) {
      onEvaluateWorker(
        activeWorker.id,
        activeEq.id,
        result.scoreDelta,
        result.scoreDelta > 0,
        `${activeWorker.name} (AI) → ${activeEq.modelCode} (${result.scoreDelta > 0 ? '+' : ''}${result.scoreDelta})`
      );
    }
  };

  // Live Chart.js "Sex × Uskuna × Xavf" Bilim Xaritasi
  useEffect(() => {
    const canvas = chartCanvasRef.current;
    if (!canvas) return;

    if (chartInstanceRef.current) {
      chartInstanceRef.current.destroy();
    }

    const isDark = theme === 'dark';
    const coreEquipment = equipment.slice(0, 7);
    const labels = coreEquipment.map((eq) => eq.modelCode);

    const datasets =
      chartMode === 'workshop'
        ? [
            ...workshops.map((ws, i) => {
              const wsWorkers = workers.filter((w) => w.workshopId === ws.id);
              const colors = [
                {
                  bg: isDark ? 'rgba(245, 158, 11, 0.72)' : 'rgba(217, 119, 6, 0.82)',
                  border: isDark ? '#F59E0B' : '#B45309',
                },
                {
                  bg: isDark ? 'rgba(16, 185, 129, 0.68)' : 'rgba(5, 150, 105, 0.8)',
                  border: isDark ? '#10B981' : '#047857',
                },
                {
                  bg: isDark ? 'rgba(56, 189, 248, 0.65)' : 'rgba(2, 132, 199, 0.78)',
                  border: isDark ? '#38BDF8' : '#0369A1',
                },
              ][i % 3];

              const data = coreEquipment.map((eq) => {
                if (wsWorkers.length === 0) return 0;
                const sum = wsWorkers.reduce(
                  (acc, w) => acc + (w.knowledgeMap[eq.id] ?? 65),
                  0
                );
                return Math.round(sum / wsWorkers.length);
              });

              return {
                type: 'bar' as const,
                label: ws.name[lang],
                data,
                backgroundColor: colors.bg,
                borderColor: colors.border,
                borderWidth: 1,
                borderRadius: 4,
              };
            }),
          ]
        : [
            {
              type: 'bar' as const,
              label: `${lang === 'uz' ? activeWorker.name : (activeWorker.nameRu || activeWorker.name)} — ${t.chartLegendReadiness}`,
              data: coreEquipment.map((eq) => activeWorker.knowledgeMap[eq.id] ?? 65),
              backgroundColor: coreEquipment.map((eq) => {
                const v = activeWorker.knowledgeMap[eq.id] ?? 65;
                if (v >= 80) return isDark ? 'rgba(16, 185, 129, 0.78)' : 'rgba(5, 150, 105, 0.84)';
                if (v >= 68) return isDark ? 'rgba(245, 158, 11, 0.78)' : 'rgba(217, 119, 6, 0.84)';
                return isDark ? 'rgba(239, 68, 68, 0.78)' : 'rgba(220, 38, 38, 0.82)';
              }),
              borderRadius: 5,
            },
          ];

    chartInstanceRef.current = new Chart(canvas, {
      type: 'bar',
      data: {
        labels,
        datasets,
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: {
          duration: 300,
        },
        scales: {
          y: {
            beginAtZero: true,
            max: 100,
            grid: {
              color: isDark ? 'rgba(30, 41, 59, 0.8)' : 'rgba(226, 232, 240, 0.9)',
            },
            ticks: {
              color: isDark ? '#94A3B8' : '#475569',
              font: { family: 'JetBrains Mono, monospace', size: 11 },
              callback: (v) => `${v}%`,
            },
          },
          x: {
            grid: {
              display: false,
            },
            ticks: {
              color: isDark ? '#CBD5E1' : '#334155',
              font: { family: 'JetBrains Mono, monospace', size: 11 },
            },
          },
        },
        plugins: {
          legend: {
            labels: {
              color: isDark ? '#CBD5E1' : '#334155',
              font: { family: 'DM Sans, sans-serif', size: 12 },
              boxWidth: 12,
              boxHeight: 12,
            },
          },
          tooltip: {
            backgroundColor: isDark ? '#0B1120' : '#FFFFFF',
            borderColor: isDark ? '#334155' : '#CBD5E1',
            borderWidth: 1,
            titleColor: isDark ? '#F8FAFC' : '#0F172A',
            bodyColor: isDark ? '#CBD5E1' : '#334155',
            padding: 10,
            callbacks: {
              label: (ctx) => `${ctx.dataset.label}: ${ctx.parsed.y}%`,
            },
          },
        },
      },
    });

    return () => {
      chartInstanceRef.current?.destroy();
    };
  }, [equipment, workshops, workers, activeWorker, chartMode, lang, theme, t.chartLegendReadiness]);

  return (
    <section className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div className="space-y-1.5">
          <p className="text-xs font-mono text-amber-600 dark:text-amber-400 tracking-wide">
            {t.kicker}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            {t.title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">{t.subtitle}</p>
        </div>

        {/* Active Worker Quick Score */}
        <div className="flex items-center gap-6 text-right font-mono tabular-nums">
          <div>
            <p className="text-xs font-sans text-slate-600 dark:text-slate-400">{t.safetyRating}</p>
            <p
              className={`text-2xl font-bold ${
                activeWorker.safetyScore >= 80
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : activeWorker.safetyScore >= 65
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {activeWorker.safetyScore}/100
            </p>
          </div>
          <div className="h-9 w-px bg-slate-200 dark:bg-slate-800" />
          <div>
            <p className="text-xs font-sans text-slate-600 dark:text-slate-400">{t.casesCompleted}</p>
            <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              {activeWorker.completedCases}
            </p>
          </div>
        </div>
      </div>

      {/* Worker Selector Strip */}
      <div className="space-y-2.5">
        <p className="text-xs font-medium text-slate-600 dark:text-slate-400">{t.selectWorker}</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          {workers.map((w) => {
            const active = w.id === activeWorker.id;
            const wsConfCount = workshopMatches.filter(
              (m) => m.workshopId === w.workshopId && m.decision === 'confirmed'
            ).length;
            return (
              <button
                key={w.id}
                type="button"
                onClick={() => setSelectedWorkerId(w.id)}
                className={`flex items-center gap-3 p-3.5 rounded-xl border text-left transition-colors cursor-pointer shadow-xs dark:shadow-none ${
                  active
                    ? 'bg-amber-50/70 dark:bg-[#161F31] border-amber-500 dark:border-amber-500/70'
                    : 'bg-white dark:bg-[#111827] border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <WorkerAvatar worker={w} size={44} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-50 truncate">
                    {lang === 'uz' ? w.name : (w.nameRu || w.name)}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 truncate">{w.role[lang]}</p>
                  <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums mt-0.5">
                    <span
                      className={
                        w.safetyScore >= 80
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : w.safetyScore >= 65
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }
                    >
                      {w.safetyScore}%
                    </span>
                    <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">·</span>
                    <span className="text-slate-500">
                      {wsConfCount} {t.eqUnit}
                    </span>
                    <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">·</span>
                    <span className="text-slate-500">
                      {w.experienceYears} {t.experienceUnit}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Simulator Workspace */}
      {confirmedEquipment.length === 0 ? (
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl py-16 px-6 text-center space-y-4 shadow-xs dark:shadow-none">
          <ShieldAlert className="w-10 h-10 text-amber-600 dark:text-amber-400 mx-auto" />
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              {t.noConfirmedTitle}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
              {t.noConfirmedDesc}
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToEnterprise}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-semibold transition-colors cursor-pointer"
          >
            <span>{t.goToEnterprise}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left Column: Confirmed Equipment Assigned to Worker's Workshop */}
          <div className="xl:col-span-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {t.assignedTitle} ({confirmedEquipment.length})
              </h2>
              <span className="text-[11px] text-emerald-600 dark:text-emerald-400">
                {t.assignedHint}
              </span>
            </div>

            <div className="space-y-3">
              {confirmedEquipment.map((eq) => {
                const isSelected = eq.id === activeEq?.id;
                const readiness = activeWorker.knowledgeMap[eq.id] ?? 65;

                return (
                  <button
                    key={eq.id}
                    type="button"
                    onClick={() => handleSelectEquipment(eq)}
                    className={`w-full text-left rounded-xl border overflow-hidden transition-colors cursor-pointer shadow-xs dark:shadow-none ${
                      isSelected
                        ? 'bg-amber-50/70 dark:bg-[#161F31] border-amber-500 dark:border-amber-500/70'
                        : 'bg-white dark:bg-[#111827] border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-stretch">
                      <div className="w-24 shrink-0 bg-slate-950">
                        <EquipmentImage
                          equipment={eq}
                          alt={eq.name[lang]}
                          cadLabel={UI_TEXT[lang].cadLabel}
                          className="h-full w-full object-cover min-h-[84px]"
                        />
                      </div>
                      <div className="p-3.5 flex-1 min-w-0 space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                          <span className="text-amber-600 dark:text-amber-400 inline-flex items-center gap-1">
                            <Lock className="w-3 h-3" />
                            {eq.lotoCode}
                          </span>
                          <span
                            className={`tabular-nums font-semibold ${
                              readiness >= 80
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : readiness >= 68
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            {readiness}%
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {eq.name[lang]}
                        </p>
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-[11px] inline-flex items-center gap-1 ${
                              eq.maxSeverity === 'critical'
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-amber-600 dark:text-amber-400'
                            }`}
                          >
                            {eq.maxSeverity === 'critical' ? (
                              <ShieldAlert className="w-3 h-3" />
                            ) : (
                              <AlertTriangle className="w-3 h-3" />
                            )}
                            {SEVERITY_LABELS[eq.maxSeverity][lang]}
                          </span>
                          <div className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
                            {eq.ppe.slice(0, 3).map((p) => (
                              <PpeIcon key={p} type={p} className="w-3 h-3" />
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Column: Interactive Emergency Case + AI Instructor Chat */}
          {activeEq && (
            <div className="xl:col-span-8 space-y-6">
              <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs dark:shadow-none">
                {/* Scenario Hero Photo (always dark scrim for crisp light overlay text) */}
                <div className="relative h-52 sm:h-60 bg-slate-950">
                  <EquipmentImage
                    equipment={activeEq}
                    alt={activeEq.name[lang]}
                    cadLabel={UI_TEXT[lang].cadLabel}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B1120]/95 via-[#0B1120]/55 to-transparent" />

                  {/* Timer Bar Overlay */}
                  <div className="absolute top-4 right-4 flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0B1120]/90 border border-slate-700 font-mono tabular-nums text-xs">
                    <Clock
                      className={`w-3.5 h-3.5 ${
                        timeLeft <= 10 ? 'text-rose-400' : 'text-amber-400'
                      }`}
                    />
                    <span className="text-slate-300">{t.timerLabel}:</span>
                    <span
                      className={`font-bold text-sm ${
                        timeLeft <= 10 ? 'text-rose-400' : 'text-white'
                      }`}
                    >
                      00:{String(timeLeft).padStart(2, '0')}
                    </span>
                  </div>

                  <div className="absolute bottom-4 left-5 right-5 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-rose-400 font-medium">
                      <ShieldAlert className="w-3.5 h-3.5" />
                      <span>{activeEq.emergencyCase.hazardCategory[lang]}</span>
                      <span aria-hidden="true" className="text-slate-400">·</span>
                      <span className="font-mono text-slate-200">
                        {activeEq.emergencyCase.referenceStandard}
                      </span>
                    </div>
                    <h2 className="text-lg sm:text-xl font-bold text-white">
                      {activeEq.emergencyCase.title[lang]}
                    </h2>
                  </div>
                </div>

                {/* Scenario Text & PPE reminder */}
                <div className="p-5 sm:p-6 space-y-5">
                  <p className="text-sm sm:text-[15px] text-slate-800 dark:text-slate-200 leading-relaxed">
                    {activeEq.emergencyCase.scenario[lang]}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-400 pb-4 border-b border-slate-200 dark:border-slate-800">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                      {activeEq.ppe.map((p) => (
                        <span key={p} className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                          <PpeIcon type={p} className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                          {PPE_LABELS[p][lang]}
                        </span>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={handleRestartCase}
                      className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400 hover:text-amber-600 dark:hover:text-amber-400 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{t.restartCase}</span>
                    </button>
                  </div>

                  {timeLeft === 0 && !selectedOption && (
                    <div className="p-3.5 rounded-lg bg-rose-50 dark:bg-rose-500/10 border border-rose-300 dark:border-rose-500/30 text-xs text-rose-700 dark:text-rose-300 flex items-center justify-between gap-3">
                      <span>{t.timeUp}</span>
                      <button
                        type="button"
                        onClick={handleRestartCase}
                        className="font-semibold underline cursor-pointer"
                      >
                        {t.restartCase}
                      </button>
                    </div>
                  )}

                  {/* Choice Cards */}
                  <div className="space-y-2.5">
                    <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                      {t.chooseAction}
                    </p>
                    {activeEq.emergencyCase.options.map((opt, idx) => {
                      const letter = String.fromCharCode(65 + idx);
                      const isPicked = selectedOption?.id === opt.id;
                      const showResult = Boolean(selectedOption);

                      let borderStyle =
                        'border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600 bg-slate-50 dark:bg-[#0B1120]/60';
                      if (showResult) {
                        if (opt.isCorrect) {
                          borderStyle =
                            'border-emerald-500 dark:border-emerald-500/60 bg-emerald-50 dark:bg-emerald-500/[0.08]';
                        } else if (isPicked) {
                          borderStyle =
                            'border-rose-500 dark:border-rose-500/60 bg-rose-50 dark:bg-rose-500/[0.08]';
                        } else {
                          borderStyle =
                            'border-slate-200/70 dark:border-slate-800/60 bg-slate-50/50 dark:bg-[#0B1120]/30 opacity-60';
                        }
                      }

                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={Boolean(selectedOption)}
                          onClick={() => handleChooseOption(opt)}
                          className={`w-full p-4 rounded-lg border text-left flex items-start gap-3 transition-colors ${borderStyle} ${
                            selectedOption ? 'cursor-default' : 'cursor-pointer'
                          }`}
                        >
                          <span className="font-mono text-xs font-bold text-amber-600 dark:text-amber-400 mt-0.5 shrink-0 w-5">
                            {letter}.
                          </span>
                          <span className="text-sm text-slate-900 dark:text-slate-100 leading-relaxed flex-1">
                            {opt.text[lang]}
                          </span>
                          {showResult && opt.isCorrect && (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                          )}
                          {showResult && isPicked && !opt.isCorrect && (
                            <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Detailed Safety Feedback */}
                  {selectedOption && (
                    <div
                      className={`p-4 rounded-lg border space-y-1.5 ${
                        selectedOption.isCorrect
                          ? 'bg-emerald-50 dark:bg-emerald-500/[0.07] border-emerald-300 dark:border-emerald-500/35'
                          : 'bg-rose-50 dark:bg-rose-500/[0.07] border-rose-300 dark:border-rose-500/35'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
                        <span
                          className={
                            selectedOption.isCorrect
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-rose-700 dark:text-rose-400'
                          }
                        >
                          {selectedOption.isCorrect ? t.verdictSafe : t.verdictUnsafe}
                        </span>
                        <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                          {t.scoreChange}:{' '}
                          <span
                            className={
                              selectedOption.scoreDelta >= 0
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-rose-600 dark:text-rose-400'
                            }
                          >
                            {selectedOption.scoreDelta >= 0 ? '+' : ''}
                            {selectedOption.scoreDelta}
                          </span>
                        </span>
                      </div>
                      <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                        {selectedOption.feedback[lang]}
                      </p>
                      <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 pt-1">
                        {activeEq.emergencyCase.referenceStandard}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* AI Instructor Free-Text Answer & Q&A Box */}
              <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4 shadow-xs dark:shadow-none">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 inline-flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    {t.askInstructorTitle}
                  </h3>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleSendChat(t.quickQuestion1)}
                      className="text-[11px] text-slate-700 dark:text-slate-300 hover:text-amber-600 dark:hover:text-amber-400 bg-slate-50 dark:bg-transparent border border-slate-200 dark:border-slate-700 hover:border-amber-500/50 rounded-md px-2.5 py-1 transition-colors cursor-pointer"
                    >
                      {t.quickQuestion1}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSendChat(t.quickQuestion2)}
                      className="text-[11px] text-slate-700 dark:text-slate-300 hover:text-amber-600 dark:hover:text-amber-400 bg-slate-50 dark:bg-transparent border border-slate-200 dark:border-slate-700 hover:border-amber-500/50 rounded-md px-2.5 py-1 transition-colors cursor-pointer"
                    >
                      {t.quickQuestion2}
                    </button>
                  </div>
                </div>

                {chatHistory.length > 0 && (
                  <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                    {chatHistory.map((msg) => (
                      <div
                        key={msg.id}
                        className={`p-3.5 rounded-lg text-xs leading-relaxed ${
                          msg.sender === 'worker'
                            ? 'bg-slate-100 dark:bg-slate-800/80 text-slate-900 dark:text-slate-100 ml-8'
                            : 'bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 mr-4'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1 text-[11px]">
                          <span className="font-medium text-slate-600 dark:text-slate-400">
                            {msg.sender === 'worker'
                              ? lang === 'uz'
                                ? activeWorker.name
                                : activeWorker.nameRu || activeWorker.name
                              : t.instructorName}
                          </span>
                          <div className="flex items-center gap-2 font-mono tabular-nums">
                            {msg.verdict && (
                              <span
                                className={
                                  msg.verdict === 'safe'
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : msg.verdict === 'unsafe'
                                    ? 'text-rose-600 dark:text-rose-400'
                                    : 'text-amber-600 dark:text-amber-400'
                                }
                              >
                                {msg.verdict === 'safe'
                                  ? t.verdictSafe
                                  : msg.verdict === 'unsafe'
                                  ? t.verdictUnsafe
                                  : t.verdictPartial}
                              </span>
                            )}
                            {msg.scoreDelta !== undefined && (
                              <span
                                className={
                                  msg.scoreDelta > 0
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : 'text-rose-600 dark:text-rose-400'
                                }
                              >
                                {msg.scoreDelta > 0 ? '+' : ''}
                                {msg.scoreDelta}
                              </span>
                            )}
                            <span className="text-slate-500">{msg.timestamp}</span>
                          </div>
                        </div>
                        <p>{msg.text}</p>
                        {msg.citations && msg.citations.length > 0 && (
                          <p className="text-[11px] font-mono text-amber-700 dark:text-amber-400/80 mt-1.5">
                            {msg.citations.join(' · ')}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSendChat();
                  }}
                  className="flex items-center gap-2.5"
                >
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder={t.chatPlaceholder}
                    className="flex-1 px-3.5 py-2.5 text-xs bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-amber-500/70"
                  />
                  <button
                    type="submit"
                    disabled={!chatInput.trim()}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 text-xs font-semibold transition-colors cursor-pointer shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{t.sendAnswer}</span>
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Live Chart.js "Sex × Uskuna × Xavf" Knowledge Map */}
      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-5 shadow-xs dark:shadow-none">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">{t.chartTitle}</h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{t.chartSubtitle}</p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 rounded-lg self-start">
            <button
              type="button"
              onClick={() => setChartMode('workshop')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                chartMode === 'workshop'
                  ? 'bg-white dark:bg-slate-800 text-amber-600 dark:text-amber-400 shadow-xs dark:shadow-none'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {t.chartModeWorkshop}
            </button>
            <button
              type="button"
              onClick={() => setChartMode('worker')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                chartMode === 'worker'
                  ? 'bg-white dark:bg-slate-800 text-amber-600 dark:text-amber-400 shadow-xs dark:shadow-none'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {t.chartModeWorker}
            </button>
          </div>
        </div>

        <div className="relative h-72 w-full">
          <canvas ref={chartCanvasRef} />
        </div>
      </div>
    </section>
  );
}
