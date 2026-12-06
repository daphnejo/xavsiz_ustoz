import type { Lang } from '../types';

export interface BrowserSpeechRecognitionEvent {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      0: { transcript: string };
    };
  };
}

export interface BrowserSpeechRecognitionErrorEvent {
  error: string;
}

export interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

interface WindowWithSpeech extends Window {
  SpeechRecognition?: SpeechRecognitionCtor;
  webkitSpeechRecognition?: SpeechRecognitionCtor;
}

export function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as WindowWithSpeech;
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export function supportsSpeechSynthesis(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

/**
 * Converts 2026 Uzbek Latin diacritics into TTS-friendly text when a native uz-UZ voice
 * is unavailable, without altering displayed UI strings.
 */
function toTtsFriendlyText(text: string, lang: Lang): string {
  const cleaned = text.replace(/[#*`•·→]/g, ' ').replace(/\s+/g, ' ').trim();
  if (lang === 'ru') return cleaned;
  return cleaned
    .replace(/Ş/g, 'Sh')
    .replace(/ş/g, 'sh')
    .replace(/Ç/g, 'Ch')
    .replace(/ç/g, 'ch')
    .replace(/Ğ/g, 'G')
    .replace(/ğ/g, 'g')
    .replace(/Ö/g, 'O')
    .replace(/ö/g, 'o');
}

export function stopAiSpeech(): void {
  if (supportsSpeechSynthesis()) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore browser speech errors
    }
  }
}

export function speakAiText(
  text: string,
  lang: Lang,
  callbacks?: { onStart?: () => void; onEnd?: () => void }
): () => void {
  stopAiSpeech();
  const safeText = toTtsFriendlyText(text, lang);
  if (!safeText) {
    callbacks?.onEnd?.();
    return () => {};
  }

  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    window.clearTimeout(fallbackTimer);
    callbacks?.onEnd?.();
  };

  // Estimate duration so waveform stops cleanly even if a browser omits onend
  const estimatedMs = Math.max(2200, Math.min(18000, safeText.length * 72));
  const fallbackTimer = window.setTimeout(finish, estimatedMs);

  if (!supportsSpeechSynthesis()) {
    callbacks?.onStart?.();
    return () => {
      window.clearTimeout(fallbackTimer);
      finish();
    };
  }

  try {
    const utterance = new SpeechSynthesisUtterance(safeText);
    utterance.lang = lang === 'ru' ? 'ru-RU' : 'uz-UZ';
    utterance.rate = 1.02;
    utterance.pitch = 1.0;

    const voices = window.speechSynthesis.getVoices();
    if (voices.length > 0) {
      const preferred =
        lang === 'ru'
          ? voices.find((v) => v.lang.toLowerCase().startsWith('ru'))
          : voices.find((v) => v.lang.toLowerCase().startsWith('uz')) ||
            voices.find((v) => v.lang.toLowerCase().startsWith('tr')) ||
            voices.find((v) => v.lang.toLowerCase().startsWith('ru'));
      if (preferred) {
        utterance.voice = preferred;
        utterance.lang = preferred.lang;
      }
    }

    utterance.onstart = () => {
      callbacks?.onStart?.();
    };
    utterance.onend = finish;
    utterance.onerror = finish;

    callbacks?.onStart?.();
    window.speechSynthesis.speak(utterance);
  } catch {
    callbacks?.onStart?.();
  }

  return () => {
    window.clearTimeout(fallbackTimer);
    stopAiSpeech();
    if (!finished) {
      finished = true;
      callbacks?.onEnd?.();
    }
  };
}

export function estimateVoiceDuration(text: string): string {
  const secs = Math.max(2, Math.min(28, Math.round(text.length / 16)));
  return `0:${String(secs).padStart(2, '0')}`;
}
