import { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  Code2,
  Download,
  FileSpreadsheet,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { UI_TEXT } from '../data/i18n';
import type { Equipment, Lang, NormalizationRow, NormStatus } from '../types';
import {
  normalizeSingleWithGemini,
  type AiNormalizedResult,
} from '../utils/geminiClient';

interface NormalizationModuleProps {
  lang: Lang;
  equipment: Equipment[];
  rows: NormalizationRow[];
  onLoadDemo: () => void;
  onUploadCsv: (csvText: string, fileName: string) => void;
  onClear: () => void;
  onUpdateRowStatus: (rowId: string, status: NormStatus) => void;
  onPromoteCandidate: (row: NormalizationRow) => void;
  onAddAiRow: (rawName: string, result: AiNormalizedResult) => void;
}

type FilterStatus = 'all' | NormStatus;

export function NormalizationModule({
  lang,
  equipment,
  rows,
  onLoadDemo,
  onUploadCsv,
  onClear,
  onUpdateRowStatus,
  onPromoteCandidate,
  onAddAiRow,
}: NormalizationModuleProps) {
  const t = UI_TEXT[lang].normalization;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all');
  const [search, setSearch] = useState('');

  // Live Gemini single-item normalizer state
  const [aiQuery, setAiQuery] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<AiNormalizedResult | null>(null);
  const [aiLastRaw, setAiLastRaw] = useState('');
  const [showRawJson, setShowRawJson] = useState(false);

  const handleRunSingleAi = async (override?: string) => {
    const query = (override ?? aiQuery).trim();
    if (!query || aiLoading) return;
    if (override !== undefined) setAiQuery(override);
    setAiLoading(true);
    setAiLastRaw(query);
    try {
      const res = await normalizeSingleWithGemini(query, lang, equipment);
      setAiResult(res);
    } finally {
      setAiLoading(false);
    }
  };

  const metrics = useMemo(() => {
    const rawCount = rows.length;
    const linkedIds = new Set<string>();
    let linkedRows = 0;
    let pending = 0;

    for (const r of rows) {
      if (
        (r.status === 'auto_linked' || r.status === 'approved' || r.status === 'needs_review') &&
        r.matchedEquipmentId
      ) {
        linkedIds.add(r.matchedEquipmentId);
      }
      if ((r.status === 'auto_linked' || r.status === 'approved') && r.matchedEquipmentId) {
        linkedRows++;
      }
      if (r.status === 'needs_review') {
        pending++;
      }
    }

    const canonicalTypes = linkedIds.size;
    const duplicatesEliminated = Math.max(
      0,
      rawCount - canonicalTypes - pending - rows.filter((r) => r.status === 'new_candidate').length
    );

    return {
      rawCount,
      canonicalTypes,
      duplicatesEliminated:
        linkedRows > canonicalTypes
          ? Math.max(duplicatesEliminated, linkedRows - canonicalTypes)
          : duplicatesEliminated,
      pending,
    };
  }, [rows]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (!q) return true;
      return (
        r.rawName.toLowerCase().includes(q) ||
        r.inventoryNo.toLowerCase().includes(q) ||
        r.workshopHint.toLowerCase().includes(q) ||
        r.matchedName.uz.toLowerCase().includes(q) ||
        r.matchedName.ru.toLowerCase().includes(q)
      );
    });
  }, [rows, statusFilter, search]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUploadCsv(reader.result, file.name);
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handleExportCsv = () => {
    if (rows.length === 0) return;
    const header = [
      'Row',
      'InventoryNo',
      'RawName',
      'Workshop',
      'CanonicalID',
      'CanonicalName',
      'Confidence%',
      'Method',
      'Status',
    ];
    const csvRows = [
      header.join(','),
      ...rows.map((r) =>
        [
          r.rowIndex,
          `"${r.inventoryNo}"`,
          `"${r.rawName.replace(/"/g, '""')}"`,
          `"${r.workshopHint.replace(/"/g, '""')}"`,
          r.matchedEquipmentId || 'NEW_CANDIDATE',
          `"${r.matchedName[lang].replace(/"/g, '""')}"`,
          r.confidence,
          r.method,
          r.status,
        ].join(',')
      ),
    ];
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ngmk_normalized_inventory.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="space-y-7">
      {/* Header Row */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div className="space-y-1.5">
          <p className="text-xs font-mono text-amber-600 dark:text-amber-400 tracking-wide">
            {t.kicker}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            {t.title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">{t.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onLoadDemo}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>{t.loadDemoBtn}</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white dark:bg-[#111827] hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="w-4 h-4 text-slate-500 dark:text-slate-400" />
            <span>{t.uploadCsvBtn}</span>
          </button>

          {rows.length > 0 && (
            <>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-white dark:bg-[#111827] hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                title={t.exportCsvBtn}
              >
                <Download className="w-4 h-4" />
                <span className="hidden sm:inline">{t.exportCsvBtn}</span>
              </button>
              <button
                type="button"
                onClick={onClear}
                className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 text-sm transition-colors cursor-pointer"
                title={t.clearBtn}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Live 4-Metric Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800">
        <div className="p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">{t.metrics.rawRows}</p>
          <p className="text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-50 mt-1">
            {metrics.rawCount}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">{t.metrics.canonicalTypes}</p>
          <p className="text-3xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
            {metrics.canonicalTypes}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">{t.metrics.duplicatesEliminated}</p>
          <p className="text-3xl font-bold font-mono tabular-nums text-slate-800 dark:text-slate-100 mt-1">
            {metrics.duplicatesEliminated}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">{t.metrics.pendingReview}</p>
          <p className="text-3xl font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400 mt-1">
            {metrics.pending}
          </p>
        </div>
      </div>

      {/* Live AI Single Equipment Name Normalizer */}
      <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <label
            htmlFor="ai-raw-name-input"
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100"
          >
            <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>
              {lang === 'uz'
                ? 'Yangi xom uskuna nomini AI orqali tekşiriş'
                : 'Проверить новое название оборудования через AI'}
            </span>
          </label>
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            {['буровая установка СБШ-250', 'eski maydalagiç'].map((sample) => (
              <button
                key={sample}
                type="button"
                disabled={aiLoading}
                onClick={() => handleRunSingleAi(sample)}
                className="px-2.5 py-1 rounded-md bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-amber-500/60 hover:text-amber-600 dark:hover:text-amber-400 font-mono transition-colors cursor-pointer disabled:opacity-50"
              >
                {sample}
              </button>
            ))}
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleRunSingleAi();
          }}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <input
            id="ai-raw-name-input"
            type="text"
            value={aiQuery}
            onChange={(e) => setAiQuery(e.target.value)}
            placeholder={
              lang === 'uz'
                ? 'Masalan: буровая установка СБШ-250, nasos grt-800, eski maydalagiç...'
                : 'Например: буровая установка СБШ-250, насос ГРТ-800, старая дробилка...'
            }
            className="flex-1 px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
          />
          <button
            type="submit"
            disabled={!aiQuery.trim() || aiLoading}
            aria-label={lang === 'uz' ? 'AI orqali tekşiriş' : 'Проверить через AI'}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {aiLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span>
              {aiLoading
                ? lang === 'uz'
                  ? 'Tahlil qilinmoqda...'
                  : 'Анализ...'
                : lang === 'uz'
                ? 'AI tekşiriş'
                : 'Проверить AI'}
            </span>
          </button>
        </form>

        {aiResult && (
          <div className="rounded-xl bg-slate-50 dark:bg-[#0B1120] border border-amber-500/35 p-4 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                  “{aiLastRaw}” →
                </p>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-50">
                  {aiResult.canonical_name}
                </h3>
                <p className="text-xs font-mono text-amber-700 dark:text-amber-400">
                  {aiResult.category}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`px-2.5 py-1 rounded-md text-xs font-mono font-bold tabular-nums border ${
                    aiResult.confidence >= 80
                      ? 'bg-emerald-50 dark:bg-emerald-500/12 border-emerald-300 dark:border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                      : 'bg-amber-50 dark:bg-amber-500/12 border-amber-300 dark:border-amber-500/40 text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {aiResult.confidence}%{' '}
                  {lang === 'uz' ? 'işonç' : 'увер.'}
                </span>

                <button
                  type="button"
                  onClick={() => setShowRawJson((v) => !v)}
                  aria-label="JSON"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-mono bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-amber-500/60 transition-colors cursor-pointer"
                >
                  <Code2 className="w-3.5 h-3.5" />
                  <span>JSON</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onAddAiRow(aiLastRaw, aiResult);
                    setAiResult(null);
                    setAiQuery('');
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-md text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{lang === 'uz' ? 'Jadvalga qöşiş' : 'В таблицу'}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-200 dark:border-slate-800">
              <div className="space-y-1.5">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 dark:text-rose-400">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>{lang === 'uz' ? 'Asosiy xavflar' : 'Основные риски'}</span>
                </p>
                <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300 list-disc pl-4">
                  {aiResult.hazards.map((hz) => (
                    <li key={hz}>{hz}</li>
                  ))}
                </ul>
              </div>

              <div className="space-y-1.5">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>{lang === 'uz' ? 'Majburiy ŞHV (PPE)' : 'Обязательные СИЗ'}</span>
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {aiResult.ppe.map((item) => (
                    <span
                      key={item}
                      className="px-2.5 py-1 rounded-md text-[11px] bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {showRawJson && (
              <pre className="p-3 rounded-lg bg-slate-900 text-amber-200 text-[11px] font-mono overflow-x-auto leading-relaxed">
                {JSON.stringify(
                  {
                    canonical_name: aiResult.canonical_name,
                    category: aiResult.category,
                    confidence: aiResult.confidence,
                    hazards: aiResult.hazards,
                    ppe: aiResult.ppe,
                  },
                  null,
                  2
                )}
              </pre>
            )}
          </div>
        )}
      </div>

      {/* Empty State vs Data Grid */}
      {rows.length === 0 ? (
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl py-16 px-6 text-center space-y-4">
          <FileSpreadsheet className="w-10 h-10 text-slate-400 dark:text-slate-600 mx-auto" />
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">{t.emptyTitle}</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">{t.emptyDesc}</p>
            <p className="text-xs font-mono text-slate-500 pt-1">{t.csvHint}</p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={onLoadDemo}
              className="px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-semibold transition-colors cursor-pointer"
            >
              {t.loadDemoBtn}
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 text-sm font-medium transition-colors cursor-pointer"
            >
              {t.uploadCsvBtn}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Search & Status Filters */}
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="w-full pl-9 pr-3 py-2 text-xs bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg overflow-x-auto">
              {(
                [
                  'all',
                  'auto_linked',
                  'needs_review',
                  'approved',
                  'new_candidate',
                  'rejected',
                ] as FilterStatus[]
              ).map((st) => {
                const count =
                  st === 'all' ? rows.length : rows.filter((r) => r.status === st).length;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                      statusFilter === st
                        ? 'bg-white dark:bg-slate-800 text-amber-600 dark:text-amber-400 shadow-xs dark:shadow-none'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {t.filters[st]} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          {/* High-Density Normalization Table */}
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[860px]">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-medium text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-[#0D1526]">
                    <th className="py-3 pl-4 pr-2 w-10 font-mono">{t.table.row}</th>
                    <th className="py-3 px-3">{t.table.rawName}</th>
                    <th className="py-3 px-3 w-40">{t.table.workshop}</th>
                    <th className="py-3 px-3">{t.table.canonicalMatch}</th>
                    <th className="py-3 px-3 w-28 text-right">{t.table.confidence}</th>
                    <th className="py-3 px-3 w-36">{t.table.status}</th>
                    <th className="py-3 pl-3 pr-4 w-44 text-right">{t.table.actions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800/70 text-xs">
                  {filteredRows.map((row) => {
                    const confColor =
                      row.confidence >= 88
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : row.confidence >= 72
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-rose-600 dark:text-rose-400';

                    const barColor =
                      row.confidence >= 88
                        ? 'bg-emerald-500'
                        : row.confidence >= 72
                        ? 'bg-amber-500'
                        : 'bg-rose-500';

                    return (
                      <tr
                        key={row.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/35 transition-colors"
                      >
                        <td className="py-2.5 pl-4 pr-2 font-mono tabular-nums text-slate-400 dark:text-slate-500">
                          {String(row.rowIndex).padStart(2, '0')}
                        </td>
                        <td className="py-2.5 px-3">
                          <p className="font-mono text-slate-900 dark:text-slate-100 font-medium">
                            {row.rawName}
                          </p>
                          <p className="text-[11px] text-slate-500 font-mono">
                            {row.inventoryNo}
                          </p>
                        </td>
                        <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300">
                          {row.workshopHint}
                        </td>
                        <td className="py-2.5 px-3">
                          <p
                            className={`font-medium ${
                              row.matchedEquipmentId
                                ? 'text-slate-900 dark:text-slate-100'
                                : 'text-rose-600 dark:text-rose-300'
                            }`}
                          >
                            {row.matchedName[lang]}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {t.methods[row.method]} · {row.explanation[lang]}
                          </p>
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <span className={`font-mono font-semibold tabular-nums ${confColor}`}>
                            {row.confidence}%
                          </span>
                          <div className="w-16 h-1 bg-slate-200 dark:bg-slate-800 rounded-full ml-auto mt-1 overflow-hidden">
                            <div
                              className={`h-full ${barColor}`}
                              style={{ width: `${row.confidence}%` }}
                            />
                          </div>
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`inline-flex items-center gap-1.5 font-medium whitespace-nowrap ${
                              row.status === 'auto_linked' || row.status === 'approved'
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : row.status === 'needs_review'
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            {(row.status === 'auto_linked' || row.status === 'approved') && (
                              <Check className="w-3.5 h-3.5" />
                            )}
                            {row.status === 'needs_review' && (
                              <AlertCircle className="w-3.5 h-3.5" />
                            )}
                            {(row.status === 'rejected' || row.status === 'new_candidate') && (
                              <X className="w-3.5 h-3.5" />
                            )}
                            {t.statuses[row.status]}
                          </span>
                        </td>
                        <td className="py-2.5 pl-3 pr-4 text-right">
                          {row.status === 'needs_review' && (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => onUpdateRowStatus(row.id, 'approved')}
                                className="px-2.5 py-1 rounded bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/30 font-medium transition-colors cursor-pointer whitespace-nowrap"
                              >
                                {t.approve}
                              </button>
                              <button
                                type="button"
                                onClick={() => onUpdateRowStatus(row.id, 'rejected')}
                                className="px-2.5 py-1 rounded bg-rose-50 hover:bg-rose-100 dark:bg-rose-500/15 dark:hover:bg-rose-500/25 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-500/30 font-medium transition-colors cursor-pointer whitespace-nowrap"
                              >
                                {t.reject}
                              </button>
                            </div>
                          )}

                          {row.status === 'new_candidate' && (
                            <button
                              type="button"
                              onClick={() => onPromoteCandidate(row)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-amber-50 hover:bg-amber-100 dark:bg-amber-500/15 dark:hover:bg-amber-500/25 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-500/30 font-medium transition-colors cursor-pointer whitespace-nowrap"
                            >
                              <Plus className="w-3 h-3" />
                              {t.promote}
                            </button>
                          )}

                          {(row.status === 'approved' || row.status === 'rejected') && (
                            <button
                              type="button"
                              onClick={() => onUpdateRowStatus(row.id, 'needs_review')}
                              className="inline-flex items-center gap-1 px-2 py-1 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 transition-colors cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" />
                              {t.undo}
                            </button>
                          )}

                          {row.status === 'auto_linked' && (
                            <button
                              type="button"
                              onClick={() => onUpdateRowStatus(row.id, 'rejected')}
                              className="text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                            >
                              {t.reject}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
          <p className="text-xs font-mono text-slate-500">{t.csvHint}</p>
        </div>
      )}
    </section>
  );
}
