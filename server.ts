import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const GEMINI_MODEL = 'gemini-2.5-flash';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function langRule(lang: string): string {
  if (lang === 'ru') {
    return 'Respond strictly in clear, professional industrial Russian (Cyrillic).';
  }
  return (
    'Respond strictly in the NEW 2026 Uzbek Latin alphabet using Ö/ö (not o‘/o\'), ' +
    'Ğ/ğ (not g‘/g\'), Ş/ş (not sh), Ç/ç (not ch), and ’ for tutuq belgisi (e.g., ta’lim, mas’ul, maydalaş, jağli, öçiriş, xavfsizlik, çalkaş, qöllanma). ' +
    'NEVER output legacy sh, ch, o\', g\' digraphs in Uzbek words.'
  );
}

const VALID_PPE_CODES = [
  'helmet',
  'respirator',
  'earmuffs',
  'dielectric_gloves',
  'goggles',
  'harness',
  'chemical_suit',
  'boots',
] as const;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  // 1. Live AI Inventory Normalizer
  app.post('/api/gemini/normalize', async (req: Request, res: Response) => {
    try {
      const rawName = typeof req.body?.rawName === 'string' ? req.body.rawName.trim() : '';
      const lang = req.body?.lang === 'ru' ? 'ru' : 'uz';
      const catalog = Array.isArray(req.body?.catalog) ? req.body.catalog.slice(0, 30) : [];

      if (!rawName || rawName.length > 300) {
        res.status(400).json({ error: 'Invalid rawName parameter.' });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
        return;
      }

      const catalogHint =
        catalog.length > 0
          ? `Known canonical NGMK catalog types:\n${catalog
              .map(
                (item: { id?: string; modelCode?: string; name?: string }) =>
                  `- ${item.id || ''}: ${item.name || ''} (${item.modelCode || ''})`
              )
              .join('\n')}`
          : '';

      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: `Normalize this raw messy industrial equipment string from a mining/metallurgical factory inventory (NGMK, Uzbekistan, OKED B07):\n"${rawName}"\n\n${catalogHint}`,
        config: {
          systemInstruction:
            'You are a senior industrial reliability & HSE engineer at NGMK (Navoi Mining and Metallurgical Company). ' +
            'Given any raw Russian/Uzbek/English abbreviated or misspelled machine name, identify its canonical equipment name, ' +
            'industrial category (with OKED code if relevant), confidence score (0-100 integer), 3-4 key safety hazards, and 3-5 required PPE items. ' +
            'If it matches one of the provided canonical catalog IDs closely, return that matched_id; otherwise return empty string "". ' +
            langRule(lang),
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              canonical_name: {
                type: Type.STRING,
                description: 'Standardized canonical equipment name with model code if applicable.',
              },
              matched_id: {
                type: Type.STRING,
                description: 'Matching catalog equipment ID if confident, else empty string.',
              },
              category: {
                type: Type.STRING,
                description: 'Industrial equipment category (e.g. Birlamçi maydalaş · OKED B07).',
              },
              confidence: {
                type: Type.INTEGER,
                description: 'Confidence percentage from 0 to 100.',
              },
              hazards: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '3 to 4 primary occupational safety hazards.',
              },
              ppe: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '3 to 5 mandatory PPE items.',
              },
            },
            required: ['canonical_name', 'category', 'confidence', 'hazards', 'ppe'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({
        canonical_name: String(parsed.canonical_name || rawName),
        matched_id: typeof parsed.matched_id === 'string' ? parsed.matched_id : '',
        category: String(parsed.category || 'OKED B07'),
        confidence: Math.max(0, Math.min(100, Math.round(Number(parsed.confidence) || 82))),
        hazards: Array.isArray(parsed.hazards) ? parsed.hazards.map(String).slice(0, 6) : [],
        ppe: Array.isArray(parsed.ppe) ? parsed.ppe.map(String).slice(0, 8) : [],
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gemini normalize error';
      res.status(502).json({ error: message });
    }
  });

  // 2. Live AI Technical Manual / Passport Extractor
  app.post('/api/gemini/extract', async (req: Request, res: Response) => {
    try {
      const manualText =
        typeof req.body?.manualText === 'string' ? req.body.manualText.trim() : '';

      if (!manualText || manualText.length > 15000) {
        res.status(400).json({ error: 'Invalid manualText parameter.' });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
        return;
      }

      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: `Extract structured industrial equipment catalog data, hazards, LOTO protocol, permits, standards, and PPE from this technical manual/passport text:\n\n${manualText}`,
        config: {
          systemInstruction:
            'You are an AI technical passport parser for NGMK (ISO 12100 industrial safety catalog). ' +
            'Always return BOTH Uzbek (using strict NEW 2026 Uzbek Latin alphabet: Ö/ö, Ğ/ğ, Ş/ş, Ç/ç, ’ — never legacy sh/ch/o\'/g\') AND Russian fields. ' +
            `For ppe_codes, use ONLY values from: ${VALID_PPE_CODES.join(', ')}. ` +
            'For severity/max_severity, use ONLY: critical, high, or medium. Extract 2 to 4 accurate hazards.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              name_uz: { type: Type.STRING },
              name_ru: { type: Type.STRING },
              model_code: { type: Type.STRING },
              oked: { type: Type.STRING },
              power_rating: { type: Type.STRING },
              short_desc_uz: { type: Type.STRING },
              short_desc_ru: { type: Type.STRING },
              loto_required: { type: Type.BOOLEAN },
              loto_code: { type: Type.STRING },
              permit_uz: { type: Type.STRING },
              permit_ru: { type: Type.STRING },
              max_severity: { type: Type.STRING },
              aliases: { type: Type.ARRAY, items: { type: Type.STRING } },
              standards: { type: Type.ARRAY, items: { type: Type.STRING } },
              ppe_codes: { type: Type.ARRAY, items: { type: Type.STRING } },
              process_uz: { type: Type.STRING },
              process_ru: { type: Type.STRING },
              hazards: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name_uz: { type: Type.STRING },
                    name_ru: { type: Type.STRING },
                    severity: { type: Type.STRING },
                    description_uz: { type: Type.STRING },
                    description_ru: { type: Type.STRING },
                    control_uz: { type: Type.STRING },
                    control_ru: { type: Type.STRING },
                  },
                  required: [
                    'name_uz',
                    'name_ru',
                    'severity',
                    'description_uz',
                    'description_ru',
                    'control_uz',
                    'control_ru',
                  ],
                },
              },
            },
            required: [
              'name_uz',
              'name_ru',
              'model_code',
              'loto_required',
              'loto_code',
              'max_severity',
              'ppe_codes',
              'hazards',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gemini extract error';
      res.status(502).json({ error: message });
    }
  });

  // 3. Live AI Safety Mentor (3D Xavfsiz Ustoz)
  app.post('/api/gemini/mentor', async (req: Request, res: Response) => {
    try {
      const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
      const lang = req.body?.lang === 'ru' ? 'ru' : 'uz';
      const ctx = req.body?.equipmentContext;

      if (!message || message.length > 1500 || !ctx || typeof ctx !== 'object') {
        res.status(400).json({ error: 'Invalid mentor request payload.' });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
        return;
      }

      const prompt = [
        `Active 3D Machine: ${ctx.name || ''} (${ctx.modelCode || ''}, ID: ${ctx.id || ''})`,
        `Power: ${ctx.powerRating || 'N/A'} | LOTO Code: ${ctx.lotoCode || 'N/A'} | Permit: ${ctx.permitType || 'N/A'}`,
        `Hazards: ${Array.isArray(ctx.hazards) ? ctx.hazards.join('; ') : ''}`,
        `Required PPE: ${Array.isArray(ctx.ppe) ? ctx.ppe.join(', ') : ''}`,
        `Standards: ${Array.isArray(ctx.standards) ? ctx.standards.join(', ') : 'ISO 12100'}`,
        `Current 3D LOTO Mission State: powerOff=${Boolean(ctx.missionState?.powerOff)}, lotoLocked=${Boolean(ctx.missionState?.lotoLocked)}, hazardCleared=${Boolean(ctx.missionState?.hazardCleared)}, mistakes=${Number(ctx.missionState?.mistakes) || 0}`,
        '',
        `Worker message / answer: "${message}"`,
      ].join('\n');

      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          systemInstruction:
            'You are a strict, practical NGMK senior industrial safety engineer (Katta TB muhandisi) coaching a factory worker inside a 3D LOTO safety simulator. ' +
            'Keep your reply concise (2-4 sharp, actionable sentences), grounded in the provided machine context, LOTO code, PPE, and ISO 12100. ' +
            'Classify verdict as: ' +
            '"safe" (worker gives a correct, safe action/answer following LOTO & PPE; scoreDelta between +4 and +10), ' +
            '"unsafe" (worker suggests bypassing guards, reaching in before power-off/LOTO, ignoring PPE; scoreDelta between -15 and -5), ' +
            '"partial" (worker mentions some steps but misses LOTO, zero-energy test, or PPE; scoreDelta 0), ' +
            'or "info" (worker is asking a safety question; scoreDelta 0). ' +
            'Return 1-3 short standard/protocol citations (e.g., LOTO code, ISO 12100, NGMK TB). ' +
            langRule(lang),
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: {
                type: Type.STRING,
                description: 'Concise senior safety engineer coaching reply (2-4 sentences).',
              },
              verdict: {
                type: Type.STRING,
                description: 'One of: safe, partial, unsafe, info.',
              },
              scoreDelta: {
                type: Type.INTEGER,
                description: 'Worker safety score delta (-15 to +10, or 0 for info/partial).',
              },
              citations: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '1 to 3 relevant standard or LOTO codes.',
              },
            },
            required: ['reply', 'verdict', 'scoreDelta', 'citations'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      const rawVerdict = String(parsed.verdict || 'info').toLowerCase();
      const verdict =
        rawVerdict === 'safe' || rawVerdict === 'unsafe' || rawVerdict === 'partial'
          ? rawVerdict
          : undefined;
      const rawDelta = Math.round(Number(parsed.scoreDelta) || 0);
      const scoreDelta = verdict ? Math.max(-15, Math.min(10, rawDelta)) : 0;

      res.json({
        reply: String(parsed.reply || ''),
        verdict,
        scoreDelta,
        citations: Array.isArray(parsed.citations) ? parsed.citations.map(String).slice(0, 4) : [],
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gemini mentor error';
      res.status(502).json({ error: message });
    }
  });

  // Dev: mount Vite middleware. Prod: serve built dist/ SPA.
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Xavfsiz Ustoz server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
