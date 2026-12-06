import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  FileCode2,
  Lock,
  Plus,
  Search,
  ShieldAlert,
  X,
} from 'lucide-react';
import { PPE_LABELS, SEVERITY_LABELS, UI_TEXT } from '../data/i18n';
import { SAMPLE_MANUAL_TEXTS } from '../data/initialData';
import type { Equipment, Lang, Workshop, WorkshopMatch } from '../types';
import { getDisplayAliases } from '../utils/fuzzyEngine';
import { extractManualWithGemini } from '../utils/geminiClient';
import { EquipmentImage, PpeIcon } from './EquipmentVisual';

interface CatalogModuleProps {
  lang: Lang;
  equipment: Equipment[];
  workshops: Workshop[];
  workshopMatches: WorkshopMatch[];
  onAddEquipment: (eq: Equipment) => void;
}

type FilterKey = 'all' | 'critical' | 'high' | 'loto';

export function CatalogModule({
  lang,
  equipment,
  workshops,
  workshopMatches,
  onAddEquipment,
}: CatalogModuleProps) {
  const t = UI_TEXT[lang].catalog;
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterKey>('all');
  const [selectedEq, setSelectedEq] = useState<Equipment | null>(null);
  const [extractorOpen, setExtractorOpen] = useState(false);

  // Extractor state
  const [rawManualText, setRawManualText] = useState('');
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractedEq, setExtractedEq] = useState<Equipment | null>(null);

  const confirmedMap = useMemo(() => {
    const map: Record<string, Workshop[]> = {};
    for (const m of workshopMatches) {
      if (m.decision === 'confirmed') {
        const ws = workshops.find((w) => w.id === m.workshopId);
        if (ws) {
          if (!map[m.equipmentId]) map[m.equipmentId] = [];
          map[m.equipmentId].push(ws);
        }
      }
    }
    return map;
  }, [workshopMatches, workshops]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return equipment.filter((eq) => {
      if (filter === 'critical' && eq.maxSeverity !== 'critical') return false;
      if (filter === 'high' && eq.maxSeverity !== 'high') return false;
      if (filter === 'loto' && !eq.lotoRequired) return false;
      if (!q) return true;
      const hay = [
        eq.id,
        eq.modelCode,
        eq.name.uz,
        eq.name.ru,
        ...eq.aliases,
        ...eq.standards,
        ...eq.processes.map((p) => `${p.uz} ${p.ru}`),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [equipment, search, filter]);

  const handleRunExtraction = async () => {
    if (!rawManualText.trim() || isExtracting) return;
    setIsExtracting(true);
    setExtractedEq(null);
    try {
      const parsed = await extractManualWithGemini(rawManualText, lang);
      setExtractedEq(parsed);
    } finally {
      setIsExtracting(false);
    }
  };

  const handleConfirmAdd = () => {
    if (!extractedEq) return;
    onAddEquipment(extractedEq);
    setExtractorOpen(false);
    setRawManualText('');
    setExtractedEq(null);
  };

  return (
    <section className="space-y-8">
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div className="space-y-1.5">
          <p className="text-xs font-mono text-amber-600 dark:text-amber-400 tracking-wide">
            {t.okedLabel}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            {t.title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            {t.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setExtractorOpen(true);
            setExtractedEq(null);
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
        >
          <Plus className="w-4 h-4" />
          <span>{t.extractBtn}</span>
        </button>
      </div>

      {/* Search & Segmented Filter Toolbar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full pl-10 pr-4 py-2 text-sm bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-amber-500 transition-colors"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg overflow-x-auto">
          {(
            [
              ['all', t.filterAll],
              ['critical', t.filterCritical],
              ['high', t.filterHigh],
              ['loto', t.filterLoto],
            ] as [FilterKey, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === key
                  ? 'bg-white dark:bg-slate-800 text-amber-600 dark:text-amber-400 shadow-xs dark:shadow-none'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Equipment Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl py-16 px-6 text-center space-y-3">
          <p className="text-base font-medium text-slate-800 dark:text-slate-200">{t.emptyTitle}</p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setFilter('all');
            }}
            className="px-4 py-2 text-xs font-medium text-amber-600 dark:text-amber-400 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {t.emptyReset}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filtered.map((eq) => {
            const assignedWs = confirmedMap[eq.id] || [];
            const isCritical = eq.maxSeverity === 'critical';

            return (
              <article
                key={eq.id}
                onClick={() => setSelectedEq(eq)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedEq(eq);
                  }
                }}
                tabIndex={0}
                role="button"
                className="group bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600 rounded-xl overflow-hidden flex flex-col text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
              >
                {/* Machinery Photography + Scrim (text stays crisp light on dark photo scrim in both themes) */}
                <div className="relative h-48 w-full overflow-hidden bg-slate-900">
                  <EquipmentImage
                    equipment={eq}
                    alt={eq.name[lang]}
                    cadLabel={UI_TEXT[lang].cadLabel}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B1120]/90 via-[#0B1120]/25 to-transparent" />
                  <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono text-slate-100 font-medium">
                      {eq.id}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 font-medium ${
                        isCritical ? 'text-rose-400' : 'text-amber-400'
                      }`}
                    >
                      {isCritical ? (
                        <ShieldAlert className="w-3.5 h-3.5" />
                      ) : (
                        <AlertTriangle className="w-3.5 h-3.5" />
                      )}
                      {SEVERITY_LABELS[eq.maxSeverity][lang]}
                    </span>
                  </div>
                </div>

                {/* Body */}
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors leading-snug">
                        {eq.name[lang]}
                      </h2>
                      <ArrowUpRight className="w-4 h-4 text-slate-400 dark:text-slate-500 group-hover:text-amber-600 dark:group-hover:text-amber-400 shrink-0 mt-0.5 transition-colors" />
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-2">
                      {eq.shortDesc[lang]}
                    </p>
                    {/* Quiet unboxed metadata line */}
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400 pt-1 tabular-nums">
                      <span className="font-mono text-slate-700 dark:text-slate-300">{eq.powerRating}</span>
                      <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                      <span>
                        {eq.hazards.length} {t.hazardsCount}
                      </span>
                      <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                      <span>
                        {getDisplayAliases(eq.aliases, lang).length} {t.aliasesCount}
                      </span>
                    </div>
                  </div>

                  {/* PPE icons + LOTO tag row */}
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800/90 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2" title={t.detail.requiredPpe}>
                      {eq.ppe.slice(0, 5).map((p) => (
                        <span
                          key={p}
                          title={PPE_LABELS[p][lang]}
                          className="text-slate-500 dark:text-slate-400 hover:text-amber-600 dark:hover:text-amber-400 transition-colors"
                        >
                          <PpeIcon type={p} className="w-4 h-4" />
                        </span>
                      ))}
                      {eq.ppe.length > 5 && (
                        <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500">
                          +{eq.ppe.length - 5}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-3 text-xs shrink-0">
                      <span className="inline-flex items-center gap-1 font-mono text-amber-600 dark:text-amber-400/90 font-medium">
                        <Lock className="w-3 h-3" />
                        {eq.lotoCode}
                      </span>
                      {assignedWs.length > 0 && (
                        <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 tabular-nums font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {assignedWs.length}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Interactive Equipment Detail Modal */}
      {selectedEq && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 dark:bg-black/75 backdrop-blur-sm"
          onClick={() => setSelectedEq(null)}
          role="dialog"
          aria-modal="true"
          aria-label={selectedEq.name[lang]}
        >
          <div
            className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 rounded-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Hero Image */}
            <div className="relative h-56 sm:h-64 w-full bg-slate-900">
              <EquipmentImage
                equipment={selectedEq}
                alt={selectedEq.name[lang]}
                cadLabel={UI_TEXT[lang].cadLabel}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B1120]/95 via-[#0B1120]/40 to-transparent" />
              <button
                type="button"
                onClick={() => setSelectedEq(null)}
                aria-label={t.detail.close}
                className="absolute top-4 right-4 p-2 rounded-lg bg-[#0B1120]/80 hover:bg-[#0B1120] text-slate-100 border border-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="absolute bottom-4 left-6 right-6">
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-200 mb-1">
                  <span>{selectedEq.id}</span>
                  <span aria-hidden="true" className="text-slate-400">·</span>
                  <span>OKED {selectedEq.oked}</span>
                  <span aria-hidden="true" className="text-slate-400">·</span>
                  <span className="text-amber-400">{selectedEq.lotoCode}</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-white">
                  {selectedEq.name[lang]}
                </h2>
              </div>
            </div>

            <div className="p-6 space-y-6">
              {/* Key Specs Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pb-5 border-b border-slate-200 dark:border-slate-800 text-sm">
                <div>
                  <p className="text-xs text-slate-500">{t.detail.powerRating}</p>
                  <p className="font-mono text-slate-900 dark:text-slate-100 mt-0.5 tabular-nums">{selectedEq.powerRating}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">{t.detail.permit}</p>
                  <p className="text-slate-900 dark:text-slate-100 mt-0.5">{selectedEq.permitType[lang]}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">{t.detail.assignedWorkshops}</p>
                  <p className="text-emerald-600 dark:text-emerald-400 font-medium mt-0.5">
                    {(confirmedMap[selectedEq.id] || []).length > 0
                      ? (confirmedMap[selectedEq.id] || []).map((w) => w.code).join(', ')
                      : t.detail.notAssigned}
                  </p>
                </div>
              </div>

              {/* Aliases & Processes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pb-5 border-b border-slate-200 dark:border-slate-800">
                <div className="space-y-1.5">
                  <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">{t.detail.aliases}</h3>
                  <p className="text-xs font-mono text-slate-700 dark:text-slate-300 leading-relaxed">
                    {getDisplayAliases(selectedEq.aliases, lang).join(' · ')}
                  </p>
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">{t.detail.processes}</h3>
                  <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                    {selectedEq.processes.map((p) => p[lang]).join(' · ')}
                  </p>
                </div>
              </div>

              {/* Hazards List */}
              <div className="space-y-3">
                <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">{t.detail.hazards}</h3>
                <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                  {selectedEq.hazards.map((hz) => (
                    <div key={hz.id} className="p-4 bg-slate-50 dark:bg-[#0B1120]/50 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {hz.name[lang]}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-medium ${
                            hz.severity === 'critical'
                              ? 'text-rose-600 dark:text-rose-400'
                              : hz.severity === 'high'
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {hz.severity === 'critical' ? (
                            <ShieldAlert className="w-3.5 h-3.5" />
                          ) : (
                            <AlertTriangle className="w-3.5 h-3.5" />
                          )}
                          {SEVERITY_LABELS[hz.severity][lang]}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        {hz.description[lang]}
                      </p>
                      <p className="text-xs text-emerald-700 dark:text-emerald-400/90 pt-0.5">
                        <span className="text-slate-500">{t.detail.controlMeasure}: </span>
                        {hz.controlMeasure[lang]}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Required PPE */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">{t.detail.requiredPpe}</h3>
                <div className="flex flex-wrap gap-x-5 gap-y-2">
                  {selectedEq.ppe.map((p) => (
                    <div key={p} className="inline-flex items-center gap-2 text-xs text-slate-800 dark:text-slate-200">
                      <PpeIcon type={p} className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                      <span>{PPE_LABELS[p][lang]}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Standards & Source Citation */}
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
                <div>
                  <span className="text-slate-500">{t.detail.standards}: </span>
                  <span className="font-mono text-slate-800 dark:text-slate-200">{selectedEq.standards.join(' · ')}</span>
                </div>
                <div className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                  <BookOpen className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                  <span>{selectedEq.sourceCitation[lang]}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* AI Pasport / Manual Extractor Modal */}
      {extractorOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 dark:bg-black/75 backdrop-blur-sm"
          onClick={() => setExtractorOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={t.extractor.title}
        >
          <div
            className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 rounded-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-2xl p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
              <div className="space-y-1">
                <p className="text-xs font-mono text-amber-600 dark:text-amber-400">{t.extractor.pipelineHint}</p>
                <h2 className="text-xl font-bold text-slate-900 dark:text-slate-50">{t.extractor.title}</h2>
                <p className="text-sm text-slate-600 dark:text-slate-400">{t.extractor.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setExtractorOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label={t.extractor.cancel}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  {t.extractor.pasteLabel}
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setRawManualText(SAMPLE_MANUAL_TEXTS.hydrocyclone[lang]);
                      setExtractedEq(null);
                    }}
                    className="px-2.5 py-1 text-xs text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-500/10 border border-amber-300 dark:border-slate-700 hover:border-amber-500/60 rounded-md transition-colors cursor-pointer"
                  >
                    {t.extractor.loadSample1}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRawManualText(SAMPLE_MANUAL_TEXTS.screen[lang]);
                      setExtractedEq(null);
                    }}
                    className="px-2.5 py-1 text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-md transition-colors cursor-pointer"
                  >
                    {t.extractor.loadSample2}
                  </button>
                </div>
              </div>

              <textarea
                rows={7}
                value={rawManualText}
                onChange={(e) => setRawManualText(e.target.value)}
                placeholder={t.extractor.placeholder}
                className="w-full p-3.5 text-xs font-mono leading-relaxed bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setExtractorOpen(false)}
                className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 cursor-pointer"
              >
                {t.extractor.cancel}
              </button>
              <button
                type="button"
                disabled={!rawManualText.trim() || isExtracting}
                onClick={handleRunExtraction}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 transition-colors cursor-pointer"
              >
                <FileCode2 className="w-4 h-4" />
                <span>{isExtracting ? t.extractor.running : t.extractor.runBtn}</span>
              </button>
            </div>

            {extractedEq && (
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    {t.extractor.previewTitle}
                  </h3>
                  <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                    {extractedEq.id}
                  </span>
                </div>

                <pre className="p-4 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 text-[11px] font-mono text-slate-800 dark:text-slate-300 overflow-x-auto max-h-60 leading-relaxed">
                  {JSON.stringify(
                    {
                      canonical_id: extractedEq.id,
                      model_code: extractedEq.modelCode,
                      oked: extractedEq.oked,
                      name: extractedEq.name,
                      power_rating: extractedEq.powerRating,
                      loto_code: extractedEq.lotoCode,
                      aliases: extractedEq.aliases,
                      ppe: extractedEq.ppe,
                      hazards: extractedEq.hazards.map((h) => ({
                        name: h.name[lang],
                        severity: h.severity,
                      })),
                      standards: extractedEq.standards,
                    },
                    null,
                    2
                  )}
                </pre>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleConfirmAdd}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{t.extractor.addToCatalog}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
