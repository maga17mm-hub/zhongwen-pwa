// Двойной звуковой движок:
// 1. Web Speech API (zh-CN) для живой речи, когда голос установлен в системе
// 2. Web Audio API синтезатор контура тона по шкале Чжао [55, 35, 214, 51, 0] как мгновенный эталон/резерв

let audioCtx = null;
let cachedZhVoice = null;
let voicesChecked = false;

function getAudioContext() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function findChineseVoice() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  voicesChecked = true;
  cachedZhVoice =
    voices.find((v) => /^zh[-_]CN/i.test(v.lang)) ||
    voices.find((v) => /^zh/i.test(v.lang)) ||
    null;
  return cachedZhVoice;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  window.speechSynthesis.onvoiceschanged = () => {
    findChineseVoice();
  };
}

export function getAudioStatus() {
  const hasSpeech = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const voice = hasSpeech ? findChineseVoice() : null;
  return {
    hasSpeech,
    hasZhVoice: Boolean(voice),
    voiceName: voice ? `${voice.name} (${voice.lang})` : null,
    voicesChecked
  };
}

// Преобразование уровня шкалы Чжао (1..5) в частоту (Гц)
function chaoLevelToHz(level, baseLow = 145, baseHigh = 290) {
  const ratio = Math.max(0, Math.min(1, (level - 1) / 4));
  return baseLow * Math.pow(baseHigh / baseLow, ratio);
}

export function getToneContourPoints(tone) {
  switch (Number(tone)) {
    case 1: return [5, 5];
    case 2: return [3, 5];
    case 3: return [2.1, 1.0, 3.8];
    case 4: return [5, 1];
    case 0:
    default: return [3, 2.3];
  }
}

// Проигрывает точную мелодическую кривую тона (одного или пары) через Web Audio API
export function playToneContour(tones, speed = 1.0) {
  const ctx = getAudioContext();
  if (!ctx) return false;
  const list = Array.isArray(tones) ? tones : [tones];
  const now = ctx.currentTime + 0.02;
  const durPerSyllable = (0.42 / Math.max(0.5, speed));
  const gap = 0.07;

  list.forEach((tone, idx) => {
    const start = now + idx * (durPerSyllable + gap);
    const dur = tone === 0 ? durPerSyllable * 0.65 : durPerSyllable;
    const pts = getToneContourPoints(tone);

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(950, start);
    filter.Q.setValueAtTime(2.5, start);

    // Плавная огибающая громкости
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.16, start + 0.04);
    gain.gain.setValueAtTime(0.15, start + dur - 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, start + dur);

    // Кривая частоты по шкале Чжао
    osc.frequency.setValueAtTime(chaoLevelToHz(pts[0]), start);
    if (pts.length === 2) {
      osc.frequency.exponentialRampToValueAtTime(chaoLevelToHz(pts[1]), start + dur);
    } else if (pts.length === 3) {
      osc.frequency.exponentialRampToValueAtTime(chaoLevelToHz(pts[1]), start + dur * 0.55);
      osc.frequency.exponentialRampToValueAtTime(chaoLevelToHz(pts[2]), start + dur);
    }

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(start);
    osc.stop(start + dur + 0.02);
  });

  return true;
}

// Основная функция озвучки китайского текста/слога
export function speakChinese(text, { speed = 1.0, toneHint = null, forceContour = false } = {}) {
  if (forceContour && toneHint !== null) {
    playToneContour(toneHint, speed);
    return { mode: 'contour' };
  }

  const hasSpeech = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const zhVoice = hasSpeech ? findChineseVoice() : null;

  if (hasSpeech && zhVoice && text) {
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.voice = zhVoice;
      utter.lang = zhVoice.lang || 'zh-CN';
      utter.rate = speed < 0.9 ? 0.68 : 0.95;
      utter.pitch = 1.0;
      window.speechSynthesis.speak(utter);
      return { mode: 'tts', voice: zhVoice.name };
    } catch (_) {
      // Переходим на резерв
    }
  }

  // Если голос zh-CN недоступен (например, не установлен пакет речи) — проигрываем тоновый контур
  if (toneHint !== null) {
    playToneContour(toneHint, speed);
    return { mode: 'contour-fallback' };
  }

  if (hasSpeech && text) {
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'zh-CN';
      utter.rate = speed < 0.9 ? 0.68 : 0.95;
      window.speechSynthesis.speak(utter);
      return { mode: 'tts-generic' };
    } catch (_) {}
  }

  playToneContour(1, speed);
  return { mode: 'contour-fallback' };
}
