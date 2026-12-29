// Надёжный звуковой движок (Web Audio API с безопасной нормализацией + HTMLAudio fallback + TTS fallback):
// - 243 слога и тона в audio/syllabs/*.mp3
// - 68 базовых слов HSK 1 в audio/words/*.mp3
// - 1819 фраз, примеров, таблиц и диалогов всех 9 блоков в audio/phrases/*.mp3

import { PHRASE_AUDIO_MANIFEST } from './data/audioManifest.js';
import { EXTRA_SYLLAB_KEYS } from './data/syllabKeys.js';

const AUDIO_BASE_URL = new URL('../audio/', import.meta.url);

const SYLLAB_SET = new Set([
  'bo1', 'po1', 'mo1', 'fo1', 'de1', 'te1', 'ne1', 'le1', 'ge1', 'ke1', 'he1',
  'ji1', 'qi1', 'xi1', 'zhi1', 'chi1', 'shi1', 'ri4', 'zi1', 'ci1', 'si1',
  'ba1', 'pa4', 'ma1', 'fa1', 'da4', 'ta1', 'ni3', 'lai2', 'ka1', 'zi4', 'ci4', 'si4',
  'a1', 'o1', 'e1', 'yi1', 'wu1', 'yu1', 'ai1', 'ai4', 'ei1', 'ao1', 'hao3', 'ou1', 'kou3',
  'ye1', 'xie4', 'wo1', 'guo2', 'an1', 'san1', 'ang1', 'bang1', 'en1', 'ren2', 'eng1', 'peng2',
  'yin1', 'ying1', 'ting1', 'zhong1',
  'pa1', 'shan1', 'xian1', 'lu4', 'lv4',
  'ma2', 'ma3', 'ma4', 'ma5', 'ba2', 'ba3', 'ba4', 'shi2', 'shi3', 'shi4',
  'ni2', 'bu2', 'bu4', 'yi2', 'yi4', 'ge4', 'er2', 'na3', 'li3', 'ming2', 'na4', 'de5',
  ...EXTRA_SYLLAB_KEYS
]);

// Быстрый индекс по базе слога (например 'ma' -> ['ma1', 'ma2', 'ma3', 'ma4', 'ma5']) для мягкого фолбэка
const SYLLAB_BY_BASE = new Map();
for (const key of SYLLAB_SET) {
  const base = key.replace(/[1-5]$/, '');
  if (!SYLLAB_BY_BASE.has(base)) SYLLAB_BY_BASE.set(base, []);
  SYLLAB_BY_BASE.get(base).push(key);
}

const WORD_SET = new Set([
  '今天', '开水', '工作', '桌子', '明天', '银行', '牛奶', '学校', '孩子',
  '老师', '美国', '水果', '比赛', '椅子', '上班', '问题', '报纸', '但是', '认识',
  '谢谢', '一起', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十',
  '人', '大', '小', '口', '日', '月', '木', '水', '女', '心', '你', '好', '我', '他', '她', '们',
  '再见', '是', '不', '有', '没有', '叫', '什么', '谁', '哪', '吗', '的', '个', '喝', '吃', '想', '去', '来',
  '茶', '咖啡', '朋友', '学生'
]);

const PHRASE_MAP = {
  '你好': ['syll:ni2', 'syll:hao3'],
  '中国': ['syll:zhong1', 'syll:guo2'],
  '中国人': ['syll:zhong1', 'syll:guo2', 'word:人'],
  '不是': ['syll:bu2', 'word:是'],
  '一个': ['syll:yi2', 'syll:ge4'],
  '一个一起': ['syll:yi2', 'syll:ge4', 'word:一起'],
  '哪儿': ['word:哪', 'syll:er2'],
  '李明': ['syll:li3', 'syll:ming2'],
  '安娜': ['syll:an1', 'syll:na4'],
  '喝茶': ['word:喝', 'word:茶'],
  '我喝茶': ['word:我', 'word:喝', 'word:茶'],
  '我是学生': ['word:我', 'word:是', 'word:学生'],
  '你是老师吗': ['word:你', 'word:是', 'word:老师', 'word:吗'],
  '我不是学生': ['word:我', 'syll:bu2', 'word:是', 'word:学生'],
  '他是我的朋友': ['word:他', 'word:是', 'word:我', 'word:的', 'word:朋友'],
  '我想喝水': ['word:我', 'word:想', 'word:喝', 'word:水'],
  '你叫什么': ['word:你', 'word:叫', 'word:什么']
};

const PINYIN_DIACRITIC_MAP = {
  'ā': ['a', 1], 'á': ['a', 2], 'ǎ': ['a', 3], 'à': ['a', 4],
  'ō': ['o', 1], 'ó': ['o', 2], 'ǒ': ['o', 3], 'ò': ['o', 4],
  'ē': ['e', 1], 'é': ['e', 2], 'ě': ['e', 3], 'è': ['e', 4],
  'ī': ['i', 1], 'í': ['i', 2], 'ǐ': ['i', 3], 'ì': ['i', 4],
  'ū': ['u', 1], 'ú': ['u', 2], 'ǔ': ['u', 3], 'ù': ['u', 4],
  'ǖ': ['v', 1], 'ǘ': ['v', 2], 'ǚ': ['v', 3], 'ǜ': ['v', 4], 'ü': ['v', 0]
};

// Карта традиционных форм → упрощённых (для примеров вроде 繁體字)
const TRAD_TO_SIMP = {
  '體': '体', '繁': '繁', '漢': '汉', '語': '语', '學': '学', '國': '国',
  '書': '书', '時': '时', '間': '间', '說': '说', '聽': '听', '見': '见',
  '買': '买', '賣': '卖', '車': '车', '門': '门', '問': '问', '開': '开',
  '關': '关', '電': '电', '話': '话', '謝': '谢', '對': '对', '沒': '没'
};

// Короткий пустой WAV для мгновенного разблокирования <audio> и обхода тихого режима iOS
const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

let audioCtx = null;
let masterCompressor = null;
let sharedHtmlAudio = null;
let audioUnlocked = false;
const bufferCache = new Map();
const pendingDecodes = new Map();
let activeSources = [];
let activeTimers = [];
let playSerial = 0;
let currentSpeakingState = { playing: false, key: null };
const stateListeners = new Set();

function notifyAudioState(playing, key = null) {
  currentSpeakingState = { playing, key };
  stateListeners.forEach((fn) => {
    try { fn(currentSpeakingState); } catch (_) {}
  });
}

export function onAudioStateChange(listener) {
  stateListeners.add(listener);
  return () => stateListeners.delete(listener);
}

export function getAudioState() {
  return currentSpeakingState;
}

function configureIosAudioSession() {
  try {
    if (typeof navigator !== 'undefined' && navigator.audioSession) {
      navigator.audioSession.type = 'playback';
    }
  } catch (_) {}
}

function getSharedHtmlAudio() {
  if (typeof Audio === 'undefined') return null;
  if (!sharedHtmlAudio) {
    sharedHtmlAudio = new Audio();
    sharedHtmlAudio.preload = 'auto';
    sharedHtmlAudio.playsInline = true;
    sharedHtmlAudio.setAttribute('playsinline', '');
  }
  return sharedHtmlAudio;
}

function getOrCreateAudioContext() {
  if (typeof window === 'undefined') return null;
  if (audioCtx && audioCtx.state === 'closed') {
    audioCtx = null;
    masterCompressor = null;
  }
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    try {
      audioCtx = new Ctx();
      if (typeof audioCtx.createDynamicsCompressor === 'function') {
        masterCompressor = audioCtx.createDynamicsCompressor();
        masterCompressor.threshold.setValueAtTime(-8, audioCtx.currentTime);
        masterCompressor.knee.setValueAtTime(12, audioCtx.currentTime);
        masterCompressor.ratio.setValueAtTime(8, audioCtx.currentTime);
        masterCompressor.attack.setValueAtTime(0.003, audioCtx.currentTime);
        masterCompressor.release.setValueAtTime(0.14, audioCtx.currentTime);
        masterCompressor.connect(audioCtx.destination);
      }
    } catch (_) {
      audioCtx = null;
      masterCompressor = null;
    }
  }
  return audioCtx;
}

// Синхронная разблокировка Web Audio + HTMLAudio внутри пользовательского жеста
export function unlockAudioSync() {
  configureIosAudioSession();
  const ctx = getOrCreateAudioContext();
  if (ctx && (ctx.state === 'suspended' || ctx.state === 'interrupted')) {
    try {
      ctx.resume().catch(() => {});
    } catch (_) {}
  }

  if (!audioUnlocked && ctx) {
    try {
      const silentBuf = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = silentBuf;
      src.connect(ctx.destination);
      src.start(0);
    } catch (_) {}
  }

  if (!audioUnlocked) {
    const el = getSharedHtmlAudio();
    if (el && el.paused && !el.src) {
      try {
        el.src = SILENT_WAV_DATA_URI;
        el.volume = 0.01;
        const p = el.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            el.pause();
            el.currentTime = 0;
            el.volume = 1.0;
          }).catch(() => {});
        }
      } catch (_) {}
    }
    audioUnlocked = true;
  }
}

if (typeof window !== 'undefined') {
  const firstGestureUnlock = () => {
    unlockAudioSync();
    if (audioCtx && audioCtx.state === 'running') {
      window.removeEventListener('pointerdown', firstGestureUnlock, true);
      window.removeEventListener('touchstart', firstGestureUnlock, true);
      window.removeEventListener('keydown', firstGestureUnlock, true);
    }
  };
  window.addEventListener('pointerdown', firstGestureUnlock, { capture: true, passive: true });
  window.addEventListener('touchstart', firstGestureUnlock, { capture: true, passive: true });
  window.addEventListener('keydown', firstGestureUnlock, { capture: true, passive: true });
}

async function ensureRunningAudioContext() {
  const ctx = getOrCreateAudioContext();
  if (!ctx) return null;
  if (ctx.state === 'running') return ctx;
  try {
    await Promise.race([
      ctx.resume(),
      new Promise((resolve) => setTimeout(resolve, 260))
    ]);
  } catch (_) {}
  return ctx.state === 'running' ? ctx : null;
}

export function stopAllAudio() {
  playSerial += 1;
  activeTimers.forEach((id) => clearTimeout(id));
  activeTimers = [];
  activeSources.forEach((src) => {
    try { src.onended = null; src.stop(); } catch (_) {}
  });
  activeSources = [];
  if (sharedHtmlAudio) {
    try {
      sharedHtmlAudio.onended = null;
      sharedHtmlAudio.onerror = null;
      sharedHtmlAudio.pause();
      sharedHtmlAudio.currentTime = 0;
    } catch (_) {}
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
        window.speechSynthesis.cancel();
      }
    } catch (_) {}
  }
  if (currentSpeakingState.playing) {
    notifyAudioState(false, null);
  }
}

export function findChineseVoice() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  return (
    voices.find((v) => /^zh[-_]CN/i.test(v.lang)) ||
    voices.find((v) => /^zh[-_]Hans/i.test(v.lang)) ||
    voices.find((v) => /^zh/i.test(v.lang)) ||
    null
  );
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  window.speechSynthesis.onvoiceschanged = () => {
    findChineseVoice();
  };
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

function normalizePinyinToKey(py, { allowToneFallback = false } = {}) {
  if (!py) return null;
  let tone = 0;
  let plain = '';
  for (const ch of String(py).trim().toLowerCase()) {
    if (PINYIN_DIACRITIC_MAP[ch]) {
      const [base, t] = PINYIN_DIACRITIC_MAP[ch];
      plain += base;
      if (t > 0) tone = t;
    } else if (/[a-z0-9]/.test(ch)) {
      plain += ch;
    }
  }
  if (!plain) return null;
  if (/[1-5]$/.test(plain)) {
    if (SYLLAB_SET.has(plain)) return plain;
    const base = plain.slice(0, -1);
    if (allowToneFallback && SYLLAB_BY_BASE.has(base)) return SYLLAB_BY_BASE.get(base)[0];
    return null;
  }
  const cand = `${plain}${tone || 5}`;
  if (SYLLAB_SET.has(cand)) return cand;
  if (tone === 0 && SYLLAB_SET.has(`${plain}1`)) return `${plain}1`;
  if (allowToneFallback && SYLLAB_BY_BASE.has(plain)) return SYLLAB_BY_BASE.get(plain)[0];
  return null;
}

function keyToUrl(key) {
  if (key.startsWith('syll:')) {
    return new URL(`syllabs/${encodeURIComponent(key.slice(5))}.mp3`, AUDIO_BASE_URL).href;
  }
  if (key.startsWith('word:')) {
    return new URL(`words/${encodeURIComponent(key.slice(5))}.mp3`, AUDIO_BASE_URL).href;
  }
  if (key.startsWith('phrase:')) {
    return new URL(`phrases/${encodeURIComponent(key.slice(7))}.mp3`, AUDIO_BASE_URL).href;
  }
  return null;
}

function lookupCleanCjkKey(clean) {
  if (!clean) return null;
  if (WORD_SET.has(clean)) return [`word:${clean}`];
  if (PHRASE_AUDIO_MANIFEST[clean]) return [`phrase:${PHRASE_AUDIO_MANIFEST[clean]}`];
  const lower = clean.toLowerCase();
  if (PHRASE_AUDIO_MANIFEST[lower]) return [`phrase:${PHRASE_AUDIO_MANIFEST[lower]}`];
  if (PHRASE_MAP[clean]) return [...PHRASE_MAP[clean]];
  const simp = [...clean].map((c) => TRAD_TO_SIMP[c] || c).join('');
  if (simp !== clean) {
    if (WORD_SET.has(simp)) return [`word:${simp}`];
    if (PHRASE_AUDIO_MANIFEST[simp]) return [`phrase:${PHRASE_AUDIO_MANIFEST[simp]}`];
    if (PHRASE_MAP[simp]) return [...PHRASE_MAP[simp]];
  }
  return null;
}

function decomposeCjkGreedy(clean) {
  const seq = [];
  let i = 0;
  let matchedChars = 0;
  while (i < clean.length) {
    let matched = false;
    const maxLen = Math.min(8, clean.length - i);
    for (let len = maxLen; len >= 1; len--) {
      const chunk = clean.slice(i, i + len);
      const hit = lookupCleanCjkKey(chunk);
      if (hit) {
        seq.push(...hit);
        i += len;
        matchedChars += len;
        matched = true;
        break;
      }
    }
    if (!matched) {
      i += 1;
    }
  }
  // Принимаем разбиение только при полном покрытии фразы (без пропуска иероглифов)
  if (clean.length > 0 && matchedChars === clean.length) {
    return seq;
  }
  return [];
}

function resolveSegment(seg) {
  const raw = String(seg || '').trim();
  if (!raw) return [];

  if (raw.startsWith('syll:') || raw.startsWith('word:') || raw.startsWith('phrase:')) {
    return [raw];
  }

  if (/^[a-zA-Zāáǎàōóǒòēéěèīíǐìūúǔùǖǘǚǜü]+[1-5]?$/.test(raw)) {
    const key = normalizePinyinToKey(raw);
    if (key && SYLLAB_SET.has(key)) return [`syll:${key}`];
  }

  const stripped = raw.replace(/\([^)]*\)/g, '').replace(/（[^）]*）/g, '').trim();
  const direct = lookupCleanCjkKey(stripped);
  if (direct) return direct;

  const clean = stripped.replace(/[！!？?。.,，、：；“”"'（）()—–…·\/\s\-]/g, '');
  const exactClean = lookupCleanCjkKey(clean);
  if (exactClean) return exactClean;

  if (!/[\u4e00-\u9fff]/.test(stripped)) {
    return resolvePinyinPhraseTokens(stripped);
  }

  // Пробуем разбить длинную фразу на предложения/клаузы по знакам препинания
  const clauses = stripped.split(/[。！？；!?;，,]+/).map((s) => s.trim()).filter(Boolean);
  if (clauses.length > 1) {
    const clauseSeq = [];
    let allMatched = true;
    for (let ci = 0; ci < clauses.length; ci++) {
      const cClean = clauses[ci].replace(/[！!？?。.,，、：；“”"'（）()—–…·\/\s\-]/g, '');
      const hit = lookupCleanCjkKey(cClean) || decomposeCjkGreedy(cClean);
      if (!hit || hit.length === 0) {
        allMatched = false;
        break;
      }
      if (ci > 0) clauseSeq.push('pause:180');
      clauseSeq.push(...hit);
    }
    if (allMatched && clauseSeq.length > 0) return clauseSeq;
  }

  return decomposeCjkGreedy(clean);
}

export function resolveTokens(input) {
  if (!input) return [];
  const raw = String(input).trim();
  if (raw.startsWith('syll:') || raw.startsWith('word:') || raw.startsWith('phrase:')) {
    return [raw];
  }

  // Сначала проверяем точное совпадение целиком (до разбиения)
  const strippedWhole = raw.replace(/\([^)]*\)/g, '').replace(/（[^）]*）/g, '').trim();
  const cleanWhole = strippedWhole.replace(/[！!？?。.,，、：；“”"'（）()—–…·\/\s\-]/g, '');
  const exactWhole = lookupCleanCjkKey(strippedWhole) || lookupCleanCjkKey(cleanWhole);
  if (exactWhole) return exactWhole;

  // Разделяем диалоговые пары и альтернативы (/, —, –, vs, +, →, =) вне скобок
  const partsSource = strippedWhole || raw;
  const parts = partsSource.split(/\s*(?:\/|\bvs\b|\+|→|=|—|–|\|)\s*/).filter(Boolean);
  if (parts.length > 1) {
    const all = [];
    for (let idx = 0; idx < parts.length; idx++) {
      const sub = resolveSegment(parts[idx]);
      if (sub.length === 0) return [];
      if (all.length > 0) all.push('pause:240');
      all.push(...sub);
    }
    if (all.length > 0) return all;
  }

  return resolveSegment(raw);
}

function splitGluedPinyin(token, allowToneFallback = false) {
  const s = String(token || '').trim().toLowerCase();
  if (!s) return [];
  const out = [];
  let i = 0;
  while (i < s.length) {
    let matched = false;
    for (let len = Math.min(7, s.length - i); len >= 1; len--) {
      const chunk = s.slice(i, i + len);
      const key = normalizePinyinToKey(chunk, { allowToneFallback });
      if (key && SYLLAB_SET.has(key)) {
        out.push(`syll:${key}`);
        i += len;
        matched = true;
        break;
      }
    }
    if (!matched) return [];
  }
  return out;
}

function resolvePinyinPhraseTokens(pyStr, allowToneFallback = false) {
  if (!pyStr) return [];
  const parts = String(pyStr)
    .trim()
    .split(/[\s—–·,，.。!！?？:：;；"'()（）\/\-]+/)
    .filter(Boolean);
  if (parts.length === 0 || parts.length > 40) return [];
  const keys = [];
  for (const part of parts) {
    const key = normalizePinyinToKey(part, { allowToneFallback });
    if (key && SYLLAB_SET.has(key)) {
      keys.push(`syll:${key}`);
    } else {
      const glued = splitGluedPinyin(part, allowToneFallback);
      if (glued.length === 0) return [];
      keys.push(...glued);
    }
  }
  return keys;
}

async function loadBuffer(url, ctx) {
  if (bufferCache.has(url)) return bufferCache.get(url);
  if (pendingDecodes.has(url)) return pendingDecodes.get(url);

  const job = (async () => {
    try {
      const res = await fetch(url);
      if (!res.ok) return null;
      const arr = await res.arrayBuffer();
      if (!arr || arr.byteLength < 64) return null;
      const decoded = await ctx.decodeAudioData(arr);
      bufferCache.set(url, decoded);
      return decoded;
    } catch (_) {
      return null;
    } finally {
      pendingDecodes.delete(url);
    }
  })();

  pendingDecodes.set(url, job);
  return job;
}

// Безопасный анализ тишины и нормализация громкости — никогда не обрезает тихую запись в пустоту
function analyzeAudioBuffer(buffer) {
  const data = buffer.getChannelData(0);
  const sr = buffer.sampleRate;
  const totalLen = data.length;

  let peak = 0;
  for (let i = 0; i < totalLen; i++) {
    const v = Math.abs(data[i]);
    if (v > peak) peak = v;
  }

  let start = 0;
  let end = totalLen - 1;

  if (peak >= 0.002) {
    const threshold = Math.min(0.01, peak * 0.06);
    while (start < totalLen && Math.abs(data[start]) < threshold) start++;
    while (end > start && Math.abs(data[end]) < threshold) end--;
    start = Math.max(0, start - Math.floor(sr * 0.02));
    end = Math.min(totalLen, end + Math.floor(sr * 0.05));
  }

  if (end - start < Math.floor(sr * 0.08)) {
    start = 0;
    end = totalLen;
  }

  let sumSq = 0;
  const count = Math.max(1, end - start);
  for (let i = start; i < end; i++) {
    const v = data[i];
    sumSq += v * v;
  }
  const rms = Math.sqrt(sumSq / count);
  const targetRms = 0.22;
  const gain = rms > 0.002
    ? Math.min(4.8, Math.max(1.0, targetRms / rms))
    : 1.8;

  const offset = Math.max(0, Math.min(start / sr, Math.max(0, buffer.duration - 0.05)));
  const maxDur = Math.max(0.05, buffer.duration - offset);
  const duration = Math.max(0.08, Math.min((end - start) / sr, maxDur));
  return { offset, duration, gain };
}

async function playSequenceWebAudio(keys, speed, mySerial) {
  const ctx = await ensureRunningAudioContext();
  if (!ctx || ctx.state !== 'running') return false;
  if (mySerial !== playSerial) return true;

  const uniqueUrls = [...new Set(keys.filter((k) => !k.startsWith('pause:')).map(keyToUrl))];
  if (uniqueUrls.length === 0 || uniqueUrls.some((u) => !u)) return false;

  const loaded = await Promise.all(uniqueUrls.map((u) => loadBuffer(u, ctx).then((b) => [u, b])));
  if (mySerial !== playSerial) return true;

  const bufMap = new Map(loaded);
  if ([...bufMap.values()].some((b) => !b)) return false;

  // Повторно проверяем, что контекст остался в состоянии running после async fetch
  if (ctx.state !== 'running') {
    const resumed = await ensureRunningAudioContext();
    if (!resumed || resumed.state !== 'running') return false;
  }

  const rate = speed < 0.9 ? 0.74 : 1.0;
  let cursor = ctx.currentTime + 0.015;
  const dest = masterCompressor || ctx.destination;
  let lastSource = null;

  try {
    keys.forEach((k) => {
      if (k.startsWith('pause:')) {
        cursor += (Number(k.slice(6)) || 220) / 1000;
        return;
      }
      const buf = bufMap.get(keyToUrl(k));
      const { offset, duration, gain } = analyzeAudioBuffer(buf);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = rate;

      const gainNode = ctx.createGain();
      const playDur = duration / rate;
      gainNode.gain.setValueAtTime(0.001, cursor);
      gainNode.gain.linearRampToValueAtTime(gain, cursor + Math.min(0.008, playDur * 0.2));
      gainNode.gain.setValueAtTime(gain, Math.max(cursor + 0.01, cursor + playDur - 0.01));
      gainNode.gain.linearRampToValueAtTime(0.001, cursor + playDur);

      src.connect(gainNode);
      gainNode.connect(dest);
      src.start(cursor, offset, duration);
      activeSources.push(src);
      lastSource = src;
      cursor += playDur + 0.045;
    });

    if (lastSource) {
      lastSource.onended = () => {
        if (mySerial === playSerial) {
          notifyAudioState(false, null);
        }
      };
    }
    return true;
  } catch (_) {
    return false;
  }
}

function playSequenceHtmlAudio(keys, speed, mySerial) {
  const audio = getSharedHtmlAudio();
  if (!audio) return Promise.resolve(false);

  const rate = speed < 0.9 ? 0.74 : 1.0;
  let idx = 0;

  return new Promise((resolve) => {
    let settled = false;
    const finish = (ok) => {
      if (!settled) {
        settled = true;
        resolve(ok);
      }
    };

    const next = () => {
      if (mySerial !== playSerial) {
        finish(true);
        return;
      }
      if (idx >= keys.length) {
        if (mySerial === playSerial) notifyAudioState(false, null);
        finish(true);
        return;
      }
      const k = keys[idx++];
      if (k.startsWith('pause:')) {
        const tid = setTimeout(next, Number(k.slice(6)) || 220);
        activeTimers.push(tid);
        return;
      }
      const url = keyToUrl(k);
      if (!url) {
        next();
        return;
      }

      audio.onended = () => next();
      audio.onerror = () => {
        if (!settled) {
          if (mySerial === playSerial) notifyAudioState(false, null);
          finish(false);
        } else {
          next();
        }
      };
      audio.src = url;
      audio.volume = 1.0;
      audio.playbackRate = rate;
      audio.currentTime = 0;

      const p = audio.play();
      if (p && typeof p.then === 'function') {
        p.then(() => finish(true)).catch(() => {
          if (mySerial === playSerial) notifyAudioState(false, null);
          finish(false);
        });
      } else {
        finish(true);
      }
    };

    next();
  });
}

function speakWithTts(text, speed, mySerial) {
  const zhVoice = findChineseVoice();
  if (!zhVoice || !text || typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return Promise.resolve(false);
  }
  return new Promise((resolve) => {
    const startSpeak = () => {
      if (mySerial !== playSerial) {
        resolve(true);
        return;
      }
      try {
        const utter = new SpeechSynthesisUtterance(String(text));
        utter.voice = zhVoice;
        utter.lang = zhVoice.lang || 'zh-CN';
        utter.volume = 1.0;
        utter.rate = speed < 0.9 ? 0.68 : 0.95;
        utter.onend = () => {
          if (mySerial === playSerial) notifyAudioState(false, null);
        };
        utter.onerror = () => {
          if (mySerial === playSerial) notifyAudioState(false, null);
        };
        window.speechSynthesis.speak(utter);
        resolve(true);
      } catch (_) {
        resolve(false);
      }
    };
    // Задержка 45ms устраняет баг Chromium, когда speak() сразу после cancel() проглатывается
    const tid = setTimeout(startSpeak, 45);
    activeTimers.push(tid);
  });
}

export async function playSyllable(syllKey, speed = 1.0) {
  return speakChinese(`syll:${syllKey}`, { speed });
}

export async function speakChinese(textOrKey, { speed = 1.0, pinyinHint = null } = {}) {
  unlockAudioSync();
  stopAllAudio();
  const mySerial = playSerial;
  const labelKey = String(textOrKey || pinyinHint || '');
  notifyAudioState(true, labelKey);

  let tokens = resolveTokens(textOrKey);

  // Если китайская фраза не нашлась целиком, пробуем через pinyinHint (в т.ч. с мягким тоном)
  if (tokens.length === 0 && pinyinHint) {
    tokens = resolveTokens(pinyinHint);
    if (tokens.length === 0) tokens = resolvePinyinPhraseTokens(pinyinHint, false);
    if (tokens.length === 0) tokens = resolvePinyinPhraseTokens(pinyinHint, true);
  }

  if (tokens.length > 0) {
    const okWeb = await playSequenceWebAudio(tokens, speed, mySerial);
    if (okWeb) {
      return { ok: true, mode: 'native-mp3-webaudio', count: tokens.length };
    }
    if (mySerial !== playSerial) {
      return { ok: true, mode: 'superseded' };
    }
    const okHtml = await playSequenceHtmlAudio(tokens, speed, mySerial);
    if (okHtml) {
      return { ok: true, mode: 'native-mp3-html', count: tokens.length };
    }
  }

  // Запасной путь через системный TTS
  const okTts = await speakWithTts(textOrKey, speed, mySerial);
  if (okTts) {
    return { ok: true, mode: 'tts' };
  }

  if (mySerial === playSerial) notifyAudioState(false, null);
  return { ok: false, mode: 'unavailable' };
}

// Диагностическая проверка звука для экрана настроек/профиля
export async function testAudioPlayback(speed = 1.0) {
  return speakChinese('你好', { speed, pinyinHint: 'nǐ hǎo' });
}
