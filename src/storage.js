import { HSK1_VOCAB } from './data/curriculum.js';

const STORAGE_KEY = 'zhongwen_pwa_state_v1';

const LEGACY_LESSON_MAP = {
  'lesson-1': 'b1-t2',
  'lesson-2': 'b1-t4',
  'lesson-3': 'b1-t5',
  'lesson-4': 'b4-t2',
  'lesson-5': 'b2-t1',
  'lesson-6': 'b5-t1'
};

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function extractCjkChars(str) {
  if (!str) return [];
  return String(str).match(/[\u4e00-\u9fff]/g) || [];
}

function createInitialState() {
  const starterWords = HSK1_VOCAB.slice(0, 5).map((w) => ({
    id: w.id,
    char: w.char,
    py: w.py,
    tone: w.tone,
    ru: w.ru,
    mnemonic: w.breakdown || '',
    example: w.example || '',
    examplePy: w.examplePy || '',
    exampleRu: w.exampleRu || '',
    blockId: 'block-2',
    topicId: 'b2-t3',
    addedAt: todayKey(),
    favorite: false,
    interval: 0,
    ease: 2.5,
    reps: 0,
    nextReview: Date.now()
  }));

  return {
    xp: 0,
    streak: 1,
    lastActiveDate: todayKey(),
    studyDays: [todayKey()],
    speed: 1.0,
    lastBlockId: 'block-1',
    lastTopicId: 'b1-t1',
    completedLessons: [],
    completedTopics: [],
    topicQuizResults: {},
    blockTestResults: {},
    wrongAnswers: [],
    bookmarks: [],
    studiedHanzi: [],
    settings: {
      strictProgression: false
    },
    skillScores: {
      phonetics: 0,
      hanzi: 0,
      context: 0,
      notebook: starterWords.length * 10
    },
    quizStats: {
      answered: 0,
      correct: 0
    },
    notebookWords: starterWords,
    freeNotes: [
      {
        id: 'note-1',
        title: 'Стартовая памятка по тонам и слогам',
        body: 'Китайский слог = инициаль + финаль + тон. Перед 4-м тоном отрицание 不 (bù) звучит как bú; при двух 3-х тонах подряд первый переходит во 2-й (你好 → ní hǎo).',
        updatedAt: todayKey()
      }
    ]
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const fresh = createInitialState();
      saveState(fresh);
      return fresh;
    }
    const parsed = JSON.parse(raw);
    const base = createInitialState();
    const merged = {
      ...base,
      ...parsed,
      skillScores: { ...base.skillScores, ...(parsed.skillScores || {}) },
      quizStats: { ...base.quizStats, ...(parsed.quizStats || {}) },
      settings: { ...base.settings, ...(parsed.settings || {}) }
    };

    if (!Array.isArray(merged.completedTopics)) merged.completedTopics = [];
    if (merged.completedTopics.length === 0 && Array.isArray(merged.completedLessons) && merged.completedLessons.length > 0) {
      merged.completedLessons.forEach((lid) => {
        const mapped = LEGACY_LESSON_MAP[lid];
        if (mapped && !merged.completedTopics.includes(mapped)) {
          merged.completedTopics.push(mapped);
        }
      });
    }

    if (!Array.isArray(merged.studyDays)) merged.studyDays = [merged.lastActiveDate || todayKey()];
    if (!Array.isArray(merged.wrongAnswers)) merged.wrongAnswers = [];
    if (!Array.isArray(merged.bookmarks)) merged.bookmarks = [];
    if (!Array.isArray(merged.studiedHanzi)) merged.studiedHanzi = [];
    if (!merged.topicQuizResults || typeof merged.topicQuizResults !== 'object') merged.topicQuizResults = {};
    if (!merged.blockTestResults || typeof merged.blockTestResults !== 'object') merged.blockTestResults = {};

    merged.notebookWords = (merged.notebookWords || base.notebookWords).map((w) => ({
      blockId: 'block-2',
      topicId: '',
      addedAt: merged.lastActiveDate || todayKey(),
      favorite: false,
      examplePy: '',
      exampleRu: '',
      ...w
    }));

    const today = todayKey();
    if (merged.lastActiveDate !== today) {
      const prev = new Date(merged.lastActiveDate);
      const curr = new Date(today);
      const diffDays = Math.round((curr - prev) / 86400000);
      merged.streak = diffDays === 1 ? merged.streak + 1 : 1;
      merged.lastActiveDate = today;
      if (!merged.studyDays.includes(today)) merged.studyDays.push(today);
      saveState(merged);
    } else if (!merged.studyDays.includes(today)) {
      merged.studyDays.push(today);
      saveState(merged);
    }

    return merged;
  } catch (_) {
    return createInitialState();
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (_) {}
}

export function resetState() {
  const fresh = createInitialState();
  saveState(fresh);
  return fresh;
}

export function addXp(state, amount, skillKey = null, skillDelta = 0) {
  state.xp += amount;
  if (skillKey && typeof state.skillScores[skillKey] === 'number') {
    state.skillScores[skillKey] = Math.min(100, state.skillScores[skillKey] + skillDelta);
  }
  const today = todayKey();
  state.lastActiveDate = today;
  if (!state.studyDays.includes(today)) state.studyDays.push(today);
  saveState(state);
}

export function completeLesson(state, lesson) {
  if (!state.completedLessons.includes(lesson.id)) {
    state.completedLessons.push(lesson.id);
    addXp(state, lesson.xp, lesson.skill, 28);
    return true;
  }
  addXp(state, 10, lesson.skill, 8);
  return false;
}

export function addStudiedHanzi(state, text) {
  const chars = extractCjkChars(text);
  let added = 0;
  chars.forEach((ch) => {
    if (!state.studiedHanzi.includes(ch)) {
      state.studiedHanzi.push(ch);
      added += 1;
    }
  });
  if (added > 0) saveState(state);
  return added;
}

export function addWordToNotebook(state, wordObj) {
  const exists = state.notebookWords.find(
    (w) => w.char === wordObj.char && w.py === wordObj.py
  );
  if (exists) {
    if (wordObj.mnemonic && !exists.mnemonic) exists.mnemonic = wordObj.mnemonic;
    if (wordObj.example && !exists.example) exists.example = wordObj.example;
    if (wordObj.examplePy && !exists.examplePy) exists.examplePy = wordObj.examplePy;
    if (wordObj.exampleRu && !exists.exampleRu) exists.exampleRu = wordObj.exampleRu;
    if (wordObj.blockId && !exists.blockId) exists.blockId = wordObj.blockId;
    if (wordObj.topicId && !exists.topicId) exists.topicId = wordObj.topicId;
    saveState(state);
    return { added: false, word: exists };
  }
  const entry = {
    id: wordObj.id || `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    char: wordObj.char,
    py: wordObj.py,
    tone: wordObj.tone ?? 1,
    ru: wordObj.ru,
    mnemonic: wordObj.mnemonic || wordObj.breakdown || '',
    example: wordObj.example || '',
    examplePy: wordObj.examplePy || '',
    exampleRu: wordObj.exampleRu || '',
    blockId: wordObj.blockId || '',
    topicId: wordObj.topicId || '',
    addedAt: todayKey(),
    favorite: Boolean(wordObj.favorite),
    interval: 0,
    ease: 2.5,
    reps: 0,
    nextReview: Date.now()
  };
  state.notebookWords.unshift(entry);
  addStudiedHanzi(state, entry.char);
  state.skillScores.notebook = Math.min(100, state.notebookWords.length * 4);
  saveState(state);
  return { added: true, word: entry };
}

export function deleteWordFromNotebook(state, wordId) {
  const before = state.notebookWords.length;
  state.notebookWords = state.notebookWords.filter((w) => w.id !== wordId);
  if (state.notebookWords.length !== before) {
    saveState(state);
    return true;
  }
  return false;
}

export function toggleFavoriteWord(state, wordId) {
  const word = state.notebookWords.find((w) => w.id === wordId);
  if (!word) return false;
  word.favorite = !word.favorite;
  saveState(state);
  return word.favorite;
}

export function getWordMemoryStatus(word) {
  const reps = word.reps || 0;
  const interval = word.interval || 0;
  if (reps === 0) return { code: 'new', label: 'Новое' };
  if (reps >= 3 && interval >= 4) return { code: 'known', label: 'Усвоено' };
  return { code: 'learning', label: 'Повторяется' };
}

export function addWrongAnswer(state, item) {
  if (!item || !item.prompt || !Array.isArray(item.options)) return null;
  const key = `${item.topicId || 'global'}::${item.prompt}`;
  const existing = state.wrongAnswers.find((w) => `${w.topicId || 'global'}::${w.prompt}` === key);
  if (existing) {
    existing.wrongCount = (existing.wrongCount || 1) + 1;
    existing.addedAt = todayKey();
    saveState(state);
    return existing;
  }
  const entry = {
    id: `err-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    prompt: item.prompt,
    options: item.options,
    correctIndex: item.correctIndex ?? item.answer ?? 0,
    explain: item.explain || '',
    audio: item.audio || null,
    topicId: item.topicId || '',
    blockId: item.blockId || '',
    topicTitle: item.topicTitle || '',
    wrongCount: 1,
    addedAt: todayKey()
  };
  state.wrongAnswers.unshift(entry);
  if (state.wrongAnswers.length > 100) state.wrongAnswers.length = 100;
  saveState(state);
  return entry;
}

export function resolveWrongAnswer(state, wrongId) {
  const before = state.wrongAnswers.length;
  state.wrongAnswers = state.wrongAnswers.filter((w) => w.id !== wrongId);
  if (state.wrongAnswers.length !== before) {
    addXp(state, 5);
    return true;
  }
  return false;
}

export function toggleBookmark(state, topic) {
  const idx = state.bookmarks.findIndex((b) => b.topicId === topic.id);
  if (idx >= 0) {
    state.bookmarks.splice(idx, 1);
    saveState(state);
    return false;
  }
  state.bookmarks.unshift({
    id: `bm-${topic.id}`,
    topicId: topic.id,
    blockId: topic.blockId,
    number: topic.number,
    title: topic.title,
    remember: (topic.remember || []).slice(0, 4),
    addedAt: todayKey()
  });
  saveState(state);
  return true;
}

export function isTopicBookmarked(state, topicId) {
  return state.bookmarks.some((b) => b.topicId === topicId);
}

function blockToSkillKey(blockId) {
  if (blockId === 'block-1' || blockId === 'block-6' || blockId === 'block-8') return 'phonetics';
  if (blockId === 'block-4') return 'hanzi';
  return 'context';
}

export function recordTopicQuizResult(state, topic, score, total, wrongItems = []) {
  const pct = total > 0 ? Math.round((score / total) * 100) : 0;
  const passed = pct >= 60;
  const prev = state.topicQuizResults[topic.id];

  state.topicQuizResults[topic.id] = {
    score,
    total,
    bestPct: Math.max(prev?.bestPct || 0, pct),
    passed: Boolean(prev?.passed || passed),
    attempts: (prev?.attempts || 0) + 1,
    lastAttemptAt: todayKey()
  };

  state.quizStats.answered += total;
  state.quizStats.correct += score;

  wrongItems.forEach((w) => {
    addWrongAnswer(state, {
      ...w,
      topicId: topic.id,
      blockId: topic.blockId,
      topicTitle: `${topic.number}. ${topic.title}`
    });
  });

  if (passed && !state.completedTopics.includes(topic.id)) {
    state.completedTopics.push(topic.id);
    addXp(state, 30, blockToSkillKey(topic.blockId), 12);
  } else {
    addXp(state, score * 4, blockToSkillKey(topic.blockId), 4);
  }

  let autoAddedCount = 0;
  if (passed && Array.isArray(topic.vocab)) {
    topic.vocab.forEach((v) => {
      const res = addWordToNotebook(state, {
        ...v,
        blockId: topic.blockId,
        topicId: topic.id
      });
      if (res.added) autoAddedCount += 1;
    });
  }
  if (Array.isArray(topic.vocab)) {
    topic.vocab.forEach((v) => addStudiedHanzi(state, v.char));
  }

  state.lastBlockId = topic.blockId;
  state.lastTopicId = topic.id;
  saveState(state);

  return { passed, pct, autoAddedCount };
}

export function recordBlockTestResult(state, blockId, score, total, wrongItems = []) {
  const pct = total > 0 ? Math.round((score / total) * 100) : 0;
  const passed = pct >= 60;
  const prev = state.blockTestResults[blockId];

  state.blockTestResults[blockId] = {
    score,
    total,
    bestPct: Math.max(prev?.bestPct || 0, pct),
    passed: Boolean(prev?.passed || passed),
    attempts: (prev?.attempts || 0) + 1,
    lastAttemptAt: todayKey()
  };

  state.quizStats.answered += total;
  state.quizStats.correct += score;

  wrongItems.forEach((w) => {
    addWrongAnswer(state, {
      ...w,
      topicId: `${blockId}-final`,
      blockId,
      topicTitle: `Итоговая проверка (${blockId.replace('block-', 'Блок ')})`
    });
  });

  addXp(state, passed ? 50 : score * 5, blockToSkillKey(blockId), passed ? 18 : 6);
  saveState(state);
  return { passed, pct };
}

export function getProgramStats(state, blocks, topics) {
  const totalTopics = topics.length || 1;
  const completedSet = new Set(state.completedTopics || []);
  const completedTopicsCount = topics.filter((t) => completedSet.has(t.id)).length;
  const programPct = Math.round((completedTopicsCount / totalTopics) * 100);

  const blockProgress = blocks.map((block) => {
    const bTopics = topics.filter((t) => t.blockId === block.id);
    const done = bTopics.filter((t) => completedSet.has(t.id)).length;
    const finalRes = state.blockTestResults[block.id];
    const pct = bTopics.length ? Math.round((done / bTopics.length) * 100) : 0;
    let status = 'не начат';
    if (done >= bTopics.length && bTopics.length > 0 && finalRes?.passed) {
      status = 'завершён';
    } else if (done === bTopics.length && bTopics.length > 0) {
      status = 'завершён';
    } else if (done > 0 || finalRes?.attempts > 0 || bTopics.some((t) => state.topicQuizResults[t.id])) {
      status = 'изучается';
    }
    return {
      blockId: block.id,
      number: block.number,
      title: block.title,
      totalTopics: bTopics.length,
      completedCount: done,
      pct,
      status,
      finalPassed: Boolean(finalRes?.passed),
      finalBestPct: finalRes?.bestPct || 0
    };
  });

  const nextRecommendedTopic =
    topics.find((t) => !completedSet.has(t.id)) ||
    topics.find((t) => t.id === state.lastTopicId) ||
    topics[0];

  const quizAccuracy = state.quizStats.answered
    ? Math.round((state.quizStats.correct / state.quizStats.answered) * 100)
    : 0;

  return {
    totalTopics: topics.length,
    completedTopicsCount,
    programPct,
    blockProgress,
    nextRecommendedTopic,
    wordsCount: state.notebookWords.length,
    dueCount: getDueSrsWords(state).length,
    hanziCount: state.studiedHanzi.length,
    studyDaysCount: (state.studyDays || []).length,
    wrongCount: (state.wrongAnswers || []).length,
    bookmarksCount: (state.bookmarks || []).length,
    quizAccuracy
  };
}

export function getDueSrsWords(state) {
  const now = Date.now();
  return state.notebookWords.filter((w) => (w.nextReview || 0) <= now);
}

// Алгоритм интервального повторения SM-2 (quality: 1=Снова, 2=Трудно, 3=Хорошо, 4=Легко)
export function reviewSrsWord(state, wordId, quality) {
  const word = state.notebookWords.find((w) => w.id === wordId);
  if (!word) return null;

  const now = Date.now();
  let interval = word.interval || 0;
  let ease = word.ease || 2.5;
  let reps = word.reps || 0;

  if (quality === 1) {
    reps = 0;
    interval = 0; // Повтор через 1 минуту
    word.nextReview = now + 60 * 1000;
  } else {
    if (reps === 0) {
      interval = quality === 2 ? 0.5 : quality === 3 ? 1 : 4;
    } else if (reps === 1) {
      interval = quality === 2 ? 2 : quality === 3 ? 6 : 8;
    } else {
      const mult = quality === 2 ? 1.2 : quality === 3 ? ease : ease * 1.3;
      interval = Math.round(interval * mult);
    }
    reps += 1;
    ease = Math.max(1.3, ease + (quality === 4 ? 0.15 : quality === 2 ? -0.15 : 0));
    word.nextReview = now + interval * 24 * 60 * 60 * 1000;
  }

  word.interval = interval;
  word.ease = Number(ease.toFixed(2));
  word.reps = reps;

  addXp(state, 5, 'notebook', 4);
  saveState(state);
  return word;
}
