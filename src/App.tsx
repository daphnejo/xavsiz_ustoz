import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Moon, ShieldAlert, Sun } from 'lucide-react';
import { BrandLogo } from './components/BrandLogo';
import { CatalogModule } from './components/CatalogModule';
import { EnterpriseModule } from './components/EnterpriseModule';
import { HomeModule } from './components/HomeModule';
import { NormalizationModule } from './components/NormalizationModule';
import { SimulatorModule } from './components/SimulatorModule';
import { SplashScreen } from './components/SplashScreen';
import { MasterWorkerPanel } from './components/MasterWorkerPanel';
import { UI_TEXT } from './data/i18n';
import {
  INITIAL_AUDIT_LOGS,
  INITIAL_EQUIPMENT,
  INITIAL_WORKERS,
  INITIAL_WORKSHOP_MATCHES,
  INITIAL_WORKSHOPS,
  NGMK_MESSY_EXCEL_18,
} from './data/initialData';
import type {
  AuditLogEntry,
  Equipment,
  Lang,
  MatchDecision,
  ModuleId,
  NormalizationRow,
  NormStatus,
  Worker,
  WorkshopMatch,
} from './types';
import {
  extractEquipmentFromText,
  normalizeInventoryRows,
  parseCsvFile,
} from './utils/fuzzyEngine';
import type { AiNormalizedResult } from './utils/geminiClient';

function nowTimeStr(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export default function App() {
  const [lang, setLang] = useState<Lang>('uz');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [activeModule, setActiveModule] = useState<ModuleId>('home');
  const [focusWorkshopId, setFocusWorkshopId] = useState<string | null>(null);
  const [focusEquipmentId, setFocusEquipmentId] = useState<string | null>(null);
  const [showSplash, setShowSplash] = useState(true);

  // Shared Live Reactive State across all 4 modules
  const [equipment, setEquipment] = useState<Equipment[]>(INITIAL_EQUIPMENT);
  const [workshops] = useState(INITIAL_WORKSHOPS);
  const [workshopMatches, setWorkshopMatches] = useState<WorkshopMatch[]>(
    INITIAL_WORKSHOP_MATCHES
  );
  const [workers, setWorkers] = useState<Worker[]>(INITIAL_WORKERS);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(INITIAL_AUDIT_LOGS);
  const [normalizationQueue, setNormalizationQueue] = useState<NormalizationRow[]>(() =>
    normalizeInventoryRows(NGMK_MESSY_EXCEL_18, INITIAL_EQUIPMENT)
  );

  // Toast feedback
  const [toast, setToast] = useState<{ text: string; tone: 'emerald' | 'amber' | 'rose' } | null>(
    null
  );

  const showToast = useCallback((text: string, tone: 'emerald' | 'amber' | 'rose' = 'emerald') => {
    setToast({ text, tone });
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(id);
  }, [toast]);

  const appendLog = useCallback(
    (
      module: ModuleId,
      action: { uz: string; ru: string },
      detail: string,
      tone: AuditLogEntry['tone'],
      actor = 'B. Xolmatov (TB)'
    ) => {
      setAuditLogs((prev) => [
        {
          id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          timestamp: nowTimeStr(),
          module,
          action,
          detail,
          actor,
          tone,
        },
        ...prev,
      ]);
    },
    []
  );

  const t = UI_TEXT[lang];

  // Module 1: Add extracted equipment -> also auto-suggest into Module 3 (pending HITL) & update worker matrix baseline
  const handleAddEquipment = useCallback(
    (newEq: Equipment) => {
      setEquipment((prev) => [newEq, ...prev]);
      setWorkshopMatches((prev) => [
        {
          id: `wm_custom_${newEq.id}`,
          workshopId: 'ws_2',
          equipmentId: newEq.id,
          processScore: 84,
          industryScore: 88,
          textScore: 91,
          totalScore: 87,
          reasoning: {
            uz: `AI pasport ajratuvçisi orqali qöşilgan (${newEq.modelCode}). Mas’ul mutaxassis tasdiği kutilmoqda.`,
            ru: `Добавлено через AI-экстрактор паспортов (${newEq.modelCode}). Требуется подтверждение эксперта.`,
          },
          decision: 'pending',
        },
        ...prev,
      ]);
      setWorkers((prev) =>
        prev.map((w) => ({
          ...w,
          knowledgeMap: { ...w.knowledgeMap, [newEq.id]: 62 },
        }))
      );
      appendLog(
        'catalog',
        { uz: 'Yangi uskuna qöşildi', ru: 'Добавлено оборудование' },
        `${newEq.id} (${newEq.modelCode})`,
        'amber'
      );
      showToast(UI_TEXT[lang].toasts.equipmentAdded, 'emerald');
    },
    [appendLog, lang, showToast]
  );

  // Module 2: Load 18 messy NGMK rows
  const handleLoadDemo = useCallback(() => {
    const parsed = normalizeInventoryRows(NGMK_MESSY_EXCEL_18, equipment);
    setNormalizationQueue(parsed);
    appendLog(
      'normalization',
      { uz: 'NGMK inventari yuklandi', ru: 'Загружен инвентарь НГМК' },
      '18 qator (OKED B07)',
      'slate'
    );
    showToast(UI_TEXT[lang].toasts.demoLoaded, 'emerald');
  }, [appendLog, equipment, lang, showToast]);

  // Module 2: Upload real CSV
  const handleUploadCsv = useCallback(
    (csvText: string, fileName: string) => {
      const rawInputs = parseCsvFile(csvText);
      if (rawInputs.length === 0) return;
      const parsed = normalizeInventoryRows(rawInputs, equipment);
      setNormalizationQueue(parsed);
      appendLog(
        'normalization',
        { uz: 'CSV fayl tahlil qilindi', ru: 'Обработан CSV-файл' },
        `${fileName} (${parsed.length})`,
        'amber'
      );
      showToast(`${UI_TEXT[lang].toasts.csvLoaded} (${parsed.length})`, 'emerald');
    },
    [appendLog, equipment, lang, showToast]
  );

  // Module 2: Approve / Reject row
  const handleUpdateRowStatus = useCallback(
    (rowId: string, status: NormStatus) => {
      setNormalizationQueue((prev) =>
        prev.map((r) => (r.id === rowId ? { ...r, status } : r))
      );
      const target = normalizationQueue.find((r) => r.id === rowId);
      if (status === 'approved') {
        appendLog(
          'normalization',
          { uz: 'Moslik tasdiqlandi', ru: 'Сопоставление подтверждено' },
          target ? `${target.rawName} → ${target.matchedName[lang]}` : rowId,
          'emerald'
        );
        showToast(UI_TEXT[lang].toasts.rowApproved, 'emerald');
      } else if (status === 'rejected') {
        appendLog(
          'normalization',
          { uz: 'Moslik rad etildi', ru: 'Сопоставление отклонено' },
          target ? target.rawName : rowId,
          'rose'
        );
        showToast(UI_TEXT[lang].toasts.rowRejected, 'amber');
      }
    },
    [appendLog, lang, normalizationQueue, showToast]
  );

  // Module 2: Promote unknown candidate directly into live Catalog!
  const handlePromoteCandidate = useCallback(
    (row: NormalizationRow) => {
      const syntheticText = `TEXNIK PASPORT: ${row.rawName}
OKED: B07 — Maxsus boyitiş agregati.
Quvvat: 55 kW.
Sinonimlar: ${row.rawName.toLowerCase()}, ${row.inventoryNo.toLowerCase()}.
LOTO: LOTO-NEW-${row.rowIndex}.
- Mexanik qisilib qoliş va tebraniş xavfi (Yuqori)
ŞHV: Kaska, Himoya közoynagi, Quloqçin, Temir uçli etik.
Standartlar: ISO 12100, NGMK TB-100.`;
      const created = extractEquipmentFromText(syntheticText);
      handleAddEquipment(created);
      setNormalizationQueue((prev) =>
        prev.map((r) =>
          r.id === row.id
            ? {
                ...r,
                matchedEquipmentId: created.id,
                matchedName: created.name,
                confidence: 100,
                method: 'alias',
                status: 'approved',
                explanation: {
                  uz: 'Yangi kanonik tur sifatida katalogga kiritildi',
                  ru: 'Добавлено в каталог как новый канонический тип',
                },
              }
            : r
        )
      );
      showToast(UI_TEXT[lang].toasts.candidatePromoted, 'emerald');
    },
    [handleAddEquipment, lang, showToast]
  );

  // Module 2: Add live Gemini single-name normalization result into the queue
  const handleAddAiNormalizedRow = useCallback(
    (rawName: string, result: AiNormalizedResult) => {
      const matchedEq = result.matched_id
        ? equipment.find((e) => e.id === result.matched_id)
        : undefined;
      const newRow: NormalizationRow = {
        id: `norm_ai_${Date.now()}`,
        rowIndex: normalizationQueue.length + 1,
        rawName,
        workshopHint: 'GMZ-2 (AI)',
        inventoryNo: `AI-${String(normalizationQueue.length + 1).padStart(3, '0')}`,
        matchedEquipmentId: matchedEq ? matchedEq.id : null,
        matchedName: matchedEq
          ? matchedEq.name
          : { uz: result.canonical_name, ru: result.canonical_name },
        confidence: result.confidence,
        method: matchedEq ? 'embedding' : 'candidate',
        status: matchedEq
          ? result.confidence >= 85
            ? 'auto_linked'
            : 'needs_review'
          : 'new_candidate',
        explanation: {
          uz: `AI tahlili · ${result.category}`,
          ru: `AI-анализ · ${result.category}`,
        },
      };
      setNormalizationQueue((prev) => [newRow, ...prev]);
      appendLog(
        'normalization',
        { uz: 'AI uskuna tekşirildi', ru: 'AI-проверка оборудования' },
        `${rawName} → ${result.canonical_name} (${result.confidence}%)`,
        matchedEq ? 'emerald' : 'amber'
      );
      showToast(
        lang === 'uz'
          ? 'AI natijasi inventar jadvaliga qöşildi'
          : 'Результат AI добавлен в таблицу',
        'emerald'
      );
    },
    [appendLog, equipment, lang, normalizationQueue.length, showToast]
  );

  // Module 3: Human-in-the-Loop Confirm / Reject (immediately updates Module 4!)
  const handleDecideMatch = useCallback(
    (matchId: string, decision: MatchDecision) => {
      const ts = nowTimeStr();
      setWorkshopMatches((prev) =>
        prev.map((m) =>
          m.id === matchId
            ? {
                ...m,
                decision,
                reviewedBy: 'B. Xolmatov (TB muhandisi)',
                reviewedAt: ts,
              }
            : m
        )
      );
      const matchObj = workshopMatches.find((m) => m.id === matchId);
      const eq = equipment.find((e) => e.id === matchObj?.equipmentId);
      const ws = workshops.find((w) => w.id === matchObj?.workshopId);
      const detail = `${ws?.code || ''} → ${eq?.modelCode || matchId}`;

      if (decision === 'confirmed') {
        appendLog(
          'enterprise',
          { uz: 'Uskuna tasdiqlandi', ru: 'Оборудование подтверждено' },
          detail,
          'emerald'
        );
        showToast(UI_TEXT[lang].toasts.matchConfirmed, 'emerald');
      } else if (decision === 'rejected') {
        appendLog(
          'enterprise',
          { uz: 'Uskuna rad etildi', ru: 'Оборудование отклонено' },
          detail,
          'rose'
        );
        showToast(UI_TEXT[lang].toasts.matchRejected, 'rose');
      }
    },
    [appendLog, equipment, lang, showToast, workshopMatches, workshops]
  );

  // Module 4: Update worker safety rating & knowledge map in real time
  const handleEvaluateWorker = useCallback(
    (
      workerId: string,
      equipmentId: string,
      scoreDelta: number,
      isSafe: boolean,
      summary: string
    ) => {
      setWorkers((prev) =>
        prev.map((w) => {
          if (w.id !== workerId) return w;
          const nextScore = Math.max(0, Math.min(100, w.safetyScore + scoreDelta));
          const prevEqScore = w.knowledgeMap[equipmentId] ?? 65;
          const nextEqScore = Math.max(
            0,
            Math.min(100, prevEqScore + (scoreDelta > 0 ? scoreDelta + 3 : scoreDelta))
          );
          return {
            ...w,
            safetyScore: nextScore,
            completedCases: w.completedCases + 1,
            knowledgeMap: {
              ...w.knowledgeMap,
              [equipmentId]: nextEqScore,
            },
          };
        })
      );

      appendLog(
        'simulator',
        isSafe
          ? { uz: 'Simulyatsiya: töğri', ru: 'Симуляция: верно' }
          : { uz: 'Simulyatsiya: xavfli xato', ru: 'Симуляция: нарушение ТБ' },
        summary,
        isSafe ? 'emerald' : 'rose',
        'AI Ustoz'
      );

      showToast(
        isSafe
          ? UI_TEXT[lang].toasts.caseEvaluatedSafe
          : UI_TEXT[lang].toasts.caseEvaluatedUnsafe,
        isSafe ? 'emerald' : 'rose'
      );
    },
    [appendLog, lang, showToast]
  );

  const navigateTo = useCallback((target: ModuleId) => {
    setActiveModule(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOpenMachineInSimulator = useCallback(
    (equipmentId: string) => {
      const confirmedMatch = workshopMatches.find(
        (m) => m.equipmentId === equipmentId && m.decision === 'confirmed'
      );
      if (confirmedMatch) {
        setFocusWorkshopId(confirmedMatch.workshopId);
      }
      setFocusEquipmentId(equipmentId);
      setActiveModule('simulator');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [workshopMatches]
  );

  const handleClearFocusEquipment = useCallback(() => {
    setFocusEquipmentId(null);
  }, []);

  const approvedNormCount = normalizationQueue.filter(
    (r) => r.status === 'approved' || r.status === 'auto_linked'
  ).length;
  const confirmedMatchesCount = workshopMatches.filter(
    (m) => m.decision === 'confirmed'
  ).length;
  const pendingMatchesCount = workshopMatches.filter(
    (m) => m.decision === 'pending'
  ).length;
  const avgSafetyScore =
    workers.length > 0
      ? Math.round(workers.reduce((acc, w) => acc + w.safetyScore, 0) / workers.length)
      : 0;

  const navItems: { id: ModuleId; label: string }[] = [
    { id: 'home', label: t.nav.home },
    { id: 'catalog', label: t.nav.catalog },
    { id: 'normalization', label: t.nav.normalization },
    { id: 'enterprise', label: t.nav.enterprise },
    { id: 'simulator', label: t.nav.simulator },
    { id: 'panel', label: t.nav.panel },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 flex flex-col transition-colors duration-150">
      {/* First-Load Cinematic Preloader Overlay */}
      {showSplash && (
        <SplashScreen lang={lang} onComplete={() => setShowSplash(false)} />
      )}

      {/* Accessibility Skip Link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-amber-500 focus:text-slate-950 focus:font-semibold focus:text-xs"
      >
        {lang === 'uz' ? 'Asosiy mazmunga ötiş' : 'Перейти к основному содержимому'}
      </a>

      {/* Clean 3-Zone Sticky Top Bar */}
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#0B1120]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800/90 transition-colors duration-150">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3 lg:gap-6">
          {/* Zone 1: Custom Inline SVG Brand Logo + Wordmark */}
          <button
            type="button"
            onClick={() => navigateTo('home')}
            aria-label={
              lang === 'uz'
                ? 'Xavfsiz Ustoz — Boş sahifaga qaytiş'
                : 'Xavfsiz Ustoz — На главную страницу'
            }
            className="inline-flex items-center gap-2.5 font-display text-base sm:text-[17px] font-extrabold tracking-tight uppercase text-slate-900 dark:text-slate-50 hover:text-amber-600 dark:hover:text-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BrandLogo size={32} />
            <span>{t.brand}</span>
          </button>

          {/* Zone 2: 6 Clean Single-Line Text Navigation Links */}
          <nav
            aria-label={lang === 'uz' ? 'Asosiy navigatsiya' : 'Основная навигация'}
            className="hidden lg:flex items-center gap-3.5 xl:gap-5 text-[12.5px] xl:text-[13.5px] font-medium"
          >
            {navItems.map((item) => {
              const active = activeModule === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  aria-current={active ? 'page' : undefined}
                  aria-label={item.label}
                  className={`relative py-5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute left-0 right-0 bottom-0 h-0.5 bg-amber-600 dark:bg-amber-400" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Theme Toggle (Sun/Moon) + Bilingual Toggle Switch (UZ | RU) */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
              aria-label={
                theme === 'dark'
                  ? lang === 'uz'
                    ? 'Yoruğ rejimga ötiş'
                    : 'Переключить на светлую тему'
                  : lang === 'uz'
                  ? 'Tungi rejimga ötiş'
                  : 'Переключить на тёмную тему'
              }
              title={
                theme === 'dark'
                  ? lang === 'uz'
                    ? 'Yoruğ rejim'
                    : 'Светлая тема'
                  : lang === 'uz'
                  ? 'Tungi rejim'
                  : 'Тёмная тема'
              }
              className="p-2 rounded-lg bg-slate-100 dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-amber-400 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            <div
              role="group"
              aria-label="Language switch"
              className="flex items-center p-0.5 bg-slate-100 dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg shrink-0"
            >
              <button
                type="button"
                onClick={() => setLang('uz')}
                aria-pressed={lang === 'uz'}
                aria-label="Özbek tiliga ötiş"
                className={`px-2.5 py-1.5 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  lang === 'uz'
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                ÖZBEKÇA
              </button>
              <button
                type="button"
                onClick={() => setLang('ru')}
                aria-pressed={lang === 'ru'}
                aria-label="Переключить на русский язык"
                className={`px-2.5 py-1.5 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  lang === 'ru'
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                РУССКИЙ
              </button>
            </div>
          </div>
        </div>

        {/* Compact Mobile / Tablet Navigation Row */}
        <nav
          aria-label={lang === 'uz' ? 'Mobil navigatsiya' : 'Мобильная навигация'}
          className="lg:hidden border-t border-slate-200 dark:border-slate-800/80 px-3 flex items-center gap-1 overflow-x-auto"
        >
          {navItems.map((item) => {
            const active = activeModule === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                aria-current={active ? 'page' : undefined}
                aria-label={item.label}
                className={`px-3 py-2.5 text-xs font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-amber-600 dark:border-amber-400 text-amber-600 dark:text-amber-400'
                    : 'border-transparent text-slate-600 dark:text-slate-400'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content Viewport */}
      <main id="main-content" className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {activeModule === 'home' && (
          <HomeModule
            lang={lang}
            equipment={equipment}
            equipmentCount={equipment.length}
            normalizedCount={normalizationQueue.length}
            approvedNormCount={approvedNormCount}
            confirmedMatchesCount={confirmedMatchesCount}
            pendingMatchesCount={pendingMatchesCount}
            workersCount={workers.length}
            avgSafetyScore={avgSafetyScore}
            onNavigate={navigateTo}
            onOpenMachineInSimulator={handleOpenMachineInSimulator}
          />
        )}

        {activeModule === 'catalog' && (
          <CatalogModule
            lang={lang}
            equipment={equipment}
            workshops={workshops}
            workshopMatches={workshopMatches}
            onAddEquipment={handleAddEquipment}
          />
        )}

        {activeModule === 'normalization' && (
          <NormalizationModule
            lang={lang}
            equipment={equipment}
            rows={normalizationQueue}
            onLoadDemo={handleLoadDemo}
            onUploadCsv={handleUploadCsv}
            onClear={() => setNormalizationQueue([])}
            onUpdateRowStatus={handleUpdateRowStatus}
            onPromoteCandidate={handlePromoteCandidate}
            onAddAiRow={handleAddAiNormalizedRow}
          />
        )}

        {activeModule === 'enterprise' && (
          <EnterpriseModule
            lang={lang}
            equipment={equipment}
            workshops={workshops}
            matches={workshopMatches}
            auditLogs={auditLogs}
            onDecideMatch={handleDecideMatch}
            onGoToSimulator={(wsId) => {
              setFocusWorkshopId(wsId);
              setActiveModule('simulator');
            }}
          />
        )}

        {activeModule === 'simulator' && (
          <SimulatorModule
            lang={lang}
            theme={theme}
            equipment={equipment}
            workshops={workshops}
            workshopMatches={workshopMatches}
            workers={workers}
            focusWorkshopId={focusWorkshopId}
            focusEquipmentId={focusEquipmentId}
            onFocusHandled={handleClearFocusEquipment}
            onEvaluateWorker={handleEvaluateWorker}
            onGoToEnterprise={() => setActiveModule('enterprise')}
          />
        )}

        {activeModule === 'panel' && (
          <MasterWorkerPanel
            lang={lang}
            onCardAdded={(cardNumber, title) => {
              appendLog(
                'panel',
                { uz: 'Master: yangi kartoçka', ru: 'Мастер: новая карточка' },
                `#${cardNumber} · ${title}`,
                'emerald',
                'Rustam aka (3-sex)'
              );
              showToast(
                lang === 'uz'
                  ? `Kartoçka #${cardNumber} yaratildi va İşçi Paneliga qöşildi`
                  : `Карточка #${cardNumber} создана и добавлена рабочим`,
                'emerald'
              );
            }}
            onWorkerScoreChanged={(scoreDelta, isCorrect, detail) => {
              const firstWorker = workers[0];
              if (firstWorker) {
                handleEvaluateWorker(
                  firstWorker.id,
                  'eq_belt_conveyor',
                  scoreDelta,
                  isCorrect,
                  detail
                );
              }
            }}
            onTrainingAssigned={(workerName) => {
              appendLog(
                'panel',
                { uz: 'Trening yuborildi', ru: 'Назначен тренинг' },
                `${workerName} · LOTO 3-sex`,
                'amber',
                'Rustam aka (3-sex)'
              );
              showToast(
                lang === 'uz'
                  ? `${workerName} uçun trening 3-Sex guruhiga yuborildi`
                  : `Тренинг для ${workerName} отправлен в группу 3-го цеха`,
                'amber'
              );
            }}
            onOpenSimulator={handleOpenMachineInSimulator}
          />
        )}
      </main>

      {/* Quiet Minimal Footer with Brand Logo */}
      <footer className="border-t border-slate-200 dark:border-slate-800/80 py-6 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigateTo('home')}
              aria-label={
                lang === 'uz'
                  ? 'Xavfsiz Ustoz — Boş sahifaga qaytiş'
                  : 'Xavfsiz Ustoz — На главную страницу'
              }
              className="inline-flex items-center gap-2 font-display font-bold uppercase tracking-tight text-slate-800 dark:text-slate-200 hover:text-amber-600 dark:hover:text-amber-400 transition-colors cursor-pointer"
            >
              <BrandLogo size={24} />
              <span>{t.brand}</span>
            </button>
            <span aria-hidden="true" className="text-slate-400 dark:text-slate-700">·</span>
            <span>
              {t.footer.enterprise} · {t.footer.team}
            </span>
          </div>
          <span className="font-mono text-[11px]">{t.footer.standards}</span>
        </div>
      </footer>

      {/* Non-blocking Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-lg border text-xs font-medium shadow-xl bg-white dark:bg-[#111827] ${
            toast.tone === 'emerald'
              ? 'border-emerald-300 dark:border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
              : toast.tone === 'rose'
              ? 'border-rose-300 dark:border-rose-500/40 text-rose-700 dark:text-rose-300'
              : 'border-amber-300 dark:border-amber-500/40 text-amber-700 dark:text-amber-300'
          }`}
        >
          {toast.tone === 'rose' ? (
            <ShieldAlert className="w-4 h-4 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          )}
          <span>{toast.text}</span>
        </div>
      )}
    </div>
  );
}
