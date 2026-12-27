import { HSK1_VOCAB } from './data/curriculum.js';

const STORAGE_KEY = 'zhongwen_pwa_state_v1';

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function createInitialState() {
  const starterWords = HSK1_VOCAB.slice(0, 5).map((w) => ({
    id: w.id,
    char: w.char,
    py: w.py,
    tone: w.tone,
    ru: w.ru,
    mnemonic: w.breakdown || '',
    example: '',
    interval: 0,
    ease: 2.5,
    reps: 0,
    nextReview: Date.now()
  }));

  return {
    xp: 0,
    streak: 1,
    lastActiveDate: todayKey(),
    speed: 1.0,
    completedLessons: [],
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
        id: 'note-welcome',
        title: 'Памятка с нуля: с чего начинать',
        body: '1) Пиньинь читается не как английский (c=ц, q=мягкое ть, x=мягкое сь).\n2) 3+3 тон в живой речи звучит как 2+3 (你好 → ní hǎo).\n3) В тетрадь можно добавлять свои ассоциации к иероглифам.',
        updatedAt: Date.now()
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
    const merged = { ...createInitialState(), ...parsed };
    // Обновляем серию дней
    const today = todayKey();
    if (merged.lastActiveDate !== today) {
      const prev = new Date(merged.lastActiveDate);
      const curr = new Date(today);
      const diffDays = Math.round((curr - prev) / 86400000);
      merged.streak = diffDays === 1 ? merged.streak + 1 : 1;
      merged.lastActiveDate = today;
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
  state.lastActiveDate = todayKey();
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

export function addWordToNotebook(state, wordObj) {
  const exists = state.notebookWords.find(
    (w) => w.char === wordObj.char && w.py === wordObj.py
  );
  if (exists) {
    if (wordObj.mnemonic && !exists.mnemonic) exists.mnemonic = wordObj.mnemonic;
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
    interval: 0,
    ease: 2.5,
    reps: 0,
    nextReview: Date.now()
  };
  state.notebookWords.unshift(entry);
  state.skillScores.notebook = Math.min(100, state.notebookWords.length * 8);
  saveState(state);
  return { added: true, word: entry };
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
