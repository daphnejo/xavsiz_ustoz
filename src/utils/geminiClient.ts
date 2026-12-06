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

export interface TelegramStructuredCard {
  title: string;
  equipment: string;
  lotoCode: string;
  steps: string[];
  ppe: string[];
  citation: string;
}

export interface TelegramTraineeReply {
  intro: string;
  steps: string[];
  citation: string;
}

export interface TelegramEmergencyGrade {
  score: number;
  maxScore: 3;
  summary: string;
  passedSteps: string[];
  missedSteps: string[];
  citation: string;
}

/**
 * 4a. Telegram Bot Mode 1 (Usta) — structure master voice note into a Safety Knowledge Card.
 */
export async function structureKnowledgeCardWithGemini(
  noteText: string,
  lang: Lang
): Promise<TelegramStructuredCard> {
  try {
    const data = await postJson<TelegramStructuredCard>('/api/gemini/telegram', {
      action: 'structure_card',
      noteText,
      lang,
    });
    if (data && data.title && Array.isArray(data.steps) && data.steps.length > 0) {
      return data;
    }
  } catch {
    // Silent fallback when offline/unavailable
  }

  const lower = noteText.toLowerCase();
  const isCrusher = lower.includes('maydalagi') || lower.includes('smd') || lower.includes('дробил');

  if (lang === 'ru') {
    return isCrusher
      ? {
          title: 'Расклинка щековой дробилки СМД-110',
          equipment: 'Щековая дробилка СМД-110',
          lotoCode: 'LOTO-CR-01',
          steps: [
            'Отключить главный рубильник и дождаться полной остановки маховика.',
            'Установить персональный замок LOTO и бирку «НЕ ВКЛЮЧАТЬ!».',
            'Проверить нулевую энергию кнопкой «Пуск».',
            'Извлечь застрявшую руду только длинным ломом или манипулятором.',
          ],
          ppe: ['Каска', 'Защитные очки', 'Наушники', 'Перчатки'],
          citation: 'Инструкция п. 3.4 · ISO 12100',
        }
      : {
          title: 'Безопасный ремонт конвейера №3 (LOTO)',
          equipment: 'Ленточный конвейер №3 (1200мм)',
          lotoCode: 'LOTO-CV-03',
          steps: [
            'Полностью отключить электропитание на главном щите привода.',
            'Повесить личный замок LOTO и табличку «НЕ ВКЛЮЧАТЬ — РАБОТАЮТ ЛЮДИ!».',
            'Выполнить пробный пуск для проверки нулевой энергии.',
            'Оградить зону ремонта и убедиться в отсутствии персонала у барабана.',
          ],
          ppe: ['Каска', 'Защитные очки', 'Диэлектрические перчатки', 'Спецобувь'],
          citation: 'Инструкция п. 4.2 · ISO 12100',
        };
  }

  return isCrusher
    ? {
        title: 'SMD-110 jağli maydalagiçni tozalaş (LOTO)',
        equipment: 'Jağli maydalagiç SMD-110',
        lotoCode: 'LOTO-CR-01',
        steps: [
          'Asosiy rubilnikni öçiring va maxovik töliq töxtaşini kuting.',
          'Şaxsiy qizil LOTO qulfini va «YOQILMASIN!» belgisini osing.',
          '«Pusk» tugmasi orqali nol energiyani tekşiring.',
          'Tiqilgan rudani faqat uzun lom yoki manipulyator bilan oling.',
        ],
        ppe: ['Kaska', 'Himoya közoynagi', 'Quloqçin', 'Qölqop'],
        citation: 'Yöriqnoma 3.4-band · ISO 12100',
      }
    : {
        title: '3-konveyer ta’miridan oldingi LOTO tartibi',
        equipment: '3-tasmali konveyer (1200mm)',
        lotoCode: 'LOTO-CV-03',
        steps: [
          'Asosiy elektr şitidan konveyer tokini töliq öçiring.',
          'Şaxsiy LOTO qulfini va «YOQILMASIN — ODAMLAR IŞLAYAPTI!» belgisini osing.',
          'Sinov tugmasini bosib nol energiya holatini tasdiqlang.',
          'Ta’mir zonasini tösiq bilan belgilang va xodimlar xavfsizligini tekşiring.',
        ],
        ppe: ['Kaska', 'Himoya közoynagi', 'Dielektrik qölqop', 'Temir uçli etik'],
        citation: 'Yöriqnoma 4.2-band · ISO 12100',
      };
}

/**
 * 4b. Telegram Bot Mode 2 (Stajyor) — grounded step-by-step reply citing master & clause.
 */
export async function answerTraineeWithGemini(
  question: string,
  lang: Lang,
  cards: Array<{ number: number; title: string; author: string; citation: string; steps: string[] }>
): Promise<TelegramTraineeReply> {
  try {
    const data = await postJson<TelegramTraineeReply>('/api/gemini/telegram', {
      action: 'trainee_answer',
      question,
      lang,
      cards,
    });
    if (data && data.intro && Array.isArray(data.steps) && data.steps.length > 0) {
      return data;
    }
  } catch {
    // Silent fallback
  }

  const matched =
    cards.find((c) =>
      question.toLowerCase().includes('konveyer') || question.toLowerCase().includes('конвейер')
        ? c.title.toLowerCase().includes('konveyer') || c.title.toLowerCase().includes('конвейер')
        : false
    ) || cards[0];

  if (lang === 'ru') {
    return {
      intro:
        'Перед началом ремонта конвейера строго выполните 4 шага по проверенной методике:',
      steps: matched?.steps || [
        'Отключите питание на главном рубильнике привода.',
        'Установите персональный замок LOTO и предупреждающую бирку.',
        'Проверьте отсутствие напряжения (нулевая энергия) пробным пуском.',
        'Наденьте каску, очки, перчатки и только затем приступайте к осмотру.',
      ],
      citation: 'Опыт Рустам ака + Инструкция п. 4.2',
    };
  }

  return {
    intro:
      'Konveyer ta’mirini boşlaşdan oldin tasdiqlangan qadam-baqadam tartibni bajaring:',
    steps: matched?.steps || [
      'Asosiy elektr şitidan konveyer tokini töliq öçiring.',
      'Şaxsiy LOTO qulfini va «YOQILMASIN!» belgisini osing.',
      '«Pusk» tugmasi orqali nol energiya borligini tekşiring.',
      'Kaska, közoynak va dielektrik qölqop kiyib, söng ta’mirga kirişing.',
    ],
    citation: 'Rustam aka tajribasi + Yöriqnoma 4.2-band',
  };
}

/**
 * 4c. Telegram Bot Mode 3 (Avariya) — grade free-text emergency drill response (0..3).
 */
export async function gradeEmergencyWithGemini(
  answer: string,
  lang: Lang,
  scenario: string
): Promise<TelegramEmergencyGrade> {
  try {
    const data = await postJson<TelegramEmergencyGrade>('/api/gemini/telegram', {
      action: 'grade_emergency',
      answer,
      lang,
      scenario,
    });
    if (data && typeof data.score === 'number' && data.summary) {
      return {
        score: Math.max(0, Math.min(3, Math.round(data.score))),
        maxScore: 3,
        summary: data.summary,
        passedSteps: Array.isArray(data.passedSteps) ? data.passedSteps : [],
        missedSteps: Array.isArray(data.missedSteps) ? data.missedSteps : [],
        citation: data.citation || (lang === 'ru' ? 'Инструкция п. 7.1' : 'Yöriqnoma 7.1-band'),
      };
    }
  } catch {
    // Silent fallback
  }

  const low = answer.toLowerCase();
  const hasStop =
    /tros|töxtat|to'xtat|stop|avariya|öçir|o'chir|tok|выключ|стоп|трос|останов|отключ|рубильник/.test(
      low
    );
  const hasEvac =
    /işçi|ishchi|evaku|odam|uzoql|dispet|ogoh|xabar|рабоч|эваку|люд|диспетч|предупред|сообщ/.test(
      low
    );
  const hasFireOrLoto =
    /loto|qulf|öt öçir|o't o'chir|ognetush|kukun|yonğin|yong'in|nol|огнетуш|пожар|замок|провер/.test(
      low
    );

  const passed: string[] = [];
  const missed: string[] = [];

  if (lang === 'ru') {
    (hasStop ? passed : missed).push('Аварийная остановка тросом и отключение питания');
    (hasEvac ? passed : missed).push('Эвакуация 2 рабочих и доклад диспетчеру');
    (hasFireOrLoto ? passed : missed).push('Огнетушитель (порошковый/CO₂) и замок LOTO');
    const score = passed.length;
    return {
      score,
      maxScore: 3,
      summary:
        score === 3
          ? 'Отлично! Все 3 критических действия выполнены в правильном порядке — риск возгорания и травмы исключён.'
          : score === 2
          ? 'Хорошая реакция, но пропущен 1 обязательный шаг. Всегда доводите протокол до конца.'
          : 'Опасный пробел в действиях! При задымлении ролика сначала остановите линию, выведите людей и сообщите диспетчеру.',
      passedSteps: passed,
      missedSteps: missed,
      citation: 'Инструкция п. 7.1 · ППБ НГМК',
    };
  }

  (hasStop ? passed : missed).push('Avariya trosi / tugmasi orqali töxtatiş va tokni öçiriş');
  (hasEvac ? passed : missed).push('2 nafar işçini xavfsiz zonaga çiqariş va dispetçerga xabar beriş');
  (hasFireOrLoto ? passed : missed).push('Öt öçirgiç (kukunli/CO₂) tayyorlaş va LOTO qulfini osiş');
  const score = passed.length;

  return {
    score,
    maxScore: 3,
    summary:
      score === 3
        ? 'A’lo! Barça 3 ta muhim qadam töğri ketma-ketlikda bajarildi — yonğin va jarohat xavfi bartaraf etildi.'
        : score === 2
        ? 'Yaxşi reaksiya, ammo 1 ta majburiy qadam qolib ketdi. Avariya bayonnomasini töliq bajaring.'
        : 'Xavfli kamçilik! Rolikdan tutun çiqqanda avval liniyani töxtating, işçilarni çiqaring va dispetçerga xabar bering.',
    passedSteps: passed,
    missedSteps: missed,
    citation: 'Yöriqnoma 7.1-band · NGMK YXB',
  };
}

