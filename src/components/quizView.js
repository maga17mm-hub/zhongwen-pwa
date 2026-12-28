import {
  TOPICS,
  PINYIN_INITIAL_GROUPS,
  TONE_QUARTETS,
  MINIMAL_PAIR_CHALLENGES,
  TONE_PAIRS_MATRIX,
  KEY_RADICALS,
  SENTENCE_BUILDERS
} from '../data/curriculum.js';
import { speakChinese } from '../audio.js';
import { icon } from '../icons.js';
import { createPitchLab } from './pitchLab.js';
import { createHanziPad } from './hanziPad.js';
import {
  addXp,
  saveState,
  addStudiedHanzi,
  addWrongAnswer,
  resolveWrongAnswer,
  getDueSrsWords,
  reviewSrsWord
} from '../storage.js';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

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

function buildVocabPool() {
  const seen = new Set();
  const list = [];
  TOPICS.forEach((t) => {
    (t.vocab || []).forEach((v) => {
      const k = `${v.char}|${v.py}`;
      if (!seen.has(k)) {
        seen.add(k);
        list.push({ ...v, topicId: t.id, blockId: t.blockId });
      }
    });
  });
  return list;
}

export function renderQuizView(root, ctx) {
  cleanupQuizStage(root);
  const { state, activeQuizMode, setActiveQuizMode, showToast, refreshChrome } = ctx;

  if (!activeQuizMode) {
    renderQuizHub(root, state, setActiveQuizMode);
    return;
  }

  const backHeader = `
    <div class="row-between">
      <button type="button" class="btn btn-outline btn-sm" id="btn-quiz-back">${icon('back', 14)} Все тренажёры</button>
      <span class="tag">Точность: ${state.quizStats.answered ? Math.round((state.quizStats.correct / state.quizStats.answered) * 100) : 100}%</span>
    </div>
  `;

  root.innerHTML = `${backHeader}<div id="quiz-stage" class="stack"></div>`;
  root.querySelector('#btn-quiz-back').addEventListener('click', () => {
    cleanupQuizStage(root);
    setActiveQuizMode(null);
  });

  const stage = root.querySelector('#quiz-stage');
  if (activeQuizMode === 'mistakes') runMistakeReview(stage, state, showToast, refreshChrome);
  else if (activeQuizMode === 'traps') runPinyinTrainer(stage, state, showToast, refreshChrome);
  else if (activeQuizMode === 'tones') runTonesTrainer(stage, state, showToast, refreshChrome, (fn) => { root._quizCleanup = fn; });
  else if (activeQuizMode === 'hanzi') runHanziTrainer(stage, state, showToast, refreshChrome, (fn) => { root._quizCleanup = fn; });
  else if (activeQuizMode === 'words') runWordsTrainer(stage, state, showToast, refreshChrome);
  else if (activeQuizMode === 'grammar') runGrammarTrainer(stage, state, showToast, refreshChrome);
  else if (activeQuizMode === 'listening') runListeningTrainer(stage, state, showToast, refreshChrome);
  else if (activeQuizMode === 'srs') runSrsSession(stage, state, showToast, refreshChrome);
}

function renderQuizHub(root, state, setActiveQuizMode) {
  const dueCount = getDueSrsWords(state).length;
  const wrongCount = (state.wrongAnswers || []).length;

  const modes = [
    {
      id: 'mistakes',
      badge: wrongCount > 0 ? `К разбору: ${wrongCount}` : '0 ошибок',
      title: 'Повторение ошибок',
      desc: 'Вопросы из тестов и тренажёров, в которых вы ошибались. При верном ответе ошибка снимается.',
      highlight: wrongCount > 0
    },
    {
      id: 'traps',
      badge: 'Блок 1 · Звуки',
      title: '1. Тренажёр Pinyin',
      desc: 'Чтение слогов, распознавание инициалий и финалий, различение пар b/p, zh/ch/sh, j/q/x, z/c/s.'
    },
    {
      id: 'tones',
      badge: 'Чжао + Голос',
      title: '2. Тренажёр тонов',
      desc: 'Слуховое определение 4 тонов, матрица 20 пар тонов и живая графика движения вашего голоса.'
    },
    {
      id: 'hanzi',
      badge: 'Блок 4 · Ключи',
      title: '3. Тренажёр иероглифов',
      desc: 'Распознавание знаков, 32 смысловых ключа (部首) и практика порядка написания на сетке 田字格.'
    },
    {
      id: 'words',
      badge: 'Лексика 1–8',
      title: '4. Тренажёр слов и пар',
      desc: 'Перевод, сопоставление китайских слов с русским значением и закрепление словаря.'
    },
    {
      id: 'grammar',
      badge: 'Блоки 3 и 6',
      title: '5. Тренажёр грамматики',
      desc: 'Сборка предложений по порядку слов и выбор грамматических конструкций (是, 有, 了, 把, 被).'
    },
    {
      id: 'listening',
      badge: 'Аудио · Речь',
      title: '6. Тренажёр аудирования',
      desc: 'Прослушивание живой китайской речи, вопросов и диалоговых реплик с выбором ответа.'
    },
    {
      id: 'srs',
      badge: dueCount > 0 ? `К повтору: ${dueCount}` : 'SM-2',
      title: '7. Интервальные карточки (SRS)',
      desc: '4 режима повторения личного словаря (по иероглифу, по переводу, на слух, по Pinyin).'
    }
  ];

  root.innerHTML = `
    <section class="card hero-card stack-sm">
      <div class="row-between">
        <h1 class="section-title">Интерактивные тренажёры</h1>
        <span class="tag tag-jade">${state.quizStats.correct}/${state.quizStats.answered} верно</span>
      </div>
      <p class="muted">Отдельные режимы практики для фонетики, тонов, иероглифов, грамматики, аудирования и разбора ошибок.</p>
    </section>

    <section class="stack">
      ${modes.map((m) => `
        <article class="card ${m.highlight ? 'hero-card' : ''} stack-sm">
          <div class="row-between">
            <strong>${escapeHtml(m.title)}</strong>
            <span class="tag ${m.highlight || (m.id === 'srs' && dueCount > 0) ? 'tag-primary' : ''}">${escapeHtml(m.badge)}</span>
          </div>
          <p class="small muted">${escapeHtml(m.desc)}</p>
          <button type="button" class="btn btn-primary btn-sm" data-start-quiz="${m.id}">Запустить</button>
        </article>
      `).join('')}
    </section>
  `;

  root.querySelectorAll('[data-start-quiz]').forEach((btn) => {
    btn.addEventListener('click', () => setActiveQuizMode(btn.dataset.startQuiz));
  });
}

function recordAnswer(state, isCorrect, skill, refreshChrome, wrongPayload = null) {
  state.quizStats.answered += 1;
  if (isCorrect) {
    state.quizStats.correct += 1;
    addXp(state, 10, skill, 6);
  } else {
    addXp(state, 2, skill, 1);
    if (wrongPayload) addWrongAnswer(state, wrongPayload);
  }
  saveState(state);
  refreshChrome();
}

// 0. ПОВТОРЕНИЕ ОШИБОК
function runMistakeReview(stage, state, showToast, refreshChrome) {
  let idx = 0;
  let answered = false;

  function render() {
    const list = state.wrongAnswers || [];
    if (list.length === 0) {
      stage.innerHTML = `
        <div class="card hero-card stack" style="text-align:center">
          <div style="color:var(--jade)">${icon('check', 28)}</div>
          <strong>Список ошибок пуст!</strong>
          <p class="muted">Все допущенные ошибки успешно исправлены, либо их ещё не было в контрольных тестах и тренажёрах.</p>
        </div>
      `;
      return;
    }

    if (idx >= list.length) idx = 0;
    const item = list[idx];

    stage.innerHTML = `
      <div class="card stack">
        <div class="row-between">
          <strong>Повторение ошибок</strong>
          <span class="tag tag-primary">Осталось: ${list.length}</span>
        </div>
        ${item.topicTitle ? `<div class="small muted">Источник: ${escapeHtml(item.topicTitle)}</div>` : ''}
        <div class="row-between" style="align-items:flex-start">
          <strong>${escapeHtml(item.prompt)}</strong>
          ${item.audio ? `<button type="button" class="btn btn-outline btn-sm" id="err-play">${icon('volume', 14)}</button>` : ''}
        </div>
        <div class="stack-sm">
          ${item.options.map((opt, oi) => `
            <button type="button" class="quiz-option" data-err-opt="${oi}">
              <span>${escapeHtml(opt)}</span>
            </button>
          `).join('')}
        </div>
        <div id="err-feedback" class="small"></div>
        <button type="button" class="btn btn-outline btn-block hidden" id="err-next">Дальше →</button>
      </div>
    `;

    const playBtn = stage.querySelector('#err-play');
    if (playBtn) playBtn.addEventListener('click', () => speakChinese(item.audio, { speed: state.speed }));

    stage.querySelectorAll('[data-err-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (answered) return;
        answered = true;
        const chosen = Number(btn.dataset.errOpt);
        const ok = chosen === item.correctIndex;
        stage.querySelectorAll('[data-err-opt]').forEach((b) => {
          b.disabled = true;
          const oi = Number(b.dataset.errOpt);
          if (oi === item.correctIndex) b.classList.add('correct');
          else if (oi === chosen && !ok) b.classList.add('wrong');
        });
        if (ok) {
          resolveWrongAnswer(state, item.id);
          refreshChrome();
          stage.querySelector('#err-feedback').innerHTML = `<strong style="color:var(--jade)">Исправлено! +5 XP.</strong> Вопрос удалён из списка ошибок. ${escapeHtml(item.explain || '')}`;
        } else {
          idx += 1;
          stage.querySelector('#err-feedback').innerHTML = `<strong style="color:var(--danger)">Пока неверно.</strong> ${escapeHtml(item.explain || '')}`;
        }
        stage.querySelector('#err-next').classList.remove('hidden');
      });
    });

    stage.querySelector('#err-next').addEventListener('click', () => {
      answered = false;
      render();
    });
  }

  render();
}

// 1. ТРЕНАЖЁР PINYIN (различение похожих согласных и чтение слогов)
function runPinyinTrainer(stage, state, showToast, refreshChrome) {
  let subMode = 'pairs'; // 'pairs' | 'syllables'
  const flatInitials = PINYIN_INITIAL_GROUPS.flatMap((g) => g.items);

  function renderMode() {
    stage.innerHTML = `
      <div class="segmented" id="py-sub">
        <button type="button" class="${subMode === 'pairs' ? 'active' : ''}" data-pm="pairs">Ловушки и пары</button>
        <button type="button" class="${subMode === 'syllables' ? 'active' : ''}" data-pm="syllables">Чтение слогов</button>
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
    else runSyllableSub(inner);
  }

  function runPairsSub(targetBox) {
    let idx = 0;
    let answered = false;
    function draw() {
      const q = MINIMAL_PAIR_CHALLENGES[idx % MINIMAL_PAIR_CHALLENGES.length];
      targetBox.innerHTML = `
        <div class="card stack">
          <div class="row-between">
            <strong>Различение похожих звуков</strong>
            <span class="tag">${idx % MINIMAL_PAIR_CHALLENGES.length + 1} / ${MINIMAL_PAIR_CHALLENGES.length}</span>
          </div>
          <p class="small">${escapeHtml(q.prompt)}</p>
          <div class="row">
            <button type="button" class="btn btn-primary btn-sm" id="mp-say">${icon('volume', 14)} Прослушать</button>
            <button type="button" class="btn btn-outline btn-sm" id="mp-slow">${icon('slow', 14)} 0.7×</button>
          </div>
          <div class="stack-sm">
            ${q.options.map((o, oi) => `
              <button type="button" class="quiz-option" data-mp-py="${escapeHtml(o.py)}" data-mp-oi="${oi}">
                <span><strong>${escapeHtml(o.py)}</strong> (${escapeHtml(o.hanzi)})</span>
                <span class="small muted">${escapeHtml(o.label)}</span>
              </button>
            `).join('')}
          </div>
          <div id="mp-fb" class="small"></div>
          <button type="button" class="btn btn-outline btn-block hidden" id="mp-next">Следующая пара →</button>
        </div>
      `;
      targetBox.querySelector('#mp-say').addEventListener('click', () => speakChinese(q.target.py, { speed: state.speed }));
      targetBox.querySelector('#mp-slow').addEventListener('click', () => speakChinese(q.target.py, { speed: 0.7 }));

      targetBox.querySelectorAll('[data-mp-py]').forEach((b) => {
        b.addEventListener('click', () => {
          if (answered) return;
          answered = true;
          const ok = b.dataset.mpPy === q.target.py;
          const correctIndex = q.options.findIndex((o) => o.py === q.target.py);
          targetBox.querySelectorAll('[data-mp-py]').forEach((btn) => {
            btn.disabled = true;
            if (btn.dataset.mpPy === q.target.py) btn.classList.add('correct');
            else if (btn === b && !ok) btn.classList.add('wrong');
          });
          recordAnswer(state, ok, 'phonetics', refreshChrome, ok ? null : {
            prompt: q.prompt,
            options: q.options.map((o) => `${o.py} (${o.label})`),
            correctIndex,
            explain: q.explanation,
            audio: q.target.py,
            topicTitle: 'Тренажёр Pinyin'
          });
          targetBox.querySelector('#mp-fb').innerHTML = `<strong style="color:${ok ? 'var(--jade)' : 'var(--danger)'}">${ok ? 'Точно в цель! +10 XP.' : 'Ошибка.'}</strong> ${escapeHtml(q.explanation)}`;
          targetBox.querySelector('#mp-next').classList.remove('hidden');
        });
      });

      targetBox.querySelector('#mp-next').addEventListener('click', () => {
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
          <div class="row-between">
            <strong>Какой слог вы услышали?</strong>
            <span class="tag">21 инициаль</span>
          </div>
          <div class="card-soft" style="text-align:center">
            <button type="button" class="btn btn-primary" id="sy-play">${icon('volume', 15)} Проиграть слог</button>
          </div>
          <div class="grid-2">
            ${opts.map((o) => `
              <button type="button" class="quiz-option" style="justify-content:center" data-sy="${escapeHtml(o.py)}">
                <strong>${escapeHtml(o.sample)} (${escapeHtml(o.hanzi)})</strong>
              </button>
            `).join('')}
          </div>
          <div id="sy-fb" class="small"></div>
          <button type="button" class="btn btn-outline btn-block hidden" id="sy-next">Следующий слог →</button>
        </div>
      `;
      targetBox.querySelector('#sy-play').addEventListener('click', () => speakChinese(target.sample, { speed: state.speed }));
      targetBox.querySelectorAll('[data-sy]').forEach((b) => {
        b.addEventListener('click', () => {
          if (answered) return;
          answered = true;
          const ok = b.dataset.sy === target.py;
          const correctIndex = opts.findIndex((o) => o.py === target.py);
          targetBox.querySelectorAll('[data-sy]').forEach((btn) => {
            btn.disabled = true;
            if (btn.dataset.sy === target.py) btn.classList.add('correct');
            else if (btn === b && !ok) btn.classList.add('wrong');
          });
          recordAnswer(state, ok, 'phonetics', refreshChrome, ok ? null : {
            prompt: `Определите услышанный слог Pinyin (${target.sample}):`,
            options: opts.map((o) => `${o.sample} (${o.hanzi} — ${o.meaning})`),
            correctIndex,
            explain: `${target.sample} — инициаль ${target.py}: ${target.guide}`,
            audio: target.sample,
            topicTitle: 'Тренажёр Pinyin (слоги)'
          });
          targetBox.querySelector('#sy-fb').innerHTML = `<strong style="color:${ok ? 'var(--jade)' : 'var(--danger)'}">${ok ? 'Верно! +10 XP.' : 'Неверно.'}</strong> ${escapeHtml(target.sample)} — ${escapeHtml(target.guide)}`;
          targetBox.querySelector('#sy-next').classList.remove('hidden');
        });
      });
      targetBox.querySelector('#sy-next').addEventListener('click', () => {
        target = flatInitials[Math.floor(Math.random() * flatInitials.length)];
        answered = false;
        draw();
      });
    }
    draw();
  }

  renderMode();
}

// 2. ТРЕНАЖЁР ТОНОВ (4 тона + 20 пар + график голоса)
function runTonesTrainer(stage, state, showToast, refreshChrome, setCleanup) {
  let subMode = 'single'; // 'single' | 'pairs' | 'voice'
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
      inner.innerHTML = '<div class="card stack"><strong>Визуальное движение голоса (шкала Чжао и микрофон)</strong><div id="tn-lab"></div></div>';
      localStop = createPitchLab(inner.querySelector('#tn-lab'), {
        onTonePracticed: () => {
          addXp(state, 3, 'phonetics', 4);
          refreshChrome();
        }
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
          <div class="row-between">
            <strong>Какой это тон?</strong>
            <span class="tag">Шкала Чжао</span>
          </div>
          <div class="card-soft stack-sm" style="text-align:center">
            <div class="row" style="justify-content:center">
              <button type="button" class="btn btn-primary" id="qt-play">${icon('volume', 15)} Слушать (${current.hanzi})</button>
              <button type="button" class="btn btn-outline" id="qt-slow">${icon('slow', 15)} 0.7×</button>
            </div>
          </div>
          <div class="stack-sm">
            ${options.map((opt) => `
              <button type="button" class="quiz-option" data-opt-tone="${opt.tone}">
                <span><strong>${opt.tone}-й тон</strong> · ${opt.py} (${opt.hanzi})</span>
                <span class="small muted">${opt.meaning}</span>
              </button>
            `).join('')}
          </div>
          <div id="qt-fb" class="small"></div>
          <button type="button" class="btn btn-outline btn-block hidden" id="qt-next">Следующий вопрос →</button>
        </div>
      `;
      box.querySelector('#qt-play').addEventListener('click', () => speakChinese(current.py, { speed: state.speed }));
      box.querySelector('#qt-slow').addEventListener('click', () => speakChinese(current.py, { speed: 0.7 }));
      box.querySelectorAll('[data-opt-tone]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (answered) return;
          answered = true;
          const chosen = Number(btn.dataset.optTone);
          const ok = chosen === current.tone;
          const correctIndex = options.findIndex((o) => o.tone === current.tone);
          box.querySelectorAll('[data-opt-tone]').forEach((b) => {
            b.disabled = true;
            const t = Number(b.dataset.optTone);
            if (t === current.tone) b.classList.add('correct');
            else if (t === chosen && !ok) b.classList.add('wrong');
          });
          recordAnswer(state, ok, 'phonetics', refreshChrome, ok ? null : {
            prompt: `Определите тон слога «${current.hanzi}» (${current.py})`,
            options: options.map((o) => `${o.tone}-й тон · ${o.py} (${o.meaning})`),
            correctIndex,
            explain: `Слог ${current.py} (${current.hanzi}) произносится ${current.tone}-м тоном.`,
            audio: current.py,
            topicTitle: 'Тренажёр тонов'
          });
          box.querySelector('#qt-fb').innerHTML = ok
            ? `<strong style="color:var(--jade)">Верно! +10 XP.</strong> ${current.tone}-й тон: ${current.py} (${current.meaning}).`
            : `<strong style="color:var(--danger)">Мимо.</strong> Это ${current.tone}-й тон: ${current.py} (${current.meaning}).`;
          box.querySelector('#qt-next').classList.remove('hidden');
        });
      });
      box.querySelector('#qt-next').addEventListener('click', () => {
        current = pool[Math.floor(Math.random() * pool.length)];
        answered = false;
        draw();
        speakChinese(current.py, { speed: state.speed });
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
          <div class="row-between">
            <strong>Какая комбинация тонов звучит?</strong>
            <span class="tag">Hacking Chinese</span>
          </div>
          <div class="card-soft stack-sm" style="text-align:center">
            <div class="hanzi-md">${target.hanzi} <span class="small muted">— ${target.meaning}</span></div>
            <div class="row" style="justify-content:center">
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
                  <span class="small muted">${o.t2 === 0 ? 'нейтральный хвост' : ''}</span>
                </button>
              `;
            }).join('')}
          </div>
          <div id="tp-fb" class="small"></div>
          <button type="button" class="btn btn-outline btn-block hidden" id="tp-next">Следующая пара →</button>
        </div>
      `;
      box.querySelector('#tp-play').addEventListener('click', () => speakChinese(target.hanzi, { speed: state.speed }));
      box.querySelector('#tp-slow').addEventListener('click', () => speakChinese(target.hanzi, { speed: 0.7 }));
      box.querySelectorAll('[data-tp]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (answered) return;
          answered = true;
          const chosen = btn.dataset.tp;
          const ok = chosen === targetCode;
          const correctIndex = opts.findIndex((o) => `${o.t1}+${o.t2}` === targetCode);
          box.querySelectorAll('[data-tp]').forEach((b) => {
            b.disabled = true;
            if (b.dataset.tp === targetCode) b.classList.add('correct');
            else if (b.dataset.tp === chosen && !ok) b.classList.add('wrong');
          });
          recordAnswer(state, ok, 'phonetics', refreshChrome, ok ? null : {
            prompt: `Определите пару тонов в слове «${target.hanzi}» (${target.meaning}):`,
            options: opts.map((o) => `Пара ${o.t1}+${o.t2}`),
            correctIndex,
            explain: `${target.hanzi} (${target.py}) — пара ${targetCode}. ${target.note}`,
            audio: target.hanzi,
            topicTitle: 'Тренажёр пар тонов'
          });
          box.querySelector('#tp-fb').innerHTML = `<strong style="color:${ok ? 'var(--jade)' : 'var(--danger)'}">${ok ? 'Верно! +10 XP.' : 'Ошибка.'}</strong> ${target.hanzi} (${target.py}) — <b>${targetCode}</b>. ${target.note}.`;
          box.querySelector('#tp-next').classList.remove('hidden');
        });
      });
      box.querySelector('#tp-next').addEventListener('click', () => {
        target = TONE_PAIRS_MATRIX[Math.floor(Math.random() * TONE_PAIRS_MATRIX.length)];
        answered = false;
        draw();
      });
    }
    draw();
  }

  render();
}

// 3. ТРЕНАЖЁР ИЕРОГЛИФОВ (ключи + знаки + пропись)
function runHanziTrainer(stage, state, showToast, refreshChrome, setCleanup) {
  let subMode = 'radicals'; // 'radicals' | 'recognize' | 'write'
  let localStop = null;
  const vocabPool = buildVocabPool();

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
      inner.innerHTML = '<div class="card stack"><strong>Практика порядка черт (田字格)</strong><div id="hz-pad"></div></div>';
      localStop = createHanziPad(inner.querySelector('#hz-pad'), {
        speed: state.speed,
        onCharacterPracticed: (char) => {
          addStudiedHanzi(state, char);
          addXp(state, 4, 'hanzi', 6);
          refreshChrome();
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
          <div class="row-between">
            <strong>Что означает этот радикал (部首)?</strong>
            <span class="tag">${KEY_RADICALS.length} ключей</span>
          </div>
          <div class="card-soft" style="text-align:center">
            <div class="hanzi-lg">${escapeHtml(target.rad)}</div>
            <div class="small muted">Встречается в: ${escapeHtml(target.examples)}</div>
          </div>
          <div class="stack-sm">
            ${opts.map((o) => `
              <button type="button" class="quiz-option" data-rad="${escapeHtml(o.rad)}">
                <span><strong>${escapeHtml(o.name)}</strong></span>
                <span class="small muted">${escapeHtml(o.meaning)}</span>
              </button>
            `).join('')}
          </div>
          <div id="rad-fb" class="small"></div>
          <button type="button" class="btn btn-outline btn-block hidden" id="rad-next">Следующий ключ →</button>
        </div>
      `;

      box.querySelectorAll('[data-rad]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (answered) return;
          answered = true;
          const chosen = btn.dataset.rad;
          const ok = chosen === target.rad;
          const correctIndex = opts.findIndex((o) => o.rad === target.rad);
          box.querySelectorAll('[data-rad]').forEach((b) => {
            b.disabled = true;
            if (b.dataset.rad === target.rad) b.classList.add('correct');
            else if (b.dataset.rad === chosen && !ok) b.classList.add('wrong');
          });
          recordAnswer(state, ok, 'hanzi', refreshChrome, ok ? null : {
            prompt: `Значение ключевого радикала «${target.rad}» (${target.examples}):`,
            options: opts.map((o) => `${o.name} — ${o.meaning}`),
            correctIndex,
            explain: `Ключ ${target.rad} (${target.py}) означает «${target.meaning}».`,
            topicTitle: 'Тренажёр иероглифов (ключи)'
          });
          box.querySelector('#rad-fb').innerHTML = `<strong style="color:${ok ? 'var(--jade)' : 'var(--danger)'}">${ok ? 'Верно! +10 XP.' : 'Неверно.'}</strong> Ключ <b>${escapeHtml(target.rad)}</b> (${escapeHtml(target.py)}) — «${escapeHtml(target.meaning)}».`;
          box.querySelector('#rad-next').classList.remove('hidden');
        });
      });

      box.querySelector('#rad-next').addEventListener('click', () => {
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
          <div class="row-between">
            <strong>Узнайте иероглиф без подсказок Pinyin</strong>
            <span class="tag">Чтение знаков</span>
          </div>
          <div class="card-soft stack-sm" style="text-align:center">
            <div class="hanzi-lg">${escapeHtml(target.char)}</div>
            <button type="button" class="btn btn-outline btn-sm" id="hz-say" style="align-self:center">${icon('volume', 14)} Подсказка аудио</button>
          </div>
          <div class="stack-sm">
            ${opts.map((o) => `
              <button type="button" class="quiz-option" data-hzc="${escapeHtml(o.char)}">
                <span><strong>${escapeHtml(o.ru)}</strong></span>
                <span class="small muted">${escapeHtml(o.py)}</span>
              </button>
            `).join('')}
          </div>
          <div id="hz-fb" class="small"></div>
          <button type="button" class="btn btn-outline btn-block hidden" id="hz-next">Следующий знак →</button>
        </div>
      `;

      box.querySelector('#hz-say').addEventListener('click', () => speakChinese(target.char, { speed: state.speed, pinyinHint: target.py }));

      box.querySelectorAll('[data-hzc]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (answered) return;
          answered = true;
          const chosen = btn.dataset.hzc;
          const ok = chosen === target.char;
          const correctIndex = opts.findIndex((o) => o.char === target.char);
          addStudiedHanzi(state, target.char);
          box.querySelectorAll('[data-hzc]').forEach((b) => {
            b.disabled = true;
            if (b.dataset.hzc === target.char) b.classList.add('correct');
            else if (b.dataset.hzc === chosen && !ok) b.classList.add('wrong');
          });
          recordAnswer(state, ok, 'hanzi', refreshChrome, ok ? null : {
            prompt: `Что означает иероглиф «${target.char}»?`,
            options: opts.map((o) => `${o.ru} (${o.py})`),
            correctIndex,
            explain: `${target.char} (${target.py}) — «${target.ru}».`,
            audio: target.char,
            topicTitle: 'Тренажёр иероглифов'
          });
          box.querySelector('#hz-fb').innerHTML = `<strong style="color:${ok ? 'var(--jade)' : 'var(--danger)'}">${ok ? 'Верно! +10 XP.' : 'Неверно.'}</strong> ${escapeHtml(target.char)} (${escapeHtml(target.py)}) — «${escapeHtml(target.ru)}».`;
          box.querySelector('#hz-next').classList.remove('hidden');
        });
      });

      box.querySelector('#hz-next').addEventListener('click', () => {
        target = vocabPool[Math.floor(Math.random() * vocabPool.length)];
        answered = false;
        draw();
      });
    }
    draw();
  }

  render();
}

// 4. ТРЕНАЖЁР СЛОВ (перевод и сопоставление пар)
function runWordsTrainer(stage, state, showToast, refreshChrome) {
  const pool = buildVocabPool();
  let subMode = 'translate'; // 'translate' | 'match'

  function render() {
    stage.innerHTML = `
      <div class="segmented" id="wd-sub">
        <button type="button" class="${subMode === 'translate' ? 'active' : ''}" data-wm="translate">Перевод слов</button>
        <button type="button" class="${subMode === 'match' ? 'active' : ''}" data-wm="match">Сопоставление 4×4</button>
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
            <strong>Выберите перевод слова</strong>
            <button type="button" class="btn btn-outline btn-sm" id="wd-say">${icon('volume', 14)} Аудио</button>
          </div>
          <div class="card-soft" style="text-align:center">
            <div class="hanzi-lg">${escapeHtml(target.char)}</div>
            <div class="small muted"><strong>${escapeHtml(target.py)}</strong></div>
          </div>
          <div class="stack-sm">
            ${opts.map((o) => `<button type="button" class="quiz-option" data-wd="${escapeHtml(o.char)}"><span>${escapeHtml(o.ru)}</span></button>`).join('')}
          </div>
          <div id="wd-fb" class="small"></div>
          <button type="button" class="btn btn-outline btn-block hidden" id="wd-next">Следующее слово →</button>
        </div>
      `;
      box.querySelector('#wd-say').addEventListener('click', () => speakChinese(target.char, { speed: state.speed, pinyinHint: target.py }));
      box.querySelectorAll('[data-wd]').forEach((b) => {
        b.addEventListener('click', () => {
          if (answered) return;
          answered = true;
          const ok = b.dataset.wd === target.char;
          const correctIndex = opts.findIndex((o) => o.char === target.char);
          box.querySelectorAll('[data-wd]').forEach((btn) => {
            btn.disabled = true;
            if (btn.dataset.wd === target.char) btn.classList.add('correct');
            else if (btn === b && !ok) btn.classList.add('wrong');
          });
          recordAnswer(state, ok, 'context', refreshChrome, ok ? null : {
            prompt: `Перевод слова «${target.char}» (${target.py}):`,
            options: opts.map((o) => o.ru),
            correctIndex,
            explain: `${target.char} (${target.py}) = ${target.ru}.`,
            audio: target.char,
            topicTitle: 'Тренажёр слов'
          });
          box.querySelector('#wd-fb').innerHTML = `<strong style="color:${ok ? 'var(--jade)' : 'var(--danger)'}">${ok ? 'Верно! +10 XP.' : 'Ошибка.'}</strong> ${escapeHtml(target.char)} — ${escapeHtml(target.ru)}.`;
          box.querySelector('#wd-next').classList.remove('hidden');
        });
      });
      box.querySelector('#wd-next').addEventListener('click', () => {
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
          <div class="row-between">
            <strong>Соедините слова с переводом</strong>
            <span class="tag">${matched.size}/4</span>
          </div>
          <div class="match-grid">
            <div class="stack-sm">
              ${leftList.map((l) => `<button type="button" class="match-btn ${matched.has(l.idx) ? 'matched' : selLeft === l.idx ? 'selected' : ''}" data-ml="${l.idx}" ${matched.has(l.idx) ? 'disabled' : ''}>${escapeHtml(l.text)}</button>`).join('')}
            </div>
            <div class="stack-sm">
              ${rightList.map((r) => `<button type="button" class="match-btn ${matched.has(r.idx) ? 'matched' : ''}" data-mr="${r.idx}" ${matched.has(r.idx) ? 'disabled' : ''}>${escapeHtml(r.text)}</button>`).join('')}
            </div>
          </div>
          ${matched.size === 4 ? '<button type="button" class="btn btn-primary btn-sm" id="wdm-next">Следующие 4 слова →</button>' : '<div class="small muted">Нажмите слева на слово, затем справа на перевод.</div>'}
        </div>
      `;
      box.querySelectorAll('[data-ml]').forEach((b) => {
        b.addEventListener('click', () => {
          selLeft = Number(b.dataset.ml);
          const item = leftList.find((x) => x.idx === selLeft);
          if (item) speakChinese(item.char, { speed: state.speed, pinyinHint: item.py });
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
            if (matched.size === 4) addXp(state, 10, 'context', 6);
            refreshChrome();
          } else {
            selLeft = null;
            showToast('Не совпадает — попробуйте ещё');
          }
          step();
        });
      });
      const nxt = box.querySelector('#wdm-next');
      if (nxt) {
        nxt.addEventListener('click', () => {
          chunk = shuffle(pool).slice(0, 4);
          leftList = chunk.map((w, i) => ({ idx: i, text: `${w.char} (${w.py})`, char: w.char, py: w.py }));
          rightList = shuffle(chunk.map((w, i) => ({ idx: i, text: w.ru })));
          selLeft = null;
          matched.clear();
          step();
        });
      }
    }
    step();
  }

  render();
}

// 5. ТРЕНАЖЁР ГРАММАТИКИ (конструктор предложений + конструкции Блоков 3 и 6)
function runGrammarTrainer(stage, state, showToast, refreshChrome) {
  let subMode = 'construct'; // 'construct' | 'rules'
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
          <div class="row-between">
            <strong>Грамматическая конструкция</strong>
            <span class="tag">${escapeHtml(q.topicTitle)}</span>
          </div>
          <strong>${escapeHtml(q.prompt)}</strong>
          <div class="stack-sm">
            ${q.options.map((o, oi) => `<button type="button" class="quiz-option" data-go="${oi}"><span>${escapeHtml(o)}</span></button>`).join('')}
          </div>
          <div id="go-fb" class="small"></div>
          <button type="button" class="btn btn-outline btn-block hidden" id="go-next">Следующий вопрос →</button>
        </div>
      `;
      box.querySelectorAll('[data-go]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (answered) return;
          answered = true;
          const chosen = Number(btn.dataset.go);
          const ok = chosen === q.correctIndex;
          box.querySelectorAll('[data-go]').forEach((b) => {
            b.disabled = true;
            const oi = Number(b.dataset.go);
            if (oi === q.correctIndex) b.classList.add('correct');
            else if (oi === chosen && !ok) b.classList.add('wrong');
          });
          recordAnswer(state, ok, 'context', refreshChrome, ok ? null : q);
          box.querySelector('#go-fb').innerHTML = `<strong style="color:${ok ? 'var(--jade)' : 'var(--danger)'}">${ok ? 'Верно! +10 XP.' : 'Ошибка.'}</strong> ${escapeHtml(q.explain || '')}`;
          box.querySelector('#go-next').classList.remove('hidden');
        });
      });
      box.querySelector('#go-next').addEventListener('click', () => {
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
    const bank = shuffle(item.tiles);

    function drawStage(currentBank) {
      const pickedIds = new Set(picked.map((p) => p._uid));
      stage.innerHTML = `
        <div class="card stack">
          <div class="row-between">
            <strong>Соберите предложение по-китайски</strong>
            <span class="tag">${idx % SENTENCE_BUILDERS.length + 1} / ${SENTENCE_BUILDERS.length}</span>
          </div>
          <div class="card-soft">
            <div class="small muted">Переведите на китайский (порядок слов):</div>
            <div style="font-size:17px; font-weight:700; margin-top:4px">${escapeHtml(item.ru)}</div>
          </div>
          <div class="sentence-dropzone" id="sb-dropzone">
            ${picked.length === 0
              ? '<span class="small muted">Нажимайте на плитки ниже по порядку...</span>'
              : picked.map((t, pi) => `<button type="button" class="word-tile picked" data-remove-idx="${pi}">${t.char} <span class="small">${t.py}</span></button>`).join('')}
          </div>
          <div class="row wrap" id="sb-bank">
            ${currentBank.map((t, bi) => `<button type="button" class="word-tile" data-add-idx="${bi}" ${pickedIds.has(t._uid) || checked ? 'disabled' : ''}>${t.char} <span class="small muted">${t.py}</span></button>`).join('')}
          </div>
          <div class="grid-2">
            <button type="button" class="btn btn-outline btn-sm" id="sb-clear">Очистить</button>
            <button type="button" class="btn btn-primary btn-sm" id="sb-check" ${picked.length === 0 || checked ? 'disabled' : ''}>Проверить</button>
          </div>
          <div id="sb-feedback" class="small"></div>
          <button type="button" class="btn btn-outline btn-block hidden" id="sb-next">Следующая фраза →</button>
        </div>
      `;

      stage.querySelectorAll('[data-add-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (checked) return;
          const tile = currentBank[Number(btn.dataset.addIdx)];
          picked.push(tile);
          speakChinese(tile.char, { speed: state.speed, pinyinHint: tile.py });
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

      stage.querySelector('#sb-clear').addEventListener('click', () => {
        picked = [];
        checked = false;
        drawStage(currentBank);
      });

      stage.querySelector('#sb-check').addEventListener('click', () => {
        if (checked) return;
        checked = true;
        const userStr = picked.map((p) => p.char).join('');
        const targetStr = item.answer.join('');
        const ok = userStr === targetStr;
        recordAnswer(state, ok, 'context', refreshChrome);
        speakChinese(targetStr, { speed: state.speed, pinyinHint: item.py });
        stage.querySelector('#sb-feedback').innerHTML = ok
          ? `<strong style="color:var(--jade)">Отлично! +10 XP.</strong> ${targetStr} (${item.py})`
          : `<strong style="color:var(--danger)">Порядок другой.</strong> Правильно: <b>${targetStr}</b> (${item.py})`;
        stage.querySelector('#sb-next').classList.remove('hidden');
      });

      stage.querySelector('#sb-next').addEventListener('click', () => {
        idx += 1;
        picked = [];
        checked = false;
        render();
      });
    }

    const taggedBank = bank.map((t, i) => ({ ...t, _uid: `${idx}-${i}-${t.char}` }));
    drawStage(taggedBank);
  }

  render();
}

// 6. ТРЕНАЖЁР АУДИРОВАНИЯ
function runListeningTrainer(stage, state, showToast, refreshChrome) {
  const audioPool = buildTopicQuizPool((t, q) => Boolean(q.audio));
  let idx = 0;
  let answered = false;

  function render() {
    if (audioPool.length === 0) {
      stage.innerHTML = '<div class="card">Аудиозадания не найдены.</div>';
      return;
    }
    const q = audioPool[idx % audioPool.length];

    stage.innerHTML = `
      <div class="card stack">
        <div class="row-between">
          <strong>Аудирование: определите на слух</strong>
          <span class="tag">${idx % audioPool.length + 1} / ${audioPool.length}</span>
        </div>
        <div class="small muted">Источник: ${escapeHtml(q.topicTitle)}</div>
        <div class="card-soft stack-sm" style="text-align:center">
          <div class="row" style="justify-content:center">
            <button type="button" class="btn btn-primary" id="ls-play">${icon('volume', 15)} Прослушать (1.0×)</button>
            <button type="button" class="btn btn-outline" id="ls-slow">${icon('slow', 15)} 0.7×</button>
          </div>
          <div class="small muted">${escapeHtml(q.prompt)}</div>
        </div>
        <div class="stack-sm">
          ${q.options.map((o, oi) => `<button type="button" class="quiz-option" data-ls-opt="${oi}"><span>${escapeHtml(o)}</span></button>`).join('')}
        </div>
        <div id="ls-fb" class="small"></div>
        <button type="button" class="btn btn-outline btn-block hidden" id="ls-next">Следующее задание →</button>
      </div>
    `;

    stage.querySelector('#ls-play').addEventListener('click', () => speakChinese(q.audio, { speed: state.speed }));
    stage.querySelector('#ls-slow').addEventListener('click', () => speakChinese(q.audio, { speed: 0.7 }));

    stage.querySelectorAll('[data-ls-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (answered) return;
        answered = true;
        const chosen = Number(btn.dataset.lsOpt);
        const ok = chosen === q.correctIndex;
        stage.querySelectorAll('[data-ls-opt]').forEach((b) => {
          b.disabled = true;
          const oi = Number(b.dataset.lsOpt);
          if (oi === q.correctIndex) b.classList.add('correct');
          else if (oi === chosen && !ok) b.classList.add('wrong');
        });
        recordAnswer(state, ok, 'phonetics', refreshChrome, ok ? null : q);
        stage.querySelector('#ls-fb').innerHTML = `<strong style="color:${ok ? 'var(--jade)' : 'var(--danger)'}">${ok ? 'Верно! +10 XP.' : 'Ошибка.'}</strong> ${escapeHtml(q.explain || '')}`;
        stage.querySelector('#ls-next').classList.remove('hidden');
      });
    });

    stage.querySelector('#ls-next').addEventListener('click', () => {
      idx += 1;
      answered = false;
      render();
    });
  }

  render();
}

// 7. ИНТЕРВАЛЬНОЕ ПОВТОРЕНИЕ СЛОВ (SM-2, 4 режима проверки)
export function runSrsSession(stage, state, showToast, refreshChrome) {
  let practiceAll = false;
  let revealed = false;
  let trainMode = 'hanzi'; // 'hanzi' | 'ru' | 'audio' | 'pinyin'

  function render() {
    const queue = practiceAll ? state.notebookWords : getDueSrsWords(state);

    if (state.notebookWords.length === 0) {
      stage.innerHTML = `
        <div class="card stack-sm">
          <strong>Словарь пуст</strong>
          <p class="muted">Добавьте слова из тем или вручную в разделе «Словарь», чтобы повторять их по интервальному алгоритму SM-2.</p>
        </div>
      `;
      return;
    }

    if (queue.length === 0) {
      stage.innerHTML = `
        <div class="card hero-card stack" style="text-align:center">
          <div style="color:var(--jade)">${icon('check', 28)}</div>
          <strong>На сейчас всё повторено</strong>
          <p class="muted">Алгоритм SM-2 сам напомнит о словах в оптимальный день (через день, неделю, месяц).</p>
          <button type="button" class="btn btn-outline" id="srs-force-all">Повторить все ${state.notebookWords.length} слов сейчас</button>
        </div>
      `;
      stage.querySelector('#srs-force-all').addEventListener('click', () => {
        practiceAll = true;
        revealed = false;
        render();
      });
      return;
    }

    const word = queue[0];
    let stimulusHtml = '';
    if (trainMode === 'hanzi') {
      stimulusHtml = `<div class="hanzi-lg">${escapeHtml(word.char)}</div><div class="small muted">Вспомните перевод и Pinyin</div>`;
    } else if (trainMode === 'ru') {
      stimulusHtml = `<div style="font-size:20px; font-weight:700">${escapeHtml(word.ru)}</div><div class="small muted">Вспомните китайский иероглиф и тон</div>`;
    } else if (trainMode === 'audio') {
      stimulusHtml = `<div class="small muted">Прослушайте произношение и угадайте слово:</div><div style="font-size:22px; font-weight:700; margin:6px 0">?</div>`;
    } else {
      stimulusHtml = `<div style="font-size:24px; font-weight:700">${escapeHtml(word.py)}</div><div class="small muted">Вспомните иероглиф и значение</div>`;
    }

    stage.innerHTML = `
      <div class="card stack">
        <div class="row-between">
          <strong>Интервальная тренировка (SM-2)</strong>
          <span class="tag tag-primary">Осталось: ${queue.length}</span>
        </div>

        <div class="row wrap" id="srs-mode-chips">
          <button type="button" class="chip ${trainMode === 'hanzi' ? 'active' : ''}" data-sm="hanzi">Иероглиф</button>
          <button type="button" class="chip ${trainMode === 'ru' ? 'active' : ''}" data-sm="ru">Перевод</button>
          <button type="button" class="chip ${trainMode === 'audio' ? 'active' : ''}" data-sm="audio">Аудио</button>
          <button type="button" class="chip ${trainMode === 'pinyin' ? 'active' : ''}" data-sm="pinyin">Pinyin</button>
        </div>

        <div class="card-soft stack-sm" style="text-align:center; padding:22px 14px">
          ${stimulusHtml}
          <button type="button" class="btn btn-outline btn-sm" id="srs-say" style="align-self:center; margin-top:4px">${icon('volume', 15)} Произнести</button>
          ${revealed ? `
            <div style="margin-top:10px; border-top:1px solid var(--border); padding-top:10px">
              <div class="hanzi-md">${escapeHtml(word.char)}</div>
              <div style="font-size:17px; font-weight:700">${escapeHtml(word.py)}</div>
              <div><strong>${escapeHtml(word.ru)}</strong></div>
              ${word.example ? `<div class="small muted" style="margin-top:4px">${escapeHtml(word.example)} — ${escapeHtml(word.exampleRu || '')}</div>` : ''}
              ${word.mnemonic ? `<div class="small muted" style="margin-top:4px">Заметка: ${escapeHtml(word.mnemonic)}</div>` : ''}
            </div>
          ` : ''}
        </div>

        ${!revealed ? `
          <button type="button" class="btn btn-primary btn-block" id="srs-reveal">Показать ответ</button>
        ` : `
          <div class="grid-2">
            <button type="button" class="btn btn-danger btn-sm" data-srs-q="1">Снова (1 мин)</button>
            <button type="button" class="btn btn-outline btn-sm" data-srs-q="2">Трудно (12 ч)</button>
            <button type="button" class="btn btn-outline btn-sm" data-srs-q="3">Хорошо (1–6 дн)</button>
            <button type="button" class="btn btn-jade btn-sm" data-srs-q="4">Легко (неделя+)</button>
          </div>
        `}
      </div>
    `;

    stage.querySelectorAll('#srs-mode-chips [data-sm]').forEach((b) => {
      b.addEventListener('click', () => {
        trainMode = b.dataset.sm;
        revealed = false;
        render();
      });
    });

    stage.querySelector('#srs-say').addEventListener('click', () => {
      speakChinese(word.char, { speed: state.speed, pinyinHint: word.py });
    });

    if (!revealed) {
      stage.querySelector('#srs-reveal').addEventListener('click', () => {
        revealed = true;
        speakChinese(word.char, { speed: state.speed, pinyinHint: word.py });
        render();
      });
    } else {
      stage.querySelectorAll('[data-srs-q]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const q = Number(btn.dataset.srsQ);
          reviewSrsWord(state, word.id, q);
          if (practiceAll) {
            const idx = state.notebookWords.findIndex((w) => w.id === word.id);
            if (idx >= 0) {
              const [moved] = state.notebookWords.splice(idx, 1);
              state.notebookWords.push(moved);
              saveState(state);
            }
          }
          revealed = false;
          refreshChrome();
          render();
        });
      });
    }
  }

  render();
}
