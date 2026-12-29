// Хранилище прогресса, онбординга, ежедневных целей и реального интервального повторения (SM-2)
// Полная обратная совместимость со старыми ключами localStorage (v4, v2, v1).

import { BLOCKS, TOPICS, getTopicById } from './data/curriculum.js';
import { DICTIONARY_BY_CHAR, STARTER_SRS_CHARS } from './data/dictionary.js';

const STORAGE_KEY = 'zhongwen_pwa_state_v5';
const LEGACY_KEYS = ['zhongwen_pwa_state_v4', 'zhongwen_pwa_state_v2', 'zhongwen_pwa_state_v1'];

export function todayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function dayOffsetKey(daysAgo) {
  const dt = new Date();
  dt.setDate(dt.getDate() - daysAgo);
  return todayKey(dt);
}

function createEmptyDayLog() {
  return { minutes: 0, words: 0, lessons: 0, exercises: 0 };
}

export function createInitialState(overrides = {}) {
  return {
    onboardingCompleted: false,
    goal: 'general', // 'travel' | 'communication' | 'work' | 'general'
    dailyMinutesGoal: 10, // 5 | 10 | 15 | 20
    speed: 1.0,
    theme: 'light', // 'light' | 'dark' | 'system'
    lastBlockId: 'block-0',
    lastTopicId: 'b0-t1',
    block0Completed: false,
    completedTopics: [],
    topicQuizResults: {},
    blockTestResults: {},
    xp: 0,
    streak: 0,
    bestStreak: 0,
    lastActiveDate: null,
    studyLog: {}, // { 'YYYY-MM-DD': { minutes, words, lessons, exercises } }
    srs: {}, // { [char]: { reps, interval, ease, nextReview, mastery, lastReviewed, addedAt, favorite, sourceTopicId } }
    customWords: [],
    vocabPacks: [], // [{ id, name, words: [char, ...], createdAt }]
    studiedHanzi: [],
    quizStats: { answered: 0, correct: 0 },
    ...overrides
  };
}

function migrateFromLegacy() {
  for (const key of LEGACY_KEYS) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') continue;

      const migrated = createInitialState({
        speed: typeof parsed.speed === 'number' ? parsed.speed : 1.0,
        lastBlockId: parsed.lastBlockId || 'block-0',
        lastTopicId: getTopicById(parsed.lastTopicId) ? parsed.lastTopicId : 'b0-t1',
        block0Completed: Boolean(parsed.block0Completed),
        completedTopics: Array.isArray(parsed.completedTopics) ? [...new Set(parsed.completedTopics)] : [],
        topicQuizResults: parsed.topicQuizResults && typeof parsed.topicQuizResults === 'object' ? parsed.topicQuizResults : {},
        blockTestResults: parsed.blockTestResults && typeof parsed.blockTestResults === 'object' ? parsed.blockTestResults : {},
        xp: typeof parsed.xp === 'number' ? parsed.xp : 0,
        streak: typeof parsed.streak === 'number' ? parsed.streak : 0,
        bestStreak: typeof parsed.streak === 'number' ? parsed.streak : 0,
        lastActiveDate: parsed.lastActiveDate || null,
        studiedHanzi: Array.isArray(parsed.studiedHanzi) ? parsed.studiedHanzi : [],
        quizStats: parsed.quizStats && typeof parsed.quizStats === 'object'
          ? { answered: Number(parsed.quizStats.answered) || 0, correct: Number(parsed.quizStats.correct) || 0 }
          : { answered: 0, correct: 0 }
      });

      // Если пользователь уже проходил курс в v4/v1, сохраняем прогресс и мигрируем SRS-слова из v1
      if (Array.isArray(parsed.notebookWords)) {
        parsed.notebookWords.forEach((w) => {
          if (!w?.char) return;
          migrated.srs[w.char] = {
            reps: Number(w.reps) || 0,
            interval: Number(w.interval) || 0,
            ease: typeof w.ease === 'number' ? w.ease : 2.5,
            nextReview: typeof w.nextReview === 'number' ? w.nextReview : Date.now(),
            mastery: (w.reps || 0) >= 3 && (w.interval || 0) >= 7 ? 'mastered' : 'learning',
            lastReviewed: null,
            addedAt: w.addedAt || todayKey(),
            favorite: Boolean(w.favorite),
            sourceTopicId: w.topicId || null
          };
        });
      }

      return migrated;
    } catch (_) {}
  }
  return null;
}

function normalizeState(parsed) {
  const base = createInitialState();
  const merged = {
    ...base,
    ...parsed,
    speed: typeof parsed.speed === 'number' ? parsed.speed : 1.0,
    dailyMinutesGoal: [5, 10, 15, 20].includes(Number(parsed.dailyMinutesGoal))
      ? Number(parsed.dailyMinutesGoal)
      : 10,
    theme: ['light', 'dark', 'system'].includes(parsed.theme) ? parsed.theme : 'light',
    lastBlockId: parsed.lastBlockId || 'block-0',
    lastTopicId: getTopicById(parsed.lastTopicId) ? parsed.lastTopicId : 'b0-t1',
    completedTopics: Array.isArray(parsed.completedTopics) ? [...new Set(parsed.completedTopics)] : [],
    topicQuizResults: parsed.topicQuizResults && typeof parsed.topicQuizResults === 'object' ? parsed.topicQuizResults : {},
    blockTestResults: parsed.blockTestResults && typeof parsed.blockTestResults === 'object' ? parsed.blockTestResults : {},
    studyLog: parsed.studyLog && typeof parsed.studyLog === 'object' ? parsed.studyLog : {},
    srs: parsed.srs && typeof parsed.srs === 'object' ? parsed.srs : {},
    customWords: Array.isArray(parsed.customWords) ? parsed.customWords : [],
    vocabPacks: Array.isArray(parsed.vocabPacks)
      ? parsed.vocabPacks
          .filter((p) => p && typeof p.id === 'string' && typeof p.name === 'string')
          .map((p) => ({
            id: p.id,
            name: p.name,
            words: Array.isArray(p.words) ? [...new Set(p.words.filter(Boolean))] : [],
            createdAt: Number(p.createdAt) || Date.now()
          }))
      : [],
    studiedHanzi: Array.isArray(parsed.studiedHanzi) ? [...new Set(parsed.studiedHanzi)] : [],
    quizStats: {
      answered: Number(parsed.quizStats?.answered) || 0,
      correct: Number(parsed.quizStats?.correct) || 0
    }
  };
  return merged;
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const migrated = migrateFromLegacy() || createInitialState();
      saveState(migrated);
      return migrated;
    }
    const merged = normalizeState(JSON.parse(raw));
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

export function resetAllProgress(state) {
  const fresh = createInitialState({
    onboardingCompleted: true,
    goal: state.goal,
    dailyMinutesGoal: state.dailyMinutesGoal,
    speed: state.speed,
    theme: state.theme
  });
  Object.keys(state).forEach((k) => delete state[k]);
  Object.assign(state, fresh);
  saveState(state);
  return state;
}

// Фиксирует ежедневную активность и обновляет серию без агрессивных штрафов
export function recordActivity(state, { minutes = 0, words = 0, lessons = 0, exercises = 0, xp = 0 } = {}) {
  const today = todayKey();
  if (!state.studyLog[today]) {
    state.studyLog[today] = createEmptyDayLog();
  }
  const day = state.studyLog[today];
  day.minutes = Math.round((day.minutes + minutes) * 10) / 10;
  day.words += words;
  day.lessons += lessons;
  day.exercises += exercises;

  if (xp > 0) state.xp = (state.xp || 0) + xp;

  if (minutes > 0 || words > 0 || lessons > 0 || exercises > 0 || xp > 0) {
    const yesterday = dayOffsetKey(1);
    if (state.lastActiveDate !== today) {
      if (state.lastActiveDate === yesterday) {
        state.streak = (state.streak || 0) + 1;
      } else {
        state.streak = 1;
      }
      state.lastActiveDate = today;
      state.bestStreak = Math.max(state.bestStreak || 0, state.streak);
    }
  }
  saveState(state);
}

export function getTodayProgress(state) {
  const today = todayKey();
  const log = state.studyLog?.[today] || createEmptyDayLog();
  const targetMinutes = state.dailyMinutesGoal || 10;
  const targetWords = targetMinutes <= 5 ? 3 : targetMinutes <= 10 ? 5 : targetMinutes <= 15 ? 8 : 10;
  const targetLessons = 1;

  const minRatio = Math.min(1, (log.minutes || 0) / targetMinutes);
  const wordRatio = Math.min(1, (log.words || 0) / targetWords);
  const lessonRatio = Math.min(1, (log.lessons || 0) / targetLessons);
  const overallPct = Math.round(((minRatio + wordRatio + lessonRatio) / 3) * 100);

  return {
    minutes: Math.floor(log.minutes || 0),
    targetMinutes,
    words: log.words || 0,
    targetWords,
    lessons: log.lessons || 0,
    targetLessons,
    exercises: log.exercises || 0,
    overallPct,
    goalMet: minRatio >= 1 || (lessonRatio >= 1 && wordRatio >= 0.6)
  };
}

export function getEffectiveStreak(state) {
  if (!state.lastActiveDate || !state.streak) return 0;
  const today = todayKey();
  const yesterday = dayOffsetKey(1);
  if (state.lastActiveDate === today || state.lastActiveDate === yesterday) {
    return state.streak;
  }
  return 0;
}

export function getLast7DaysActivity(state) {
  const labels = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
  const list = [];
  for (let i = 6; i >= 0; i--) {
    const dt = new Date();
    dt.setDate(dt.getDate() - i);
    const key = todayKey(dt);
    const log = state.studyLog?.[key] || createEmptyDayLog();
    const active = log.minutes > 0 || log.lessons > 0 || log.exercises > 0 || log.words > 0;
    list.push({
      key,
      label: labels[dt.getDay()],
      isToday: i === 0,
      active,
      minutes: Math.round(log.minutes || 0),
      lessons: log.lessons || 0
    });
  }
  return list;
}

// --- РЕАЛЬНАЯ СИСТЕМА ИНТЕРВАЛЬНОГО ПОВТОРЕНИЯ (SM-2) ---

export function enrollWordInSrs(state, char, { sourceTopicId = null, dueNow = true, countAsNewWord = false } = {}) {
  if (!char) return false;
  if (state.srs[char]) return false;
  state.srs[char] = {
    reps: 0,
    interval: 0,
    ease: 2.5,
    nextReview: dueNow ? Date.now() : Date.now() + 24 * 60 * 60 * 1000,
    mastery: 'learning',
    lastReviewed: null,
    addedAt: todayKey(),
    favorite: false,
    sourceTopicId
  };
  if (countAsNewWord) {
    recordActivity(state, { words: 1, minutes: 0.5, xp: 3 });
  } else {
    saveState(state);
  }
  return true;
}

export function toggleFavoriteWord(state, char) {
  if (!char) return false;
  if (!state.srs[char]) {
    state.srs[char] = {
      reps: 0,
      interval: 0,
      ease: 2.5,
      nextReview: Date.now(),
      mastery: 'learning',
      lastReviewed: null,
      addedAt: todayKey(),
      favorite: true,
      sourceTopicId: DICTIONARY_BY_CHAR[char]?.topicId || null
    };
  } else {
    state.srs[char].favorite = !state.srs[char].favorite;
  }
  saveState(state);
  return state.srs[char].favorite;
}

export function setWordMastery(state, char, mastery) {
  if (!char) return;
  if (!state.srs[char]) {
    enrollWordInSrs(state, char, { dueNow: mastery !== 'mastered' });
  }
  const entry = state.srs[char];
  entry.mastery = mastery;
  if (mastery === 'mastered') {
    entry.reps = Math.max(entry.reps || 0, 3);
    entry.interval = Math.max(entry.interval || 0, 14);
    entry.nextReview = Date.now() + entry.interval * 24 * 60 * 60 * 1000;
  } else {
    entry.reps = 0;
    entry.interval = 0;
    entry.nextReview = Date.now();
  }
  saveState(state);
}

// quality: 1 = Снова, 2 = Трудно, 3 = Хорошо, 4 = Легко
export function reviewWordSrs(state, char, quality) {
  if (!char) return null;
  if (!state.srs[char]) {
    enrollWordInSrs(state, char, { dueNow: true });
  }
  const card = state.srs[char];
  const now = Date.now();
  const DAY_MS = 24 * 60 * 60 * 1000;

  let reps = Number(card.reps) || 0;
  let interval = Number(card.interval) || 0;
  let ease = typeof card.ease === 'number' ? card.ease : 2.5;

  if (quality <= 1) {
    reps = 0;
    interval = 0;
    ease = Math.max(1.3, ease - 0.2);
    card.nextReview = now + 10 * 60 * 1000; // повторить через 10 минут
  } else if (quality === 2) {
    reps = Math.max(1, reps);
    interval = interval <= 0 ? 1 : Math.max(1, Math.round(interval * 1.2));
    ease = Math.max(1.3, ease - 0.14);
    card.nextReview = now + interval * DAY_MS;
  } else if (quality === 3) {
    if (reps === 0) interval = 1;
    else if (reps === 1) interval = 3;
    else interval = Math.max(4, Math.round(interval * ease));
    reps += 1;
    card.nextReview = now + interval * DAY_MS;
  } else {
    if (reps === 0) interval = 4;
    else if (reps === 1) interval = 7;
    else interval = Math.max(7, Math.round(interval * ease * 1.3));
    reps += 1;
    ease = Math.min(3.0, ease + 0.15);
    card.nextReview = now + interval * DAY_MS;
  }

  card.reps = reps;
  card.interval = interval;
  card.ease = Math.round(ease * 100) / 100;
  card.lastReviewed = now;
  card.mastery = reps >= 3 && interval >= 7 ? 'mastered' : 'learning';

  recordActivity(state, {
    minutes: 0.5,
    exercises: 1,
    words: quality >= 3 && reps === 1 ? 1 : 0,
    xp: quality >= 3 ? 5 : 2
  });
  return card;
}

export function seedStarterSrsWords(state) {
  let added = 0;
  STARTER_SRS_CHARS.forEach((ch) => {
    if (!state.srs[ch]) {
      enrollWordInSrs(state, ch, { dueNow: true });
      added += 1;
    }
  });
  return added;
}

export function getDueReviewChars(state) {
  const now = Date.now();
  return Object.entries(state.srs || {})
    .filter(([, meta]) => meta && meta.nextReview <= now)
    .sort((a, b) => (a[1].nextReview || 0) - (b[1].nextReview || 0))
    .map(([char]) => char);
}

export function getSrsSummary(state) {
  const entries = Object.values(state.srs || {});
  const now = Date.now();
  let mastered = 0;
  let learning = 0;
  let due = 0;
  let favorites = 0;
  entries.forEach((m) => {
    if (!m) return;
    if (m.mastery === 'mastered') mastered += 1;
    else learning += 1;
    if (m.nextReview <= now) due += 1;
    if (m.favorite) favorites += 1;
  });
  return {
    totalTracked: entries.length,
    mastered,
    learning,
    due,
    favorites
  };
}

// Завершение темы (урока): отмечает прогресс, добавляет слова темы в SRS и начисляет XP
export function completeTopic(state, topic) {
  if (!topic?.id) return { firstTime: false, newWordsCount: 0, xpAwarded: 0 };
  const firstTime = !state.completedTopics.includes(topic.id);
  if (firstTime) {
    state.completedTopics.push(topic.id);
  }

  let newWordsCount = 0;
  (topic.vocab || []).forEach((w) => {
    if (w?.char && !state.srs[w.char]) {
      state.srs[w.char] = {
        reps: 0,
        interval: 0,
        ease: 2.5,
        nextReview: Date.now() + 12 * 60 * 60 * 1000, // через 12ч на первое повторение
        mastery: 'learning',
        lastReviewed: null,
        addedAt: todayKey(),
        favorite: false,
        sourceTopicId: topic.id
      };
      newWordsCount += 1;
    }
  });

  // Если в теме Блока 0 нет vocab, всё равно засчитываем ключевые примеры из soundCards/examples как практику
  const xpAwarded = firstTime ? 25 : 10;
  recordActivity(state, {
    minutes: firstTime ? 5 : 2,
    words: newWordsCount,
    lessons: firstTime ? 1 : 0,
    xp: xpAwarded
  });

  return { firstTime, newWordsCount, xpAwarded };
}

// Вычисляет следующий рекомендуемый урок по реальному прогрессу пользователя
export function getRecommendedTopic(state) {
  const completed = new Set(state.completedTopics || []);
  // Если последний открытый урок ещё не завершён — возвращаем его
  if (state.lastTopicId && !completed.has(state.lastTopicId)) {
    const last = getTopicById(state.lastTopicId);
    if (last) return last;
  }
  // Иначе берём первый незавершённый урок курса по порядку
  const nextUnfinished = TOPICS.find((t) => !completed.has(t.id));
  if (nextUnfinished) return nextUnfinished;
  // Если весь курс пройден — возвращаем последний открытый или первый
  return getTopicById(state.lastTopicId) || TOPICS[0];
}

export function getCourseProgress(state) {
  const completed = new Set(state.completedTopics || []);
  const totalTopics = TOPICS.length;
  const completedCount = TOPICS.filter((t) => completed.has(t.id)).length;
  const percent = Math.round((completedCount / Math.max(1, totalTopics)) * 100);

  const blockProgress = BLOCKS.map((block) => {
    const topics = TOPICS.filter((t) => t.blockId === block.id);
    const done = topics.filter((t) => completed.has(t.id)).length;
    const pct = Math.round((done / Math.max(1, topics.length)) * 100);
    let status = 'available';
    if (done >= topics.length && topics.length > 0) status = 'completed';
    else if (done > 0 || state.lastBlockId === block.id) status = 'in_progress';
    return {
      blockId: block.id,
      done,
      total: topics.length,
      percent: pct,
      status
    };
  });

  return {
    totalTopics,
    completedCount,
    percent,
    blockProgress
  };
}

export function getAchievements(state) {
  const progress = getCourseProgress(state);
  const srs = getSrsSummary(state);
  const streak = Math.max(state.bestStreak || 0, getEffectiveStreak(state));
  const block0Done = progress.blockProgress.find((b) => b.blockId === 'block-0')?.percent === 100 || state.block0Completed;

  return [
    {
      id: 'first-lesson',
      title: 'Первый шаг',
      desc: 'Завершите первый урок курса',
      unlocked: progress.completedCount >= 1
    },
    {
      id: 'pinyin-master',
      title: 'Читаю Pinyin',
      desc: 'Завершите Блок 0 по фонетике',
      unlocked: Boolean(block0Done)
    },
    {
      id: 'words-20',
      title: 'Первые 20 слов',
      desc: 'Добавьте в изучение 20 китайских слов',
      unlocked: srs.totalTracked >= 20
    },
    {
      id: 'streak-3',
      title: 'Ритм 3 дня',
      desc: 'Занимайтесь 3 дня подряд',
      unlocked: streak >= 3
    },
    {
      id: 'hanzi-5',
      title: 'Мастер кисти',
      desc: 'Пропишите 5 иероглифов в 田字格',
      unlocked: (state.studiedHanzi || []).length >= 5
    },
    {
      id: 'lessons-15',
      title: 'Уверенный старт',
      desc: 'Завершите 15 уроков курса',
      unlocked: progress.completedCount >= 15
    }
  ];
}

// --- ТЕМАТИЧЕСКИЕ ПАКИ СЛОВ В СЛОВАРЕ ---

export function createVocabPack(state, rawName) {
  const name = String(rawName || '').trim();
  if (!name) return null;
  if (!Array.isArray(state.vocabPacks)) state.vocabPacks = [];
  const exists = state.vocabPacks.find((p) => p.name.toLowerCase() === name.toLowerCase());
  if (exists) return { duplicate: true, pack: exists };
  const pack = {
    id: `pack-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    words: [],
    createdAt: Date.now()
  };
  state.vocabPacks.unshift(pack);
  saveState(state);
  return { duplicate: false, pack };
}

export function deleteVocabPack(state, packId) {
  if (!Array.isArray(state.vocabPacks)) return;
  state.vocabPacks = state.vocabPacks.filter((p) => p.id !== packId);
  saveState(state);
}

export function addWordToPack(state, packId, char) {
  if (!packId || !char || !Array.isArray(state.vocabPacks)) return false;
  const pack = state.vocabPacks.find((p) => p.id === packId);
  if (!pack) return false;
  if (!Array.isArray(pack.words)) pack.words = [];
  if (!pack.words.includes(char)) {
    pack.words.unshift(char);
    saveState(state);
  }
  return true;
}

export function removeWordFromPack(state, packId, char) {
  if (!packId || !char || !Array.isArray(state.vocabPacks)) return false;
  const pack = state.vocabPacks.find((p) => p.id === packId);
  if (!pack || !Array.isArray(pack.words)) return false;
  pack.words = pack.words.filter((c) => c !== char);
  saveState(state);
  return true;
}

export function getWordPacksForChar(state, char) {
  if (!char || !Array.isArray(state.vocabPacks)) return [];
  return state.vocabPacks.filter((p) => Array.isArray(p.words) && p.words.includes(char));
}
