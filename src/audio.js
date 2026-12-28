// Живой звуковой движок с нормализацией громкости на Web Audio API:
// - 124+ слогов и тонов в ./audio/syllabs/*.mp3
// - 68 базовых слов HSK 1 в ./audio/words/*.mp3
// - Полная база слов, фраз, примеров, таблиц и диалогов всех 8 блоков в ./audio/phrases/*.mp3

import { PHRASE_AUDIO_MANIFEST } from './data/audioManifest.js';
import { EXTRA_SYLLAB_KEYS } from './data/syllabKeys.js';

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

let audioCtx = null;
let masterCompressor = null;
const bufferCache = new Map();
let activeSources = [];
let activeHtmlAudio = null;
let activeTimers = [];
let playSerial = 0;

function getAudioContext() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) {
      audioCtx = new Ctx();
      if (typeof audioCtx.createDynamicsCompressor === 'function') {
        masterCompressor = audioCtx.createDynamicsCompressor();
        masterCompressor.threshold.setValueAtTime(-6, audioCtx.currentTime);
        masterCompressor.knee.setValueAtTime(10, audioCtx.currentTime);
        masterCompressor.ratio.setValueAtTime(10, audioCtx.currentTime);
        masterCompressor.attack.setValueAtTime(0.002, audioCtx.currentTime);
        masterCompressor.release.setValueAtTime(0.12, audioCtx.currentTime);
        masterCompressor.connect(audioCtx.destination);
      }
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function stopAllAudio() {
  playSerial += 1;
  activeTimers.forEach((id) => clearTimeout(id));
  activeTimers = [];
  activeSources.forEach((src) => {
    try { src.stop(); } catch (_) {}
  });
  activeSources = [];
  if (activeHtmlAudio) {
    try {
      activeHtmlAudio.pause();
      activeHtmlAudio.currentTime = 0;
    } catch (_) {}
    activeHtmlAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try { window.speechSynthesis.cancel(); } catch (_) {}
  }
}

export function findChineseVoice() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  return (
    voices.find((v) => /^zh[-_]CN/i.test(v.lang)) ||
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

function normalizePinyinToKey(py) {
  if (!py) return null;
  let tone = 0;
  let plain = '';
  for (const ch of py.trim().toLowerCase()) {
    if (PINYIN_DIACRITIC_MAP[ch]) {
      const [base, t] = PINYIN_DIACRITIC_MAP[ch];
      plain += base;
      if (t > 0) tone = t;
    } else if (/[a-z0-9]/.test(ch)) {
      plain += ch;
    }
  }
  if (!plain) return null;
  if (/[1-5]$/.test(plain)) return plain;
  const cand = `${plain}${tone || 5}`;
  if (SYLLAB_SET.has(cand)) return cand;
  if (tone === 0 && SYLLAB_SET.has(`${plain}1`)) return `${plain}1`;
  return null;
}

function keyToUrl(key) {
  if (key.startsWith('syll:')) {
    return `./audio/syllabs/${encodeURIComponent(key.slice(5))}.mp3`;
  }
  if (key.startsWith('word:')) {
    return `./audio/words/${encodeURIComponent(key.slice(5))}.mp3`;
  }
  if (key.startsWith('phrase:')) {
    return `./audio/phrases/${encodeURIComponent(key.slice(7))}.mp3`;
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
  return null;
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

  const clean = stripped.replace(/[！!？?。.,，、：；“”"'（）()—…·\/\s\-—]/g, '');
  const exactClean = lookupCleanCjkKey(clean);
  if (exactClean) return exactClean;

  if (!/[\u4e00-\u9fff]/.test(stripped)) {
    return resolvePinyinPhraseTokens(stripped);
  }

  const seq = [];
  let i = 0;
  while (i < clean.length) {
    let matched = false;
    for (let len = 4; len >= 1; len--) {
      if (i + len > clean.length) continue;
      const chunk = clean.slice(i, i + len);
      const hit = lookupCleanCjkKey(chunk);
      if (hit) {
        seq.push(...hit);
        i += len;
        matched = true;
        break;
      }
    }
    if (!matched) {
      return [];
    }
  }
  return seq;
}

function resolveTokens(input) {
  if (!input) return [];
  const raw = String(input).trim();
  if (raw.startsWith('syll:') || raw.startsWith('word:') || raw.startsWith('phrase:')) {
    return [raw];
  }

  const parts = raw.split(/\s*(?:\/|\bvs\b|\+|→|=)\s*/).filter(Boolean);
  if (parts.length > 1) {
    const all = [];
    for (let idx = 0; idx < parts.length; idx++) {
      const sub = resolveSegment(parts[idx]);
      if (sub.length === 0) return [];
      if (idx > 0) all.push('pause:260');
      all.push(...sub);
    }
    return all;
  }

  return resolveSegment(raw);
}

function resolvePinyinPhraseTokens(pyStr) {
  if (!pyStr) return [];
  const parts = String(pyStr)
    .trim()
    .split(/[\s—·,，.。!！?？:：;；"'()（）\/]+/)
    .filter(Boolean);
  if (parts.length === 0 || parts.length > 8) return [];
  const keys = [];
  for (const part of parts) {
    const key = normalizePinyinToKey(part);
    if (!key || !SYLLAB_SET.has(key)) return [];
    keys.push(`syll:${key}`);
  }
  return keys;
}

async function loadBuffer(url) {
  if (bufferCache.has(url)) return bufferCache.get(url);
  const ctx = getAudioContext();
  if (!ctx) return null;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const arr = await res.arrayBuffer();
    const decoded = await ctx.decodeAudioData(arr);
    bufferCache.set(url, decoded);
    return decoded;
  } catch (_) {
    return null;
  }
}

// Вычисление границ речи и автоматическое выравнивание громкости (чтобы тихие записи звучали громко и чётко)
function analyzeAudioBuffer(buffer, threshold = 0.012) {
  const data = buffer.getChannelData(0);
  const sr = buffer.sampleRate;
  let start = 0;
  let end = data.length - 1;
  while (start < data.length && Math.abs(data[start]) < threshold) start++;
  while (end > start && Math.abs(data[end]) < threshold) end--;

  start = Math.max(0, start - Math.floor(sr * 0.015));
  end = Math.min(data.length, end + Math.floor(sr * 0.04));

  let sumSq = 0;
  let peak = 0;
  const count = Math.max(1, end - start);
  for (let i = start; i < end; i++) {
    const v = Math.abs(data[i]);
    sumSq += v * v;
    if (v > peak) peak = v;
  }
  const rms = Math.sqrt(sumSq / count);
  // Поднимаем тихие слоговые/словарные записи до единого яркого уровня -13 dBFS (rms ~0.22),
  // ограничивая итоговое усиление диапазоном 0.95x..5.5x через мастер-компрессор
  const targetRms = 0.22;
  const gain = rms > 0.002
    ? Math.min(5.5, Math.max(0.95, targetRms / rms))
    : 1.8;

  const duration = Math.max(0.1, (end - start) / sr);
  return { offset: start / sr, duration, gain };
}

async function playSequenceWebAudio(keys, speed, mySerial) {
  const ctx = getAudioContext();
  if (!ctx) return false;

  const uniqueUrls = [...new Set(keys.filter((k) => !k.startsWith('pause:')).map(keyToUrl))];
  if (uniqueUrls.some((u) => !u)) return false;

  const loaded = await Promise.all(uniqueUrls.map((u) => loadBuffer(u).then((b) => [u, b])));
  if (mySerial !== playSerial) return true;

  const bufMap = new Map(loaded);
  if ([...bufMap.values()].some((b) => !b)) return false;

  const rate = speed < 0.9 ? 0.74 : 1.0;
  let cursor = ctx.currentTime + 0.02;
  const dest = masterCompressor || ctx.destination;

  keys.forEach((k) => {
    if (k.startsWith('pause:')) {
      cursor += (Number(k.slice(6)) || 260) / 1000;
      return;
    }
    const buf = bufMap.get(keyToUrl(k));
    const { offset, duration, gain } = analyzeAudioBuffer(buf);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rate;

    const gainNode = ctx.createGain();
    gainNode.gain.setValueAtTime(gain, cursor);

    src.connect(gainNode);
    gainNode.connect(dest);
    src.start(cursor, offset, duration);
    activeSources.push(src);
    cursor += (duration / rate) + 0.04;
  });

  return true;
}

function playSequenceHtmlAudio(keys, speed, mySerial) {
  const rate = speed < 0.9 ? 0.74 : 1.0;
  let idx = 0;

  const next = () => {
    if (mySerial !== playSerial || idx >= keys.length) return;
    const k = keys[idx++];
    if (k.startsWith('pause:')) {
      const tid = setTimeout(next, Number(k.slice(6)) || 260);
      activeTimers.push(tid);
      return;
    }
    const url = keyToUrl(k);
    if (!url) return next();
    const audio = new Audio(url);
    audio.volume = 1.0;
    audio.playbackRate = rate;
    activeHtmlAudio = audio;
    audio.onended = () => next();
    audio.onerror = () => next();
    audio.play().catch(() => {});
  };
  next();
}

export async function playSyllable(syllKey, speed = 1.0) {
  return speakChinese(`syll:${syllKey}`, { speed });
}

export async function speakChinese(textOrKey, { speed = 1.0, pinyinHint = null } = {}) {
  stopAllAudio();
  const mySerial = playSerial;

  const tokens = resolveTokens(textOrKey);
  if (tokens.length > 0) {
    const ok = await playSequenceWebAudio(tokens, speed, mySerial);
    if (!ok && mySerial === playSerial) {
      playSequenceHtmlAudio(tokens, speed, mySerial);
    }
    return { mode: 'native-mp3', count: tokens.length };
  }

  const zhVoice = findChineseVoice();
  if (zhVoice && textOrKey) {
    try {
      const utter = new SpeechSynthesisUtterance(String(textOrKey));
      utter.voice = zhVoice;
      utter.lang = zhVoice.lang || 'zh-CN';
      utter.volume = 1.0;
      utter.rate = speed < 0.9 ? 0.68 : 0.95;
      window.speechSynthesis.speak(utter);
      return { mode: 'tts', voice: zhVoice.name };
    } catch (_) {}
  }

  if (pinyinHint) {
    let pyTokens = resolveTokens(pinyinHint);
    if (pyTokens.length === 0) pyTokens = resolvePinyinPhraseTokens(pinyinHint);
    if (pyTokens.length > 0) {
      const ok = await playSequenceWebAudio(pyTokens, speed, mySerial);
      if (!ok && mySerial === playSerial) {
        playSequenceHtmlAudio(pyTokens, speed, mySerial);
      }
      return { mode: 'native-mp3', count: pyTokens.length };
    }
  }

  return { mode: 'unavailable' };
}
