import { PPE_LABELS } from '../data/i18n';
import type { Equipment, Hazard, Lang, PpeType, Severity } from '../types';
import {
  evaluateInstructorMessage,
  extractEquipmentFromText,
  normalizeInventoryRows,
} from './fuzzyEngine';

export interface AiNormalizedResult {
  canonical_name: string;
  category: string;
  confidence: number;
  hazards: string[];
  ppe: string[];
  matched_id?: string;
}

export interface AiMentorResult {
  reply: string;
  verdict?: 'safe' | 'partial' | 'unsafe';
  scoreDelta: number;
  citations: string[];
}

const VALID_PPE = new Set<PpeType>([
  'helmet',
  'respirator',
  'earmuffs',
  'dielectric_gloves',
  'goggles',
  'harness',
  'chemical_suit',
  'boots',
]);

function normalizeSeverity(val: unknown): Severity {
  if (val === 'critical' || val === 'high' || val === 'medium') return val;
  return 'high';
}

async function postJson<T>(url: string, body: unknown, timeoutMs = 15000): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return (await res.json()) as T;
  } finally {
    window.clearTimeout(timer);
  }
}

/**
 * 1. Live AI Inventory Normalizer with silent local fallback on network failure.
 */
export async function normalizeSingleWithGemini(
  rawName: string,
  lang: Lang,
  catalog: Equipment[]
): Promise<AiNormalizedResult> {
  try {
    const data = await postJson<AiNormalizedResult>('/api/gemini/normalize', {
      rawName,
      lang,
      catalog: catalog.map((eq) => ({
        id: eq.id,
        modelCode: eq.modelCode,
        name: eq.name[lang],
      })),
    });
    if (data && data.canonical_name) {
      return {
        canonical_name: data.canonical_name,
        category: data.category || 'OKED B07',
        confidence: Math.max(0, Math.min(100, Math.round(Number(data.confidence) || 85))),
        hazards: Array.isArray(data.hazards) ? data.hazards : [],
        ppe: Array.isArray(data.ppe) ? data.ppe : [],
        matched_id: data.matched_id || '',
      };
    }
  } catch {
    // Silent fallback to local smart fuzzy engine if network/API is unavailable
  }

  const localRows = normalizeInventoryRows(
    [{ rawName, workshopHint: 'GMZ-2', inventoryNo: 'AI-CHK' }],
    catalog
  );
  const top = localRows[0];
  const matchedEq = top?.matchedEquipmentId
    ? catalog.find((e) => e.id === top.matchedEquipmentId)
    : undefined;

  if (matchedEq) {
    return {
      canonical_name: `${matchedEq.name[lang]} (${matchedEq.modelCode})`,
      category: `${matchedEq.processes[0]?.[lang] || 'OKED B07'} · ${matchedEq.oked}`,
      confidence: top.confidence,
      hazards: matchedEq.hazards.map((h) => h.name[lang]),
      ppe: matchedEq.ppe.map((p) => PPE_LABELS[p][lang]),
      matched_id: matchedEq.id,
    };
  }

  return {
    canonical_name: rawName.trim(),
    category:
      lang === 'uz'
        ? 'Yangi sanoat uskunasi nomzodi · OKED B07'
        : 'Новый кандидат оборудования · ОКЭД B07',
    confidence: Math.max(45, top?.confidence || 58),
    hazards:
      lang === 'uz'
        ? [
            'Aylanuvçi va harakatlanuvçi qismlarga qisilib qoliş xavfi',
            'Elektr toki urişi va ruxsatsiz işga tuşiş xavfi (LOTO)',
            'Sanoat şovqini, tebraniş va mineral çang ta’siri',
          ]
        : [
            'Риск захвата и защемления движущимися частями',
            'Поражение электротоком и несанкционированный пуск (LOTO)',
            'Промышленный шум, вибрация и минеральная пыль',
          ],
    ppe:
      lang === 'uz'
        ? ['Himoya kaskasi', 'Himoya közoynagi', 'Quloqçin', 'Temir uçli etik']
        : ['Защитная каска', 'Защитные очки', 'Наушники', 'Спецобувь с подноском'],
    matched_id: '',
  };
}

interface RawGeminiExtract {
  name_uz?: string;
  name_ru?: string;
  model_code?: string;
  oked?: string;
  power_rating?: string;
  short_desc_uz?: string;
  short_desc_ru?: string;
  loto_required?: boolean;
  loto_code?: string;
  permit_uz?: string;
  permit_ru?: string;
  max_severity?: string;
  aliases?: string[];
  standards?: string[];
  ppe_codes?: string[];
  process_uz?: string;
  process_ru?: string;
  hazards?: Array<{
    name_uz?: string;
    name_ru?: string;
    severity?: string;
    description_uz?: string;
    description_ru?: string;
    control_uz?: string;
    control_ru?: string;
  }>;
}

/**
 * 2. Live AI Manual / Passport Extractor with silent local fallback.
 */
export async function extractManualWithGemini(
  manualText: string,
  lang: Lang
): Promise<Equipment> {
  const baseFallback = extractEquipmentFromText(manualText);

  try {
    const data = await postJson<RawGeminiExtract>('/api/gemini/extract', {
      manualText,
      lang,
    });

    if (!data || (!data.name_uz && !data.name_ru)) {
      return baseFallback;
    }

    const ppe: PpeType[] = Array.isArray(data.ppe_codes)
      ? data.ppe_codes.filter((p): p is PpeType => VALID_PPE.has(p as PpeType))
      : [];

    const hazards: Hazard[] =
      Array.isArray(data.hazards) && data.hazards.length > 0
        ? data.hazards.slice(0, 6).map((h, i) => ({
            id: `hz_ai_${Date.now()}_${i}`,
            name: {
              uz: h.name_uz || h.name_ru || 'Mexanik xavf',
              ru: h.name_ru || h.name_uz || 'Механический риск',
            },
            severity: normalizeSeverity(h.severity),
            description: {
              uz: h.description_uz || h.description_ru || '',
              ru: h.description_ru || h.description_uz || '',
            },
            controlMeasure: {
              uz: h.control_uz || h.control_ru || 'LOTO qulfi va ŞHV majburiy.',
              ru: h.control_ru || h.control_uz || 'Обязательны LOTO и СИЗ.',
            },
          }))
        : baseFallback.hazards;

    const modelCode = (data.model_code || baseFallback.modelCode).trim();
    const lotoCode = (data.loto_code || baseFallback.lotoCode).trim();

    return {
      ...baseFallback,
      modelCode,
      oked: (data.oked || baseFallback.oked).trim(),
      powerRating: (data.power_rating || baseFallback.powerRating).trim(),
      name: {
        uz: (data.name_uz || baseFallback.name.uz).trim(),
        ru: (data.name_ru || baseFallback.name.ru).trim(),
      },
      shortDesc: {
        uz: (data.short_desc_uz || baseFallback.shortDesc.uz).trim(),
        ru: (data.short_desc_ru || baseFallback.shortDesc.ru).trim(),
      },
      lotoRequired:
        typeof data.loto_required === 'boolean' ? data.loto_required : baseFallback.lotoRequired,
      lotoCode,
      permitType: {
        uz: (data.permit_uz || baseFallback.permitType.uz).trim(),
        ru: (data.permit_ru || baseFallback.permitType.ru).trim(),
      },
      maxSeverity: normalizeSeverity(data.max_severity || baseFallback.maxSeverity),
      aliases:
        Array.isArray(data.aliases) && data.aliases.length > 0
          ? data.aliases.map((a) => String(a).toLowerCase().trim()).filter(Boolean).slice(0, 8)
          : baseFallback.aliases,
      standards:
        Array.isArray(data.standards) && data.standards.length > 0
          ? data.standards.map((s) => String(s).trim()).filter(Boolean).slice(0, 6)
          : baseFallback.standards,
      ppe: ppe.length > 0 ? ppe : baseFallback.ppe,
      processes:
        data.process_uz || data.process_ru
          ? [
              {
                uz: data.process_uz || baseFallback.processes[0]?.uz || 'Asosiy texnologik jarayon',
                ru: data.process_ru || baseFallback.processes[0]?.ru || 'Основной техпроцесс',
              },
            ]
          : baseFallback.processes,
      hazards,
      sourceCitation: {
        uz: `Texnik pasport · Gemini 2.5 Flash AI tahlili (${lotoCode})`,
        ru: `Техпаспорт · AI-анализ Gemini 2.5 Flash (${lotoCode})`,
      },
      isCustom: true,
    };
  } catch {
    return baseFallback;
  }
}

/**
 * 3. Live AI Safety Mentor (3D Xavfsiz Ustoz) with silent local fallback.
 */
export async function askSafetyMentorWithGemini(
  message: string,
  equipment: Equipment,
  lang: Lang,
  missionState: {
    powerOff: boolean;
    lotoLocked: boolean;
    hazardCleared: boolean;
    mistakes: number;
  }
): Promise<AiMentorResult> {
  try {
    const data = await postJson<AiMentorResult>('/api/gemini/mentor', {
      message,
      lang,
      equipmentContext: {
        id: equipment.id,
        name: equipment.name[lang],
        modelCode: equipment.modelCode,
        lotoCode: equipment.lotoCode,
        powerRating: equipment.powerRating,
        permitType: equipment.permitType[lang],
        hazards: equipment.hazards.map((h) => `${h.name[lang]} (${h.severity})`),
        ppe: equipment.ppe.map((p) => PPE_LABELS[p][lang]),
        standards: equipment.standards,
        missionState,
      },
    });
    if (data && data.reply) {
      return {
        reply: data.reply,
        verdict: data.verdict,
        scoreDelta: Number(data.scoreDelta) || 0,
        citations: Array.isArray(data.citations) ? data.citations : [equipment.lotoCode],
      };
    }
  } catch {
    // Silent fallback to local smart safety evaluator on network failure
  }

  return evaluateInstructorMessage(message, equipment, lang, PPE_LABELS);
}
