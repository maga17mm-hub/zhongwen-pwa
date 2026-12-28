// Единый индексированный словарь всех слов курса (все 74 темы + HSK1_VOCAB)
// Поиск по иероглифам, пиньиню (с диакритикой и без) и русскому переводу.

import { BLOCKS, TOPICS, HSK1_VOCAB } from './curriculum.js';

const DIACRITIC_STRIP = {
  'ā': 'a', 'á': 'a', 'ǎ': 'a', 'à': 'a',
  'ō': 'o', 'ó': 'o', 'ǒ': 'o', 'ò': 'o',
  'ē': 'e', 'é': 'e', 'ě': 'e', 'è': 'e',
  'ī': 'i', 'í': 'i', 'ǐ': 'i', 'ì': 'i',
  'ū': 'u', 'ú': 'u', 'ǔ': 'u', 'ù': 'u',
  'ǖ': 'v', 'ǘ': 'v', 'ǚ': 'v', 'ǜ': 'v', 'ü': 'u'
};

export function normalizePinyinSearch(str) {
  return String(str || '')
    .toLowerCase()
    .split('')
    .map((ch) => DIACRITIC_STRIP[ch] || ch)
    .join('')
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function stripSpaces(str) {
  return String(str || '').replace(/\s+/g, '');
}

const BLOCK_MAP = Object.fromEntries(BLOCKS.map((b) => [b.id, b]));

function buildUnifiedDictionary() {
  const byChar = new Map();

  // 1. Сначала собираем слова из всех 74 тем (с примерами, разбором и привязкой к блоку/теме)
  TOPICS.forEach((topic) => {
    const block = BLOCK_MAP[topic.blockId];
    (topic.vocab || []).forEach((v, idx) => {
      const char = String(v.char || '').trim();
      if (!char) return;
      const existing = byChar.get(char);
      const entry = {
        id: v.id || `w-${topic.id}-${idx}`,
        char,
        py: v.py || '',
        tone: Number(v.tone ?? 1),
        ru: v.ru || '',
        breakdown: v.breakdown || '',
        example: v.example || '',
        examplePy: v.examplePy || '',
        exampleRu: v.exampleRu || '',
        pos: v.pos || '',
        blockId: topic.blockId,
        blockNumber: block ? block.number : 1,
        blockTitle: block ? block.title : 'Курс',
        topicId: topic.id,
        topicNumber: topic.number,
        topicTitle: topic.title,
        searchPy: normalizePinyinSearch(v.py),
        searchPyCompact: stripSpaces(normalizePinyinSearch(v.py)),
        searchRu: String(v.ru || '').toLowerCase()
      };

      if (!existing) {
        byChar.set(char, entry);
      } else if (!existing.example && entry.example) {
        byChar.set(char, { ...existing, ...entry });
      }
    });
  });

  // 2. Дополняем из HSK1_VOCAB (чтобы базовые слова всегда были в словаре)
  HSK1_VOCAB.forEach((v) => {
    const char = String(v.char || '').trim();
    if (!char) return;
    if (byChar.has(char)) {
      const cur = byChar.get(char);
      if (!cur.pos && v.pos) cur.pos = v.pos;
      if (!cur.breakdown && v.breakdown) cur.breakdown = v.breakdown;
      return;
    }
    byChar.set(char, {
      id: v.id || `hsk1-${char}`,
      char,
      py: v.py || '',
      tone: Number(v.tone ?? 1),
      ru: v.ru || '',
      breakdown: v.breakdown || '',
      example: v.example || '',
      examplePy: v.examplePy || '',
      exampleRu: v.exampleRu || '',
      pos: v.pos || 'HSK 1',
      blockId: 'block-2',
      blockNumber: 2,
      blockTitle: BLOCK_MAP['block-2']?.title || 'Первые слова',
      topicId: 'b2-t1',
      topicNumber: '2.1',
      topicTitle: 'Приветствия и базовые слова',
      searchPy: normalizePinyinSearch(v.py),
      searchPyCompact: stripSpaces(normalizePinyinSearch(v.py)),
      searchRu: String(v.ru || '').toLowerCase()
    });
  });

  return [...byChar.values()];
}

export const COURSE_DICTIONARY = buildUnifiedDictionary();
export const DICTIONARY_BY_CHAR = Object.fromEntries(COURSE_DICTIONARY.map((w) => [w.char, w]));

export function getAllDictionaryWords(state) {
  const custom = (state?.customWords || []).map((w) => ({
    ...w,
    isCustom: true,
    blockId: 'custom',
    blockNumber: 99,
    blockTitle: 'Мои слова',
    searchPy: normalizePinyinSearch(w.py),
    searchPyCompact: stripSpaces(normalizePinyinSearch(w.py)),
    searchRu: String(w.ru || '').toLowerCase()
  }));
  return [...custom, ...COURSE_DICTIONARY];
}

export function searchDictionary(words, query) {
  const q = String(query || '').trim();
  if (!q) return words;
  const qLower = q.toLowerCase();
  const qPy = normalizePinyinSearch(q);
  const qPyCompact = stripSpaces(qPy);

  return words.filter((w) => {
    if (w.char.includes(q)) return true;
    if (w.searchRu.includes(qLower)) return true;
    if (w.py.toLowerCase().includes(qLower)) return true;
    if (qPy && (w.searchPy.includes(qPy) || w.searchPyCompact.includes(qPyCompact))) return true;
    if (w.example && w.example.includes(q)) return true;
    return false;
  });
}

// Стартовые 8 ключевых слов для первого повторения (если пользователь ещё не дошёл до тем со словарём)
export const STARTER_SRS_CHARS = ['你好', '谢谢', '再见', '我', '你', '是', '不', '好'];
