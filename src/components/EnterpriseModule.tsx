import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Clock,
  Lock,
  ShieldCheck,
  X,
} from 'lucide-react';
import { SEVERITY_LABELS, UI_TEXT } from '../data/i18n';
import type {
  AuditLogEntry,
  Equipment,
  Lang,
  MatchDecision,
  Workshop,
  WorkshopMatch,
} from '../types';
import { EquipmentImage } from './EquipmentVisual';

interface EnterpriseModuleProps {
  lang: Lang;
  equipment: Equipment[];
  workshops: Workshop[];
  matches: WorkshopMatch[];
  auditLogs: AuditLogEntry[];
  onDecideMatch: (matchId: string, decision: MatchDecision) => void;
  onGoToSimulator: (workshopId: string) => void;
}

export function EnterpriseModule({
  lang,
  equipment,
  workshops,
  matches,
  auditLogs,
  onDecideMatch,
  onGoToSimulator,
}: EnterpriseModuleProps) {
  const t = UI_TEXT[lang].enterprise;
  const [selectedWsId, setSelectedWsId] = useState<string>(workshops[0]?.id || 'ws_1');

  const selectedWorkshop = useMemo(
    () => workshops.find((w) => w.id === selectedWsId) || workshops[0],
    [workshops, selectedWsId]
  );

  const wsMatches = useMemo(
    () =>
      matches
        .filter((m) => m.workshopId === selectedWsId)
        .sort((a, b) => b.totalScore - a.totalScore),
    [matches, selectedWsId]
  );

  const totals = useMemo(() => {
    return {
      confirmed: matches.filter((m) => m.decision === 'confirmed').length,
      pending: matches.filter((m) => m.decision === 'pending').length,
      rejected: matches.filter((m) => m.decision === 'rejected').length,
    };
  }, [matches]);

  return (
    <section className="space-y-7">
      {/* Enterprise Profile Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div className="space-y-1.5">
          <p className="text-xs font-mono text-amber-600 dark:text-amber-400 tracking-wide">
            {t.okedBadge}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            {t.enterpriseName}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">{t.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => onGoToSimulator(selectedWsId)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-white dark:bg-[#111827] hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-amber-600 dark:text-amber-400 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>{t.goToSimulator}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Strict Human-in-the-Loop Safety Gate Banner (all-around hairline border, no thick left bar) */}
      <div className="bg-amber-50 dark:bg-amber-500/[0.06] border border-amber-300 dark:border-amber-500/30 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">
              {t.safetyBannerTitle}
            </p>
            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              {t.safetyBannerText}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-5 text-xs font-mono tabular-nums shrink-0 pl-8 sm:pl-0">
          <div>
            <span className="text-slate-600 dark:text-slate-400 block">{t.confirmedCount}</span>
            <span className="text-base font-bold text-emerald-600 dark:text-emerald-400">{totals.confirmed}</span>
          </div>
          <div>
            <span className="text-slate-600 dark:text-slate-400 block">{t.pendingCount}</span>
            <span className="text-base font-bold text-amber-600 dark:text-amber-400">{totals.pending}</span>
          </div>
          <div>
            <span className="text-slate-600 dark:text-slate-400 block">{t.rejectedCount}</span>
            <span className="text-base font-bold text-rose-600 dark:text-rose-400">{totals.rejected}</span>
          </div>
        </div>
      </div>

      {/* Workshop Segmented Selector + Formula Line */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg overflow-x-auto">
          {workshops.map((ws) => {
            const wsConfCount = matches.filter(
              (m) => m.workshopId === ws.id && m.decision === 'confirmed'
            ).length;
            const active = ws.id === selectedWsId;
            return (
              <button
                key={ws.id}
                type="button"
                onClick={() => setSelectedWsId(ws.id)}
                className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2 ${
                  active
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800/70'
                }`}
              >
                <span>{ws.name[lang]}</span>
                <span
                  className={`font-mono tabular-nums text-[11px] ${
                    active ? 'text-slate-900' : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {wsConfCount}
                </span>
              </button>
            );
          })}
        </div>

        <p className="text-xs font-mono text-slate-600 dark:text-slate-400 tabular-nums">
          {t.formulaLabel}
        </p>
      </div>

      {/* Selected Workshop Context Line */}
      {selectedWorkshop && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
          <span className="text-slate-900 dark:text-slate-200 font-medium">
            {selectedWorkshop.name[lang]}
          </span>
          <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">·</span>
          <span className="font-mono tabular-nums">
            {selectedWorkshop.workerCount} {t.workersUnit}
          </span>
          <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">·</span>
          <span>
            {t.declaredProcesses}:{' '}
            <span className="text-slate-700 dark:text-slate-300">
              {selectedWorkshop.declaredProcesses.map((p) => p[lang]).join(' / ')}
            </span>
          </span>
        </div>
      )}

      {/* Main Split: Workshop AI Match Cards + Audit Log Sidebar */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        <div className="xl:col-span-2 space-y-4">
          {wsMatches.map((m) => {
            const eq = equipment.find((e) => e.id === m.equipmentId);
            if (!eq) return null;

            const weighted = (
              0.5 * m.processScore +
              0.3 * m.industryScore +
              0.2 * m.textScore
            ).toFixed(1);

            return (
              <div
                key={m.id}
                className={`bg-white dark:bg-[#111827] border rounded-xl overflow-hidden transition-colors shadow-xs dark:shadow-none ${
                  m.decision === 'confirmed'
                    ? 'border-emerald-400/60 dark:border-emerald-500/35'
                    : m.decision === 'rejected'
                    ? 'border-slate-200 dark:border-slate-800 opacity-75'
                    : 'border-amber-400/60 dark:border-amber-500/35'
                }`}
              >
                <div className="grid grid-cols-1 md:grid-cols-[200px_1fr]">
                  {/* Photo Thumbnail */}
                  <div className="relative h-44 md:h-full bg-slate-950">
                    <EquipmentImage
                      equipment={eq}
                      alt={eq.name[lang]}
                      cadLabel={UI_TEXT[lang].cadLabel}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0B1120]/80 via-transparent to-transparent" />
                    <span className="absolute bottom-2.5 left-3 font-mono text-[11px] text-amber-400 inline-flex items-center gap-1">
                      <Lock className="w-3 h-3" />
                      {eq.lotoCode}
                    </span>
                  </div>

                  {/* Content & Score Breakdown */}
                  <div className="p-5 flex flex-col justify-between gap-4">
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2 text-xs font-mono text-slate-500 dark:text-slate-400">
                            <span>{eq.id}</span>
                            <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">·</span>
                            <span
                              className={
                                eq.maxSeverity === 'critical'
                                  ? 'text-rose-600 dark:text-rose-400'
                                  : 'text-amber-600 dark:text-amber-400'
                              }
                            >
                              {SEVERITY_LABELS[eq.maxSeverity][lang]}
                            </span>
                          </div>
                          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50 mt-0.5">
                            {eq.name[lang]}
                          </h2>
                        </div>

                        <div className="text-right">
                          <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                            {t.totalMatch}
                          </span>
                          <span
                            className={`text-2xl font-bold font-mono tabular-nums ${
                              m.totalScore >= 85
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : m.totalScore >= 70
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {weighted}%
                          </span>
                        </div>
                      </div>

                      {/* Exact Formula Breakdown Bars */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                        <div>
                          <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400 mb-1">
                            <span>{t.processWeight}</span>
                            <span className="font-mono tabular-nums text-slate-900 dark:text-slate-200">
                              {m.processScore}
                            </span>
                          </div>
                          <div className="h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-amber-500 dark:bg-amber-400"
                              style={{ width: `${m.processScore}%` }}
                            />
                          </div>
                        </div>

                        <div>
                          <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400 mb-1">
                            <span>{t.industryWeight}</span>
                            <span className="font-mono tabular-nums text-slate-900 dark:text-slate-200">
                              {m.industryScore}
                            </span>
                          </div>
                          <div className="h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-emerald-500 dark:bg-emerald-400"
                              style={{ width: `${m.industryScore}%` }}
                            />
                          </div>
                        </div>

                        <div>
                          <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400 mb-1">
                            <span>{t.textWeight}</span>
                            <span className="font-mono tabular-nums text-slate-900 dark:text-slate-200">
                              {m.textScore}
                            </span>
                          </div>
                          <div className="h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-sky-500 dark:bg-sky-400"
                              style={{ width: `${m.textScore}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Reasoning */}
                      <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                        <span className="text-slate-500">{t.reasoningLabel}: </span>
                        {m.reasoning[lang]}
                      </p>
                    </div>

                    {/* Human-in-the-Loop Decision Footer */}
                    <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                      <div className="text-xs">
                        {m.decision === 'confirmed' && (
                          <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-medium">
                            <Check className="w-3.5 h-3.5" />
                            {t.confirmedLabel}
                            {m.reviewedBy && (
                              <span className="text-slate-500 font-normal">
                                · {m.reviewedBy} ({m.reviewedAt})
                              </span>
                            )}
                          </span>
                        )}
                        {m.decision === 'rejected' && (
                          <span className="inline-flex items-center gap-1.5 text-rose-600 dark:text-rose-400 font-medium">
                            <X className="w-3.5 h-3.5" />
                            {t.rejectedLabel}
                            {m.reviewedAt && (
                              <span className="text-slate-500 font-normal">
                                · {m.reviewedAt}
                              </span>
                            )}
                          </span>
                        )}
                        {m.decision === 'pending' && (
                          <span className="inline-flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-medium">
                            <Clock className="w-3.5 h-3.5" />
                            {t.pendingLabel}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onDecideMatch(m.id, 'confirmed')}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                            m.decision === 'confirmed'
                              ? 'bg-emerald-600 dark:bg-emerald-500 text-white dark:text-slate-950'
                              : 'bg-emerald-50 dark:bg-emerald-500/15 hover:bg-emerald-100 dark:hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/30'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{t.confirmBtn}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDecideMatch(m.id, 'rejected')}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                            m.decision === 'rejected'
                              ? 'bg-rose-600 dark:bg-rose-500 text-white'
                              : 'bg-rose-50 dark:bg-rose-500/15 hover:bg-rose-100 dark:hover:bg-rose-500/25 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-500/30'
                          }`}
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>{t.rejectBtn}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Audit Log Panel */}
        <aside className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4 shadow-xs dark:shadow-none">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{t.auditTitle}</h3>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {auditLogs.length}
            </span>
          </div>

          {auditLogs.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">{t.auditEmpty}</p>
          ) : (
            <ul className="divide-y divide-slate-200 dark:divide-slate-800/70 max-h-[520px] overflow-y-auto pr-1">
              {auditLogs.slice(0, 14).map((log) => (
                <li key={log.id} className="py-3 first:pt-0 space-y-0.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-medium ${
                        log.tone === 'emerald'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : log.tone === 'rose'
                          ? 'text-rose-600 dark:text-rose-400'
                          : log.tone === 'amber'
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {log.action[lang]}
                    </span>
                    <span className="font-mono tabular-nums text-[11px] text-slate-500 shrink-0">
                      {log.timestamp}
                    </span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 font-mono text-[11px] truncate" title={log.detail}>
                    {log.detail}
                  </p>
                  <p className="text-[11px] text-slate-500">{log.actor}</p>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </section>
  );
}
