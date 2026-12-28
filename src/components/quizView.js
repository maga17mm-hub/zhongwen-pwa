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
import { mountSyllableBuilder, mountRandomSyllables, mountReadingDrills } from './phoneticsLab.js';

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
  const { state, activeQuizMode, setActiveQuizMode, showToast } = ctx;

  if (!activeQuizMode) {
    renderQuizHub(root, setActiveQuizMode);
    return;
  }

  root.innerHTML = `
    <div class="row-between">
      <button type="button" class="btn btn-outline btn-sm" id="btn-quiz-back">${icon('back', 14)} Все тренажёры</button>
    </div>
    <div id="quiz-stage" class="stack"></div>
  `;
  root.querySelector('#btn-quiz-back').addEventListener('click', () => {
    cleanupQuizStage(root);
    setActiveQuizMode(null);
  });

  const stage = root.querySelector('#quiz-stage');
  if (activeQuizMode === 'traps') runPinyinTrainer(stage, state);
  else if (activeQuizMode === 'tones') runTonesTrainer(stage, state, (fn) => { root._quizCleanup = fn; });
  else if (activeQuizMode === 'hanzi') runHanziTrainer(stage, state, (fn) => { root._quizCleanup = fn; });
  else if (activeQuizMode === 'words') runWordsTrainer(stage, state, showToast);
  else if (activeQuizMode === 'grammar') runGrammarTrainer(stage, state);
  else if (activeQuizMode === 'listening') runListeningTrainer(stage, state);
}

function renderQuizHub(root, setActiveQuizMode) {
  const modes = [
    {
      id: 'traps',
      badge: 'Блок 0 · Pinyin',
      title: '1. Тренажёр Pinyin и чтения',
      desc: 'Звуки по аудио, сравнение пар b/p, zh/ch/sh, j/q/x, сборка слогов, случайные слоги и чтение фраз.'
    },
    {
      id: 'tones',
      badge: 'Чжао + Голос',
      title: '2. Тренажёр тонов',
      desc: 'Слуховое различение 4 тонов, матрица 20 пар тонов и визуальный график вашего голоса.'
    },
    {
      id: 'hanzi',
      badge: 'Иероглифика',
      title: '3. Тренажёр иероглифов',
      desc: '32 ключевых радикала (部首), узнавание знаков и прописи на сетке 田字格.'
    },
    {
      id: 'words',
      badge: 'Лексика',
      title: '4. Тренажёр слов и пар',
      desc: 'Перевод китайских слов на русский и сопоставление пар 4×4 со звучанием.'
    },
    {
      id: 'grammar',
      badge: 'Конструкции',
      title: '5. Тренажёр грамматики',
      desc: 'Сборка предложений по порядку слов и отработка грамматических конструкций.'
    },
    {
      id: 'listening',
      badge: 'Аудио',
      title: '6. Тренажёр аудирования',
      desc: 'Прослушивание живой китайской речи и диалоговых реплик с самопроверкой.'
    }
  ];

  root.innerHTML = `
    <section class="stack">
      <div class="row-between" style="padding:2px 2px">
        <h1 class="section-title">Тренажёры</h1>
      </div>
      ${modes.map((m) => `
        <article class="card stack-sm">
          <div class="row-between">
            <strong>${escapeHtml(m.title)}</strong>
            <span class="tag">${escapeHtml(m.badge)}</span>
          </div>
          <p class="small muted">${escapeHtml(m.desc)}</p>
          <button type="button" class="btn btn-primary btn-sm" data-start-quiz="${m.id}">Открыть</button>
        </article>
      `).join('')}
    </section>
  `;

  root.querySelectorAll('[data-start-quiz]').forEach((btn) => {
    btn.addEventListener('click', () => setActiveQuizMode(btn.dataset.startQuiz));
  });
}

// 1. ТРЕНАЖЁР PINYIN
function runPinyinTrainer(stage, state) {
  let subMode = 'pairs';
  const flatInitials = PINYIN_INITIAL_GROUPS.flatMap((g) => g.items);

  function renderMode() {
    stage.innerHTML = `
      <div class="row wrap" id="py-sub">
        <button type="button" class="chip ${subMode === 'pairs' ? 'active' : ''}" data-pm="pairs">Сравнение пар</button>
        <button type="button" class="chip ${subMode === 'syllables' ? 'active' : ''}" data-pm="syllables">Звук по аудио</button>
        <button type="button" class="chip ${subMode === 'builder' ? 'active' : ''}" data-pm="builder">Собери слог</button>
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
    if (subMode === 'pairs') {
      runPairsSub(inner);
    } else if (subMode === 'syllables') {
      runSyllableSub(inner);
    } else if (subMode === 'builder') {
      inner.innerHTML = '<div class="card stack"><strong>Составление слогов из инициалей и финалей</strong><div id="py-lab-slot"></div></div>';
      mountSyllableBuilder(inner.querySelector('#py-lab-slot'), { getSpeed: () => state.speed });
    } else if (subMode === 'random') {
      inner.innerHTML = '<div class="card stack"><strong>Чтение случайно сгенерированных слогов</strong><div id="py-lab-slot"></div></div>';
      mountRandomSyllables(inner.querySelector('#py-lab-slot'), { getSpeed: () => state.speed });
    } else if (subMode === 'reading') {
      inner.innerHTML = '<div class="card stack"><strong>Чтение слов и коротких предложений</strong><div id="py-lab-slot"></div></div>';
      mountReadingDrills(inner.querySelector('#py-lab-slot'), { getSpeed: () => state.speed });
    }
  }

  function runPairsSub(targetBox) {
    let idx = 0;
    let answered = false;
    function draw() {
      const q = MINIMAL_PAIR_CHALLENGES[idx % MINIMAL_PAIR_CHALLENGES.length];
      targetBox.innerHTML = `
        <div class="card stack">
          <strong>Различение похожих звуков</strong>
          <p class="small">${escapeHtml(q.prompt)}</p>
          <div class="row">
            <button type="button" class="btn btn-primary btn-sm" id="mp-say">${icon('volume', 14)} Прослушать</button>
            <button type="button" class="btn btn-outline btn-sm" id="mp-slow">${icon('slow', 14)} 0.7×</button>
          </div>
          <div class="stack-sm">
            ${q.options.map((o) => `
              <button type="button" class="quiz-option" data-mp-py="${escapeHtml(o.py)}">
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
          targetBox.querySelectorAll('[data-mp-py]').forEach((btn) => {
            btn.disabled = true;
            if (btn.dataset.mpPy === q.target.py) btn.classList.add('correct');
            else if (btn === b && !ok) btn.classList.add('wrong');
          });
          targetBox.querySelector('#mp-fb').innerHTML = `<strong style="color:${ok ? 'var(--jade)' : 'var(--danger)'}">${ok ? 'Верно.' : 'Неверно.'}</strong> ${escapeHtml(q.explanation)}`;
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
          <strong>Какой слог вы услышали?</strong>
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
          targetBox.querySelectorAll('[data-sy]').forEach((btn) => {
            btn.disabled = true;
            if (btn.dataset.sy === target.py) btn.classList.add('correct');
            else if (btn === b && !ok) btn.classList.add('wrong');
          });
          targetBox.querySelector('#sy-fb').innerHTML = `<strong style="color:${ok ? 'var(--jade)' : 'var(--danger)'}">${ok ? 'Верно.' : 'Неверно.'}</strong> ${escapeHtml(target.sample)} — ${escapeHtml(target.guide)}`;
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

// 2. ТРЕНАЖЁР ТОНОВ
function runTonesTrainer(stage, state, setCleanup) {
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
      inner.innerHTML = '<div class="card stack"><strong>Визуальное движение голоса (шкала Чжао и микрофон)</strong><div id="tn-lab"></div></div>';
      localStop = createPitchLab(inner.querySelector('#tn-lab'), {});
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
          <strong>Какой это тон?</strong>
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
          box.querySelectorAll('[data-opt-tone]').forEach((b) => {
            b.disabled = true;
            const t = Number(b.dataset.optTone);
            if (t === current.tone) b.classList.add('correct');
            else if (t === chosen && !ok) b.classList.add('wrong');
          });
          box.querySelector('#qt-fb').innerHTML = ok
            ? `<strong style="color:var(--jade)">Верно.</strong> ${current.tone}-й тон: ${current.py} (${current.meaning}).`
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
          <strong>Какая комбинация тонов звучит?</strong>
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
          box.querySelectorAll('[data-tp]').forEach((b) => {
            b.disabled = true;
            if (b.dataset.tp === targetCode) b.classList.add('correct');
            else if (b.dataset.tp === chosen && !ok) b.classList.add('wrong');
          });
          box.querySelector('#tp-fb').innerHTML = `<strong style="color:${ok ? 'var(--jade)' : 'var(--danger)'}">${ok ? 'Верно.' : 'Ошибка.'}</strong> ${target.hanzi} (${target.py}) — <b>${targetCode}</b>. ${target.note}.`;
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

// 3. ТРЕНАЖЁР ИЕРОГЛИФОВ
function runHanziTrainer(stage, state, setCleanup) {
  let subMode = 'radicals';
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
      localStop = createHanziPad(inner.querySelector('#hz-pad'), { speed: state.speed });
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
          <strong>Что означает этот радикал (部首)?</strong>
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
          box.querySelectorAll('[data-rad]').forEach((b) => {
            b.disabled = true;
            if (b.dataset.rad === target.rad) b.classList.add('correct');
            else if (b.dataset.rad === chosen && !ok) b.classList.add('wrong');
          });
          box.querySelector('#rad-fb').innerHTML = `<strong style="color:${ok ? 'var(--jade)' : 'var(--danger)'}">${ok ? 'Верно.' : 'Неверно.'}</strong> Ключ <b>${escapeHtml(target.rad)}</b> (${escapeHtml(target.py)}) — «${escapeHtml(target.meaning)}».`;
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
          <strong>Узнайте иероглиф</strong>
          <div class="card-soft stack-sm" style="text-align:center">
            <div class="hanzi-lg">${escapeHtml(target.char)}</div>
            <button type="button" class="btn btn-outline btn-sm" id="hz-say" style="align-self:center">${icon('volume', 14)} Прослушать</button>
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
          box.querySelectorAll('[data-hzc]').forEach((b) => {
            b.disabled = true;
            if (b.dataset.hzc === target.char) b.classList.add('correct');
            else if (b.dataset.hzc === chosen && !ok) b.classList.add('wrong');
          });
          box.querySelector('#hz-fb').innerHTML = `<strong style="color:${ok ? 'var(--jade)' : 'var(--danger)'}">${ok ? 'Верно.' : 'Неверно.'}</strong> ${escapeHtml(target.char)} (${escapeHtml(target.py)}) — «${escapeHtml(target.ru)}».`;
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

// 4. ТРЕНАЖЁР СЛОВ
function runWordsTrainer(stage, state, showToast) {
  const pool = buildVocabPool();
  let subMode = 'translate';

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
          box.querySelectorAll('[data-wd]').forEach((btn) => {
            btn.disabled = true;
            if (btn.dataset.wd === target.char) btn.classList.add('correct');
            else if (btn === b && !ok) btn.classList.add('wrong');
          });
          box.querySelector('#wd-fb').innerHTML = `<strong style="color:${ok ? 'var(--jade)' : 'var(--danger)'}">${ok ? 'Верно.' : 'Ошибка.'}</strong> ${escapeHtml(target.char)} — ${escapeHtml(target.ru)}.`;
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
          <strong>Соедините слова с переводом</strong>
          <div class="match-grid">
            <div class="stack-sm">
              ${leftList.map((l) => `<button type="button" class="match-btn ${matched.has(l.idx) ? 'matched' : selLeft === l.idx ? 'selected' : ''}" data-ml="${l.idx}" ${matched.has(l.idx) ? 'disabled' : ''}>${escapeHtml(l.text)}</button>`).join('')}
            </div>
            <div class="stack-sm">
              ${rightList.map((r) => `<button type="button" class="match-btn ${matched.has(r.idx) ? 'matched' : ''}" data-mr="${r.idx}" ${matched.has(r.idx) ? 'disabled' : ''}>${escapeHtml(r.text)}</button>`).join('')}
            </div>
          </div>
          ${matched.size === 4 ? '<button type="button" class="btn btn-primary btn-sm" id="wdm-next">Следующие 4 слова →</button>' : '<div class="small muted">Нажмите слева на слово (оно прозвучит), затем справа на перевод.</div>'}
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

// 5. ТРЕНАЖЁР ГРАММАТИКИ
function runGrammarTrainer(stage, state) {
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
    if (subMode === 'construct') runSentenceQuiz(inner, state);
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
          box.querySelector('#go-fb').innerHTML = `<strong style="color:${ok ? 'var(--jade)' : 'var(--danger)'}">${ok ? 'Верно.' : 'Ошибка.'}</strong> ${escapeHtml(q.explain || '')}`;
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

function runSentenceQuiz(stage, state) {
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
          <strong>Соберите предложение по-китайски</strong>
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
        speakChinese(targetStr, { speed: state.speed, pinyinHint: item.py });
        stage.querySelector('#sb-feedback').innerHTML = ok
          ? `<strong style="color:var(--jade)">Верно.</strong> ${targetStr} (${item.py})`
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
function runListeningTrainer(stage, state) {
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
        <strong>Аудирование: определите на слух</strong>
        <div class="card-soft stack-sm" style="text-align:center">
          <div class="row" style="justify-content:center">
            <button type="button" class="btn btn-primary" id="ls-play">${icon('volume', 15)} Прослушать</button>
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
        stage.querySelector('#ls-fb').innerHTML = `<strong style="color:${ok ? 'var(--jade)' : 'var(--danger)'}">${ok ? 'Верно.' : 'Ошибка.'}</strong> ${escapeHtml(q.explain || '')}`;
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
