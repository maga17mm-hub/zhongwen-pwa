// Раздел «Практика»:
// 1. Реальное интервальное повторение (SM-2)
// 2. Смешанная практика (перевод, аудирование, ввод пиньиня, пропуски, сборка фраз)
// 3. Все 6 специализированных тренажёров (Pinyin, Тоны+микрофон, Иероглифы+田字格, Слова+ввод пиньиня+пары, Грамматика, Аудирование)

import {
  TOPICS,
  PINYIN_INITIAL_GROUPS,
  TONE_QUARTETS,
  MINIMAL_PAIR_CHALLENGES,
  TONE_PAIRS_MATRIX,
  KEY_RADICALS,
  SENTENCE_BUILDERS
} from '../data/curriculum.js';
import {
  COURSE_DICTIONARY,
  DICTIONARY_BY_CHAR,
  getAllDictionaryWords,
  normalizePinyinSearch,
  stripSpaces
} from '../data/dictionary.js';
import {
  getDueReviewChars,
  getSrsSummary,
  reviewWordSrs,
  seedStarterSrsWords,
  recordActivity
} from '../storage.js';
import { icon } from '../icons.js';
import { createPitchLab } from './pitchLab.js';
import { createHanziPad } from './hanziPad.js';
import { mountSyllableBuilder, mountRandomSyllables, mountReadingDrills } from './phoneticsLab.js';
import {
  escapeHtml,
  getToneMeta,
  pluralizeRu,
  renderEmptyState,
  triggerSpeakWithFeedback
} from '../ui.js';

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function cleanupQuizStage(root) {
  if (typeof root._quizCleanup === 'function') {
    try { root._quizCleanup(); } catch (_) {}
  }
  root._quizCleanup = null;
}

function buildTopicQuizPool(filterFn) {
  const items = [];
  TOPICS.forEach((t) => {
    (t.quiz || []).forEach((q) => {
      if (filterFn(t, q)) {
        items.push({
          ...q,
          topicId: t.id,
          blockId: t.blockId,
          topicTitle: `${t.number}. ${t.title}`
        });
      }
    });
  });
  return items;
}

function isPinyinAnswerMatch(userInput, targetPy) {
  const userNorm = stripSpaces(normalizePinyinSearch(userInput)).replace(/[1-5]/g, '');
  const targetNorm = stripSpaces(normalizePinyinSearch(targetPy)).replace(/[1-5]/g, '');
  return Boolean(userNorm) && userNorm === targetNorm;
}

export function renderQuizView(root, ctx) {
  cleanupQuizStage(root);
  const { state, activeQuizMode, setActiveQuizMode, showToast, refreshChrome } = ctx;

  if (!activeQuizMode) {
    renderPracticeHub(root, ctx);
    return;
  }

  const modeTitles = {
    srs: 'Повторение слов (SRS)',
    mixed: 'Смешанная практика',
    traps: 'Тренировка Pinyin и чтения',
    tones: 'Тренировка тонов',
    hanzi: 'Тренировка иероглифов',
    words: 'Слова, пиньинь и пары',
    grammar: 'Грамматика и фразы',
    listening: 'Аудирование'
  };

  root.innerHTML = `
    <div class="stack view-enter">
      <div class="row-between">
        <button type="button" class="btn btn-ghost btn-sm" id="btn-quiz-back">
          ${icon('back', 15)} Все режимы практики
        </button>
        <span class="tag">${escapeHtml(modeTitles[activeQuizMode] || 'Практика')}</span>
      </div>
      <div id="quiz-stage" class="stack"></div>
    </div>
  `;

  root.querySelector('#btn-quiz-back')?.addEventListener('click', () => {
    cleanupQuizStage(root);
    setActiveQuizMode(null);
  });

  const stage = root.querySelector('#quiz-stage');
  if (activeQuizMode === 'srs') runSrsSession(stage, state, showToast, refreshChrome, setActiveQuizMode);
  else if (activeQuizMode === 'mixed') runMixedPractice(stage, state, showToast, refreshChrome, setActiveQuizMode);
  else if (activeQuizMode === 'traps') runPinyinTrainer(stage, state, showToast);
  else if (activeQuizMode === 'tones') runTonesTrainer(stage, state, showToast, (fn) => { root._quizCleanup = fn; });
  else if (activeQuizMode === 'hanzi') runHanziTrainer(stage, state, showToast, refreshChrome, (fn) => { root._quizCleanup = fn; });
  else if (activeQuizMode === 'words') runWordsTrainer(stage, state, showToast, refreshChrome);
  else if (activeQuizMode === 'grammar') runGrammarTrainer(stage, state, showToast, refreshChrome);
  else if (activeQuizMode === 'listening') runListeningTrainer(stage, state, showToast, refreshChrome);
}

function renderPracticeHub(root, ctx) {
  const { state, setActiveQuizMode, showToast, refreshChrome } = ctx;
  const srs = getSrsSummary(state);

  const modes = [
    {
      id: 'mixed',
      iconName: 'sparkles',
      badge: '8 заданий',
      title: 'Смешанная практика',
      desc: 'Быстрая тренировка из перевода, ввода пиньиня, заполнения пропусков, аудирования и сборки фраз.',
      featured: true
    },
    {
      id: 'words',
      iconName: 'bookOpen',
      badge: 'Лексика + Pinyin',
      title: 'Повторение слов и ввод пиньиня',
      desc: 'Перевод слов, ручной ввод пиньиня и сопоставление пар 4×4 со звучанием.'
    },
    {
      id: 'tones',
      iconName: 'mic',
      badge: 'Чжао + Микрофон',
      title: 'Тренировка тонов',
      desc: '4 тона на слух, матрица 20 пар тонов (4×5) и живой график вашего голоса.'
    },
    {
      id: 'traps',
      iconName: 'volume',
      badge: 'Фонетика',
      title: 'Тренировка Pinyin и чтения',
      desc: 'Похожие пары b/p, zh/ch/sh, j/q/x, конструктор слогов, случайные слоги и чтение фраз.'
    },
    {
      id: 'hanzi',
      iconName: 'pen',
      badge: 'Прописи 田字格',
      title: 'Тренировка иероглифов',
      desc: '32 ключевых радикала (部首), узнавание иероглифов и практика порядка черт.'
    },
    {
      id: 'grammar',
      iconName: 'layers',
      badge: 'Конструкции',
      title: 'Грамматика и предложения',
      desc: 'Сборка китайских фраз по порядку слов и выбор правильной конструкции.'
    },
    {
      id: 'listening',
      iconName: 'headphones',
      badge: 'Речь носителя',
      title: 'Аудирование',
      desc: 'Понимание живой китайской речи и диалогов на слух с мгновенным разбором.'
    }
  ];

  root.innerHTML = `
    <div class="stack-lg view-enter">
      <header class="stack-sm" style="gap:0.2rem">
        <h1 class="page-title">Практика</h1>
        <p class="small muted">Закрепляйте слова, тоны, иероглифы и понимание на слух в удобном темпе</p>
      </header>

      <!-- Карточка интервального повторения SM-2 -->
      <section class="hero-lesson-card" aria-label="Интервальное повторение слов">
        <div class="row-between wrap">
          <div class="row" style="gap:0.5rem">
            <span class="tag tag-accent">Интервальное повторение · SM-2</span>
            ${srs.mastered > 0 ? `<span class="tag tag-jade">Освоено: ${srs.mastered}</span>` : ''}
          </div>
          <span class="caption tabular">В словаре: ${srs.totalTracked}</span>
        </div>

        <div class="stack-sm" style="gap:0.25rem">
          <h2 class="section-title">
            ${srs.due > 0
              ? `К повторению: ${srs.due} ${pluralizeRu(srs.due, 'слово', 'слова', 'слов')}`
              : srs.totalTracked === 0
                ? 'Запустите умное повторение слов'
                : 'Все слова повторены на сегодня'}
          </h2>
          <p class="small secondary">
            ${srs.due > 0
              ? 'Алгоритм SM-2 показывает слова прямо перед тем, как они начнут забываться.'
              : srs.totalTracked === 0
                ? 'Добавьте 8 главных слов новичка (你好, 谢谢, 我, 是…) или пройдите урок, чтобы наполнить очередь.'
                : 'Возвращайтесь завтра или потренируйтесь в свободных режимах ниже.'}
          </p>
        </div>

        <div class="row wrap">
          ${srs.due > 0 ? `
            <button type="button" class="btn btn-primary" id="pr-start-srs">
              ${icon('repeat', 16)} Начать повторение (${srs.due})
            </button>
          ` : srs.totalTracked === 0 ? `
            <button type="button" class="btn btn-primary" id="pr-seed-srs">
              ${icon('sparkles', 16)} Добавить 8 первых слов и начать
            </button>
          ` : `
            <button type="button" class="btn btn-outline" id="pr-start-srs-extra">
              ${icon('repeat', 16)} Повторить вне очереди
            </button>
          `}
        </div>
      </section>

      <!-- Режимы свободной практики -->
      <section class="stack-sm" aria-label="Режимы тренировки">
        <h2 class="eyebrow">Режимы тренировки</h2>
        <div class="practice-grid">
          ${modes.map((m) => `
            <button type="button" class="practice-mode-card ${m.featured ? 'is-featured' : ''}" data-start-quiz="${m.id}">
              <div class="row-between" style="inline-size:100%">
                <span class="practice-mode-icon">${icon(m.iconName, 20)}</span>
                <span class="tag ${m.featured ? 'tag-accent' : ''}">${escapeHtml(m.badge)}</span>
              </div>
              <div class="stack-sm" style="gap:0.2rem">
                <strong style="font-size:1rem">${escapeHtml(m.title)}</strong>
                <span class="small muted">${escapeHtml(m.desc)}</span>
              </div>
              <span class="small" style="font-weight:600; color:${m.featured ? 'var(--accent-text)' : 'var(--ink)'}">
                Начать ${icon('arrowRight', 14)}
              </span>
            </button>
          `).join('')}
        </div>
      </section>
    </div>
  `;

  root.querySelector('#pr-start-srs')?.addEventListener('click', () => setActiveQuizMode('srs'));
  root.querySelector('#pr-start-srs-extra')?.addEventListener('click', () => setActiveQuizMode('srs'));
  root.querySelector('#pr-seed-srs')?.addEventListener('click', () => {
    seedStarterSrsWords(state);
    refreshChrome?.();
    showToast('Добавлено 8 базовых слов в повторение');
    setActiveQuizMode('srs');
  });

  root.querySelectorAll('[data-start-quiz]').forEach((btn) => {
    btn.addEventListener('click', () => setActiveQuizMode(btn.dataset.startQuiz));
  });
}

// --- 0. РЕАЛЬНАЯ СЕССИЯ ИНТЕРВАЛЬНОГО ПОВТОРЕНИЯ (SM-2) ---
function runSrsSession(stage, state, showToast, refreshChrome, setActiveQuizMode) {
  const allWords = getAllDictionaryWords(state);
  const byChar = Object.fromEntries(allWords.map((w) => [w.char, w]));

  let dueChars = getDueReviewChars(state).filter((ch) => Boolean(byChar[ch]));
  // Если срочных нет, позволяем повторить изученные вне очереди
  if (dueChars.length === 0) {
    dueChars = Object.keys(state.srs || {}).filter((ch) => Boolean(byChar[ch])).slice(0, 10);
  }
  if (dueChars.length === 0) {
    stage.innerHTML = renderEmptyState({
      iconName: 'repeat',
      title: 'Пока нет слов для повторения',
      description: 'Добавьте 8 базовых слов приветствий или пройдите первый урок — слова сразу появятся в интервальном повторении.',
      actionHtml: '<button type="button" class="btn btn-primary" id="srs-empty-seed">Добавить 8 базовых слов</button>'
    });
    stage.querySelector('#srs-empty-seed')?.addEventListener('click', () => {
      seedStarterSrsWords(state);
      refreshChrome?.();
      runSrsSession(stage, state, showToast, refreshChrome, setActiveQuizMode);
    });
    return;
  }

  const queue = [...dueChars.slice(0, 15)];
  const totalStart = queue.length;
  let completed = 0;
  let revealed = false;

  function draw() {
    if (queue.length === 0) {
      refreshChrome?.();
      stage.innerHTML = `
        <div class="celebration-card view-enter">
          <div class="celebration-badge">${icon('check', 30)}</div>
          <span class="tag tag-jade">Повторение завершено</span>
          <h2 class="section-title">Отлично! Вы повторили ${completed} ${pluralizeRu(completed, 'слово', 'слова', 'слов')}</h2>
          <p class="small secondary">Интервалы обновлены по алгоритму SM-2 — каждое слово вернётся в нужный момент.</p>
          <button type="button" class="btn btn-primary" id="srs-done-back">Вернуться к практике</button>
        </div>
      `;
      stage.querySelector('#srs-done-back')?.addEventListener('click', () => setActiveQuizMode(null));
      return;
    }

    const char = queue[0];
    const word = byChar[char];
    const tone = getToneMeta(word.tone);
    const pct = Math.round((completed / Math.max(1, totalStart)) * 100);

    stage.innerHTML = `
      <div class="stack">
        <div class="stack-sm" style="gap:0.35rem">
          <div class="row-between caption">
            <span>Интервальное повторение</span>
            <strong class="tabular">Осталось: ${queue.length}</strong>
          </div>
          <div class="progress-track">
            <div class="progress-fill jade" style="inline-size:${pct}%"></div>
          </div>
        </div>

        <article class="srs-card">
          <span class="tag">${escapeHtml(tone.short)}</span>
          <div class="hanzi-hero ${tone.cls}" lang="zh-Hans">${escapeHtml(word.char)}</div>

          <div class="row">
            <button type="button" class="btn btn-outline btn-sm" id="srs-say-1">${icon('volume', 15)} Произнести</button>
            <button type="button" class="btn btn-outline btn-sm" id="srs-say-slow">${icon('slow', 15)} 0.7×</button>
          </div>

          ${!revealed ? `
            <p class="small muted">Вспомните чтение (Pinyin) и перевод, затем проверьте себя.</p>
            <button type="button" class="btn btn-primary btn-lg btn-block" id="srs-reveal">Показать ответ</button>
          ` : `
            <div class="stack-sm" style="inline-size:100%; padding-top:0.5rem; border-block-start:1px solid var(--border)">
              <div class="word-focus-py">${escapeHtml(word.py)}</div>
              <div style="font-size:1.1rem; font-weight:600">${escapeHtml(word.ru)}</div>
              ${word.breakdown ? `<div class="caption">${escapeHtml(word.breakdown)}</div>` : ''}
              ${word.example ? `
                <div class="card-soft row-between" style="text-align:start; margin-top:0.35rem">
                  <div>
                    <div class="hanzi" lang="zh-Hans" style="font-weight:600">${escapeHtml(word.example)}</div>
                    <div class="caption">${escapeHtml(word.examplePy || '')} ${word.exampleRu ? `— ${escapeHtml(word.exampleRu)}` : ''}</div>
                  </div>
                  <button type="button" class="icon-btn icon-btn-outline" id="srs-say-ex" aria-label="Слушать пример">${icon('volume', 15)}</button>
                </div>
              ` : ''}
            </div>

            <div class="stack-sm" style="inline-size:100%">
              <span class="caption">Насколько легко вы вспомнили это слово?</span>
              <div class="srs-rating-grid">
                <button type="button" class="srs-rate-btn" data-q="1"><span>Снова</span><small>10 мин</small></button>
                <button type="button" class="srs-rate-btn" data-q="2"><span>Трудно</span><small>1 день</small></button>
                <button type="button" class="srs-rate-btn" data-q="3"><span>Хорошо</span><small>1–3 дня</small></button>
                <button type="button" class="srs-rate-btn" data-q="4"><span>Легко</span><small>4+ дня</small></button>
              </div>
            </div>
          `}
        </article>
      </div>
    `;

    stage.querySelector('#srs-say-1')?.addEventListener('click', (e) => {
      triggerSpeakWithFeedback(e.currentTarget, word.char, { speed: state.speed, pinyinHint: word.py, showToast });
    });
    stage.querySelector('#srs-say-slow')?.addEventListener('click', (e) => {
      triggerSpeakWithFeedback(e.currentTarget, word.char, { speed: 0.7, pinyinHint: word.py, showToast });
    });
    stage.querySelector('#srs-say-ex')?.addEventListener('click', (e) => {
      triggerSpeakWithFeedback(e.currentTarget, word.example, { speed: state.speed, pinyinHint: word.examplePy, showToast });
    });

    stage.querySelector('#srs-reveal')?.addEventListener('click', () => {
      revealed = true;
      draw();
    });

    stage.querySelectorAll('[data-q]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const q = Number(btn.dataset.q);
        reviewWordSrs(state, char, q);
        refreshChrome?.();
        queue.shift();
        if (q === 1) {
          queue.push(char); // повторяем снова в конце текущей сессии
        } else {
          completed += 1;
        }
        revealed = false;
        draw();
      });
    });
  }

  draw();
}

// --- СМЕШАННАЯ ПРАКТИКА (8 разнообразных заданий) ---
function runMixedPractice(stage, state, showToast, refreshChrome, setActiveQuizMode) {
  const dict = shuffle(COURSE_DICTIONARY.filter((w) => w.char && w.py && w.ru));
  const audioPool = shuffle(buildTopicQuizPool((t, q) => Boolean(q.audio)));
  const sentences = shuffle(SENTENCE_BUILDERS);
  const withExamples = shuffle(COURSE_DICTIONARY.filter((w) => w.example && w.example.includes(w.char) && w.example.length > w.char.length + 1));

  const tasks = [];
  // 1. Выбор перевода
  if (dict.length >= 4) {
    const t = dict[0];
    tasks.push({ type: 'translate', word: t, opts: shuffle([t, ...dict.slice(1, 4)]) });
  }
  // 2. Ввод пиньиня
  if (dict.length >= 5) {
    tasks.push({ type: 'pinyin-input', word: dict[4] });
  }
  // 3. Аудирование
  if (audioPool.length > 0) {
    tasks.push({ type: 'audio', q: audioPool[0] });
  }
  // 4. Заполнение пропуска
  if (withExamples.length >= 4) {
    const w = withExamples[0];
    const distractors = shuffle(COURSE_DICTIONARY.filter((x) => x.char !== w.char)).slice(0, 3);
    tasks.push({
      type: 'cloze',
      word: w,
      masked: w.example.replace(w.char, ' ___ '),
      opts: shuffle([w, ...distractors])
    });
  }
  // 5. Распознавание иероглифа
  if (dict.length >= 10) {
    const t = dict[6];
    tasks.push({ type: 'hanzi-rec', word: t, opts: shuffle([t, ...dict.slice(7, 10)]) });
  }
  // 6. Сборка предложения
  if (sentences.length > 0) {
    tasks.push({ type: 'sentence', item: sentences[0] });
  }
  // 7. Ввод пиньиня #2
  if (dict.length >= 12) {
    tasks.push({ type: 'pinyin-input', word: dict[11] });
  }
  // 8. Аудирование #2
  if (audioPool.length > 1) {
    tasks.push({ type: 'audio', q: audioPool[1] });
  }

  let idx = 0;
  let score = 0;
  let answered = false;

  function draw() {
    if (idx >= tasks.length) {
      const pct = Math.round((score / Math.max(1, tasks.length)) * 100);
      const xp = score * 5 + 10;
      recordActivity(state, { minutes: 4, exercises: tasks.length, xp });
      refreshChrome?.();
      stage.innerHTML = `
        <div class="celebration-card view-enter">
          <div class="celebration-badge">${icon('award', 30)}</div>
          <span class="tag tag-jade">Смешанная практика · +${xp} XP</span>
          <h2 class="section-title">Результат: ${score} из ${tasks.length} (${pct}%)</h2>
          <p class="small secondary">Вы потренировали перевод, пиньинь, аудирование и порядок слов в одной сессии.</p>
          <div class="grid-2" style="inline-size:100%">
            <button type="button" class="btn btn-outline" id="mx-again">Ещё раз</button>
            <button type="button" class="btn btn-primary" id="mx-exit">К практике</button>
          </div>
        </div>
      `;
      stage.querySelector('#mx-again')?.addEventListener('click', () => runMixedPractice(stage, state, showToast, refreshChrome, setActiveQuizMode));
      stage.querySelector('#mx-exit')?.addEventListener('click', () => setActiveQuizMode(null));
      return;
    }

    const task = tasks[idx];
    const pct = Math.round(((idx + 1) / tasks.length) * 100);
    const headerHtml = `
      <div class="stack-sm" style="gap:0.35rem">
        <div class="row-between caption">
          <span>Задание ${idx + 1} из ${tasks.length}</span>
          <strong class="tabular">Верно: ${score}</strong>
        </div>
        <div class="progress-track">
          <div class="progress-fill" style="inline-size:${pct}%"></div>
        </div>
      </div>
    `;

    if (task.type === 'translate' || task.type === 'hanzi-rec') {
      const w = task.word;
      const isHanziRec = task.type === 'hanzi-rec';
      stage.innerHTML = `
        ${headerHtml}
        <div class="card stack">
          <div class="row-between">
            <strong>${isHanziRec ? 'Узнайте иероглиф' : 'Выберите перевод слова'}</strong>
            <button type="button" class="btn btn-outline btn-sm" id="mx-say">${icon('volume', 14)} Слушать</button>
          </div>
          <div class="word-focus-center">
            <div class="hanzi-lg" lang="zh-Hans">${escapeHtml(w.char)}</div>
            ${!isHanziRec ? `<div class="small" style="font-weight:700">${escapeHtml(w.py)}</div>` : ''}
          </div>
          <div class="stack-sm">
            ${task.opts.map((o) => `
              <button type="button" class="quiz-option" data-mx-opt="${escapeHtml(o.char)}">
                <span><strong>${escapeHtml(o.ru)}</strong></span>
                ${isHanziRec ? `<span class="caption">${escapeHtml(o.py)}</span>` : ''}
              </button>
            `).join('')}
          </div>
          <div id="mx-fb" class="small"></div>
          <button type="button" class="btn btn-primary btn-block hidden" id="mx-next">Далее ${icon('arrowRight', 15)}</button>
        </div>
      `;
      stage.querySelector('#mx-say')?.addEventListener('click', (e) => triggerSpeakWithFeedback(e.currentTarget, w.char, { speed: state.speed, pinyinHint: w.py, showToast }));
      stage.querySelectorAll('[data-mx-opt]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (answered) return;
          answered = true;
          const ok = btn.dataset.mxOpt === w.char;
          if (ok) score += 1;
          state.quizStats.answered += 1;
          if (ok) state.quizStats.correct += 1;
          stage.querySelectorAll('[data-mx-opt]').forEach((b) => {
            b.disabled = true;
            if (b.dataset.mxOpt === w.char) b.classList.add('correct');
            else if (b === btn && !ok) b.classList.add('wrong');
          });
          stage.querySelector('#mx-fb').innerHTML = `<strong style="color:${ok ? 'var(--jade)' : 'var(--danger)'}">${ok ? '✓ Верно!' : '✕ Ошибка.'}</strong> <span lang="zh-Hans">${escapeHtml(w.char)}</span> (${escapeHtml(w.py)}) — ${escapeHtml(w.ru)}.`;
          stage.querySelector('#mx-next').classList.remove('hidden');
        });
      });
      stage.querySelector('#mx-next')?.addEventListener('click', () => { idx += 1; answered = false; draw(); });
    } else if (task.type === 'pinyin-input') {
      const w = task.word;
      stage.innerHTML = `
        ${headerHtml}
        <div class="card stack">
          <div class="row-between">
            <strong>Введите Pinyin для слова</strong>
            <button type="button" class="btn btn-outline btn-sm" id="mx-say">${icon('volume', 14)} Подсказка звука</button>
          </div>
          <div class="word-focus-center">
            <div class="hanzi-lg" lang="zh-Hans">${escapeHtml(w.char)}</div>
            <div class="small secondary">${escapeHtml(w.ru)}</div>
          </div>
          <form id="mx-py-form" class="stack-sm">
            <label for="mx-py-inp" class="caption">Можно вводить без знаков тонов (например: ni hao или nihao)</label>
            <input id="mx-py-inp" class="input" type="text" placeholder="Введите чтение латиницей..." autocomplete="off" autocapitalize="none" spellcheck="false">
            <button type="submit" class="btn btn-primary btn-block" id="mx-py-submit">Проверить</button>
          </form>
          <div id="mx-fb" class="small"></div>
          <button type="button" class="btn btn-primary btn-block hidden" id="mx-next">Далее ${icon('arrowRight', 15)}</button>
        </div>
      `;
      stage.querySelector('#mx-say')?.addEventListener('click', (e) => triggerSpeakWithFeedback(e.currentTarget, w.char, { speed: state.speed, pinyinHint: w.py, showToast }));
      stage.querySelector('#mx-py-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        if (answered) return;
        const val = stage.querySelector('#mx-py-inp').value.trim();
        if (!val) { showToast('Введите пиньинь'); return; }
        answered = true;
        const ok = isPinyinAnswerMatch(val, w.py);
        if (ok) score += 1;
        state.quizStats.answered += 1;
        if (ok) state.quizStats.correct += 1;
        stage.querySelector('#mx-py-inp').disabled = true;
        stage.querySelector('#mx-py-submit').classList.add('hidden');
        stage.querySelector('#mx-fb').innerHTML = `<strong style="color:${ok ? 'var(--jade)' : 'var(--danger)'}">${ok ? '✓ Отлично!' : '✕ Другое чтение.'}</strong> Правильно: <b>${escapeHtml(w.py)}</b> (<span lang="zh-Hans">${escapeHtml(w.char)}</span>).`;
        stage.querySelector('#mx-next').classList.remove('hidden');
      });
      stage.querySelector('#mx-next')?.addEventListener('click', () => { idx += 1; answered = false; draw(); });
    } else if (task.type === 'cloze') {
      const w = task.word;
      stage.innerHTML = `
        ${headerHtml}
        <div class="card stack">
          <div class="row-between">
            <strong>Заполните пропуск в предложении</strong>
            <button type="button" class="btn btn-outline btn-sm" id="mx-say">${icon('volume', 14)} Фраза</button>
          </div>
          <div class="word-focus-center">
            <div class="hanzi-md" lang="zh-Hans">${escapeHtml(task.masked)}</div>
            ${w.exampleRu ? `<div class="small muted">${escapeHtml(w.exampleRu)}</div>` : ''}
          </div>
          <div class="grid-2">
            ${task.opts.map((o) => `
              <button type="button" class="quiz-option" style="justify-content:center" data-mx-opt="${escapeHtml(o.char)}">
                <span class="hanzi-md" lang="zh-Hans">${escapeHtml(o.char)}</span>
              </button>
            `).join('')}
          </div>
          <div id="mx-fb" class="small"></div>
          <button type="button" class="btn btn-primary btn-block hidden" id="mx-next">Далее ${icon('arrowRight', 15)}</button>
        </div>
      `;
      stage.querySelector('#mx-say')?.addEventListener('click', (e) => triggerSpeakWithFeedback(e.currentTarget, w.example, { speed: state.speed, pinyinHint: w.examplePy, showToast }));
      stage.querySelectorAll('[data-mx-opt]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (answered) return;
          answered = true;
          const ok = btn.dataset.mxOpt === w.char;
          if (ok) score += 1;
          state.quizStats.answered += 1;
          if (ok) state.quizStats.correct += 1;
          stage.querySelectorAll('[data-mx-opt]').forEach((b) => {
            b.disabled = true;
            if (b.dataset.mxOpt === w.char) b.classList.add('correct');
            else if (b === btn && !ok) b.classList.add('wrong');
          });
          stage.querySelector('#mx-fb').innerHTML = `<strong style="color:${ok ? 'var(--jade)' : 'var(--danger)'}">${ok ? '✓ Верно!' : '✕ Неверно.'}</strong> <span lang="zh-Hans">${escapeHtml(w.example)}</span> (${escapeHtml(w.examplePy || w.py)}).`;
          stage.querySelector('#mx-next').classList.remove('hidden');
        });
      });
      stage.querySelector('#mx-next')?.addEventListener('click', () => { idx += 1; answered = false; draw(); });
    } else if (task.type === 'audio') {
      const q = task.q;
      stage.innerHTML = `
        ${headerHtml}
        <div class="card stack">
          <strong>Прослушайте и выберите верный ответ</strong>
          <div class="word-focus-center">
            <div class="row">
              <button type="button" class="btn btn-primary btn-sm" id="mx-a1">${icon('volume', 15)} Прослушать</button>
              <button type="button" class="btn btn-outline btn-sm" id="mx-a2">${icon('slow', 15)} 0.7×</button>
            </div>
            <div class="small secondary" style="margin-top:0.35rem">${escapeHtml(q.prompt)}</div>
          </div>
          <div class="stack-sm">
            ${q.options.map((o, oi) => `<button type="button" class="quiz-option" data-mx-ai="${oi}"><span>${escapeHtml(o)}</span></button>`).join('')}
          </div>
          <div id="mx-fb" class="small"></div>
          <button type="button" class="btn btn-primary btn-block hidden" id="mx-next">Далее ${icon('arrowRight', 15)}</button>
        </div>
      `;
      stage.querySelector('#mx-a1')?.addEventListener('click', (e) => triggerSpeakWithFeedback(e.currentTarget, q.audio, { speed: state.speed, showToast }));
      stage.querySelector('#mx-a2')?.addEventListener('click', (e) => triggerSpeakWithFeedback(e.currentTarget, q.audio, { speed: 0.7, showToast }));
      stage.querySelectorAll('[data-mx-ai]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (answered) return;
          answered = true;
          const ok = Number(btn.dataset.mxAi) === q.correctIndex;
          if (ok) score += 1;
          state.quizStats.answered += 1;
          if (ok) state.quizStats.correct += 1;
          stage.querySelectorAll('[data-mx-ai]').forEach((b) => {
            b.disabled = true;
            if (Number(b.dataset.mxAi) === q.correctIndex) b.classList.add('correct');
            else if (b === btn && !ok) b.classList.add('wrong');
          });
          stage.querySelector('#mx-fb').innerHTML = `<strong style="color:${ok ? 'var(--jade)' : 'var(--danger)'}">${ok ? '✓ Верно!' : '✕ Ошибка.'}</strong> ${escapeHtml(q.explain || '')}`;
          stage.querySelector('#mx-next').classList.remove('hidden');
        });
      });
      stage.querySelector('#mx-next')?.addEventListener('click', () => { idx += 1; answered = false; draw(); });
    } else if (task.type === 'sentence') {
      const item = task.item;
      const bank = shuffle(item.tiles).map((t, i) => ({ ...t, _uid: `m-${i}-${t.char}` }));
      let picked = [];
      let checked = false;
      const drawSent = () => {
        const pickedIds = new Set(picked.map((p) => p._uid));
        stage.innerHTML = `
          ${headerHtml}
          <div class="card stack">
            <strong>Соберите предложение по-китайски</strong>
            <div class="card-soft">
              <div class="caption">Переведите на китайский:</div>
              <div style="font-size:1.05rem; font-weight:700; margin-top:0.2rem">${escapeHtml(item.ru)}</div>
            </div>
            <div class="sentence-dropzone">
              ${picked.length === 0
                ? '<span class="small muted">Нажимайте на слова ниже по порядку...</span>'
                : picked.map((t, pi) => `<button type="button" class="word-tile picked" data-rem="${pi}"><span lang="zh-Hans">${t.char}</span> <span class="caption">${t.py}</span></button>`).join('')}
            </div>
            <div class="row wrap">
              ${bank.map((t, bi) => `<button type="button" class="word-tile" data-add="${bi}" ${pickedIds.has(t._uid) || checked ? 'disabled' : ''}><span lang="zh-Hans">${t.char}</span> <span class="caption">${t.py}</span></button>`).join('')}
            </div>
            ${!checked ? `
              <div class="grid-2">
                <button type="button" class="btn btn-outline btn-sm" id="mx-s-clear">Сбросить</button>
                <button type="button" class="btn btn-primary btn-sm" id="mx-s-check" ${picked.length === 0 ? 'disabled' : ''}>Проверить</button>
              </div>
            ` : `
              <div id="mx-s-fb" class="small"></div>
              <button type="button" class="btn btn-primary btn-block" id="mx-next">Далее ${icon('arrowRight', 15)}</button>
            `}
          </div>
        `;
        stage.querySelectorAll('[data-add]').forEach((b) => {
          b.addEventListener('click', () => {
            const tile = bank[Number(b.dataset.add)];
            picked.push(tile);
            triggerSpeakWithFeedback(b, tile.char, { speed: state.speed, pinyinHint: tile.py, showToast });
            drawSent();
          });
        });
        stage.querySelectorAll('[data-rem]').forEach((b) => {
          b.addEventListener('click', () => {
            if (checked) return;
            picked.splice(Number(b.dataset.rem), 1);
            drawSent();
          });
        });
        stage.querySelector('#mx-s-clear')?.addEventListener('click', () => { picked = []; drawSent(); });
        stage.querySelector('#mx-s-check')?.addEventListener('click', (e) => {
          checked = true;
          const ok = picked.map((p) => p.char).join('') === item.answer.join('');
          if (ok) score += 1;
          state.quizStats.answered += 1;
          if (ok) state.quizStats.correct += 1;
          triggerSpeakWithFeedback(e.currentTarget, item.answer.join(''), { speed: state.speed, pinyinHint: item.py, showToast });
          drawSent();
          const fb = stage.querySelector('#mx-s-fb');
          if (fb) {
            fb.innerHTML = `<strong style="color:${ok ? 'var(--jade)' : 'var(--danger)'}">${ok ? '✓ Верно!' : '✕ Порядок другой.'}</strong> <span lang="zh-Hans">${escapeHtml(item.answer.join(''))}</span> (${escapeHtml(item.py)})`;
          }
        });
        stage.querySelector('#mx-next')?.addEventListener('click', () => { idx += 1; answered = false; draw(); });
      };
      drawSent();
    }
  }

  draw();
}

// --- 1. ТРЕНАЖЁР PINYIN ---
function runPinyinTrainer(stage, state, showToast) {
  let subMode = 'pairs';
  const flatInitials = PINYIN_INITIAL_GROUPS.flatMap((g) => g.items);

  function renderMode() {
    stage.innerHTML = `
      <div class="row wrap" id="py-sub">
        <button type="button" class="chip ${subMode === 'pairs' ? 'active' : ''}" data-pm="pairs">Сравнение пар</button>
        <button type="button" class="chip ${subMode === 'syllables' ? 'active' : ''}" data-pm="syllables">Звук по аудио</button>
        <button type="button" class="chip ${subMode === 'builder' ? 'active' : ''}" data-pm="builder">Конструктор слогов</button>
        <button type="button" class="chip ${subMode === 'random' ? 'active' : ''}" data-pm="random">Случайные слоги</button>
        <button type="button" class="chip ${subMode === 'reading' ? 'active' : ''}" data-pm="reading">Чтение фраз</button>
      </div>
      <div id="py-inner" class="stack"></div>
    `;
    stage.querySelectorAll('#py-sub button').forEach((b) => {
      b.addEventListener('click', () => {
        subMode = b.dataset.pm;
        renderMode();
      });
    });
    const inner = stage.querySelector('#py-inner');
    if (subMode === 'pairs') runPairsSub(inner);
    else if (subMode === 'syllables') runSyllableSub(inner);
    else if (subMode === 'builder') {
      inner.innerHTML = '<div class="card stack"><h2 class="card-title">Составление слогов (инициаль + финаль)</h2><div id="py-lab-slot"></div></div>';
      mountSyllableBuilder(inner.querySelector('#py-lab-slot'), { getSpeed: () => state.speed, showToast });
    } else if (subMode === 'random') {
      inner.innerHTML = '<div class="card stack"><h2 class="card-title">Чтение случайных слогов</h2><div id="py-lab-slot"></div></div>';
      mountRandomSyllables(inner.querySelector('#py-lab-slot'), { getSpeed: () => state.speed, showToast });
    } else {
      inner.innerHTML = '<div class="card stack"><h2 class="card-title">Постепенное чтение слов и фраз</h2><div id="py-lab-slot"></div></div>';
      mountReadingDrills(inner.querySelector('#py-lab-slot'), { getSpeed: () => state.speed, showToast });
    }
  }

  function runPairsSub(targetBox) {
    let idx = 0;
    let answered = false;
    function draw() {
      const q = MINIMAL_PAIR_CHALLENGES[idx % MINIMAL_PAIR_CHALLENGES.length];
      targetBox.innerHTML = `
        <div class="card stack">
          <h2 class="card-title">Различение похожих звуков</h2>
          <p class="small secondary">${escapeHtml(q.prompt)}</p>
          <div class="row">
            <button type="button" class="btn btn-primary btn-sm" id="mp-say">${icon('volume', 14)} Прослушать</button>
            <button type="button" class="btn btn-outline btn-sm" id="mp-slow">${icon('slow', 14)} 0.7×</button>
          </div>
          <div class="stack-sm">
            ${q.options.map((o) => `
              <button type="button" class="quiz-option" data-mp-py="${escapeHtml(o.py)}">
                <span><strong>${escapeHtml(o.py)}</strong> (<span lang="zh-Hans">${escapeHtml(o.hanzi)}</span>)</span>
                <span class="caption">${escapeHtml(o.label)}</span>
              </button>
            `).join('')}
          </div>
          <div id="mp-fb" class="small"></div>
          <button type="button" class="btn btn-outline btn-block hidden" id="mp-next">Следующая пара ${icon('arrowRight', 15)}</button>
        </div>
      `;
      targetBox.querySelector('#mp-say')?.addEventListener('click', (e) => triggerSpeakWithFeedback(e.currentTarget, q.target.py, { speed: state.speed, showToast }));
      targetBox.querySelector('#mp-slow')?.addEventListener('click', (e) => triggerSpeakWithFeedback(e.currentTarget, q.target.py, { speed: 0.7, showToast }));

      targetBox.querySelectorAll('[data-mp-py]').forEach((b) => {
        b.addEventListener('click', () => {
          if (answered) return;
          answered = true;
          const ok = b.dataset.mpPy === q.target.py;
          recordActivity(state, { minutes: 0.5, exercises: 1, xp: ok ? 4 : 1 });
          targetBox.querySelectorAll('[data-mp-py]').forEach((btn) => {
            btn.disabled = true;
            if (btn.dataset.mpPy === q.target.py) btn.classList.add('correct');
            else if (btn === b && !ok) btn.classList.add('wrong');
          });
          targetBox.querySelector('#mp-fb').innerHTML = `<strong style="color:${ok ? 'var(--jade)' : 'var(--danger)'}">${ok ? '✓ Верно.' : '✕ Неверно.'}</strong> ${escapeHtml(q.explanation)}`;
          targetBox.querySelector('#mp-next').classList.remove('hidden');
        });
      });

      targetBox.querySelector('#mp-next')?.addEventListener('click', () => {
        idx += 1;
        answered = false;
        draw();
      });
    }
    draw();
  }

  function runSyllableSub(targetBox) {
    let target = flatInitials[Math.floor(Math.random() * flatInitials.length)];
    let answered = false;
    function draw() {
      const distractors = shuffle(flatInitials.filter((x) => x.py !== target.py)).slice(0, 3);
      const opts = shuffle([target, ...distractors]);
      targetBox.innerHTML = `
        <div class="card stack">
          <h2 class="card-title">Какой слог вы услышали?</h2>
          <div class="word-focus-center">
            <button type="button" class="btn btn-primary" id="sy-play">${icon('volume', 16)} Проиграть слог</button>
          </div>
          <div class="grid-2">
            ${opts.map((o) => `
              <button type="button" class="quiz-option" style="justify-content:center" data-sy="${escapeHtml(o.py)}">
                <strong>${escapeHtml(o.sample)} (<span lang="zh-Hans">${escapeHtml(o.hanzi)}</span>)</strong>
              </button>
            `).join('')}
          </div>
          <div id="sy-fb" class="small"></div>
          <button type="button" class="btn btn-outline btn-block hidden" id="sy-next">Следующий слог ${icon('arrowRight', 15)}</button>
        </div>
      `;
      targetBox.querySelector('#sy-play')?.addEventListener('click', (e) => triggerSpeakWithFeedback(e.currentTarget, target.sampleKey || target.sample, { speed: state.speed, isSyllable: Boolean(target.sampleKey), showToast }));
      targetBox.querySelectorAll('[data-sy]').forEach((b) => {
        b.addEventListener('click', () => {
          if (answered) return;
          answered = true;
          const ok = b.dataset.sy === target.py;
          recordActivity(state, { minutes: 0.5, exercises: 1, xp: ok ? 4 : 1 });
          targetBox.querySelectorAll('[data-sy]').forEach((btn) => {
            btn.disabled = true;
            if (btn.dataset.sy === target.py) btn.classList.add('correct');
            else if (btn === b && !ok) btn.classList.add('wrong');
          });
          targetBox.querySelector('#sy-fb').innerHTML = `<strong style="color:${ok ? 'var(--jade)' : 'var(--danger)'}">${ok ? '✓ Верно.' : '✕ Неверно.'}</strong> ${escapeHtml(target.sample)} — ${escapeHtml(target.guide)}`;
          targetBox.querySelector('#sy-next').classList.remove('hidden');
        });
      });
      targetBox.querySelector('#sy-next')?.addEventListener('click', () => {
        target = flatInitials[Math.floor(Math.random() * flatInitials.length)];
        answered = false;
        draw();
      });
    }
    draw();
  }

  renderMode();
}

// --- 2. ТРЕНАЖЁР ТОНОВ ---
function runTonesTrainer(stage, state, showToast, setCleanup) {
  let subMode = 'single';
  let localStop = null;

  function clearLocal() {
    if (typeof localStop === 'function') {
      try { localStop(); } catch (_) {}
    }
    localStop = null;
    setCleanup(null);
  }

  function render() {
    clearLocal();
    stage.innerHTML = `
      <div class="segmented" id="tn-sub">
        <button type="button" class="${subMode === 'single' ? 'active' : ''}" data-tn="single">4 тона</button>
        <button type="button" class="${subMode === 'pairs' ? 'active' : ''}" data-tn="pairs">Пары (4×5)</button>
        <button type="button" class="${subMode === 'voice' ? 'active' : ''}" data-tn="voice">График голоса</button>
      </div>
      <div id="tn-inner" class="stack"></div>
    `;
    stage.querySelectorAll('#tn-sub button').forEach((b) => {
      b.addEventListener('click', () => {
        subMode = b.dataset.tn;
        render();
      });
    });
    const inner = stage.querySelector('#tn-inner');
    if (subMode === 'single') runSingleTone(inner);
    else if (subMode === 'pairs') runPairTone(inner);
    else {
      inner.innerHTML = '<div class="card stack"><h2 class="card-title">Визуализация тонов по шкале Чжао и микрофон</h2><div id="tn-lab"></div></div>';
      localStop = createPitchLab(inner.querySelector('#tn-lab'), {
        showToast,
        onTonePracticed: () => recordActivity(state, { minutes: 1, exercises: 1, xp: 5 })
      });
      setCleanup(localStop);
    }
  }

  function runSingleTone(box) {
    const pool = TONE_QUARTETS.flatMap((q) => q.items);
    let current = pool[Math.floor(Math.random() * pool.length)];
    let answered = false;

    function draw() {
      const options = TONE_QUARTETS.find((q) => q.items.some((x) => x.hanzi === current.hanzi)).items;
      box.innerHTML = `
        <div class="card stack">
          <h2 class="card-title">Какой это тон?</h2>
          <div class="word-focus-center">
            <div class="row">
              <button type="button" class="btn btn-primary" id="qt-play">${icon('volume', 15)} Слушать (<span lang="zh-Hans">${current.hanzi}</span>)</button>
              <button type="button" class="btn btn-outline" id="qt-slow">${icon('slow', 15)} 0.7×</button>
            </div>
          </div>
          <div class="stack-sm">
            ${options.map((opt) => `
              <button type="button" class="quiz-option" data-opt-tone="${opt.tone}">
                <span><strong>${opt.tone}-й тон</strong> · ${opt.py} (<span lang="zh-Hans">${opt.hanzi}</span>)</span>
                <span class="caption">${opt.meaning}</span>
              </button>
            `).join('')}
          </div>
          <div id="qt-fb" class="small"></div>
          <button type="button" class="btn btn-outline btn-block hidden" id="qt-next">Следующий вопрос ${icon('arrowRight', 15)}</button>
        </div>
      `;
      box.querySelector('#qt-play')?.addEventListener('click', (e) => triggerSpeakWithFeedback(e.currentTarget, current.py, { speed: state.speed, showToast }));
      box.querySelector('#qt-slow')?.addEventListener('click', (e) => triggerSpeakWithFeedback(e.currentTarget, current.py, { speed: 0.7, showToast }));
      box.querySelectorAll('[data-opt-tone]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (answered) return;
          answered = true;
          const chosen = Number(btn.dataset.optTone);
          const ok = chosen === current.tone;
          recordActivity(state, { minutes: 0.5, exercises: 1, xp: ok ? 4 : 1 });
          box.querySelectorAll('[data-opt-tone]').forEach((b) => {
            b.disabled = true;
            const t = Number(b.dataset.optTone);
            if (t === current.tone) b.classList.add('correct');
            else if (t === chosen && !ok) b.classList.add('wrong');
          });
          box.querySelector('#qt-fb').innerHTML = ok
            ? `<strong style="color:var(--jade)">✓ Верно.</strong> ${current.tone}-й тон: ${current.py} (${current.meaning}).`
            : `<strong style="color:var(--danger)">✕ Мимо.</strong> Это ${current.tone}-й тон: ${current.py} (${current.meaning}).`;
          box.querySelector('#qt-next').classList.remove('hidden');
        });
      });
      box.querySelector('#qt-next')?.addEventListener('click', () => {
        current = pool[Math.floor(Math.random() * pool.length)];
        answered = false;
        draw();
      });
    }
    draw();
  }

  function runPairTone(box) {
    let target = TONE_PAIRS_MATRIX[Math.floor(Math.random() * TONE_PAIRS_MATRIX.length)];
    let answered = false;

    function draw() {
      const targetCode = `${target.t1}+${target.t2}`;
      const others = shuffle(TONE_PAIRS_MATRIX.filter((p) => `${p.t1}+${p.t2}` !== targetCode)).slice(0, 3);
      const opts = shuffle([target, ...others]);

      box.innerHTML = `
        <div class="card stack">
          <h2 class="card-title">Какая комбинация тонов звучит?</h2>
          <div class="word-focus-center">
            <div class="hanzi-md" lang="zh-Hans">${target.hanzi}</div>
            <div class="small muted">${target.meaning}</div>
            <div class="row" style="margin-top:0.4rem">
              <button type="button" class="btn btn-primary btn-sm" id="tp-play">${icon('volume', 14)} Произнести</button>
              <button type="button" class="btn btn-outline btn-sm" id="tp-slow">${icon('slow', 14)} 0.7×</button>
            </div>
          </div>
          <div class="stack-sm">
            ${opts.map((o) => {
              const code = `${o.t1}+${o.t2}`;
              return `
                <button type="button" class="quiz-option" data-tp="${code}">
                  <span><strong>Пара ${code}</strong> ${code === '3+3' ? '(звучит 2+3)' : ''}</span>
                  <span class="caption">${o.t2 === 0 ? 'нейтральный хвост' : ''}</span>
                </button>
              `;
            }).join('')}
          </div>
          <div id="tp-fb" class="small"></div>
          <button type="button" class="btn btn-outline btn-block hidden" id="tp-next">Следующая пара ${icon('arrowRight', 15)}</button>
        </div>
      `;
      box.querySelector('#tp-play')?.addEventListener('click', (e) => triggerSpeakWithFeedback(e.currentTarget, target.hanzi, { speed: state.speed, pinyinHint: target.py, showToast }));
      box.querySelector('#tp-slow')?.addEventListener('click', (e) => triggerSpeakWithFeedback(e.currentTarget, target.hanzi, { speed: 0.7, pinyinHint: target.py, showToast }));
      box.querySelectorAll('[data-tp]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (answered) return;
          answered = true;
          const chosen = btn.dataset.tp;
          const ok = chosen === targetCode;
          recordActivity(state, { minutes: 0.5, exercises: 1, xp: ok ? 5 : 1 });
          box.querySelectorAll('[data-tp]').forEach((b) => {
            b.disabled = true;
            if (b.dataset.tp === targetCode) b.classList.add('correct');
            else if (b.dataset.tp === chosen && !ok) b.classList.add('wrong');
          });
          box.querySelector('#tp-fb').innerHTML = `<strong style="color:${ok ? 'var(--jade)' : 'var(--danger)'}">${ok ? '✓ Верно.' : '✕ Ошибка.'}</strong> <span lang="zh-Hans">${target.hanzi}</span> (${target.py}) — <b>${targetCode}</b>. ${target.note}.`;
          box.querySelector('#tp-next').classList.remove('hidden');
        });
      });
      box.querySelector('#tp-next')?.addEventListener('click', () => {
        target = TONE_PAIRS_MATRIX[Math.floor(Math.random() * TONE_PAIRS_MATRIX.length)];
        answered = false;
        draw();
      });
    }
    draw();
  }

  render();
}

// --- 3. ТРЕНАЖЁР ИЕРОГЛИФОВ ---
function runHanziTrainer(stage, state, showToast, refreshChrome, setCleanup) {
  let subMode = 'radicals';
  let localStop = null;
  const vocabPool = COURSE_DICTIONARY;

  function clearLocal() {
    if (typeof localStop === 'function') {
      try { localStop(); } catch (_) {}
    }
    localStop = null;
    setCleanup(null);
  }

  function render() {
    clearLocal();
    stage.innerHTML = `
      <div class="segmented" id="hz-sub">
        <button type="button" class="${subMode === 'radicals' ? 'active' : ''}" data-hz="radicals">Ключи (32)</button>
        <button type="button" class="${subMode === 'recognize' ? 'active' : ''}" data-hz="recognize">Узнай знак</button>
        <button type="button" class="${subMode === 'write' ? 'active' : ''}" data-hz="write">Пропись 田字格</button>
      </div>
      <div id="hz-inner" class="stack"></div>
    `;
    stage.querySelectorAll('#hz-sub button').forEach((b) => {
      b.addEventListener('click', () => {
        subMode = b.dataset.hz;
        render();
      });
    });
    const inner = stage.querySelector('#hz-inner');
    if (subMode === 'radicals') runRadicalSub(inner);
    else if (subMode === 'recognize') runRecognizeSub(inner);
    else {
      inner.innerHTML = '<div class="card stack"><h2 class="card-title">Практика порядка черт (田字格)</h2><div id="hz-pad"></div></div>';
      localStop = createHanziPad(inner.querySelector('#hz-pad'), {
        speed: state.speed,
        showToast,
        onCharacterPracticed: (item, offlineFallback) => {
          if (offlineFallback) {
            showToast('Анимация черт требует сеть — используйте сетку 田字格 для прописи');
            return;
          }
          if (!state.studiedHanzi.includes(item.char)) state.studiedHanzi.push(item.char);
          recordActivity(state, { minutes: 1, exercises: 1, xp: 5 });
          refreshChrome?.();
          showToast(`Иероглиф ${item.char} засчитан (+5 XP)`);
        }
      });
      setCleanup(localStop);
    }
  }

  function runRadicalSub(box) {
    let target = KEY_RADICALS[Math.floor(Math.random() * KEY_RADICALS.length)];
    let answered = false;

    function draw() {
      const others = shuffle(KEY_RADICALS.filter((r) => r.rad !== target.rad)).slice(0, 3);
      const opts = shuffle([target, ...others]);

      box.innerHTML = `
        <div class="card stack">
          <h2 class="card-title">Что означает этот радикал (部首)?</h2>
          <div class="word-focus-center">
            <div class="hanzi-hero" lang="zh-Hans">${escapeHtml(target.rad)}</div>
            <div class="caption">Встречается в: ${escapeHtml(target.examples)}</div>
          </div>
          <div class="stack-sm">
            ${opts.map((o) => `
              <button type="button" class="quiz-option" data-rad="${escapeHtml(o.rad)}">
                <span><strong>${escapeHtml(o.name)}</strong></span>
                <span class="caption">${escapeHtml(o.meaning)}</span>
              </button>
            `).join('')}
          </div>
          <div id="rad-fb" class="small"></div>
          <button type="button" class="btn btn-outline btn-block hidden" id="rad-next">Следующий ключ ${icon('arrowRight', 15)}</button>
        </div>
      `;

      box.querySelectorAll('[data-rad]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (answered) return;
          answered = true;
          const chosen = btn.dataset.rad;
          const ok = chosen === target.rad;
          recordActivity(state, { minutes: 0.5, exercises: 1, xp: ok ? 4 : 1 });
          box.querySelectorAll('[data-rad]').forEach((b) => {
            b.disabled = true;
            if (b.dataset.rad === target.rad) b.classList.add('correct');
            else if (b.dataset.rad === chosen && !ok) b.classList.add('wrong');
          });
          box.querySelector('#rad-fb').innerHTML = `<strong style="color:${ok ? 'var(--jade)' : 'var(--danger)'}">${ok ? '✓ Верно.' : '✕ Неверно.'}</strong> Ключ <b lang="zh-Hans">${escapeHtml(target.rad)}</b> (${escapeHtml(target.py)}) — «${escapeHtml(target.meaning)}».`;
          box.querySelector('#rad-next').classList.remove('hidden');
        });
      });

      box.querySelector('#rad-next')?.addEventListener('click', () => {
        target = KEY_RADICALS[Math.floor(Math.random() * KEY_RADICALS.length)];
        answered = false;
        draw();
      });
    }
    draw();
  }

  function runRecognizeSub(box) {
    let target = vocabPool[Math.floor(Math.random() * vocabPool.length)];
    let answered = false;

    function draw() {
      const others = shuffle(vocabPool.filter((v) => v.char !== target.char)).slice(0, 3);
      const opts = shuffle([target, ...others]);

      box.innerHTML = `
        <div class="card stack">
          <h2 class="card-title">Узнайте иероглиф</h2>
          <div class="word-focus-center">
            <div class="hanzi-hero" lang="zh-Hans">${escapeHtml(target.char)}</div>
            <button type="button" class="btn btn-outline btn-sm" id="hz-say">${icon('volume', 14)} Прослушать</button>
          </div>
          <div class="stack-sm">
            ${opts.map((o) => `
              <button type="button" class="quiz-option" data-hzc="${escapeHtml(o.char)}">
                <span><strong>${escapeHtml(o.ru)}</strong></span>
                <span class="caption">${escapeHtml(o.py)}</span>
              </button>
            `).join('')}
          </div>
          <div id="hz-fb" class="small"></div>
          <button type="button" class="btn btn-outline btn-block hidden" id="hz-next">Следующий знак ${icon('arrowRight', 15)}</button>
        </div>
      `;

      box.querySelector('#hz-say')?.addEventListener('click', (e) => triggerSpeakWithFeedback(e.currentTarget, target.char, { speed: state.speed, pinyinHint: target.py, showToast }));

      box.querySelectorAll('[data-hzc]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (answered) return;
          answered = true;
          const chosen = btn.dataset.hzc;
          const ok = chosen === target.char;
          recordActivity(state, { minutes: 0.5, exercises: 1, xp: ok ? 4 : 1 });
          box.querySelectorAll('[data-hzc]').forEach((b) => {
            b.disabled = true;
            if (b.dataset.hzc === target.char) b.classList.add('correct');
            else if (b.dataset.hzc === chosen && !ok) b.classList.add('wrong');
          });
          box.querySelector('#hz-fb').innerHTML = `<strong style="color:${ok ? 'var(--jade)' : 'var(--danger)'}">${ok ? '✓ Верно.' : '✕ Неверно.'}</strong> <span lang="zh-Hans">${escapeHtml(target.char)}</span> (${escapeHtml(target.py)}) — «${escapeHtml(target.ru)}».`;
          box.querySelector('#hz-next').classList.remove('hidden');
        });
      });

      box.querySelector('#hz-next')?.addEventListener('click', () => {
        target = vocabPool[Math.floor(Math.random() * vocabPool.length)];
        answered = false;
        draw();
      });
    }
    draw();
  }

  render();
}

// --- 4. ТРЕНАЖЁР СЛОВ (Перевод, Ввод пиньиня, Сопоставление 4×4) ---
function runWordsTrainer(stage, state, showToast, refreshChrome) {
  const pool = COURSE_DICTIONARY;
  let subMode = 'translate';

  function render() {
    stage.innerHTML = `
      <div class="segmented" id="wd-sub">
        <button type="button" class="${subMode === 'translate' ? 'active' : ''}" data-wm="translate">Перевод</button>
        <button type="button" class="${subMode === 'pinyin' ? 'active' : ''}" data-wm="pinyin">Ввод Pinyin</button>
        <button type="button" class="${subMode === 'match' ? 'active' : ''}" data-wm="match">Пары 4×4</button>
      </div>
      <div id="wd-inner" class="stack"></div>
    `;
    stage.querySelectorAll('#wd-sub button').forEach((b) => {
      b.addEventListener('click', () => {
        subMode = b.dataset.wm;
        render();
      });
    });
    const inner = stage.querySelector('#wd-inner');
    if (subMode === 'translate') drawTranslate(inner);
    else if (subMode === 'pinyin') drawPinyinInput(inner);
    else drawMatch(inner);
  }

  function drawTranslate(box) {
    let target = pool[Math.floor(Math.random() * pool.length)];
    let answered = false;
    function step() {
      const opts = shuffle([target, ...shuffle(pool.filter((v) => v.char !== target.char)).slice(0, 3)]);
      box.innerHTML = `
        <div class="card stack">
          <div class="row-between">
            <h2 class="card-title">Выберите перевод слова</h2>
            <button type="button" class="btn btn-outline btn-sm" id="wd-say">${icon('volume', 14)} Аудио</button>
          </div>
          <div class="word-focus-center">
            <div class="hanzi-hero" lang="zh-Hans">${escapeHtml(target.char)}</div>
            <div class="word-focus-py">${escapeHtml(target.py)}</div>
          </div>
          <div class="stack-sm">
            ${opts.map((o) => `<button type="button" class="quiz-option" data-wd="${escapeHtml(o.char)}"><span>${escapeHtml(o.ru)}</span></button>`).join('')}
          </div>
          <div id="wd-fb" class="small"></div>
          <button type="button" class="btn btn-outline btn-block hidden" id="wd-next">Следующее слово ${icon('arrowRight', 15)}</button>
        </div>
      `;
      box.querySelector('#wd-say')?.addEventListener('click', (e) => triggerSpeakWithFeedback(e.currentTarget, target.char, { speed: state.speed, pinyinHint: target.py, showToast }));
      box.querySelectorAll('[data-wd]').forEach((b) => {
        b.addEventListener('click', () => {
          if (answered) return;
          answered = true;
          const ok = b.dataset.wd === target.char;
          recordActivity(state, { minutes: 0.5, exercises: 1, xp: ok ? 4 : 1 });
          refreshChrome?.();
          box.querySelectorAll('[data-wd]').forEach((btn) => {
            btn.disabled = true;
            if (btn.dataset.wd === target.char) btn.classList.add('correct');
            else if (btn === b && !ok) btn.classList.add('wrong');
          });
          box.querySelector('#wd-fb').innerHTML = `<strong style="color:${ok ? 'var(--jade)' : 'var(--danger)'}">${ok ? '✓ Верно.' : '✕ Ошибка.'}</strong> <span lang="zh-Hans">${escapeHtml(target.char)}</span> — ${escapeHtml(target.ru)}.`;
          box.querySelector('#wd-next').classList.remove('hidden');
        });
      });
      box.querySelector('#wd-next')?.addEventListener('click', () => {
        target = pool[Math.floor(Math.random() * pool.length)];
        answered = false;
        step();
      });
    }
    step();
  }

  function drawPinyinInput(box) {
    let target = pool[Math.floor(Math.random() * pool.length)];
    let answered = false;
    function step() {
      box.innerHTML = `
        <div class="card stack">
          <div class="row-between">
            <h2 class="card-title">Напишите Pinyin</h2>
            <button type="button" class="btn btn-outline btn-sm" id="wpy-say">${icon('volume', 14)} Аудио</button>
          </div>
          <div class="word-focus-center">
            <div class="hanzi-hero" lang="zh-Hans">${escapeHtml(target.char)}</div>
            <div class="small secondary">${escapeHtml(target.ru)}</div>
          </div>
          <form id="wpy-form" class="stack-sm">
            <label for="wpy-inp" class="caption">Введите латиницей (знаки тонов не обязательны)</label>
            <input id="wpy-inp" class="input" type="text" placeholder="Например: ni hao" autocomplete="off" autocapitalize="none" spellcheck="false">
            <button type="submit" class="btn btn-primary btn-block" id="wpy-submit">Проверить</button>
          </form>
          <div id="wpy-fb" class="small"></div>
          <button type="button" class="btn btn-outline btn-block hidden" id="wpy-next">Следующее слово ${icon('arrowRight', 15)}</button>
        </div>
      `;
      box.querySelector('#wpy-say')?.addEventListener('click', (e) => triggerSpeakWithFeedback(e.currentTarget, target.char, { speed: state.speed, pinyinHint: target.py, showToast }));
      box.querySelector('#wpy-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        if (answered) return;
        const val = box.querySelector('#wpy-inp').value.trim();
        if (!val) { showToast('Введите пиньинь'); return; }
        answered = true;
        const ok = isPinyinAnswerMatch(val, target.py);
        recordActivity(state, { minutes: 0.5, exercises: 1, xp: ok ? 5 : 1 });
        refreshChrome?.();
        box.querySelector('#wpy-inp').disabled = true;
        box.querySelector('#wpy-submit').classList.add('hidden');
        box.querySelector('#wpy-fb').innerHTML = `<strong style="color:${ok ? 'var(--jade)' : 'var(--danger)'}">${ok ? '✓ Верно!' : '✕ Неточно.'}</strong> Чтение: <b>${escapeHtml(target.py)}</b>.`;
        box.querySelector('#wpy-next').classList.remove('hidden');
      });
      box.querySelector('#wpy-next')?.addEventListener('click', () => {
        target = pool[Math.floor(Math.random() * pool.length)];
        answered = false;
        step();
      });
    }
    step();
  }

  function drawMatch(box) {
    let chunk = shuffle(pool).slice(0, 4);
    let leftList = chunk.map((w, i) => ({ idx: i, text: `${w.char} (${w.py})`, char: w.char, py: w.py }));
    let rightList = shuffle(chunk.map((w, i) => ({ idx: i, text: w.ru })));
    let selLeft = null;
    const matched = new Set();

    function step() {
      box.innerHTML = `
        <div class="card stack">
          <h2 class="card-title">Соедините слова с переводом</h2>
          <div class="match-grid">
            <div class="stack-sm">
              ${leftList.map((l) => `<button type="button" class="match-btn ${matched.has(l.idx) ? 'matched' : selLeft === l.idx ? 'selected' : ''}" data-ml="${l.idx}" ${matched.has(l.idx) ? 'disabled' : ''}>${escapeHtml(l.text)}</button>`).join('')}
            </div>
            <div class="stack-sm">
              ${rightList.map((r) => `<button type="button" class="match-btn ${matched.has(r.idx) ? 'matched' : ''}" data-mr="${r.idx}" ${matched.has(r.idx) ? 'disabled' : ''}>${escapeHtml(r.text)}</button>`).join('')}
            </div>
          </div>
          ${matched.size === 4
            ? `<button type="button" class="btn btn-primary btn-block" id="wdm-next">Следующие 4 слова ${icon('arrowRight', 15)}</button>`
            : '<div class="caption">Нажмите слово слева (оно прозвучит), затем перевод справа.</div>'}
        </div>
      `;
      box.querySelectorAll('[data-ml]').forEach((b) => {
        b.addEventListener('click', () => {
          selLeft = Number(b.dataset.ml);
          const item = leftList.find((x) => x.idx === selLeft);
          if (item) triggerSpeakWithFeedback(b, item.char, { speed: state.speed, pinyinHint: item.py, showToast });
          step();
        });
      });
      box.querySelectorAll('[data-mr]').forEach((b) => {
        b.addEventListener('click', () => {
          if (selLeft === null) { showToast('Выберите сначала слово слева'); return; }
          const mrIdx = Number(b.dataset.mr);
          if (mrIdx === selLeft) {
            matched.add(mrIdx);
            selLeft = null;
            if (matched.size === 4) {
              recordActivity(state, { minutes: 1, exercises: 4, xp: 8 });
              refreshChrome?.();
            }
          } else {
            selLeft = null;
            showToast('Не совпадает — попробуйте ещё');
          }
          step();
        });
      });
      box.querySelector('#wdm-next')?.addEventListener('click', () => {
        chunk = shuffle(pool).slice(0, 4);
        leftList = chunk.map((w, i) => ({ idx: i, text: `${w.char} (${w.py})`, char: w.char, py: w.py }));
        rightList = shuffle(chunk.map((w, i) => ({ idx: i, text: w.ru })));
        selLeft = null;
        matched.clear();
        step();
      });
    }
    step();
  }

  render();
}

// --- 5. ТРЕНАЖЁР ГРАММАТИКИ ---
function runGrammarTrainer(stage, state, showToast, refreshChrome) {
  let subMode = 'construct';
  const grammarQuestions = buildTopicQuizPool((t) => t.blockId === 'block-3' || t.blockId === 'block-6' || t.blockId === 'block-2');

  function render() {
    stage.innerHTML = `
      <div class="segmented" id="gr-sub">
        <button type="button" class="${subMode === 'construct' ? 'active' : ''}" data-gr="construct">Собери фразу</button>
        <button type="button" class="${subMode === 'rules' ? 'active' : ''}" data-gr="rules">Выбор конструкции</button>
      </div>
      <div id="gr-inner" class="stack"></div>
    `;
    stage.querySelectorAll('#gr-sub button').forEach((b) => {
      b.addEventListener('click', () => {
        subMode = b.dataset.gr;
        render();
      });
    });
    const inner = stage.querySelector('#gr-inner');
    if (subMode === 'construct') runSentenceQuiz(inner, state, showToast, refreshChrome);
    else runGrammarChoice(inner);
  }

  function runGrammarChoice(box) {
    let q = grammarQuestions[Math.floor(Math.random() * grammarQuestions.length)];
    let answered = false;

    function step() {
      box.innerHTML = `
        <div class="card stack">
          <div class="row-between wrap">
            <h2 class="card-title">Грамматическая конструкция</h2>
            <span class="tag">${escapeHtml(q.topicTitle)}</span>
          </div>
          <strong>${escapeHtml(q.prompt)}</strong>
          <div class="stack-sm">
            ${q.options.map((o, oi) => `<button type="button" class="quiz-option" data-go="${oi}"><span>${escapeHtml(o)}</span></button>`).join('')}
          </div>
          <div id="go-fb" class="small"></div>
          <button type="button" class="btn btn-outline btn-block hidden" id="go-next">Следующий вопрос ${icon('arrowRight', 15)}</button>
        </div>
      `;
      box.querySelectorAll('[data-go]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (answered) return;
          answered = true;
          const chosen = Number(btn.dataset.go);
          const ok = chosen === q.correctIndex;
          recordActivity(state, { minutes: 0.5, exercises: 1, xp: ok ? 5 : 1 });
          refreshChrome?.();
          box.querySelectorAll('[data-go]').forEach((b) => {
            b.disabled = true;
            const oi = Number(b.dataset.go);
            if (oi === q.correctIndex) b.classList.add('correct');
            else if (oi === chosen && !ok) b.classList.add('wrong');
          });
          box.querySelector('#go-fb').innerHTML = `<strong style="color:${ok ? 'var(--jade)' : 'var(--danger)'}">${ok ? '✓ Верно.' : '✕ Ошибка.'}</strong> ${escapeHtml(q.explain || '')}`;
          box.querySelector('#go-next').classList.remove('hidden');
        });
      });
      box.querySelector('#go-next')?.addEventListener('click', () => {
        q = grammarQuestions[Math.floor(Math.random() * grammarQuestions.length)];
        answered = false;
        step();
      });
    }
    step();
  }

  render();
}

function runSentenceQuiz(stage, state, showToast, refreshChrome) {
  let idx = 0;
  let picked = [];
  let checked = false;

  function render() {
    const item = SENTENCE_BUILDERS[idx % SENTENCE_BUILDERS.length];
    const bank = shuffle(item.tiles).map((t, i) => ({ ...t, _uid: `${idx}-${i}-${t.char}` }));

    function drawStage(currentBank) {
      const pickedIds = new Set(picked.map((p) => p._uid));
      stage.innerHTML = `
        <div class="card stack">
          <h2 class="card-title">Соберите предложение по-китайски</h2>
          <div class="card-soft">
            <div class="caption">Переведите на китайский (порядок слов):</div>
            <div style="font-size:1.1rem; font-weight:700; margin-top:0.2rem">${escapeHtml(item.ru)}</div>
          </div>
          <div class="sentence-dropzone">
            ${picked.length === 0
              ? '<span class="small muted">Нажимайте на плитки ниже по порядку...</span>'
              : picked.map((t, pi) => `<button type="button" class="word-tile picked" data-remove-idx="${pi}"><span lang="zh-Hans">${t.char}</span> <span class="caption">${t.py}</span></button>`).join('')}
          </div>
          <div class="row wrap">
            ${currentBank.map((t, bi) => `<button type="button" class="word-tile" data-add-idx="${bi}" ${pickedIds.has(t._uid) || checked ? 'disabled' : ''}><span lang="zh-Hans">${t.char}</span> <span class="caption">${t.py}</span></button>`).join('')}
          </div>
          <div class="grid-2">
            <button type="button" class="btn btn-outline btn-sm" id="sb-clear">Очистить</button>
            <button type="button" class="btn btn-primary btn-sm" id="sb-check" ${picked.length === 0 || checked ? 'disabled' : ''}>Проверить</button>
          </div>
          <div id="sb-feedback" class="small"></div>
          <button type="button" class="btn btn-outline btn-block hidden" id="sb-next">Следующая фраза ${icon('arrowRight', 15)}</button>
        </div>
      `;

      stage.querySelectorAll('[data-add-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (checked) return;
          const tile = currentBank[Number(btn.dataset.addIdx)];
          picked.push(tile);
          triggerSpeakWithFeedback(btn, tile.char, { speed: state.speed, pinyinHint: tile.py, showToast });
          drawStage(currentBank);
        });
      });

      stage.querySelectorAll('[data-remove-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (checked) return;
          picked.splice(Number(btn.dataset.removeIdx), 1);
          drawStage(currentBank);
        });
      });

      stage.querySelector('#sb-clear')?.addEventListener('click', () => {
        picked = [];
        checked = false;
        drawStage(currentBank);
      });

      stage.querySelector('#sb-check')?.addEventListener('click', (e) => {
        if (checked) return;
        checked = true;
        const userStr = picked.map((p) => p.char).join('');
        const targetStr = item.answer.join('');
        const ok = userStr === targetStr;
        recordActivity(state, { minutes: 0.5, exercises: 1, xp: ok ? 6 : 2 });
        refreshChrome?.();
        triggerSpeakWithFeedback(e.currentTarget, targetStr, { speed: state.speed, pinyinHint: item.py, showToast });
        stage.querySelector('#sb-feedback').innerHTML = ok
          ? `<strong style="color:var(--jade)">✓ Верно.</strong> <span lang="zh-Hans">${targetStr}</span> (${item.py})`
          : `<strong style="color:var(--danger)">✕ Порядок другой.</strong> Правильно: <b lang="zh-Hans">${targetStr}</b> (${item.py})`;
        stage.querySelector('#sb-next').classList.remove('hidden');
      });

      stage.querySelector('#sb-next')?.addEventListener('click', () => {
        idx += 1;
        picked = [];
        checked = false;
        render();
      });
    }

    drawStage(bank);
  }

  render();
}

// --- 6. ТРЕНАЖЁР АУДИРОВАНИЯ ---
function runListeningTrainer(stage, state, showToast, refreshChrome) {
  const audioPool = buildTopicQuizPool((t, q) => Boolean(q.audio));
  let idx = 0;
  let answered = false;

  function render() {
    if (audioPool.length === 0) {
      stage.innerHTML = renderEmptyState({
        iconName: 'headphones',
        title: 'Аудиозадания не найдены',
        description: 'Попробуйте выбрать другой режим практики.'
      });
      return;
    }
    const q = audioPool[idx % audioPool.length];

    stage.innerHTML = `
      <div class="card stack">
        <div class="row-between wrap">
          <h2 class="card-title">Аудирование: определите на слух</h2>
          <span class="tag">${escapeHtml(q.topicTitle)}</span>
        </div>
        <div class="word-focus-center">
          <div class="row">
            <button type="button" class="btn btn-primary" id="ls-play">${icon('volume', 15)} Прослушать</button>
            <button type="button" class="btn btn-outline" id="ls-slow">${icon('slow', 15)} 0.7×</button>
          </div>
          <div class="small secondary" style="margin-top:0.35rem">${escapeHtml(q.prompt)}</div>
        </div>
        <div class="stack-sm">
          ${q.options.map((o, oi) => `<button type="button" class="quiz-option" data-ls-opt="${oi}"><span>${escapeHtml(o)}</span></button>`).join('')}
        </div>
        <div id="ls-fb" class="small"></div>
        <button type="button" class="btn btn-outline btn-block hidden" id="ls-next">Следующее задание ${icon('arrowRight', 15)}</button>
      </div>
    `;

    stage.querySelector('#ls-play')?.addEventListener('click', (e) => triggerSpeakWithFeedback(e.currentTarget, q.audio, { speed: state.speed, showToast }));
    stage.querySelector('#ls-slow')?.addEventListener('click', (e) => triggerSpeakWithFeedback(e.currentTarget, q.audio, { speed: 0.7, showToast }));

    stage.querySelectorAll('[data-ls-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (answered) return;
        answered = true;
        const chosen = Number(btn.dataset.lsOpt);
        const ok = chosen === q.correctIndex;
        recordActivity(state, { minutes: 0.5, exercises: 1, xp: ok ? 5 : 1 });
        refreshChrome?.();
        stage.querySelectorAll('[data-ls-opt]').forEach((b) => {
          b.disabled = true;
          const oi = Number(b.dataset.lsOpt);
          if (oi === q.correctIndex) b.classList.add('correct');
          else if (oi === chosen && !ok) b.classList.add('wrong');
        });
        stage.querySelector('#ls-fb').innerHTML = `<strong style="color:${ok ? 'var(--jade)' : 'var(--danger)'}">${ok ? '✓ Верно.' : '✕ Ошибка.'}</strong> ${escapeHtml(q.explain || '')}`;
        stage.querySelector('#ls-next').classList.remove('hidden');
      });
    });

    stage.querySelector('#ls-next')?.addEventListener('click', () => {
      idx += 1;
      answered = false;
      render();
    });
  }

  render();
}
