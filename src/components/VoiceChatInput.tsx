import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { AudioLines, Mic, Send, Square } from 'lucide-react';
import type { Lang } from '../types';
import {
  getSpeechRecognitionCtor,
  type BrowserSpeechRecognition,
} from '../utils/voiceEngine';

export interface VoicePromptChip {
  label: string;
  value: string;
}

interface VoiceChatInputProps {
  lang: Lang;
  placeholder: string;
  micLabel: string;
  demoVoiceText: string;
  demoVoiceLabel?: string;
  chips?: VoicePromptChip[];
  busy?: boolean;
  onSend: (text: string, isVoice: boolean) => void;
  accent?: 'amber' | 'emerald' | 'sky';
}

const WAVE_HEIGHTS = [10, 18, 26, 14, 24, 28, 16, 22, 12, 20, 14, 24];

export function AudioWaveform({
  active,
  barCount = 12,
  tone = 'amber',
}: {
  active: boolean;
  barCount?: number;
  tone?: 'amber' | 'emerald' | 'rose' | 'slate' | 'sky';
}) {
  const colorClass =
    tone === 'emerald'
      ? 'bg-emerald-500 dark:bg-emerald-400'
      : tone === 'rose'
      ? 'bg-rose-500 dark:bg-rose-400'
      : tone === 'sky'
      ? 'bg-sky-500 dark:bg-sky-400'
      : tone === 'slate'
      ? 'bg-slate-400 dark:bg-slate-500'
      : 'bg-amber-500 dark:bg-amber-400';

  return (
    <span className="inline-flex items-center gap-[2.5px] h-5 shrink-0" aria-hidden="true">
      {Array.from({ length: barCount }).map((_, idx) => {
        const basePct = Math.round((WAVE_HEIGHTS[idx % WAVE_HEIGHTS.length] / 28) * 100);
        return (
          <span
            key={idx}
            className={`w-[2.5px] rounded-full transition-all ${colorClass} ${
              active ? 'voice-bar opacity-100' : 'opacity-65'
            }`}
            style={{
              height: `${active ? Math.max(45, basePct) : Math.max(25, Math.round(basePct * 0.72))}%`,
              animationDelay: active ? `${(idx % 6) * 0.11}s` : undefined,
            }}
          />
        );
      })}
    </span>
  );
}

export function VoiceChatInput({
  lang,
  placeholder,
  micLabel,
  demoVoiceText,
  demoVoiceLabel,
  chips = [],
  busy = false,
  onSend,
  accent = 'amber',
}: VoiceChatInputProps) {
  const [draft, setDraft] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isSimulatingVoice, setIsSimulatingVoice] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [micHint, setMicHint] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const transcriptRef = useRef('');
  const simTimerRef = useRef<number | null>(null);
  const hintTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
      }
      if (simTimerRef.current) window.clearTimeout(simTimerRef.current);
      if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
    };
  }, []);

  const flashHint = (msg: string) => {
    setMicHint(msg);
    if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
    hintTimerRef.current = window.setTimeout(() => setMicHint(null), 3200);
  };

  const runSimulatedVoice = (customText?: string) => {
    if (isSimulatingVoice) return;
    const textToSend = (customText || demoVoiceText).trim();
    if (!textToSend) return;

    setIsSimulatingVoice(true);
    setInterimText(
      lang === 'uz'
        ? 'Ovozli xabar yozib olinmoqda...'
        : 'Запись голосового сообщения...'
    );

    if (simTimerRef.current) window.clearTimeout(simTimerRef.current);
    simTimerRef.current = window.setTimeout(() => {
      setIsSimulatingVoice(false);
      setInterimText('');
      onSend(textToSend, true);
      inputRef.current?.focus();
    }, 950);
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
    }
    setIsListening(false);
  };

  const handleMicToggle = () => {
    if (isSimulatingVoice) return;
    if (isListening) {
      stopListening();
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      flashHint(
        lang === 'uz'
          ? 'Mikrofon brauzerda yöq — demo ovozli xabar yuborilmoqda'
          : 'Микрофон недоступен — отправка демо-голоса'
      );
      runSimulatedVoice();
      return;
    }

    try {
      const rec = new Ctor();
      rec.lang = lang === 'ru' ? 'ru-RU' : 'uz-UZ';
      rec.continuous = false;
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      transcriptRef.current = '';
      recognitionRef.current = rec;
      setInterimText('');
      setIsListening(true);

      rec.onresult = (event) => {
        let finalPart = '';
        let interimPart = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const item = event.results[i];
          const text = item[0]?.transcript ?? '';
          if (item.isFinal) {
            finalPart += `${text} `;
          } else {
            interimPart += text;
          }
        }
        if (finalPart.trim()) {
          transcriptRef.current = `${transcriptRef.current} ${finalPart}`.trim();
        }
        const preview = `${transcriptRef.current} ${interimPart}`.trim();
        setInterimText(preview);
      };

      rec.onerror = (event) => {
        setIsListening(false);
        setInterimText('');
        recognitionRef.current = null;
        if (
          event.error === 'not-allowed' ||
          event.error === 'service-not-allowed' ||
          event.error === 'audio-capture'
        ) {
          flashHint(
            lang === 'uz'
              ? 'Mikrofon ruxsati yopiq — demo ovozli xabar işga tuşdi'
              : 'Доступ к микрофону закрыт — запущено демо-голос'
          );
          runSimulatedVoice();
        } else if (event.error === 'no-speech') {
          flashHint(
            lang === 'uz'
              ? 'Ovoz eşitilmadi — qayta bosing yoki Demo ovozdan foydalaning'
              : 'Речь не распознана — повторите или нажмите Демо-голос'
          );
        }
      };

      rec.onend = () => {
        setIsListening(false);
        recognitionRef.current = null;
        const captured = transcriptRef.current.trim();
        transcriptRef.current = '';
        setInterimText('');
        if (captured) {
          onSend(captured, true);
          inputRef.current?.focus();
        }
      };

      rec.start();
    } catch {
      setIsListening(false);
      flashHint(
        lang === 'uz'
          ? 'Demo ovozli xabar yuborilmoqda...'
          : 'Отправка демо-голосового сообщения...'
      );
      runSimulatedVoice();
    }
  };

  const submitDraft = () => {
    const clean = draft.trim();
    if (!clean) return;
    setDraft('');
    onSend(clean, false);
    inputRef.current?.focus();
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    submitDraft();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submitDraft();
    }
  };

  const sendBtnColor =
    accent === 'emerald'
      ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
      : accent === 'sky'
      ? 'bg-sky-500 hover:bg-sky-400 text-slate-950'
      : 'bg-amber-500 hover:bg-amber-400 text-slate-950';

  const recording = isListening || isSimulatingVoice;

  return (
    <div className="space-y-2 border-t border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-[#0D1424] px-3.5 py-3">
      {/* Quick clickable prompt chips */}
      {chips.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {chips.map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={() => onSend(chip.value, false)}
              className="px-2.5 py-1 rounded-md text-[11px] font-medium bg-white dark:bg-[#161F31] hover:bg-amber-500/15 dark:hover:bg-amber-500/20 text-slate-700 dark:text-slate-300 hover:text-amber-800 dark:hover:text-amber-300 border border-slate-200 dark:border-slate-700/80 hover:border-amber-500/40 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              {chip.label}
            </button>
          ))}
        </div>
      )}

      {/* Active recording waveform bar */}
      {recording && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-rose-500/10 dark:bg-rose-500/15 border border-rose-500/35 text-xs"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping shrink-0" />
            <AudioWaveform active tone="rose" barCount={10} />
            <span className="text-rose-700 dark:text-rose-200 font-medium truncate">
              {interimText ||
                (lang === 'uz'
                  ? 'Eşitilmoqda... gapiring'
                  : 'Слушаю... говорите')}
            </span>
          </div>
          {isListening && (
            <button
              type="button"
              onClick={stopListening}
              className="px-2 py-0.5 rounded-md bg-rose-600 text-white text-[11px] font-semibold shrink-0 cursor-pointer"
            >
              {lang === 'uz' ? 'Töxtatiş' : 'Стоп'}
            </button>
          )}
        </div>
      )}

      {micHint && !recording && (
        <p className="text-[11px] text-amber-700 dark:text-amber-300 px-1">{micHint}</p>
      )}

      {/* Main input bar: Mic + Stage Demo Voice + Text Input + Send */}
      <form onSubmit={handleFormSubmit} className="flex items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={handleMicToggle}
          title={micLabel}
          aria-label={micLabel}
          aria-pressed={recording}
          className={`relative inline-flex items-center justify-center gap-1.5 h-10 px-3 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer border ${
            recording
              ? 'bg-rose-600 hover:bg-rose-500 text-white border-rose-500 shadow-[0_0_0_4px_rgba(239,68,68,0.22)]'
              : 'bg-amber-500/15 hover:bg-amber-500 text-amber-700 dark:text-amber-300 hover:text-slate-950 border-amber-500/40'
          }`}
        >
          {recording ? (
            <Square className="w-3.5 h-3.5 fill-current shrink-0" />
          ) : (
            <Mic className="w-4 h-4 shrink-0" />
          )}
          <span className="hidden sm:inline whitespace-nowrap">
            {recording ? (lang === 'uz' ? 'Yozmoqda' : 'Запись') : micLabel}
          </span>
        </button>

        <button
          type="button"
          onClick={() => runSimulatedVoice()}
          disabled={recording}
          title={
            demoVoiceLabel ||
            (lang === 'uz'
              ? 'Sahna uçun demo ovozli xabar (mikrofonsiz)'
              : 'Демо-голосовое сообщение (без микрофона)')
          }
          aria-label={
            demoVoiceLabel ||
            (lang === 'uz' ? 'Demo ovoz yuboriş' : 'Отправить демо-голос')
          }
          className="inline-flex items-center justify-center gap-1 h-10 px-2.5 rounded-xl bg-white dark:bg-[#161F31] hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-[11px] font-semibold shrink-0 transition-colors cursor-pointer disabled:opacity-45"
        >
          <AudioLines className="w-3.5 h-3.5 text-amber-500 shrink-0" />
          <span className="hidden md:inline whitespace-nowrap">
            {demoVoiceLabel || (lang === 'uz' ? 'Demo ovoz' : 'Демо')}
          </span>
        </button>

        <input
          ref={inputRef}
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-label={placeholder}
          className="flex-1 min-w-0 h-10 px-3.5 rounded-xl bg-white dark:bg-[#111827] border border-slate-300 dark:border-slate-700 focus:border-amber-500 dark:focus:border-amber-400 focus:outline-none text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
        />

        <button
          type="submit"
          disabled={!draft.trim() && !busy}
          aria-label={lang === 'uz' ? 'Yuboriş' : 'Отправить'}
          className={`inline-flex items-center justify-center w-10 h-10 rounded-xl transition-colors shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${sendBtnColor}`}
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
