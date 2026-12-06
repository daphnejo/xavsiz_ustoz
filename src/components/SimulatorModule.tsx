import { useEffect, useMemo, useRef, useState } from 'react';
import Chart from 'chart.js/auto';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  Loader2,
  Lock,
  MessageSquare,
  RotateCcw,
  Send,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { PPE_LABELS, SEVERITY_LABELS, UI_TEXT } from '../data/i18n';
import {
  getMissionForEquipment,
  SIM_3D_UI,
  type CameraPresetId,
  type HotspotId,
} from '../data/missions3d';
import type {
  ChatMessage,
  Equipment,
  Lang,
  Worker,
  Workshop,
  WorkshopMatch,
} from '../types';
import { askSafetyMentorWithGemini } from '../utils/geminiClient';
import {
  playHazardAlarm,
  playPadlockClick,
  playPowerDown,
  playSuccessChime,
} from '../utils/soundEffects';
import { speakAiText, stopAiSpeech } from '../utils/voiceEngine';
import { EquipmentImage, PpeIcon, WorkerAvatar } from './EquipmentVisual';
import { MachineSimulator3D } from './MachineSimulator3D';
import {
  PPE_ORDER,
  PpeDressingSimulator3D,
  type PpeFeedbackState,
  type PpeStepId,
} from './PpeDressingSimulator3D';

interface SimulatorModuleProps {
  lang: Lang;
  theme: 'dark' | 'light';
  equipment: Equipment[];
  workshops: Workshop[];
  workshopMatches: WorkshopMatch[];
  workers: Worker[];
  focusWorkshopId?: string | null;
  focusEquipmentId?: string | null;
  onFocusHandled?: () => void;
  onEvaluateWorker: (
    workerId: string,
    equipmentId: string,
    scoreDelta: number,
    isSafe: boolean,
    summary: string
  ) => void;
  onGoToEnterprise: () => void;
}

interface MissionFeedback {
  tone: 'danger' | 'warning' | 'step' | 'success';
  title: string;
  message: string;
  scoreDelta?: number;
}

export function SimulatorModule({
  lang,
  theme,
  equipment,
  workshops,
  workshopMatches,
  workers,
  focusWorkshopId,
  focusEquipmentId,
  onFocusHandled,
  onEvaluateWorker,
  onGoToEnterprise,
}: SimulatorModuleProps) {
  const t = UI_TEXT[lang].simulator;
  const ui3d = SIM_3D_UI[lang];

  const [selectedWorkerId, setSelectedWorkerId] = useState<string>(workers[0]?.id || 'w_alisher');
  const [selectedEqId, setSelectedEqId] = useState<string>('');

  // 3D LOTO Mission state
  const [powerOff, setPowerOff] = useState(false);
  const [lotoLocked, setLotoLocked] = useState(false);
  const [hazardCleared, setHazardCleared] = useState(false);
  const [mistakes, setMistakes] = useState(0);
  const [feedback, setFeedback] = useState<MissionFeedback | null>(null);
  const [flashAlarm, setFlashAlarm] = useState(false);
  const [shakeVersion, setShakeVersion] = useState(0);

  // Two-stage 3D Training Flow: Stage 1 (PPE Dressing) -> Stage 2 (3D Machine & LOTO)
  const [simStage, setSimStage] = useState<'ppe' | 'loto'>('ppe');
  const [equippedPpe, setEquippedPpe] = useState<PpeStepId[]>([]);
  const [ppeErrorItemId, setPpeErrorItemId] = useState<PpeStepId | null>(null);
  const [ppeErrorVersion, setPpeErrorVersion] = useState(0);
  const [ppeFeedback, setPpeFeedback] = useState<PpeFeedbackState | null>(null);
  const [transitioningToStage2, setTransitioningToStage2] = useState(false);
  const [ppeBonusAwarded, setPpeBonusAwarded] = useState(false);
  const stage2TimerRef = useRef<number | null>(null);
  const stage2SwoopRef = useRef<number | null>(null);

  // Camera & audio dock state
  const [activePreset, setActivePreset] = useState<CameraPresetId>('overview');
  const [presetVersion, setPresetVersion] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Timer
  const [timeLeft, setTimeLeft] = useState<number>(90);
  const [timerActive, setTimerActive] = useState<boolean>(true);

  // AI Mentor Chat & Chart.js
  const [chatInput, setChatInput] = useState<string>('');
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [isMentorThinking, setIsMentorThinking] = useState<boolean>(false);
  const [chartMode, setChartMode] = useState<'workshop' | 'worker'>('workshop');

  const flashTimerRef = useRef<number | null>(null);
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

  const resetMissionState = (limitSec = 90) => {
    setPowerOff(false);
    setLotoLocked(false);
    setHazardCleared(false);
    setMistakes(0);
    setFeedback(null);
    setFlashAlarm(false);
    setActivePreset('overview');
    setPresetVersion((v) => v + 1);
    setTimeLeft(limitSec);
    setTimerActive(true);
  };

  // If navigated from Home with a specific machine, jump to its confirmed workshop
  useEffect(() => {
    if (!focusEquipmentId) return;
    const confirmedMatch = workshopMatches.find(
      (m) => m.equipmentId === focusEquipmentId && m.decision === 'confirmed'
    );
    if (!confirmedMatch) return;
    const matchWorker = workers.find((w) => w.workshopId === confirmedMatch.workshopId);
    if (matchWorker && matchWorker.id !== selectedWorkerId) {
      setSelectedWorkerId(matchWorker.id);
    }
  }, [focusEquipmentId, workshopMatches, workers, selectedWorkerId]);

  // Keep selectedEqId valid in real time & honor focusEquipmentId once available
  useEffect(() => {
    if (confirmedEquipment.length === 0) {
      setSelectedEqId('');
      return;
    }
    if (focusEquipmentId) {
      const targetEq = confirmedEquipment.find((e) => e.id === focusEquipmentId);
      if (targetEq) {
        const nextMission = getMissionForEquipment(
          targetEq.id,
          targetEq.name.uz,
          targetEq.name.ru
        );
        setSelectedEqId(targetEq.id);
        resetMissionState(nextMission.timeLimitSec);
        setChatHistory([]);
        onFocusHandled?.();
        return;
      }
    }
    if (!confirmedEquipment.some((e) => e.id === selectedEqId)) {
      const nextEq = confirmedEquipment[0];
      const nextMission = getMissionForEquipment(nextEq.id, nextEq.name.uz, nextEq.name.ru);
      setSelectedEqId(nextEq.id);
      resetMissionState(nextMission.timeLimitSec);
      setChatHistory([]);
    }
  }, [confirmedEquipment, selectedEqId, focusEquipmentId, onFocusHandled]);

  const activeEq = useMemo(
    () => confirmedEquipment.find((e) => e.id === selectedEqId) || null,
    [confirmedEquipment, selectedEqId]
  );

  const activeMission = useMemo(() => {
    if (!activeEq) return null;
    return getMissionForEquipment(activeEq.id, activeEq.name.uz, activeEq.name.ru);
  }, [activeEq]);

  // Countdown Timer (runs only in Stage 2: 3D LOTO Machine Simulator)
  useEffect(() => {
    if (!activeEq || !timerActive || hazardCleared || simStage !== 'loto') return;
    if (timeLeft <= 0) {
      setTimerActive(false);
      return;
    }
    const id = window.setInterval(() => {
      setTimeLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeEq, timerActive, hazardCleared, timeLeft, simStage]);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
      if (stage2TimerRef.current) window.clearTimeout(stage2TimerRef.current);
      if (stage2SwoopRef.current) window.clearTimeout(stage2SwoopRef.current);
      stopAiSpeech();
    };
  }, []);

  const clearStage2Timers = () => {
    if (stage2TimerRef.current) {
      window.clearTimeout(stage2TimerRef.current);
      stage2TimerRef.current = null;
    }
    if (stage2SwoopRef.current) {
      window.clearTimeout(stage2SwoopRef.current);
      stage2SwoopRef.current = null;
    }
  };

  const triggerSmoothStage2Transition = () => {
    clearStage2Timers();
    setTransitioningToStage2(true);
    stage2TimerRef.current = window.setTimeout(() => {
      setTransitioningToStage2(false);
      setSimStage('loto');
      setActivePreset('overview');
      setPresetVersion((v) => v + 1);
    }, 520);
  };

  const handleResetPpe = () => {
    clearStage2Timers();
    stopAiSpeech();
    setEquippedPpe([]);
    setPpeErrorItemId(null);
    setPpeFeedback(null);
    setTransitioningToStage2(false);
    setSimStage('ppe');
  };

  const handleAttemptEquipPpe = (id: PpeStepId) => {
    if (equippedPpe.includes(id)) return;
    const expectedId = PPE_ORDER[equippedPpe.length];

    if (id !== expectedId) {
      playHazardAlarm(soundEnabled);
      setPpeErrorItemId(id);
      setPpeErrorVersion((v) => v + 1);

      let errMsgUz = '';
      let errMsgRu = '';

      if (id === 'gloves_boots' && (!equippedPpe.includes('helmet') || !equippedPpe.includes('goggles_respirator'))) {
        errMsgUz =
          'XATO TARTIB! Avval dielektrik qölqopni kiysangiz, kaska va respiratorni töğri taqiş qiyinlaşadi. Avval kaskadan boşlang!';
        errMsgRu =
          'НЕВЕРНЫЙ ПОРЯДОК! Если сначала надеть диэлектрические перчатки, правильно закрепить каску и респиратор будет невозможно. Начните с каски!';
      } else if (id === 'gloves_boots') {
        errMsgUz =
          'XATO TARTIB! Qalin dielektrik qölqop bilan quloqçinni sozlaş qiyin. Avval şovqinga qarşi quloqçinni taqing!';
        errMsgRu =
          'НЕВЕРНЫЙ ПОРЯДОК! В толстых диэлектрических перчатках трудно отрегулировать наушники. Сначала наденьте наушники!';
      } else if (expectedId === 'helmet') {
        errMsgUz =
          'XATO TARTIB! Birinçi navbatda himoya kaskasini (#F59E0B) kiyiş şart — u boşni va keyingi közoynak/quloqçin tizimini himoyalaydi.';
        errMsgRu =
          'НЕВЕРНЫЙ ПОРЯДОК! Первой всегда надевается защитная каска (#F59E0B) — она защищает голову и задаёт посадку остальных СИЗ.';
      } else if (expectedId === 'goggles_respirator') {
        errMsgUz =
          'XATO TARTIB! Quloqçindan oldin himoya közoynagi va FFP3 respiratorni taqing, çunki tasma quloqçin ostidan ötişi kerak!';
        errMsgRu =
          'НЕВЕРНЫЙ ПОРЯДОК! До наушников наденьте очки и респиратор FFP3, чтобы их ремешки плотно прилегали под чашками наушников!';
      } else {
        errMsgUz =
          'XATO TARTIB! Tartib: 1. Kaska → 2. Közoynak & Respirator → 3. Quloqçin → 4. Dielektrik qölqop & Etik.';
        errMsgRu =
          'НЕВЕРНЫЙ ПОРЯДОК! Порядок: 1. Каска → 2. Очки и респиратор → 3. Наушники → 4. Диэл. перчатки и ботинки.';
      }

      const msg = lang === 'uz' ? errMsgUz : errMsgRu;
      setPpeFeedback({
        tone: 'error',
        title: lang === 'uz' ? 'XATO TARTIB · AI Ogohlantiriş' : 'НЕВЕРНЫЙ ПОРЯДОК · Предупреждение AI',
        message: msg,
      });
      if (soundEnabled) {
        speakAiText(msg, lang);
      }
      return;
    }

    // Correct order!
    const nextEquipped = [...equippedPpe, id];
    setEquippedPpe(nextEquipped);
    setPpeErrorItemId(null);

    if (nextEquipped.length < 4) {
      playPadlockClick(soundEnabled);
      const stepNotes: Record<PpeStepId, { uz: string; ru: string }> = {
        helmet: {
          uz: '1/4 ✓ Himoya kaskasi kiyildi! Endi közoynak va FFP3 respiratorni taqing.',
          ru: '1/4 ✓ Защитная каска надета! Теперь наденьте очки и респиратор FFP3.',
        },
        goggles_respirator: {
          uz: '2/4 ✓ Közoynak va respirator mahkamlandi! Endi şovqinga qarşi quloqçinni taqing.',
          ru: '2/4 ✓ Очки и респиратор закреплены! Теперь наденьте противошумные наушники.',
        },
        earmuffs: {
          uz: '3/4 ✓ Quloqçin taqildi! Oxirgi qadam: dielektrik qölqop va maxsus etikni kiying.',
          ru: '3/4 ✓ Наушники надеты! Последний шаг: наденьте диэлектрические перчатки и ботинки.',
        },
        gloves_boots: { uz: '', ru: '' },
      };
      const note = stepNotes[id][lang];
      setPpeFeedback({
        tone: 'step',
        title:
          lang === 'uz'
            ? `Töğri qadam (${nextEquipped.length}/4)`
            : `Верный шаг (${nextEquipped.length}/4)`,
        message: note,
      });
      if (soundEnabled) {
        speakAiText(note, lang);
      }
    } else {
      // All 4 PPE items worn in exact order!
      playSuccessChime(soundEnabled);
      const doneMsg =
        lang === 'uz'
          ? 'PPE 100% Tayyor! Barça himoya vositalari töğri tartibda kiyildi. 2-bosqiç: 3D Stanok & LOTO simulyatsiyasi oçildi!'
          : 'СИЗ готовы на 100%! Все средства защиты надеты в верном порядке. Этап 2: 3D-симулятор станка и LOTO открыт!';
      setPpeFeedback({
        tone: 'success',
        title: lang === 'uz' ? 'PPE 100% Tayyor! · +5 ball' : 'СИЗ готовы на 100%! · +5 баллов',
        message: doneMsg,
      });
      if (soundEnabled) {
        speakAiText(doneMsg, lang);
      }
      if (!ppeBonusAwarded && activeEq) {
        setPpeBonusAwarded(true);
        onEvaluateWorker(
          activeWorker.id,
          activeEq.id,
          5,
          true,
          lang === 'uz'
            ? '3D PPE kiyiş tartibi: 4/4 töğri (+5)'
            : '3D-надевание СИЗ: 4/4 верно (+5)'
        );
      }
      // Smoothly swoop camera into Stage 2 after brief celebration
      clearStage2Timers();
      stage2SwoopRef.current = window.setTimeout(() => {
        triggerSmoothStage2Transition();
      }, 1750);
    }
  };

  const triggerAlarmFlash = () => {
    setFlashAlarm(true);
    setShakeVersion((v) => v + 1);
    if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
    flashTimerRef.current = window.setTimeout(() => setFlashAlarm(false), 620);
  };

  const handleSelectEquipment = (eq: Equipment) => {
    const nextMission = getMissionForEquipment(eq.id, eq.name.uz, eq.name.ru);
    setSelectedEqId(eq.id);
    resetMissionState(nextMission.timeLimitSec);
    setChatHistory([]);
  };

  const handleSelectPreset = (preset: CameraPresetId) => {
    setActivePreset(preset);
    setPresetVersion((v) => v + 1);
  };

  const handleRestartCase = () => {
    if (!activeMission) return;
    resetMissionState(activeMission.timeLimitSec);
  };

  // Interactive 3D Hotspot Sequence Evaluator
  const handleHotspotClick = (id: HotspotId) => {
    if (!activeEq || !activeMission || hazardCleared) return;

    const workerLabel =
      lang === 'uz' ? activeWorker.name : activeWorker.nameRu || activeWorker.name;

    if (id === 'power') {
      if (powerOff) return;
      setPowerOff(true);
      playPowerDown(soundEnabled);
      setFeedback({
        tone: 'step',
        title: `${ui3d.stepPrefix} 1/3 · ${ui3d.stepSuccessTitle}`,
        message: activeMission.hotspots.power.successNote[lang],
      });
      return;
    }

    if (id === 'loto') {
      if (lotoLocked) return;
      if (!powerOff) {
        // Tried to attach LOTO padlock while machine is still energized
        playHazardAlarm(soundEnabled);
        triggerAlarmFlash();
        setMistakes((m) => m + 1);
        setFeedback({
          tone: 'warning',
          title: ui3d.warningAlertTitle,
          message: activeMission.errors.lotoWhilePowered[lang],
          scoreDelta: -10,
        });
        onEvaluateWorker(
          activeWorker.id,
          activeEq.id,
          -10,
          false,
          `${workerLabel} (3D LOTO) → ${activeEq.modelCode} (-10)`
        );
        return;
      }

      setLotoLocked(true);
      playPadlockClick(soundEnabled);
      setFeedback({
        tone: 'step',
        title: `${ui3d.stepPrefix} 2/3 · ${ui3d.stepSuccessTitle}`,
        message: activeMission.hotspots.loto.successNote[lang],
      });
      return;
    }

    if (id === 'hazard') {
      if (!powerOff) {
        // Critical lethal mistake: reached into moving energized chamber!
        playHazardAlarm(soundEnabled);
        triggerAlarmFlash();
        setMistakes((m) => m + 1);
        setFeedback({
          tone: 'danger',
          title: ui3d.dangerAlertTitle,
          message: activeMission.errors.hazardWhilePowered[lang],
          scoreDelta: -20,
        });
        onEvaluateWorker(
          activeWorker.id,
          activeEq.id,
          -20,
          false,
          `${workerLabel} (3D XAVF!) → ${activeEq.modelCode} (-20)`
        );
        return;
      }

      if (!lotoLocked) {
        // Critical mistake: power OFF but forgot personal red LOTO padlock
        playHazardAlarm(soundEnabled);
        triggerAlarmFlash();
        setMistakes((m) => m + 1);
        setFeedback({
          tone: 'danger',
          title: ui3d.dangerAlertTitle,
          message: activeMission.errors.hazardWithoutLoto[lang],
          scoreDelta: -20,
        });
        onEvaluateWorker(
          activeWorker.id,
          activeEq.id,
          -20,
          false,
          `${workerLabel} (LOTO yöq!) → ${activeEq.modelCode} (-20)`
        );
        return;
      }

      // Safe 3-step completion!
      setHazardCleared(true);
      setTimerActive(false);
      playSuccessChime(soundEnabled);
      setFeedback({
        tone: 'success',
        title: activeMission.completionTitle[lang],
        message: activeMission.completionMessage[lang],
        scoreDelta: 25,
      });
      onEvaluateWorker(
        activeWorker.id,
        activeEq.id,
        25,
        true,
        `${workerLabel} (3D LOTO ✓) → ${activeEq.modelCode} (+25)`
      );
    }
  };

  const handleSendChat = async (textOverride?: string) => {
    const text = (textOverride ?? chatInput).trim();
    if (!text || !activeEq || isMentorThinking) return;

    const eqSnapshot = activeEq;
    const workerSnapshot = activeWorker;
    const missionSnapshot = { powerOff, lotoLocked, hazardCleared, mistakes };

    const now = new Date();
    const ts = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    const userMsg: ChatMessage = {
      id: `msg_u_${Date.now()}`,
      sender: 'worker',
      text,
      timestamp: ts,
    };

    setChatHistory((prev) => [...prev, userMsg]);
    setChatInput('');
    setIsMentorThinking(true);

    try {
      const result = await askSafetyMentorWithGemini(text, eqSnapshot, lang, missionSnapshot);
      const replyTime = new Date();
      const replyTs = `${String(replyTime.getHours()).padStart(2, '0')}:${String(
        replyTime.getMinutes()
      ).padStart(2, '0')}`;

      const botMsg: ChatMessage = {
        id: `msg_b_${Date.now() + 1}`,
        sender: 'instructor',
        text: result.reply,
        verdict: result.verdict,
        citations: result.citations,
        scoreDelta: result.scoreDelta !== 0 ? result.scoreDelta : undefined,
        timestamp: replyTs,
      };

      setChatHistory((prev) => [...prev, botMsg]);

      if (result.scoreDelta !== 0) {
        onEvaluateWorker(
          workerSnapshot.id,
          eqSnapshot.id,
          result.scoreDelta,
          result.scoreDelta > 0,
          `${workerSnapshot.name} (AI) → ${eqSnapshot.modelCode} (${
            result.scoreDelta > 0 ? '+' : ''
          }${result.scoreDelta})`
        );
      }
    } finally {
      setIsMentorThinking(false);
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

  const completedStepsCount = (powerOff ? 1 : 0) + (lotoLocked ? 1 : 0) + (hazardCleared ? 1 : 0);

  return (
    <section className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div className="space-y-1.5">
          <p className="text-xs font-mono text-amber-600 dark:text-amber-400 tracking-wide">
            {t.kicker} · {ui3d.missionBadge}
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

      {/* Main 3D Simulator Workspace */}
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

          {/* Right Column: Interactive 3D Machine Safety Simulator + AI Mentor Chat */}
          {activeEq && activeMission && (
            <div className="xl:col-span-8 space-y-6">
              <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs dark:shadow-none">
                {/* Two-Stage 3D Training Stepper Bar */}
                <div className="grid grid-cols-1 sm:grid-cols-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D1424]">
                  <button
                    type="button"
                    onClick={() => {
                      clearStage2Timers();
                      setTransitioningToStage2(false);
                      setSimStage('ppe');
                    }}
                    className={`flex items-center justify-between gap-2 px-4 py-3 text-left border-b sm:border-b-0 sm:border-r border-slate-200 dark:border-slate-800 transition-colors cursor-pointer ${
                      simStage === 'ppe'
                        ? 'bg-amber-500/12 dark:bg-amber-500/15 border-l-2 border-l-amber-500'
                        : 'hover:bg-slate-100 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                        {lang === 'uz' ? 'BOSQIÇ 1' : 'ЭТАП 1'}
                      </p>
                      <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-50 truncate">
                        {lang === 'uz'
                          ? '3D Himoya Vositalarini Kiyiş (PPE)'
                          : '3D-надевание СИЗ'}
                      </p>
                    </div>
                    <span
                      className={`font-mono text-[11px] font-bold px-2 py-0.5 rounded-md border shrink-0 ${
                        equippedPpe.length === 4
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35'
                          : 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/35'
                      }`}
                    >
                      {equippedPpe.length === 4 ? '4/4 ✓' : `${equippedPpe.length}/4`}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (equippedPpe.length < 4) {
                        playHazardAlarm(soundEnabled);
                        const lockMsg =
                          lang === 'uz'
                            ? '2-bosqiç qulflangan! Stanokka yaqinlaşişdan oldin barça 4 ta himoya vositasini töğri tartibda kiying.'
                            : 'Этап 2 заблокирован! Перед подходом к станку наденьте все 4 СИЗ в верном порядке.';
                        setPpeFeedback({
                          tone: 'error',
                          title:
                            lang === 'uz'
                              ? 'Stanokka kiriş taqiqlangan'
                              : 'Допуск к станку закрыт',
                          message: lockMsg,
                        });
                        if (soundEnabled) speakAiText(lockMsg, lang);
                        return;
                      }
                      setSimStage('loto');
                    }}
                    className={`flex items-center justify-between gap-2 px-4 py-3 text-left transition-colors ${
                      equippedPpe.length < 4
                        ? 'opacity-70 cursor-not-allowed'
                        : simStage === 'loto'
                        ? 'bg-emerald-500/12 dark:bg-emerald-500/15 border-l-2 border-l-emerald-500 cursor-pointer'
                        : 'hover:bg-slate-100 dark:hover:bg-slate-800/40 cursor-pointer'
                    }`}
                  >
                    <div className="min-w-0">
                      <p
                        className={`text-[10px] font-mono font-bold uppercase tracking-wider ${
                          equippedPpe.length === 4
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-400'
                        }`}
                      >
                        {lang === 'uz' ? 'BOSQIÇ 2' : 'ЭТАП 2'}
                      </p>
                      <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-50 truncate">
                        {lang === 'uz'
                          ? '3D Stanok & LOTO Simulyatsiyasi'
                          : '3D-станок и LOTO-симуляция'}
                      </p>
                    </div>
                    {equippedPpe.length < 4 ? (
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 shrink-0">
                        <Lock className="w-3 h-3" />
                        <span>{lang === 'uz' ? 'Qulflangan' : 'Закрыто'}</span>
                      </span>
                    ) : (
                      <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/35 shrink-0">
                        {completedStepsCount}/3
                      </span>
                    )}
                  </button>
                </div>

                {simStage === 'ppe' ? (
                  <PpeDressingSimulator3D
                    lang={lang}
                    theme={theme}
                    machineName={activeEq.name[lang]}
                    equipped={equippedPpe}
                    errorItemId={ppeErrorItemId}
                    errorVersion={ppeErrorVersion}
                    feedback={ppeFeedback}
                    soundEnabled={soundEnabled}
                    transitioningToStage2={transitioningToStage2}
                    onAttemptEquip={handleAttemptEquipPpe}
                    onToggleSound={() => setSoundEnabled((v) => !v)}
                    onReset={handleResetPpe}
                    onProceedToStage2={triggerSmoothStage2Transition}
                  />
                ) : (
                  <>
                {/* Real-Time Interactive Three.js 3D Viewport (Stage 2) */}
                <MachineSimulator3D
                  equipment={activeEq}
                  mission={activeMission}
                  lang={lang}
                  theme={theme}
                  powerOff={powerOff}
                  lotoLocked={lotoLocked}
                  hazardCleared={hazardCleared}
                  timeLeft={timeLeft}
                  timerLabel={t.timerLabel}
                  soundEnabled={soundEnabled}
                  activePreset={activePreset}
                  presetVersion={presetVersion}
                  flashAlarm={flashAlarm}
                  shakeVersion={shakeVersion}
                  cadLabel={UI_TEXT[lang].cadLabel}
                  onHotspotClick={handleHotspotClick}
                  onSelectPreset={handleSelectPreset}
                  onToggleSound={() => setSoundEnabled((v) => !v)}
                  onReset={handleRestartCase}
                />

                {/* Mission Objective, 3-Step Interactive Checklist & AI Mentor Feedback */}
                <div className="p-5 sm:p-6 space-y-5 border-t border-slate-200 dark:border-slate-800">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-500 dark:text-slate-400">
                        <span className="text-amber-600 dark:text-amber-400 font-semibold">
                          {completedStepsCount}/3
                        </span>
                        <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">·</span>
                        <span>{activeMission.referenceStandard}</span>
                        {mistakes > 0 && (
                          <>
                            <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">·</span>
                            <span className="text-rose-600 dark:text-rose-400">
                              {ui3d.mistakesLabel}: {mistakes}
                            </span>
                          </>
                        )}
                      </div>
                      <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
                        {activeMission.title[lang]}
                      </h2>
                    </div>

                    {hazardCleared && (
                      <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-400/60 dark:border-emerald-500/40 text-emerald-700 dark:text-emerald-300 text-xs font-mono font-semibold">
                        <Award className="w-4 h-4" />
                        <span>{ui3d.missionCompleteBadge}</span>
                      </div>
                    )}
                  </div>

                  <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                    {activeMission.objective[lang]}
                  </p>

                  {/* 3-Step LOTO Sequence Tracker (click any step to guide camera directly to hotspot) */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {(
                      [
                        {
                          id: 'power' as const,
                          done: powerOff,
                          next: !powerOff,
                          preset: 'loto' as const,
                        },
                        {
                          id: 'loto' as const,
                          done: lotoLocked,
                          next: powerOff && !lotoLocked,
                          preset: 'loto' as const,
                        },
                        {
                          id: 'hazard' as const,
                          done: hazardCleared,
                          next: powerOff && lotoLocked && !hazardCleared,
                          preset: 'hazard' as const,
                        },
                      ] as const
                    ).map((s) => {
                      const cfg = activeMission.hotspots[s.id];
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => handleSelectPreset(s.preset)}
                          title={ui3d.clickToInspect}
                          className={`p-3.5 rounded-lg border text-left transition-colors cursor-pointer space-y-1 ${
                            s.done
                              ? 'bg-emerald-50 dark:bg-emerald-500/[0.08] border-emerald-400/70 dark:border-emerald-500/45'
                              : s.next
                              ? 'bg-amber-50 dark:bg-amber-500/[0.08] border-amber-400 dark:border-amber-500/60'
                              : 'bg-slate-50 dark:bg-[#0B1120]/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                            <span
                              className={
                                s.done
                                  ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                                  : s.next
                                  ? 'text-amber-700 dark:text-amber-400 font-semibold'
                                  : 'text-slate-500'
                              }
                            >
                              {ui3d.stepPrefix} {cfg.stepNumber}
                            </span>
                            {s.done ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                            ) : (
                              <span
                                className={`text-[10px] ${
                                  s.next
                                    ? 'text-amber-700 dark:text-amber-400'
                                    : 'text-slate-400 dark:text-slate-500'
                                }`}
                              >
                                {s.next ? ui3d.activeTarget : ui3d.lockedStep}
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                            {s.done ? cfg.doneLabel[lang] : cfg.shortStep[lang]}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  {/* Time Up Banner */}
                  {timeLeft === 0 && !hazardCleared && (
                    <div className="p-3.5 rounded-lg bg-rose-50 dark:bg-rose-500/10 border border-rose-300 dark:border-rose-500/30 text-xs text-rose-700 dark:text-rose-300 flex items-center justify-between gap-3">
                      <span>{t.timeUp}</span>
                      <button
                        type="button"
                        onClick={handleRestartCase}
                        className="font-semibold underline cursor-pointer"
                      >
                        {ui3d.replayMission}
                      </button>
                    </div>
                  )}

                  {/* AI Mentor Live Consequence / Feedback Banner */}
                  {feedback && (
                    <div
                      className={`p-4 rounded-lg border space-y-1.5 ${
                        feedback.tone === 'danger'
                          ? 'bg-rose-50 dark:bg-rose-500/10 border-rose-400 dark:border-rose-500/50'
                          : feedback.tone === 'warning'
                          ? 'bg-amber-50 dark:bg-amber-500/10 border-amber-400 dark:border-amber-500/45'
                          : feedback.tone === 'success'
                          ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-400 dark:border-emerald-500/50'
                          : 'bg-sky-50 dark:bg-sky-500/[0.08] border-sky-300 dark:border-sky-500/40'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
                        <span
                          className={`inline-flex items-center gap-1.5 ${
                            feedback.tone === 'danger'
                              ? 'text-rose-700 dark:text-rose-400'
                              : feedback.tone === 'warning'
                              ? 'text-amber-800 dark:text-amber-300'
                              : feedback.tone === 'success'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-sky-700 dark:text-sky-300'
                          }`}
                        >
                          {feedback.tone === 'danger' ? (
                            <XCircle className="w-4 h-4 shrink-0" />
                          ) : feedback.tone === 'warning' ? (
                            <AlertTriangle className="w-4 h-4 shrink-0" />
                          ) : (
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                          )}
                          <span>{feedback.title}</span>
                        </span>

                        {feedback.scoreDelta !== undefined && (
                          <span
                            className={`font-mono tabular-nums font-bold ${
                              feedback.scoreDelta > 0
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-rose-700 dark:text-rose-400'
                            }`}
                          >
                            {feedback.scoreDelta > 0 ? `+${feedback.scoreDelta}` : feedback.scoreDelta}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed">
                        {feedback.message}
                      </p>
                      {feedback.tone === 'success' && (
                        <div className="pt-2">
                          <button
                            type="button"
                            onClick={handleRestartCase}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>{ui3d.replayMission}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Required PPE Footer Strip */}
                  <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-400 pt-3 border-t border-slate-200 dark:border-slate-800">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                      {activeEq.ppe.map((p) => (
                        <span
                          key={p}
                          className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300"
                        >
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
                </div>
                  </>
                )}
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
                      disabled={isMentorThinking}
                      onClick={() => handleSendChat(t.quickQuestion1)}
                      className="text-[11px] text-slate-700 dark:text-slate-300 hover:text-amber-600 dark:hover:text-amber-400 bg-slate-50 dark:bg-transparent border border-slate-200 dark:border-slate-700 hover:border-amber-500/50 rounded-md px-2.5 py-1 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {t.quickQuestion1}
                    </button>
                    <button
                      type="button"
                      disabled={isMentorThinking}
                      onClick={() => handleSendChat(t.quickQuestion2)}
                      className="text-[11px] text-slate-700 dark:text-slate-300 hover:text-amber-600 dark:hover:text-amber-400 bg-slate-50 dark:bg-transparent border border-slate-200 dark:border-slate-700 hover:border-amber-500/50 rounded-md px-2.5 py-1 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {t.quickQuestion2}
                    </button>
                  </div>
                </div>

                {(chatHistory.length > 0 || isMentorThinking) && (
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
                    {isMentorThinking && (
                      <div className="p-3 rounded-lg text-xs bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 mr-4 inline-flex items-center gap-2">
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-500" />
                        <span>
                          {lang === 'uz'
                            ? 'AI Ustoz javobni baholamoqda...'
                            : 'AI-наставник оценивает ответ...'}
                        </span>
                      </div>
                    )}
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
                    disabled={isMentorThinking}
                    placeholder={t.chatPlaceholder}
                    className="flex-1 px-3.5 py-2.5 text-xs bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-amber-500/70 disabled:opacity-60"
                  />
                  <button
                    type="submit"
                    disabled={!chatInput.trim() || isMentorThinking}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 text-xs font-semibold transition-colors cursor-pointer shrink-0"
                  >
                    {isMentorThinking ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    )}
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
