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

export interface TelegramChatTurn {
  role: 'user' | 'assistant';
  text: string;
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
  verdict: 'correct' | 'partial' | 'wrong';
  summary: string;
  passedSteps: string[];
  missedSteps: string[];
  citation: string;
}

export interface TelegramMasterOnlineReply {
  reply: string;
  cardTitle: string;
  steps: string[];
  citation: string;
}

/**
 * 4a. Telegram Bot Mode 1 (Usta) — structure ANY master note into a Safety Knowledge Card.
 */
export async function structureKnowledgeCardWithGemini(
  noteText: string,
  lang: Lang,
  history: TelegramChatTurn[] = []
): Promise<TelegramStructuredCard> {
  try {
    const data = await postJson<TelegramStructuredCard>(
      '/api/gemini/telegram',
      {
        action: 'structure_card',
        noteText,
        lang,
        history,
      },
      10000
    );
    if (data && data.title && Array.isArray(data.steps) && data.steps.length > 0) {
      return data;
    }
  } catch {
    // Seamless contextual fallback when offline/quota exceeded
  }

  const lower = noteText.toLowerCase();
  const isCrusher =
    lower.includes('maydalagi') || lower.includes('smd') || lower.includes('дробил');
  const isMill =
    lower.includes('tegirmon') || lower.includes('mşr') || lower.includes('мельниц');
  const isPump = lower.includes('nasos') || lower.includes('насос');
  const isCrane = lower.includes('kran') || lower.includes('кран');

  // Parse user's own clauses if they wrote custom steps
  const rawClauses = noteText
    .split(/[,.;!\n]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 12)
    .slice(0, 4)
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1) + (s.endsWith('.') ? '' : '.'));

  if (lang === 'ru') {
    const equipment = isCrusher
      ? 'Щековая дробилка СМД-110'
      : isMill
      ? 'Шаровая мельница МШР'
      : isPump
      ? 'Шламовый насос ГРТ'
      : isCrane
      ? 'Мостовой кран 50 т'
      : 'Ленточный конвейер №3 (1200мм)';
    const lotoCode = isCrusher
      ? 'LOTO-CR-01'
      : isMill
      ? 'LOTO-ML-02'
      : isPump
      ? 'LOTO-PM-05'
      : isCrane
      ? 'LOTO-CN-06'
      : 'LOTO-CV-03';
    const defaultSteps = [
      'Отключить электропитание на главном щите и дождаться полной остановки.',
      'Установить личный замок LOTO и бирку «НЕ ВКЛЮЧАТЬ — РАБОТАЮТ ЛЮДИ!».',
      'Проверить нулевую энергию пробным пуском перед началом работ.',
    ];
    return {
      title:
        rawClauses.length > 0
          ? `${equipment}: ${noteText.slice(0, 46).trim()}${noteText.length > 46 ? '…' : ''}`
          : `Безопасное обслуживание: ${equipment}`,
      equipment,
      lotoCode,
      steps: rawClauses.length >= 2 ? rawClauses : defaultSteps,
      ppe: ['Каска', 'Защитные очки', 'Диэл. перчатки', 'Спецобувь'],
      citation: 'Опыт Рустам ака · Инструкция п. 4.2',
    };
  }

  const equipment = isCrusher
    ? 'Jağli maydalagiç SMD-110'
    : isMill
    ? 'Şarli tegirmon MŞR'
    : isPump
    ? 'Şlam nasosi GRT'
    : isCrane
    ? 'Köprikli kran 50 t'
    : '3-tasmali konveyer (1200mm)';
  const lotoCode = isCrusher
    ? 'LOTO-CR-01'
    : isMill
    ? 'LOTO-ML-02'
    : isPump
    ? 'LOTO-PM-05'
    : isCrane
    ? 'LOTO-CN-06'
    : 'LOTO-CV-03';
  const defaultSteps = [
    'Asosiy elektr şitidan uskuna tokini töliq öçiring va töxtaşini kuting.',
    'Şaxsiy LOTO qulfini va «YOQILMASIN — ODAMLAR IŞLAYAPTI!» belgisini osing.',
    'Sinov «Pusk» tugmasi orqali nol energiyani tasdiqlang.',
  ];

  return {
    title:
      rawClauses.length > 0 && noteText.length > 18
        ? `${equipment}: ${noteText.slice(0, 44).trim()}${noteText.length > 44 ? '…' : ''}`
        : `${equipment} xavfsiz ta’mirlaş tartibi`,
    equipment,
    lotoCode,
    steps: rawClauses.length >= 2 ? rawClauses : defaultSteps,
    ppe: ['Kaska', 'Himoya közoynagi', 'Dielektrik qölqop', 'Temir uçli etik'],
    citation: 'Rustam aka tajribasi · Yöriqnoma 4.2-band',
  };
}

/**
 * 4b. Telegram Bot Mode 2 (Stajyor) — multi-turn grounded step-by-step reply.
 */
export async function answerTraineeWithGemini(
  question: string,
  lang: Lang,
  cards: Array<{ number: number; title: string; author: string; citation: string; steps: string[] }>,
  history: TelegramChatTurn[] = []
): Promise<TelegramTraineeReply> {
  try {
    const data = await postJson<TelegramTraineeReply>(
      '/api/gemini/telegram',
      {
        action: 'trainee_answer',
        question,
        lang,
        cards,
        history,
      },
      10000
    );
    if (data && data.intro && Array.isArray(data.steps) && data.steps.length > 0) {
      return data;
    }
  } catch {
    // Seamless contextual fallback from live Knowledge Base
  }

  const tokens = question
    .toLowerCase()
    .split(/[^a-zа-яёöğşç0-9]+/i)
    .filter((t) => t.length >= 3);

  let bestCard = cards[0];
  let bestScore = -1;
  for (const card of cards) {
    const hay = `${card.title} ${card.citation} ${card.steps.join(' ')}`.toLowerCase();
    const score = tokens.reduce((acc, tok) => acc + (hay.includes(tok) ? 1 : 0), 0);
    if (score > bestScore) {
      bestScore = score;
      bestCard = card;
    }
  }

  if (lang === 'ru') {
    return {
      intro: bestCard
        ? `По вашему вопросу найдена проверенная карточка #${bestCard.number} («${bestCard.title}»). Выполните шаги строго по порядку:`
        : 'Перед началом работ строго выполните базовые шаги LOTO и ТБ:',
      steps: bestCard?.steps || [
        'Отключите питание на главном рубильнике привода.',
        'Установите персональный замок LOTO и предупреждающую бирку.',
        'Проверьте нулевую энергию кнопкой «Пуск».',
        'Наденьте каску, очки, перчатки и оградите зону.',
      ],
      citation: bestCard
        ? `Опыт Рустам ака + ${bestCard.citation}`
        : 'Опыт Рустам ака + Инструкция п. 4.2',
    };
  }

  return {
    intro: bestCard
      ? `Savolingiz böyiça tasdiqlangan #${bestCard.number}-kartoçka («${bestCard.title}») topildi. Qadamlarni ketma-ket bajaring:`
      : 'Işni boşlaşdan oldin tasdiqlangan LOTO va TB qadamlarini bajaring:',
    steps: bestCard?.steps || [
      'Asosiy elektr şitidan konveyer tokini töliq öçiring.',
      'Şaxsiy LOTO qulfini va «YOQILMASIN!» belgisini osing.',
      '«Pusk» tugmasi orqali nol energiya borligini tekşiring.',
      'Kaska, közoynak va dielektrik qölqop kiyib, söng ta’mirga kirişing.',
    ],
    citation: bestCard
      ? `Rustam aka tajribasi + ${bestCard.citation}`
      : 'Rustam aka tajribasi + Yöriqnoma 4.2-band',
  };
}

/**
 * 4c. Telegram Bot Mode 3 (Avariya) — grade free-text emergency drill response (0..3 + Töğri/Xato).
 */
export async function gradeEmergencyWithGemini(
  answer: string,
  lang: Lang,
  scenario: string,
  history: TelegramChatTurn[] = []
): Promise<TelegramEmergencyGrade> {
  try {
    const data = await postJson<TelegramEmergencyGrade>(
      '/api/gemini/telegram',
      {
        action: 'grade_emergency',
        answer,
        lang,
        scenario,
        history,
      },
      10000
    );
    if (data && typeof data.score === 'number' && data.summary) {
      const score = Math.max(0, Math.min(3, Math.round(data.score)));
      return {
        score,
        maxScore: 3,
        verdict: score === 3 ? 'correct' : score === 2 ? 'partial' : 'wrong',
        summary: data.summary,
        passedSteps: Array.isArray(data.passedSteps) ? data.passedSteps : [],
        missedSteps: Array.isArray(data.missedSteps) ? data.missedSteps : [],
        citation: data.citation || (lang === 'ru' ? 'Инструкция п. 7.1' : 'Yöriqnoma 7.1-band'),
      };
    }
  } catch {
    // Seamless contextual fallback
  }

  const low = answer.toLowerCase();
  const hasStop =
    /tros|töxtat|to'xtat|stop|avariya|öçir|o'chir|tok|rubil|выключ|стоп|трос|останов|отключ|рубильник/.test(
      low
    );
  const hasEvac =
    /işçi|ishchi|evaku|odam|uzoql|dispet|ogoh|xabar|usta|рабоч|эваку|люд|диспетч|предупред|сообщ/.test(
      low
    );
  const hasFireOrLoto =
    /loto|qulf|öt|o't|ognetush|kukun|yonğin|yong'in|nol|suv sepma|огнетуш|пожар|замок|провер/.test(
      low
    );
  const hasDangerousWater = /suv sep|suv quy|водой|полить водой/.test(low) && !/sepma|не лей/.test(low);

  const passed: string[] = [];
  const missed: string[] = [];

  if (lang === 'ru') {
    (hasStop ? passed : missed).push('Аварийная остановка тросом и отключение питания');
    (hasEvac ? passed : missed).push('Эвакуация 2 рабочих и доклад диспетчеру');
    (hasFireOrLoto && !hasDangerousWater ? passed : missed).push(
      'Огнетушитель (порошковый/CO₂) и замок LOTO'
    );
    const score = hasDangerousWater ? Math.min(1, passed.length) : passed.length;
    const verdict = score === 3 ? 'correct' : score === 2 ? 'partial' : 'wrong';
    return {
      score,
      maxScore: 3,
      verdict,
      summary: hasDangerousWater
        ? 'ОШИБКА! Нельзя тушить водой электрооборудование под напряжением — риск смертельного поражения током. Используйте порошковый или CO₂ огнетушитель после отключения питания.'
        : score === 3
        ? 'ВЕРНО! Все 3 критических действия выполнены в правильном порядке — риск возгорания и травмы исключён.'
        : score === 2
        ? 'ЧАСТИЧНО ВЕРНО: хорошая реакция, но пропущен 1 обязательный шаг протокола. Всегда доводите алгоритм до конца.'
        : 'ОШИБКА: опасный пробел! При задымлении ролика сначала остановите линию тросом, выведите 2 рабочих и сообщите диспетчеру.',
      passedSteps: passed,
      missedSteps: missed,
      citation: 'Инструкция п. 7.1 · ППБ НГМК',
    };
  }

  (hasStop ? passed : missed).push('Avariya trosi / tugmasi orqali töxtatiş va tokni öçiriş');
  (hasEvac ? passed : missed).push('2 nafar işçini xavfsiz zonaga çiqariş va dispetçerga xabar beriş');
  (hasFireOrLoto && !hasDangerousWater ? passed : missed).push(
    'Öt öçirgiç (kukunli/CO₂) tayyorlaş va LOTO qulfini osiş'
  );
  const score = hasDangerousWater ? Math.min(1, passed.length) : passed.length;
  const verdict = score === 3 ? 'correct' : score === 2 ? 'partial' : 'wrong';

  return {
    score,
    maxScore: 3,
    verdict,
    summary: hasDangerousWater
      ? 'XATO! Kuçlaniş ostidagi uskunaga suv sepiş ölim xavfini tuğdiradi. Avval tokni öçirib, faqat kukunli yoki CO₂ öt öçirgiçdan foydalaning.'
      : score === 3
      ? 'TÖĞRI! Barça 3 ta muhim qadam töğri ketma-ketlikda bajarildi — yonğin va jarohat xavfi bartaraf etildi.'
      : score === 2
      ? 'QISMAN TÖĞRI: yaxşi reaksiya, ammo 1 ta majburiy qadam qolib ketdi. Avariya bayonnomasini töliq bajaring.'
      : 'XATO: xavfli kamçilik! Rolikdan tutun çiqqanda avval liniyani tros bilan töxtating, 2 işçini çiqaring va dispetçerga xabar bering.',
    passedSteps: passed,
    missedSteps: missed,
    citation: 'Yöriqnoma 7.1-band · NGMK YXB',
  };
}

/**
 * 4d. Telegram Bot Mode 4 (Usta Onlayn) — live Gemini follow-up conversation as Rustam aka.
 */
export async function askMasterOnlineWithGemini(
  question: string,
  lang: Lang,
  history: TelegramChatTurn[] = []
): Promise<TelegramMasterOnlineReply> {
  try {
    const data = await postJson<TelegramMasterOnlineReply>(
      '/api/gemini/telegram',
      {
        action: 'master_online',
        question,
        lang,
        history,
      },
      10000
    );
    if (data && data.reply) {
      return data;
    }
  } catch {
    // Seamless offline master response
  }

  if (lang === 'ru') {
    return {
      reply:
        'Привет, Сардор! По этому нестандартному случаю главное правило: не прикасайся к работающему узлу, оцени нагрев/вибрацию с безопасной дистанции, сообщи мастеру смены и осматривай только после полной остановки и установки замка LOTO.',
      cardTitle: `Рекомендация мастера: ${question.slice(0, 42)}`,
      steps: [
        'Не приближаться и не касаться работающего узла.',
        'Сообщить номер оборудования мастеру смены и диспетчеру.',
        'Выполнить осмотр только после отключения питания и установки LOTO.',
      ],
      citation: 'Живой ответ Рустам ака · Инструкция п. 5.6',
    };
  }

  return {
    reply:
      'Salom Sardor! Bu nostandart holatda asosiy qoida: işlayotgan uzelga qöl tekkizmang, qiziş yoki tebranişni xavfsiz masofadan kuzating, smena ustasiga xabar bering va faqat töliq töxtatib LOTO qulfi osilgandan söng tekşiring.',
    cardTitle: `Usta tavsiyasi: ${question.slice(0, 42)}`,
    steps: [
      'Işlayotgan uzelga qöl yoki asbob tekkizmang — masofadan kuzating.',
      'Uskuna raqamini smena ustasi va dispetçerga darhol xabar qiling.',
      'Faqat tok öçirilib LOTO qulfi osilgandan söng tekşiruv ötkazing.',
    ],
    citation: 'Rustam aka jonli tasdiği · Yöriqnoma 5.6-band',
  };
}

export interface WorkerTutorQuiz {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface WorkerTutorReply {
  intro: string;
  spokenSummary: string;
  steps: string[];
  citation: string;
  quiz: WorkerTutorQuiz;
}

export interface PeerMasterReply {
  senderName: string;
  workshopLabel: string;
  reply: string;
}

/**
 * 5a. Worker Voice AI Tutor — grounded step-by-step reply + mini-quiz to boost safety score.
 */
export async function askWorkerTutorWithGemini(
  question: string,
  lang: Lang,
  cards: Array<{
    number: number;
    title: string;
    lotoCode: string;
    citation: string;
    steps: string[];
  }>,
  history: TelegramChatTurn[] = []
): Promise<WorkerTutorReply> {
  try {
    const data = await postJson<WorkerTutorReply>(
      '/api/gemini/telegram',
      {
        action: 'worker_tutor',
        question,
        lang,
        cards,
        history,
      },
      10000
    );
    if (data && data.intro && Array.isArray(data.steps) && data.steps.length > 0 && data.quiz) {
      return data;
    }
  } catch {
    // Seamless offline fallback grounded in Master Rustam aka's live cards
  }

  const tokens = question
    .toLowerCase()
    .split(/[^a-zа-яёöğşç0-9]+/i)
    .filter((t) => t.length >= 3);

  let bestCard = cards[0];
  let bestScore = -1;
  for (const card of cards) {
    const hay = `${card.title} ${card.lotoCode} ${card.citation} ${card.steps.join(' ')}`.toLowerCase();
    const score = tokens.reduce((acc, tok) => acc + (hay.includes(tok) ? 1 : 0), 0);
    if (score > bestScore) {
      bestScore = score;
      bestCard = card;
    }
  }

  const isSmoke = /tutun|yonğin|olov|qizi|дым|пожар|огонь|нагрев/i.test(question);

  if (lang === 'ru') {
    const steps = isSmoke
      ? [
          'Немедленно потяните аварийный трос остановки конвейера.',
          'Отключите питание на главном щите и установите замок LOTO.',
          'Выведите людей из зоны задымления и сообщите диспетчеру.',
          'Используйте только порошковый или CO₂ огнетушитель (не воду!).',
        ]
      : bestCard?.steps || [
          'Отключите питание на главном рубильнике привода.',
          'Установите персональный замок LOTO и бирку «НЕ ВКЛЮЧАТЬ!».',
          'Проверьте нулевую энергию кнопкой «Пуск».',
        ];
    return {
      intro: isSmoke
        ? 'При задымлении ролика действуйте строго по аварийному протоколу:'
        : bestCard
        ? `По карточке #${bestCard.number} мастера Рустам ака («${bestCard.title}») выполните шаги:`
        : 'Выполните базовые шаги LOTO перед началом работ:',
      spokenSummary: isSmoke
        ? 'Внимание! Сразу остановите конвейер аварийным тросом, отключите питание, выведите рабочих и ни в коем случае не лейте воду.'
        : `Сардор, перед работой по карточке номер ${bestCard?.number ?? 12} сначала отключите рубильник, установите личный замок LOTO и проверьте нулевую энергию.`,
      steps,
      citation: isSmoke
        ? 'Рустам ака · Инструкция п. 7.1 (ППБ)'
        : bestCard
        ? `Карточка #${bestCard.number} · ${bestCard.citation}`
        : 'Рустам ака · Инструкция п. 4.2',
      quiz: isSmoke
        ? {
            question: 'Чем разрешено тушить дымящийся ролик под напряжением?',
            options: [
              'Полить водой из шланга',
              'Отключить питание и применить порошковый/CO₂ огнетушитель',
              'Снять кожух на работающей ленте',
            ],
            correctIndex: 1,
            explanation:
              'Вода проводит ток — сначала аварийная остановка и отключение питания, затем порошковый или CO₂ огнетушитель.',
          }
        : {
            question: 'Что нужно сделать СРАЗУ после установки замка LOTO?',
            options: [
              'Сразу начинать смазку или ремонт',
              'Проверить нулевую энергию пробной кнопкой «Пуск»',
              'Оставить ключ в замке на щите',
            ],
            correctIndex: 1,
            explanation:
              'Пробный «Пуск» подтверждает отсутствие остаточной и электрической энергии (правило Try-Out).',
          },
    };
  }

  const steps = isSmoke
    ? [
        'Darhol avariya trosini tortib konveyerni töxtating.',
        'Asosiy şitdan elektr tokini öçiring va LOTO qulfini osing.',
        'Xodimlarni tutun zonasidan çiqaring va dispetçerga xabar bering.',
        'Faqat kukunli yoki CO₂ öt öçirgiç işlating (suv sepmang!).',
      ]
    : bestCard?.steps || [
        'Asosiy elektr şitidan rubilnikni öçiring.',
        'Şaxsiy LOTO qulfini va «YOQILMASIN!» belgisini osing.',
        'Sinov «Pusk» tugmasi orqali nol energiyani tekşiring.',
      ];

  return {
    intro: isSmoke
      ? 'Rolikdan tutun çiqqanda avariya bayonnomasini darhol bajaring:'
      : bestCard
      ? `Rustam aka yaratgan #${bestCard.number}-kartoçka («${bestCard.title}») böyiça qadamlar:`
      : 'Işni boşlaşdan oldin asosiy LOTO qadamlarini bajaring:',
    spokenSummary: isSmoke
      ? 'Diqqat Sardor! Darhol avariya trosi bilan konveyerni töxtating, tokni öçiring, işçilarni uzoqlaştirib faqat kukunli öt öçirgiç tayyorlang.'
      : `Sardor, ${bestCard?.number ?? 12}-kartoçka böyiça avval rubilnikni öçiring, şaxsiy LOTO qulfini osing va sinov pusk orqali nol energiyani tekşiring.`,
    steps,
    citation: isSmoke
      ? 'Rustam aka · Yöriqnoma 7.1-band'
      : bestCard
      ? `Kartoçka #${bestCard.number} · ${bestCard.citation}`
      : 'Rustam aka · Yöriqnoma 4.2-band',
    quiz: isSmoke
      ? {
          question: 'Kuçlaniş ostidagi tutayotgan rolikka qanday çora köriladi?',
          options: [
            'Şlangdan suv sepiş',
            'Tokni öçirib, kukunli yoki CO₂ öt öçirgiç qöllaş',
            'Lenta işlayotganda qopqoqni yeçiş',
          ],
          correctIndex: 1,
          explanation:
            'Suv elektr tokini ötkazadi — avval töxtatiş va tokni öçiriş, söng kukunli yoki CO₂ öt öçirgiç işlatiş şart.',
        }
      : {
          question: 'LOTO qulfini osgandan söng DARHOL nima qiliş kerak?',
          options: [
            'Darhol moylaş yoki ta’mirni boşlaş',
            'Sinov «Pusk» tugmasi bilan nol energiyani tekşiriş',
            'Kalitni şitdagi qulfda qoldiriş',
          ],
          correctIndex: 1,
          explanation:
            'Sinov «Pusk» (Try-Out) uskunada qoldiq va elektr energiya yöqligini tasdiqlaydi.',
        },
  };
}

/**
 * 5b. Masters Council Peer Chat — live reply from another shift master (Alisher / Dilshod usta).
 */
export async function askPeerMasterWithGemini(
  message: string,
  lang: Lang,
  history: TelegramChatTurn[] = []
): Promise<PeerMasterReply> {
  try {
    const data = await postJson<PeerMasterReply>(
      '/api/gemini/telegram',
      {
        action: 'peer_master',
        message,
        lang,
        history,
      },
      10000
    );
    if (data && data.reply) {
      return data;
    }
  } catch {
    // Seamless peer master offline reply
  }

  const pickDilshod = message.length % 2 === 1;
  if (lang === 'ru') {
    return pickDilshod
      ? {
          senderName: 'Дилшод уста',
          workshopLabel: '2-й цех · Обогащение',
          reply:
            'Принято, Рустам ака! У нас на прошлой смене похожий сигнал был на узле привода — проверили температуру подшипников тепловизором после установки LOTO и обновили карточку для новичков.',
        }
      : {
          senderName: 'Алишер уста',
          workshopLabel: '1-й цех · Дробление',
          reply:
            'Спасибо за предупреждение, Рустам ака! Передал своей смене на пятиминутке. Если нужна резервная пара замков LOTO или механик — дайте знать.',
        };
  }

  return pickDilshod
    ? {
        senderName: 'Dilşod usta',
        workshopLabel: '2-sex · Boyitiş',
        reply:
          'Qabul qilindi, Rustam aka! Ötgan smenada bizda ham xuddi şunday holat böldi — LOTO qulfini osgandan söng podşipnik haroratini teplovizor bilan tekşirdik va yangi işçilarga kartoçka qöşdik.',
      }
    : {
        senderName: 'Alişer usta',
        workshopLabel: '1-sex · Maydalaş',
        reply:
          'Ogohlantiriş uçun rahmat, Rustam aka! Öz smenamdagi operatorlarga instruktajda yetkazaman. Qöşimça LOTO qulfi yoki mexanik kerak bölsa, darhol yozing.',
      };
}



