// Живой звуковой движок на реальных записях носителей китайского языка:
// - Слоги (89 базовых слогов и тонов): hugolpz/audio-cmn (CC-BY-SA) + davinfifield (Public Domain)
// - Слова HSK 1 (68 слов и иероглифов): hugolpz/audio-cmn (CC-BY-SA)
// - Без каких-либо синтезаторных «сирен» или гудков!

const SYLLAB_SET = new Set([
  'bo1', 'po1', 'mo1', 'fo1', 'de1', 'te1', 'ne1', 'le1', 'ge1', 'ke1', 'he1',
  'ji1', 'qi1', 'xi1', 'zhi1', 'chi1', 'shi1', 'ri4', 'zi1', 'ci1', 'si1',
  'ba1', 'pa4', 'ma1', 'fa1', 'da4', 'ta1', 'ni3', 'lai2', 'ka1', 'zi4', 'ci4', 'si4',
  'a1', 'o1', 'e1', 'yi1', 'wu1', 'yu1', 'ai1', 'ai4', 'ei1', 'ao1', 'hao3', 'ou1', 'kou3',
  'ye1', 'xie4', 'wo1', 'guo2', 'an1', 'san1', 'ang1', 'bang1', 'en1', 'ren2', 'eng1', 'peng2',
  'yin1', 'ying1', 'ting1', 'zhong1',
  'pa1', 'shan1', 'xian1', 'lu4', 'lv4',
  'ma2', 'ma3', 'ma4', 'ma5', 'ba2', 'ba3', 'ba4', 'shi2', 'shi3', 'shi4',
  'ni2', 'bu2', 'bu4', 'yi2', 'yi4', 'ge4', 'er2', 'na3', 'li3', 'ming2', 'na4', 'de5'
]);

const WORD_SET = new Set([
  '今天', '开水', '工作', '桌子', '明天', '银行', '牛奶', '学校', '孩子',
  '老师', '美国', '水果', '比赛', '椅子', '上班', '问题', '报纸', '但是', '认识',
  '谢谢', '一起', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十',
  '人', '大', '小', '口', '日', '月', '木', '水', '女', '心', '你', '好', '我', '他', '她', '们',
  '再见', '是', '不', '有', '没有', '叫', '什么', '谁', '哪', '吗', '的', '个', '喝', '吃', '想', '去', '来',
  '茶', '咖啡', '朋友', '学生'
]);

// Точное сопоставление составных слов, сандхи и учебных фраз к реальным записям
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
  '你叫什么': ['word:你', 'word:叫', 'word:什么'],
  '你好你叫什么': ['syll:ni2', 'syll:hao3', 'word:你', 'word:叫', 'word:什么'],
  '你好我叫李明你是老师吗': ['syll:ni2', 'syll:hao3', 'word:我', 'word:叫', 'syll:li3', 'syll:ming2', 'word:你', 'word:是', 'word:老师', 'word:吗'],
  '我不是老师我是学生': ['word:我', 'syll:bu2', 'word:是', 'word:老师', 'word:我', 'word:是', 'word:学生'],
  '你想喝什么喝茶吗': ['word:你', 'word:想', 'word:喝', 'word:什么', 'word:喝', 'word:茶', 'word:吗'],
  '我不喝茶我想喝水谢谢': ['word:我', 'word:不', 'word:喝', 'word:茶', 'word:我', 'word:想', 'word:喝', 'word:水', 'word:谢谢'],
  '他是我朋友他是中国人': ['word:他', 'word:是', 'word:我', 'word:朋友', 'word:他', 'word:是', 'syll:zhong1', 'syll:guo2', 'word:人'],
  '我有三个中国朋友': ['word:我', 'word:有', 'word:三', 'word:个', 'syll:zhong1', 'syll:guo2', 'word:朋友']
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
const bufferCache = new Map();
let activeSources = [];
let activeHtmlAudio = null;
let playSerial = 0;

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

export function stopAllAudio() {
  playSerial += 1;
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

export function getAudioStatus() {
  const hasSpeech = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const voice = hasSpeech ? findChineseVoice() : null;
  return {
    bundledCount: SYLLAB_SET.size + WORD_SET.size,
    hasSpeech,
    hasZhVoice: Boolean(voice),
    voiceName: voice ? `${voice.name} (${voice.lang})` : null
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
    const id = key.slice(5);
    return `./audio/syllabs/${encodeURIComponent(id)}.mp3`;
  }
  if (key.startsWith('word:')) {
    const w = key.slice(5);
    return `./audio/words/${encodeURIComponent(w)}.mp3`;
  }
  return null;
}

function resolveTokens(input) {
  if (!input) return [];
  const raw = String(input).trim();

  // Прямой ключ вида syll:bo1 или word:茶
  if (raw.startsWith('syll:') || raw.startsWith('word:')) {
    return [raw];
  }

  // Чистый слог пиньиня вроде "bo1" или "mā"
  if (/^[a-zA-Zāáǎàōóǒòēéěèīíǐìūúǔùǖǘǚǜü]+[1-5]?$/.test(raw)) {
    const key = normalizePinyinToKey(raw);
    if (key && SYLLAB_SET.has(key)) return [`syll:${key}`];
  }

  // Точное слово в словаре записей
  if (WORD_SET.has(raw)) {
    return [`word:${raw}`];
  }

  // Очистка пунктуации и поиск фразы
  const clean = raw.replace(/[！!？?。.,，、：；“”"'（）()—…·\/\s]/g, '');
  if (PHRASE_MAP[clean]) {
    return PHRASE_MAP[clean];
  }
  if (WORD_SET.has(clean)) {
    return [`word:${clean}`];
  }

  // Попытка жадной разбивки на известные слова и иероглифы (2 символа -> 1 символ)
  const seq = [];
  let i = 0;
  while (i < clean.length) {
    const two = clean.slice(i, i + 2);
    if (two.length === 2 && PHRASE_MAP[two]) {
      seq.push(...PHRASE_MAP[two]);
      i += 2;
    } else if (two.length === 2 && WORD_SET.has(two)) {
      seq.push(`word:${two}`);
      i += 2;
    } else {
      const one = clean[i];
      if (WORD_SET.has(one)) {
        seq.push(`word:${one}`);
        i += 1;
      } else {
        return []; // есть неизвестные иероглифы — передадим в zh-CN TTS или pinyin fallback
      }
    }
  }
  return seq;
}

function resolvePinyinPhraseTokens(pyStr) {
  if (!pyStr) return [];
  const parts = String(pyStr)
    .trim()
    .split(/[\s—·,，.。!！?？:：;；"'()（）\/]+/)
    .filter(Boolean);
  if (parts.length === 0 || parts.length > 6) return [];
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

function getTrimBounds(buffer, threshold = 0.014) {
  const data = buffer.getChannelData(0);
  const sr = buffer.sampleRate;
  let start = 0;
  let end = data.length - 1;
  while (start < data.length && Math.abs(data[start]) < threshold) start++;
  while (end > start && Math.abs(data[end]) < threshold) end--;
  // Небольшой мягкий запас
  start = Math.max(0, start - Math.floor(sr * 0.015));
  end = Math.min(data.length, end + Math.floor(sr * 0.035));
  const dur = Math.max(0.08, (end - start) / sr);
  return { offset: start / sr, duration: dur };
}

async function playSequenceWebAudio(keys, speed, mySerial) {
  const ctx = getAudioContext();
  if (!ctx) return false;

  const buffers = await Promise.all(keys.map((k) => loadBuffer(keyToUrl(k))));
  if (mySerial !== playSerial) return true;
  if (buffers.some((b) => !b)) return false;

  const rate = speed < 0.9 ? 0.74 : 1.0;
  let cursor = ctx.currentTime + 0.02;

  buffers.forEach((buf) => {
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rate;
    const { offset, duration } = getTrimBounds(buf);
    src.connect(ctx.destination);
    src.start(cursor, offset, duration);
    activeSources.push(src);
    cursor += (duration / rate) + 0.035;
  });

  return true;
}

function playSequenceHtmlAudio(keys, speed, mySerial) {
  const rate = speed < 0.9 ? 0.74 : 1.0;
  let idx = 0;

  const next = () => {
    if (mySerial !== playSerial || idx >= keys.length) return;
    const url = keyToUrl(keys[idx++]);
    if (!url) return next();
    const audio = new Audio(url);
    audio.playbackRate = rate;
    activeHtmlAudio = audio;
    audio.onended = () => next();
    audio.onerror = () => next();
    audio.play().catch(() => {});
  };
  next();
}

// Проигрывает конкретный слог из базы (например "ma1", "bo1")
export async function playSyllable(syllKey, speed = 1.0) {
  return speakChinese(`syll:${syllKey}`, { speed });
}

// Основная функция воспроизведения: ТОЛЬКО живая речь носителей (без сирен/осцилляторов!)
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

  // Для длинных фраз и новых слов используем системный голос zh-CN, если он установлен
  const zhVoice = findChineseVoice();
  if (zhVoice && textOrKey) {
    try {
      const utter = new SpeechSynthesisUtterance(String(textOrKey));
      utter.voice = zhVoice;
      utter.lang = zhVoice.lang || 'zh-CN';
      utter.rate = speed < 0.9 ? 0.68 : 0.95;
      window.speechSynthesis.speak(utter);
      return { mode: 'tts', voice: zhVoice.name };
    } catch (_) {}
  }

  // Запасной вариант по подсказке Pinyin (если короткая фраза из базы слогов)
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
