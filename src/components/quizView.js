import {
  TONE_QUARTETS,
  MINIMAL_PAIR_CHALLENGES,
  TONE_PAIRS_MATRIX,
  KEY_RADICALS,
  SENTENCE_BUILDERS
} from '../data/curriculum.js';
import { speakChinese, playToneContour } from '../audio.js';
import { addXp, saveState, getDueSrsWords, reviewSrsWord } from '../storage.js';

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function renderQuizView(root, ctx) {
  const { state, activeQuizMode, setActiveQuizMode, showToast, refreshChrome } = ctx;

  if (!activeQuizMode) {
    renderQuizHub(root, state, setActiveQuizMode);
    return;
  }

  const backHeader = `
    <div class="row-between">
      <button type="button" class="btn btn-outline btn-sm" id="btn-quiz-back">← Все викторины</button>
      <span class="tag tag-amber">Точность: ${state.quizStats.answered ? Math.round((state.quizStats.correct / state.quizStats.answered) * 100) : 100}%</span>
    </div>
  `;

  root.innerHTML = `${backHeader}<div id="quiz-stage" class="stack"></div>`;
  root.querySelector('#btn-quiz-back').addEventListener('click', () => setActiveQuizMode(null));

  const stage = root.querySelector('#quiz-stage');
  if (activeQuizMode === 'tones') runToneQuiz(stage, state, showToast, refreshChrome);
  else if (activeQuizMode === 'traps') runMinimalPairQuiz(stage, state, showToast, refreshChrome);
  else if (activeQuizMode === 'pairs') runTonePairQuiz(stage, state, showToast, refreshChrome);
  else if (activeQuizMode === 'radicals') runRadicalQuiz(stage, state, showToast, refreshChrome);
  else if (activeQuizMode === 'sentence') runSentenceQuiz(stage, state, showToast, refreshChrome);
  else if (activeQuizMode === 'srs') runSrsSession(stage, state, showToast, refreshChrome);
}

function renderQuizHub(root, state, setActiveQuizMode) {
  const dueCount = getDueSrsWords(state).length;
  const modes = [
    {
      id: 'tones',
      badge: 'Уровень 0 · Чжао',
      title: '1. Угадай тон на слух',
      desc: 'Различаем 4 тона по шкале [55, 35, 214, 51] на слогах ma, ba, shi.'
    },
    {
      id: 'traps',
      badge: 'Уровень 0 · Фонетика',
      title: '2. Ловушка согласных (b/p, x/sh, ü/u)',
      desc: 'Минимальные пары против типичного русского акцента.'
    },
    {
      id: 'pairs',
      badge: 'Hacking Chinese',
      title: '3. Матрица пар тонов',
      desc: 'Определите комбинацию тонов в реальном двусложном слове.'
    },
    {
      id: 'radicals',
      badge: 'Ключи 部首',
      title: '4. Смысл иероглифа по ключу',
      desc: 'Учимся понимать тему незнакомого иероглифа по его радикалу.'
    },
    {
      id: 'sentence',
      badge: 'HSK 1 · Контекст',
      title: '5. Собери фразу из слов',
      desc: 'Конструктор китайских предложений (порядок SVO, 吗, 不).'
    },
    {
      id: 'srs',
      badge: dueCount > 0 ? `К повтору: ${dueCount}` : 'SM-2',
      title: '6. Карточки повторения (SRS)',
      desc: 'Умное интервальное повторение слов из вашей тетради.'
    }
  ];

  root.innerHTML = `
    <section class="card hero-card stack-sm">
      <div class="row-between">
        <h1 class="section-title">Викторины и тренажёры</h1>
        <span class="tag tag-jade">${state.quizStats.correct}/${state.quizStats.answered} верно</span>
      </div>
      <p class="muted">Короткие раунды по реальным методикам: тренируют ухо, логику ключей и порядок слов в контексте.</p>
    </section>

    <section class="stack">
      ${modes.map((m) => `
        <article class="card stack-sm">
          <div class="row-between">
            <strong>${m.title}</strong>
            <span class="tag ${m.id === 'srs' && dueCount > 0 ? 'tag-primary' : ''}">${m.badge}</span>
          </div>
          <p class="small muted">${m.desc}</p>
          <button type="button" class="btn btn-primary btn-sm" data-start-quiz="${m.id}">Запустить</button>
        </article>
      `).join('')}
    </section>
  `;

  root.querySelectorAll('[data-start-quiz]').forEach((btn) => {
    btn.addEventListener('click', () => setActiveQuizMode(btn.dataset.startQuiz));
  });
}

function recordAnswer(state, isCorrect, skill, refreshChrome) {
  state.quizStats.answered += 1;
  if (isCorrect) {
    state.quizStats.correct += 1;
    addXp(state, 10, skill, 6);
  } else {
    addXp(state, 2, skill, 1);
  }
  saveState(state);
  refreshChrome();
}

// 1. Угадай тон (Чжао)
function runToneQuiz(stage, state, showToast, refreshChrome) {
  const pool = TONE_QUARTETS.flatMap((q) => q.items);
  let current = pool[Math.floor(Math.random() * pool.length)];
  let answered = false;

  function render() {
    const options = TONE_QUARTETS.find((q) => q.items.some((x) => x.hanzi === current.hanzi)).items;
    stage.innerHTML = `
      <div class="card stack">
        <div class="row-between">
          <strong>Какой это тон?</strong>
          <span class="tag">Шкала Чжао</span>
        </div>
        <div class="card-soft stack-sm" style="text-align:center">
          <div class="muted small">Нажмите, чтобы услышать слог и контур тона:</div>
          <div class="row" style="justify-content:center">
            <button type="button" class="btn btn-primary" id="qt-play">🔊 Слушать (${current.hanzi})</button>
            <button type="button" class="btn btn-outline" id="qt-contour">〰️ Контур</button>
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
        <div id="qt-feedback" class="small"></div>
        <button type="button" class="btn btn-outline btn-block hidden" id="qt-next">Следующий вопрос →</button>
      </div>
    `;

    stage.querySelector('#qt-play').addEventListener('click', () => {
      speakChinese(current.hanzi, { speed: state.speed, toneHint: current.tone });
    });
    stage.querySelector('#qt-contour').addEventListener('click', () => {
      playToneContour(current.tone, state.speed);
    });

    stage.querySelectorAll('[data-opt-tone]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (answered) return;
        answered = true;
        const chosen = Number(btn.dataset.optTone);
        const ok = chosen === current.tone;
        stage.querySelectorAll('[data-opt-tone]').forEach((b) => {
          b.disabled = true;
          const t = Number(b.dataset.optTone);
          if (t === current.tone) b.classList.add('correct');
          else if (t === chosen && !ok) b.classList.add('wrong');
        });
        recordAnswer(state, ok, 'phonetics', refreshChrome);
        stage.querySelector('#qt-feedback').innerHTML = ok
          ? `<strong style="color:var(--jade)">Верно! +10 XP.</strong> Это ${current.tone}-й тон: ${current.py} (${current.meaning}).`
          : `<strong style="color:var(--danger)">Мимо.</strong> Правильный ответ: ${current.tone}-й тон (${current.py} — ${current.meaning}).`;
        stage.querySelector('#qt-next').classList.remove('hidden');
      });
    });

    stage.querySelector('#qt-next').addEventListener('click', () => {
      current = pool[Math.floor(Math.random() * pool.length)];
      answered = false;
      render();
      speakChinese(current.hanzi, { speed: state.speed, toneHint: current.tone });
    });
  }

  render();
}

// 2. Ловушка согласных (минимальные пары для русскоговорящих)
function runMinimalPairQuiz(stage, state, showToast, refreshChrome) {
  let idx = 0;
  let answered = false;

  function render() {
    const ch = MINIMAL_PAIR_CHALLENGES[idx % MINIMAL_PAIR_CHALLENGES.length];
    const shuffledOpts = shuffle(ch.options);

    stage.innerHTML = `
      <div class="card stack">
        <div class="row-between">
          <strong>Минимальная пара (${(idx % MINIMAL_PAIR_CHALLENGES.length) + 1}/${MINIMAL_PAIR_CHALLENGES.length})</strong>
          <span class="tag tag-primary">Против акцента</span>
        </div>
        <p>${ch.prompt}</p>
        <button type="button" class="btn btn-primary" id="mp-play">🔊 Прослушать целевой слог</button>
        <div class="stack-sm">
          ${shuffledOpts.map((opt) => `
            <button type="button" class="quiz-option" data-mp-py="${opt.py}">
              <span><strong>${opt.label}</strong></span>
              <span class="hanzi">${opt.hanzi}</span>
            </button>
          `).join('')}
        </div>
        <div id="mp-feedback" class="small"></div>
        <button type="button" class="btn btn-outline btn-block hidden" id="mp-next">Дальше →</button>
      </div>
    `;

    stage.querySelector('#mp-play').addEventListener('click', () => {
      speakChinese(ch.target.hanzi, { speed: state.speed, toneHint: ch.target.tone });
    });

    stage.querySelectorAll('[data-mp-py]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (answered) return;
        answered = true;
        const chosen = btn.dataset.mpPy;
        const ok = chosen === ch.target.py;
        stage.querySelectorAll('[data-mp-py]').forEach((b) => {
          b.disabled = true;
          if (b.dataset.mpPy === ch.target.py) b.classList.add('correct');
          else if (b.dataset.mpPy === chosen && !ok) b.classList.add('wrong');
        });
        recordAnswer(state, ok, 'phonetics', refreshChrome);
        stage.querySelector('#mp-feedback').innerHTML = `
          <div style="color:${ok ? 'var(--jade)' : 'var(--danger)'}"><strong>${ok ? 'Точно! +10 XP.' : 'Не совсем.'}</strong></div>
          <div class="muted">${ch.explanation}</div>
        `;
        stage.querySelector('#mp-next').classList.remove('hidden');
      });
    });

    stage.querySelector('#mp-next').addEventListener('click', () => {
      idx += 1;
      answered = false;
      render();
    });
  }

  render();
}

// 3. Пары тонов (Hacking Chinese)
function runTonePairQuiz(stage, state, showToast, refreshChrome) {
  let target = TONE_PAIRS_MATRIX[Math.floor(Math.random() * TONE_PAIRS_MATRIX.length)];
  let answered = false;

  function render() {
    const targetCode = `${target.t1}+${target.t2}`;
    const distractors = shuffle(
      TONE_PAIRS_MATRIX.filter((p) => `${p.t1}+${p.t2}` !== targetCode)
    ).slice(0, 3);
    const options = shuffle([target, ...distractors]);

    stage.innerHTML = `
      <div class="card stack">
        <div class="row-between">
          <strong>Какая пара тонов звучит?</strong>
          <span class="tag">Hacking Chinese</span>
        </div>
        <div class="card-soft stack-sm" style="text-align:center">
          <div class="hanzi-lg">${target.hanzi}</div>
          <div class="muted">${target.meaning}</div>
          <div class="row" style="justify-content:center">
            <button type="button" class="btn btn-primary btn-sm" id="tp-play">🔊 Слушать слово</button>
            <button type="button" class="btn btn-outline btn-sm" id="tp-contour">〰️ Контур пары</button>
          </div>
        </div>
        <div class="stack-sm">
          ${options.map((o) => {
            const code = `${o.t1}+${o.t2}`;
            return `
              <button type="button" class="quiz-option" data-tp-code="${code}">
                <span><strong>Пара ${code}</strong> ${code === '3+3' ? '(звучит как 2+3)' : ''}</span>
                <span class="small muted">${o.t2 === 0 ? 'второй нейтральный' : ''}</span>
              </button>
            `;
          }).join('')}
        </div>
        <div id="tp-feedback" class="small"></div>
        <button type="button" class="btn btn-outline btn-block hidden" id="tp-next">Следующая пара →</button>
      </div>
    `;

    stage.querySelector('#tp-play').addEventListener('click', () => {
      speakChinese(target.hanzi, { speed: state.speed, toneHint: [target.t1, target.t2] });
    });
    stage.querySelector('#tp-contour').addEventListener('click', () => {
      const effectiveT1 = target.t1 === 3 && target.t2 === 3 ? 2 : target.t1;
      playToneContour([effectiveT1, target.t2], state.speed);
    });

    stage.querySelectorAll('[data-tp-code]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (answered) return;
        answered = true;
        const chosen = btn.dataset.tpCode;
        const ok = chosen === targetCode;
        stage.querySelectorAll('[data-tp-code]').forEach((b) => {
          b.disabled = true;
          if (b.dataset.tpCode === targetCode) b.classList.add('correct');
          else if (b.dataset.tpCode === chosen && !ok) b.classList.add('wrong');
        });
        recordAnswer(state, ok, 'phonetics', refreshChrome);
        stage.querySelector('#tp-feedback').innerHTML = `
          <strong style="color:${ok ? 'var(--jade)' : 'var(--danger)'}">${ok ? 'Верно! +10 XP.' : 'Ошибка.'}</strong>
          ${target.hanzi} (${target.py}) — это пара <b>${targetCode}</b>. ${target.note}.
        `;
        stage.querySelector('#tp-next').classList.remove('hidden');
      });
    });

    stage.querySelector('#tp-next').addEventListener('click', () => {
      target = TONE_PAIRS_MATRIX[Math.floor(Math.random() * TONE_PAIRS_MATRIX.length)];
      answered = false;
      render();
    });
  }

  render();
}

// 4. Смысл по ключу
function runRadicalQuiz(stage, state, showToast, refreshChrome) {
  let target = KEY_RADICALS[Math.floor(Math.random() * KEY_RADICALS.length)];
  let answered = false;

  function render() {
    const others = shuffle(KEY_RADICALS.filter((r) => r.rad !== target.rad)).slice(0, 3);
    const options = shuffle([target, ...others]);

    stage.innerHTML = `
      <div class="card stack">
        <div class="row-between">
          <strong>Что означает этот ключ (部首)?</strong>
          <span class="tag tag-indigo">Логика иероглифов</span>
        </div>
        <div class="card-soft" style="text-align:center">
          <div class="hanzi-lg" style="color:var(--primary)">${target.rad}</div>
          <div class="small muted">Встречается в словах: ${target.examples}</div>
        </div>
        <div class="stack-sm">
          ${options.map((o) => `
            <button type="button" class="quiz-option" data-rad="${o.rad}">
              <span><strong>${o.name}</strong></span>
              <span class="small muted">${o.meaning}</span>
            </button>
          `).join('')}
        </div>
        <div id="rad-feedback" class="small"></div>
        <button type="button" class="btn btn-outline btn-block hidden" id="rad-next">Следующий ключ →</button>
      </div>
    `;

    stage.querySelectorAll('[data-rad]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (answered) return;
        answered = true;
        const chosen = btn.dataset.rad;
        const ok = chosen === target.rad;
        stage.querySelectorAll('[data-rad]').forEach((b) => {
          b.disabled = true;
          if (b.dataset.rad === target.rad) b.classList.add('correct');
          else if (b.dataset.rad === chosen && !ok) b.classList.add('wrong');
        });
        recordAnswer(state, ok, 'hanzi', refreshChrome);
        stage.querySelector('#rad-feedback').innerHTML = `
          <strong style="color:${ok ? 'var(--jade)' : 'var(--danger)'}">${ok ? 'Верно! +10 XP.' : 'Неверно.'}</strong>
          Ключ <b>${target.rad}</b> (${target.py}) означает «${target.meaning}».
        `;
        stage.querySelector('#rad-next').classList.remove('hidden');
      });
    });

    stage.querySelector('#rad-next').addEventListener('click', () => {
      target = KEY_RADICALS[Math.floor(Math.random() * KEY_RADICALS.length)];
      answered = false;
      render();
    });
  }

  render();
}

// 5. Конструктор фраз HSK 1
function runSentenceQuiz(stage, state, showToast, refreshChrome) {
  let idx = 0;
  let picked = [];
  let checked = false;

  function render() {
    const item = SENTENCE_BUILDERS[idx % SENTENCE_BUILDERS.length];
    const bank = shuffle(item.tiles);

    function drawStage(currentBank) {
      stage.innerHTML = `
        <div class="card stack">
          <div class="row-between">
            <strong>Соберите фразу на китайском</strong>
            <span class="tag tag-jade">HSK 1 · ${(idx % SENTENCE_BUILDERS.length) + 1}/${SENTENCE_BUILDERS.length}</span>
          </div>
          <div class="card-soft">
            <div class="small muted">Переведите:</div>
            <strong style="font-size:16px">${item.ru}</strong>
          </div>
          <div class="answer-zone" id="sb-answer">
            ${picked.length === 0 ? '<span class="small muted">Нажимайте на плитки ниже...</span>' : picked.map((t, i) => `
              <button type="button" class="word-tile" data-remove-idx="${i}">
                <span class="hanzi">${t.char}</span>
                <small>${t.py}</small>
              </button>
            `).join('')}
          </div>
          <div class="word-bank" id="sb-bank">
            ${currentBank.map((t, i) => {
              const used = picked.some((p) => p._uid === t._uid);
              return `
                <button type="button" class="word-tile" data-add-idx="${i}" ${used ? 'disabled style="opacity:0.3"' : ''}>
                  <span class="hanzi">${t.char}</span>
                  <small>${t.py}</small>
                </button>
              `;
            }).join('')}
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
          speakChinese(tile.char, { speed: state.speed });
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
        speakChinese(targetStr, { speed: state.speed });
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

// 6. Карточки интервального повторения SM-2
function runSrsSession(stage, state, showToast, refreshChrome) {
  let practiceAll = false;
  let revealed = false;

  function render() {
    const queue = practiceAll ? state.notebookWords : getDueSrsWords(state);

    if (state.notebookWords.length === 0) {
      stage.innerHTML = `
        <div class="card stack-sm">
          <strong>Тетрадь пуста</strong>
          <p class="muted">Добавьте слова из уроков или в разделе «Тетрадь», чтобы повторять их по интервальному алгоритму SM-2.</p>
        </div>
      `;
      return;
    }

    if (queue.length === 0) {
      stage.innerHTML = `
        <div class="card hero-card stack" style="text-align:center">
          <div style="font-size:34px">🎉</div>
          <strong>На сейчас всё повторено!</strong>
          <p class="muted">Алгоритм SM-2 напомнит о словах, когда придёт оптимальное время.</p>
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
    stage.innerHTML = `
      <div class="card stack">
        <div class="row-between">
          <strong>Интервальное повторение (SM-2)</strong>
          <span class="tag tag-primary">Осталось: ${queue.length}</span>
        </div>

        <div class="card-soft stack-sm" style="text-align:center; padding:22px 14px">
          <div class="hanzi-lg">${word.char}</div>
          <button type="button" class="btn btn-outline btn-sm" id="srs-say" style="align-self:center">🔊 Произнести</button>
          ${revealed ? `
            <div style="margin-top:8px">
              <div style="font-size:18px; font-weight:700">${word.py}</div>
              <div>${word.ru}</div>
              ${word.mnemonic ? `<div class="small muted" style="margin-top:6px">Заметка: ${word.mnemonic}</div>` : ''}
            </div>
          ` : `<div class="small muted">Вспомните звучание, тон и перевод</div>`}
        </div>

        ${!revealed ? `
          <button type="button" class="btn btn-primary btn-block" id="srs-reveal">Показать ответ</button>
        ` : `
          <div class="grid-2">
            <button type="button" class="btn btn-danger btn-sm" data-srs-q="1">Снова (1 мин)</button>
            <button type="button" class="btn btn-outline btn-sm" data-srs-q="2">Трудно (12 ч)</button>
            <button type="button" class="btn btn-outline btn-sm" data-srs-q="3">Хорошо (1–6 дн)</button>
            <button type="button" class="btn btn-jade btn-sm" data-srs-q="4">Легко (4+ дн)</button>
          </div>
        `}
      </div>
    `;

    stage.querySelector('#srs-say').addEventListener('click', () => {
      speakChinese(word.char, { speed: state.speed, toneHint: word.tone });
    });

    if (!revealed) {
      stage.querySelector('#srs-reveal').addEventListener('click', () => {
        revealed = true;
        speakChinese(word.char, { speed: state.speed, toneHint: word.tone });
        render();
      });
    } else {
      stage.querySelectorAll('[data-srs-q]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const q = Number(btn.dataset.srsQ);
          reviewSrsWord(state, word.id, q);
          if (practiceAll) {
            // Сдвигаем слово в конец локального просмотра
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
