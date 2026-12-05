import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, ShieldAlert } from 'lucide-react';
import { CatalogModule } from './components/CatalogModule';
import { EnterpriseModule } from './components/EnterpriseModule';
import { NormalizationModule } from './components/NormalizationModule';
import { SimulatorModule } from './components/SimulatorModule';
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

function nowTimeStr(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export default function App() {
  const [lang, setLang] = useState<Lang>('uz');
  const [activeModule, setActiveModule] = useState<ModuleId>('catalog');
  const [focusWorkshopId, setFocusWorkshopId] = useState<string | null>(null);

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

  const navItems: { id: ModuleId; label: string }[] = [
    { id: 'catalog', label: t.nav.catalog },
    { id: 'normalization', label: t.nav.normalization },
    { id: 'enterprise', label: t.nav.enterprise },
    { id: 'simulator', label: t.nav.simulator },
  ];

  return (
    <div className="min-h-screen bg-[#0B1120] text-slate-100 flex flex-col">
      {/* Clean 3-Zone Sticky Top Bar */}
      <header className="sticky top-0 z-40 bg-[#0B1120]/95 backdrop-blur-md border-b border-slate-800/90">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveModule('catalog')}
            className="font-display text-lg font-bold tracking-tight text-slate-50 hover:text-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.brand}
          </button>

          {/* Zone 2: 4 Clean Single-Line Text Navigation Links */}
          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {navItems.map((item) => {
              const active = activeModule === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveModule(item.id)}
                  className={`relative py-5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-amber-400'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute left-0 right-0 bottom-0 h-0.5 bg-amber-400" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Bilingual Toggle Switch (UZ | RU) */}
          <div
            role="group"
            aria-label="Language switch"
            className="flex items-center p-0.5 bg-[#111827] border border-slate-800 rounded-lg shrink-0"
          >
            <button
              type="button"
              onClick={() => setLang('uz')}
              className={`px-2.5 py-1.5 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                lang === 'uz'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              ÖZBEKÇA
            </button>
            <button
              type="button"
              onClick={() => setLang('ru')}
              className={`px-2.5 py-1.5 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                lang === 'ru'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              РУССКИЙ
            </button>
          </div>
        </div>

        {/* Compact Mobile Navigation Row */}
        <nav
          aria-label="Mobile"
          className="md:hidden border-t border-slate-800/80 px-3 flex items-center gap-1 overflow-x-auto"
        >
          {navItems.map((item) => {
            const active = activeModule === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveModule(item.id)}
                className={`px-3 py-2.5 text-xs font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-amber-400 text-amber-400'
                    : 'border-transparent text-slate-400'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content Viewport */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10">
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
            rows={normalizationQueue}
            onLoadDemo={handleLoadDemo}
            onUploadCsv={handleUploadCsv}
            onClear={() => setNormalizationQueue([])}
            onUpdateRowStatus={handleUpdateRowStatus}
            onPromoteCandidate={handlePromoteCandidate}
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
            equipment={equipment}
            workshops={workshops}
            workshopMatches={workshopMatches}
            workers={workers}
            focusWorkshopId={focusWorkshopId}
            onEvaluateWorker={handleEvaluateWorker}
            onGoToEnterprise={() => setActiveModule('enterprise')}
          />
        )}
      </main>

      {/* Quiet Minimal Footer */}
      <footer className="border-t border-slate-800/80 py-6 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            {t.footer.enterprise} · {t.footer.team}
          </span>
          <span className="font-mono text-[11px]">{t.footer.standards}</span>
        </div>
      </footer>

      {/* Non-blocking Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-lg border text-xs font-medium shadow-xl bg-[#111827] ${
            toast.tone === 'emerald'
              ? 'border-emerald-500/40 text-emerald-300'
              : toast.tone === 'rose'
              ? 'border-rose-500/40 text-rose-300'
              : 'border-amber-500/40 text-amber-300'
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
