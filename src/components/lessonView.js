import {
  LESSONS,
  LESSON_THEORY,
  PINYIN_INITIAL_GROUPS,
  PINYIN_FINALS,
  RUSSIAN_PHONETIC_TRAPS,
  TONE_QUARTETS,
  TONE_PAIRS_MATRIX,
  TONE_SANDHI_RULES,
  BASIC_STROKES,
  STROKE_ORDER_RULES,
  KEY_RADICALS,
  HSK1_VOCAB,
  HSK1_GRAMMAR,
  HSK1_DIALOGUES
} from '../data/curriculum.js';
import { speakChinese, playSyllable } from '../audio.js';
import { icon } from '../icons.js';
import { addWordToNotebook, completeLesson, addXp, saveState } from '../storage.js';
import { createPitchLab } from './pitchLab.js';
import { createHanziPad } from './hanziPad.js';

export function renderPathView(root, ctx) {
  const { state, activeLessonId, setActiveLesson, showToast, refreshChrome } = ctx;

  if (!activeLessonId) {
    renderLessonMap(root, state, setActiveLesson);
    return;
  }

  const lesson = LESSONS.find((l) => l.id === activeLessonId);
  if (!lesson) {
    setActiveLesson(null);
    return;
  }

  renderLessonDetail(root, lesson, { state, setActiveLesson, showToast, refreshChrome });
}

function renderLessonMap(root, state, setActiveLesson) {
  const doneCount = state.completedLessons.length;
  const pct = Math.round((doneCount / LESSONS.length) * 100);
  const nextLesson = LESSONS.find((l) => !state.completedLessons.includes(l.id)) || LESSONS[0];

  root.innerHTML = `
    <section class="card hero-card stack">
      <div class="row-between">
        <span class="eyebrow">Уровень 0 → HSK 1</span>
        <span class="small muted">${doneCount} из ${LESSONS.length}</span>
      </div>
      <h1 class="section-title">Китайский с нуля</h1>
      <p class="muted">
        Последовательный курс: звуковой код пиньинь, тоны по шкале Чжао, прописи и первые диалоги.
      </p>
      <div class="progress-track">
        <div class="progress-fill" style="width:${pct}%"></div>
      </div>
      <button type="button" class="btn btn-primary btn-block" id="btn-continue-lesson">
        ${icon('play', 15)}
        ${doneCount === 0 ? 'Начать Урок 1' : `Продолжить: Урок ${nextLesson.step}`}
      </button>
    </section>

    <section class="stack" aria-label="Список уроков">
      ${LESSONS.map((l) => {
        const isDone = state.completedLessons.includes(l.id);
        const isCurrent = l.id === nextLesson.id && !isDone;
        return `
          <article class="lesson-card ${isDone ? 'done' : isCurrent ? 'current' : ''}">
            <div class="row-between">
              <div class="row" style="min-width:0">
                <span class="lesson-num">${isDone ? icon('check', 15) : `0${l.step}`}</span>
                <div class="stack-sm" style="gap:2px; min-width:0">
                  <span class="eyebrow">${l.level} · ${l.duration}</span>
                  <strong>${l.title}</strong>
                </div>
              </div>
            </div>
            <p class="small muted">${l.subtitle}</p>
            <button type="button" class="btn ${isCurrent ? 'btn-primary' : 'btn-outline'} btn-sm" data-open-lesson="${l.id}">
              ${isDone ? 'Повторить' : 'Открыть урок'} ${icon('arrowRight', 14)}
            </button>
          </article>
        `;
      }).join('')}
    </section>
  `;

  root.querySelector('#btn-continue-lesson').addEventListener('click', () => {
    setActiveLesson(nextLesson.id);
  });

  root.querySelectorAll('[data-open-lesson]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setActiveLesson(btn.dataset.openLesson);
    });
  });
}

export function formatLessonNoteBody(theory) {
  const secText = theory.sections
    .map((s) => `${s.heading}\n${s.text}${s.bullets ? '\n• ' + s.bullets.join('\n• ') : ''}`)
    .join('\n\n');
  const cheatText = `Главное из урока:\n• ${theory.cheatSheet.join('\n• ')}`;
  return `${theory.intro}\n\nФормула: ${theory.formula}\n\n${secText}\n\n${cheatText}`;
}

function renderLessonDetail(root, lesson, { state, setActiveLesson, showToast, refreshChrome }) {
  let cleanup = null;
  const theory = LESSON_THEORY[lesson.id];

  root.innerHTML = `
    <div class="row-between">
      <button type="button" class="btn btn-outline btn-sm" id="btn-back-to-map">${icon('back', 14)} К урокам</button>
      <span class="tag">${lesson.level}</span>
    </div>
    <div class="card stack-sm">
      <h2 class="section-title">${lesson.step}. ${lesson.title}</h2>
      <p class="muted">${lesson.subtitle}</p>
    </div>

    ${theory ? `
      <section class="card theory-card stack" id="lesson-theory-card">
        <div class="row-between">
          <strong class="row">${icon('book', 16)} Теория и конспект урока</strong>
          <button type="button" class="btn btn-ghost btn-sm" id="btn-toggle-theory">Свернуть</button>
        </div>
        <div id="lesson-theory-content" class="stack">
          <strong style="font-size:15px">${theory.title}</strong>
          <p class="small">${theory.intro}</p>
          <div class="theory-formula">${theory.formula}</div>
          ${theory.sections.map((sec) => `
            <div class="stack-sm">
              <strong class="small">${sec.heading}</strong>
              <p class="small muted">${sec.text}</p>
              ${sec.bullets ? `<ul class="theory-list">${sec.bullets.map((b) => `<li>${b}</li>`).join('')}</ul>` : ''}
            </div>
          `).join('')}
          <div class="theory-cheatsheet stack-sm">
            <strong class="small">Конспект — главное из урока:</strong>
            <ul class="theory-list">${theory.cheatSheet.map((c) => `<li>${c}</li>`).join('')}</ul>
          </div>
          <div class="grid-2">
            <button type="button" class="btn btn-outline btn-sm" id="btn-save-lesson-note">${icon('bookmark', 14)} Конспект в тетрадь</button>
            <button type="button" class="btn btn-primary btn-sm" id="btn-scroll-practice">${icon('arrowDown', 14)} К практике</button>
          </div>
        </div>
      </section>
    ` : ''}

    <div id="lesson-body" class="stack"></div>
    <div class="card stack-sm">
      <button type="button" class="btn btn-jade btn-block" id="btn-complete-lesson">
        ${icon('check', 16)} Завершить урок (+${lesson.xp} XP)
      </button>
    </div>
  `;

  if (theory) {
    const toggleBtn = root.querySelector('#btn-toggle-theory');
    const theoryContent = root.querySelector('#lesson-theory-content');
    let expanded = true;

    toggleBtn.addEventListener('click', () => {
      expanded = !expanded;
      theoryContent.classList.toggle('hidden', !expanded);
      toggleBtn.textContent = expanded ? 'Свернуть' : 'Читать теорию';
    });

    root.querySelector('#btn-scroll-practice').addEventListener('click', () => {
      root.querySelector('#lesson-body').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    root.querySelector('#btn-save-lesson-note').addEventListener('click', () => {
      const noteId = `theory-${lesson.id}`;
      const exists = state.freeNotes.some((n) => n.id === noteId);
      if (exists) {
        showToast('Конспект этого урока уже есть в Тетради');
        return;
      }
      state.freeNotes.unshift({
        id: noteId,
        title: `Урок ${lesson.step}: ${theory.title}`,
        body: formatLessonNoteBody(theory),
        updatedAt: Date.now()
      });
      addXp(state, 3, 'notebook', 3);
      saveState(state);
      refreshChrome();
      showToast('Конспект урока сохранён в Тетрадь (+3 XP)');
    });
  }

  const body = root.querySelector('#lesson-body');

  if (lesson.id === 'lesson-1') renderLesson1(body, state, showToast);
  else if (lesson.id === 'lesson-2') cleanup = renderLesson2(body, state, showToast, refreshChrome);
  else if (lesson.id === 'lesson-3') renderLesson3(body, state, showToast);
  else if (lesson.id === 'lesson-4') cleanup = renderLesson4(body, state, showToast, refreshChrome);
  else if (lesson.id === 'lesson-5') renderLesson5(body, state, showToast, refreshChrome);
  else if (lesson.id === 'lesson-6') renderLesson6(body, state, showToast, refreshChrome);

  root.querySelector('#btn-back-to-map').addEventListener('click', () => {
    if (cleanup) cleanup();
    setActiveLesson(null);
  });

  root.querySelector('#btn-complete-lesson').addEventListener('click', () => {
    const firstTime = completeLesson(state, lesson);
    refreshChrome();
    showToast(firstTime ? `Урок пройден! +${lesson.xp} XP` : 'Повторение засчитано! +10 XP');
    if (cleanup) cleanup();
    setActiveLesson(null);
  });
}

// УРОК 1: Пиньинь (21 инициаль + финали + 3 ловушки + SVG положение языка)
function renderLesson1(body, state, showToast) {
  let selectedGroupId = PINYIN_INITIAL_GROUPS[0].id;
  let selectedItem = PINYIN_INITIAL_GROUPS[0].items[0];

  body.innerHTML = `
    <div class="card stack">
      <div class="row-between">
        <strong>1. 21 инициаль (声母) по месту артикуляции</strong>
        <span class="tag">汉语拼音方案</span>
      </div>
      <p class="small muted">Нажмите на группу и на слог, чтобы услышать реальное произношение носителя и увидеть положение языка.</p>
      <div class="row wrap" id="l1-groups">
        ${PINYIN_INITIAL_GROUPS.map((g) => `
          <button type="button" class="chip ${g.id === selectedGroupId ? 'active' : ''}" data-gid="${g.id}">${g.name.split(' ')[0]}</button>
        `).join('')}
      </div>
      <div id="l1-group-box" class="stack-sm"></div>
      <div id="l1-detail-box" class="card-soft stack-sm"></div>
    </div>

    <div class="card stack">
      <strong>2. Положение языка: ключевое отличие z / zh / j</strong>
      <svg class="mouth-diagram" viewBox="0 0 300 135" aria-label="Схема положения языка для z, zh, j">
        <rect x="0" y="0" width="300" height="135" rx="12" fill="#FFFDF9" stroke="#E6DFD3"/>
        <!-- Верхнее нёбо и зубы -->
        <path d="M 35 42 Q 115 16 245 38" fill="none" stroke="#6B655E" stroke-width="3"/>
        <rect x="30" y="42" width="10" height="14" rx="2" fill="#FAF7F2" stroke="#6B655E"/>
        <rect x="30" y="88" width="10" height="14" rx="2" fill="#FAF7F2" stroke="#6B655E"/>
        <!-- z/c/s -->
        <path d="M 48 92 Q 95 72 220 96" fill="none" stroke="#1F7A5C" stroke-width="3"/>
        <text x="52" y="122" font-size="11" font-weight="700" fill="#1F7A5C">z/c/s: язык у зубов</text>
        <!-- zh/ch/sh -->
        <path d="M 105 46 Q 130 62 220 96" fill="none" stroke="#C93B2B" stroke-width="3" stroke-dasharray="4 3"/>
        <text x="112" y="25" font-size="11" font-weight="700" fill="#C93B2B">zh/ch/sh: загнут назад</text>
        <!-- j/q/x -->
        <path d="M 46 86 Q 90 48 220 96" fill="none" stroke="#2E5A88" stroke-width="3"/>
        <text x="172" y="122" font-size="11" font-weight="700" fill="#2E5A88">j/q/x: мягко к нёбу</text>
      </svg>
    </div>

    <div class="card stack">
      <strong>3. Главные финали (韵母)</strong>
      ${PINYIN_FINALS.map((grp) => `
        <div class="stack-sm">
          <div class="small muted"><strong>${grp.group}</strong></div>
          <div class="grid-3">
            ${grp.items.map((f) => `
              <button type="button" class="syllable-btn" data-speak-py="${f.key}" data-sample="${f.sample}" title="${f.desc}">
                <strong>${f.py}</strong>
                <span>${f.sample}</span>
              </button>
            `).join('')}
          </div>
        </div>
      `).join('')}
      <p class="small muted" id="l1-final-desc">Нажмите на финаль выше, чтобы услышать и увидеть подсказку.</p>
    </div>

    <div class="card stack">
      <strong>4. 3 главные ловушки для русскоговорящих</strong>
      ${RUSSIAN_PHONETIC_TRAPS.map((trap) => `
        <div class="card-soft stack-sm">
          <strong>${trap.title}</strong>
          <p class="small">${trap.summary}</p>
          <p class="small muted"><em>Упражнение:</em> ${trap.drill}</p>
          <div class="grid-2">
            <button type="button" class="btn btn-outline btn-sm" data-trap-play="${trap.pairA.py}" data-tone="${trap.pairA.tone}">
              ${icon('volume', 14)} ${trap.pairA.py} · ${trap.pairA.hanzi}
            </button>
            <button type="button" class="btn btn-outline btn-sm" data-trap-play="${trap.pairB.py}" data-tone="${trap.pairB.tone}">
              ${icon('volume', 14)} ${trap.pairB.py} · ${trap.pairB.hanzi}
            </button>
          </div>
        </div>
      `).join('')}
    </div>
  `;

  const groupBox = body.querySelector('#l1-group-box');
  const detailBox = body.querySelector('#l1-detail-box');

  function renderGroup() {
    const grp = PINYIN_INITIAL_GROUPS.find((g) => g.id === selectedGroupId);
    groupBox.innerHTML = `
      <div class="small"><strong>${grp.name}</strong> · ${grp.place}</div>
      <div class="small muted">${grp.tip}</div>
      <div class="grid-4">
        ${grp.items.map((item) => `
          <button type="button" class="syllable-btn ${selectedItem.py === item.py ? 'selected' : ''}" data-init-py="${item.py}">
            <strong>${item.py}</strong>
            <span>${item.sample} · ${item.hanzi}</span>
          </button>
        `).join('')}
      </div>
    `;

    groupBox.querySelectorAll('[data-init-py]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedItem = grp.items.find((x) => x.py === btn.dataset.initPy);
        playSyllable(selectedItem.callKey, state.speed);
        renderGroup();
        renderDetail();
      });
    });
  }

  function renderDetail() {
    detailBox.innerHTML = `
      <div class="row-between">
        <div>
          <span class="hanzi-md">${selectedItem.hanzi}</span>
          <strong style="margin-left:8px">${selectedItem.sample}</strong>
          <span class="muted">(${selectedItem.meaning})</span>
        </div>
      </div>
      <p class="small">${selectedItem.guide}</p>
      <div class="grid-2">
        <button type="button" class="btn btn-primary btn-sm" id="l1-say-call">${icon('volume', 14)} Звук «${selectedItem.py}» (${selectedItem.callLabel})</button>
        <button type="button" class="btn btn-outline btn-sm" id="l1-say-detail">${icon('volume', 14)} Пример: ${selectedItem.sample}</button>
      </div>
    `;
    detailBox.querySelector('#l1-say-call').addEventListener('click', () => {
      playSyllable(selectedItem.callKey, state.speed);
    });
    detailBox.querySelector('#l1-say-detail').addEventListener('click', () => {
      playSyllable(selectedItem.sampleKey, state.speed);
    });
  }

  body.querySelector('#l1-groups').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-gid]');
    if (!btn) return;
    selectedGroupId = btn.dataset.gid;
    const grp = PINYIN_INITIAL_GROUPS.find((g) => g.id === selectedGroupId);
    selectedItem = grp.items[0];
    body.querySelectorAll('#l1-groups .chip').forEach((c) => c.classList.remove('active'));
    btn.classList.add('active');
    renderGroup();
    renderDetail();
  });

  body.querySelectorAll('[data-speak-py]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.speakPy;
      const sample = btn.dataset.sample || key;
      body.querySelector('#l1-final-desc').textContent = `${sample}: ${btn.title}`;
      playSyllable(key, state.speed);
    });
  });

  body.querySelectorAll('[data-trap-play]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const text = btn.dataset.trapPlay;
      speakChinese(text, { speed: state.speed });
    });
  });

  renderGroup();
  renderDetail();
}

// УРОК 2: Шкала Чжао + Квартеты + Живой микрофон
function renderLesson2(body, state, showToast, refreshChrome) {
  let activeQuartet = 0;

  body.innerHTML = `
    <div class="card stack">
      <strong>1. Квартет тонов (прочувствуйте разницу смысла)</strong>
      <div class="row wrap" id="l2-quartet-tabs">
        ${TONE_QUARTETS.map((q, i) => `
          <button type="button" class="chip ${i === 0 ? 'active' : ''}" data-q="${i}">Слог ${q.base}</button>
        `).join('')}
      </div>
      <div id="l2-quartet-grid" class="grid-2"></div>
    </div>

    <div class="card stack">
      <div class="row-between">
        <strong>2. Шкала Чжао и живой микрофон</strong>
        <span class="tag tag-jade">五度标记法</span>
      </div>
      <div id="l2-pitch-lab"></div>
    </div>
  `;

  const grid = body.querySelector('#l2-quartet-grid');

  function renderQuartet() {
    const q = TONE_QUARTETS[activeQuartet];
    grid.innerHTML = q.items.map((item) => `
      <button type="button" class="syllable-btn" data-q-hanzi="${item.hanzi}" data-q-py="${item.py}">
        <span class="hanzi-md tone-${item.tone}">${item.hanzi}</span>
        <strong class="tone-${item.tone}">${item.py}</strong>
        <span>${item.tone}-й тон · ${item.meaning}</span>
      </button>
    `).join('');

    grid.querySelectorAll('[data-q-hanzi]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const py = btn.dataset.qPy;
        speakChinese(py, { speed: state.speed });
      });
    });
  }

  body.querySelector('#l2-quartet-tabs').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-q]');
    if (!btn) return;
    activeQuartet = Number(btn.dataset.q);
    body.querySelectorAll('#l2-quartet-tabs .chip').forEach((c) => c.classList.remove('active'));
    btn.classList.add('active');
    renderQuartet();
  });

  renderQuartet();
  const stopLab = createPitchLab(body.querySelector('#l2-pitch-lab'), {
    onTonePracticed: () => {
      addXp(state, 3, 'phonetics', 4);
      refreshChrome();
    }
  });

  return stopLab;
}

// УРОК 3: Матрица 20 пар тонов + Сандхи
function renderLesson3(body, state, showToast) {
  let selectedPair = TONE_PAIRS_MATRIX[1]; // 中国 (1+2)

  body.innerHTML = `
    <div class="card stack">
      <div class="row-between">
        <strong>1. Матрица 20 пар тонов (Hacking Chinese)</strong>
        <span class="tag">4 × 5</span>
      </div>
      <p class="small muted">
        Большинство слов в китайском двусложные. Тренируйте именно <strong>переход</strong> между двумя тонами — нажмите на любую ячейку матрицы.
      </p>
      <div class="tone-matrix" id="l3-matrix">
        ${TONE_PAIRS_MATRIX.map((p, idx) => `
          <button type="button" class="matrix-cell ${idx === 1 ? 'selected' : ''}" data-pidx="${idx}">
            <span class="pair-code">${p.t1}+${p.t2}</span>
            <span class="hanzi">${p.hanzi}</span>
          </button>
        `).join('')}
      </div>
      <div id="l3-pair-detail" class="card-soft stack-sm"></div>
    </div>

    <div class="card stack">
      <strong>2. Сандхи тонов (как звучит на самом деле)</strong>
      ${TONE_SANDHI_RULES.map((r) => `
        <div class="card-soft stack-sm">
          <strong>${r.title}</strong>
          <div class="row-between">
            <div>
              <span class="hanzi-md">${r.example}</span>
              <span class="small muted"> пишется <b>${r.written}</b> → звучит <b style="color:var(--primary)">${r.spoken}</b></span>
            </div>
            <button type="button" class="btn btn-outline btn-sm" data-sandhi-say="${r.example}" aria-label="Произнести">${icon('volume', 14)}</button>
          </div>
          <p class="small muted">${r.explain}</p>
        </div>
      `).join('')}
    </div>
  `;

  const detail = body.querySelector('#l3-pair-detail');

  function renderPairDetail() {
    detail.innerHTML = `
      <div class="row-between">
        <div>
          <span class="hanzi-md">${selectedPair.hanzi}</span>
          <strong style="margin-left:8px">${selectedPair.py}</strong>
          <span class="muted">— ${selectedPair.meaning}</span>
        </div>
        <span class="tag tag-primary">Пара ${selectedPair.t1} + ${selectedPair.t2}</span>
      </div>
      <p class="small muted">${selectedPair.note}</p>
      <div class="grid-2">
        <button type="button" class="btn btn-primary btn-sm" id="l3-play-pair">${icon('volume', 14)} Произнести</button>
        <button type="button" class="btn btn-outline btn-sm" id="l3-save-pair">${icon('bookmark', 14)} В тетрадь</button>
      </div>
    `;

    detail.querySelector('#l3-play-pair').addEventListener('click', () => {
      speakChinese(selectedPair.hanzi, { speed: state.speed, pinyinHint: selectedPair.py });
    });

    detail.querySelector('#l3-save-pair').addEventListener('click', () => {
      const res = addWordToNotebook(state, {
        char: selectedPair.hanzi,
        py: selectedPair.py,
        tone: selectedPair.t1,
        ru: selectedPair.meaning,
        mnemonic: `Пара тонов ${selectedPair.t1}+${selectedPair.t2}: ${selectedPair.note}`
      });
      showToast(res.added ? `«${selectedPair.hanzi}» добавлено в тетрадь` : 'Слово уже есть в тетради');
    });
  }

  body.querySelector('#l3-matrix').addEventListener('click', (e) => {
    const cell = e.target.closest('[data-pidx]');
    if (!cell) return;
    const idx = Number(cell.dataset.pidx);
    selectedPair = TONE_PAIRS_MATRIX[idx];
    body.querySelectorAll('#l3-matrix .matrix-cell').forEach((c) => c.classList.remove('selected'));
    cell.classList.add('selected');
    renderPairDetail();
    speakChinese(selectedPair.hanzi, { speed: state.speed, pinyinHint: selectedPair.py });
  });

  body.querySelectorAll('[data-sandhi-say]').forEach((btn) => {
    btn.addEventListener('click', () => {
      speakChinese(btn.dataset.sandhiSay, { speed: state.speed });
    });
  });

  renderPairDetail();
}

// УРОК 4: 8 базовых черт, 6 правил, прописи 田字格 и 12 ключей
function renderLesson4(body, state, showToast, refreshChrome) {
  body.innerHTML = `
    <div class="card stack">
      <strong>1. Пропись иероглифов на сетке 田字格</strong>
      <p class="small muted">Выберите иероглиф, посмотрите порядок черт или обведите пальцем по сетке.</p>
      <div id="l4-hanzi-pad"></div>
    </div>

    <div class="card stack">
      <strong>2. 8 базовых черт (永字八法)</strong>
      <div class="grid-2">
        ${BASIC_STROKES.map((s) => `
          <div class="card-soft stack-sm" style="padding:10px">
            <div class="row-between">
              <span class="hanzi-md" style="color:var(--primary)">${s.char}</span>
              <span class="small"><strong>${s.ru}</strong></span>
            </div>
            <span class="small muted">${s.name} · ${s.dir}</span>
          </div>
        `).join('')}
      </div>
    </div>

    <div class="card stack">
      <strong>3. 6 главных правил порядка черт (笔顺规则)</strong>
      ${STROKE_ORDER_RULES.map((r, i) => `
        <div class="row-between card-soft" style="padding:10px">
          <div class="small"><strong>${i + 1}.</strong> ${r.rule}</div>
          <span class="tag">${r.ex} · ${r.py}</span>
        </div>
      `).join('')}
    </div>

    <div class="card stack">
      <strong>4. Ключи-подсказки (部首)</strong>
      <p class="small muted">Ключ внутри иероглифа подсказывает его тему (вода, человек, рот, сердце).</p>
      <div class="stack-sm">
        ${KEY_RADICALS.map((rad) => `
          <div class="row-between card-soft" style="padding:10px">
            <div class="row">
              <span class="hanzi-md" style="min-width:34px; color:var(--primary)">${rad.rad}</span>
              <div class="stack-sm" style="gap:1px">
                <strong class="small">${rad.name} (${rad.py}) — ${rad.meaning}</strong>
                <span class="small muted">Примеры: ${rad.examples}</span>
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `;

  return createHanziPad(body.querySelector('#l4-hanzi-pad'), {
    speed: state.speed,
    onCharacterPracticed: (item, offlineNote) => {
      if (offlineNote) {
        showToast(`Анимация недоступна офлайн — обведите «${item.char}» по правилу: ${item.rule}`);
        return;
      }
      addXp(state, 5, 'hanzi', 6);
      refreshChrome();
      showToast(`Пропись «${item.char}» засчитана! +5 XP`);
    }
  });
}

// УРОК 5: База HSK 1 + Снятие костылей
function renderLesson5(body, state, showToast, refreshChrome) {
  let crutchMode = 'all'; // 'all' | 'pinyin' | 'hanzi'
  let revealedIds = new Set();

  body.innerHTML = `
    <div class="card stack">
      <div class="row-between">
        <strong>Режим снятия костылей</strong>
        <span class="tag tag-jade">HSK 1</span>
      </div>
      <div class="segmented" id="l5-crutch-tabs">
        <button type="button" class="active" data-mode="all">Всё видно</button>
        <button type="button" data-mode="pinyin">Без перевода</button>
        <button type="button" data-mode="hanzi">Только иероглиф</button>
      </div>
      <p class="small muted">Когда слова знакомы, переключайтесь на «Только иероглиф» — нажатие откроет подсказку.</p>
    </div>

    <div class="card stack">
      <strong>Ключевые слова HSK 1 (${HSK1_VOCAB.length})</strong>
      <div id="l5-vocab-list" class="stack-sm"></div>
    </div>

    <div class="card stack">
      <strong>Базовая грамматика HSK 1</strong>
      ${HSK1_GRAMMAR.map((g) => `
        <div class="card-soft stack-sm">
          <strong>${g.title}</strong>
          <span class="tag tag-indigo" style="align-self:flex-start">${g.formula}</span>
          <div class="row-between">
            <div>
              <span class="hanzi-md">${g.example}</span>
              <div class="small"><b>${g.py}</b> — ${g.ru}</div>
            </div>
            <button type="button" class="btn btn-outline btn-sm" data-say-ex="${g.example}" aria-label="Произнести пример">${icon('volume', 14)}</button>
          </div>
          <p class="small muted">${g.note}</p>
        </div>
      `).join('')}
    </div>
  `;

  const vocabList = body.querySelector('#l5-vocab-list');

  function renderVocab() {
    vocabList.innerHTML = HSK1_VOCAB.map((w) => {
      const revealed = revealedIds.has(w.id);
      const showPy = crutchMode === 'all' || crutchMode === 'pinyin' || revealed;
      const showRu = crutchMode === 'all' || revealed;
      return `
        <div class="card-soft stack-sm" style="padding:11px">
          <div class="row-between">
            <div class="row" style="min-width:0">
              <span class="hanzi-md tone-${w.tone}" style="min-width:44px">${w.char}</span>
              <div class="stack-sm" style="gap:2px; min-width:0">
                <div>
                  ${showPy ? `<strong>${w.py}</strong>` : '<span class="muted">[пиньинь скрыт]</span>'}
                  <span class="tag" style="margin-left:4px">${w.pos}</span>
                </div>
                <div class="small">${showRu ? w.ru : '<span class="muted">нажмите «Подсказка»</span>'}</div>
              </div>
            </div>
            <div class="row">
              ${crutchMode !== 'all' && !revealed ? `<button type="button" class="btn btn-ghost btn-sm" data-reveal="${w.id}" aria-label="Показать подсказку">${icon('eye', 15)}</button>` : ''}
              <button type="button" class="btn btn-outline btn-sm" data-say-word="${w.id}" aria-label="Произнести слово">${icon('volume', 14)}</button>
              <button type="button" class="btn btn-outline btn-sm" data-save-word="${w.id}" title="Добавить в тетрадь" aria-label="Добавить в тетрадь">${icon('bookmark', 14)}</button>
            </div>
          </div>
          ${w.breakdown ? `<div class="small muted">Разбор: ${w.breakdown}</div>` : ''}
        </div>
      `;
    }).join('');

    vocabList.querySelectorAll('[data-say-word]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const w = HSK1_VOCAB.find((x) => x.id === btn.dataset.sayWord);
        speakChinese(w.char, { speed: state.speed, pinyinHint: w.py });
      });
    });

    vocabList.querySelectorAll('[data-save-word]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const w = HSK1_VOCAB.find((x) => x.id === btn.dataset.saveWord);
        const res = addWordToNotebook(state, w);
        refreshChrome();
        showToast(res.added ? `«${w.char}» добавлено в тетрадь и SRS` : 'Уже в тетради');
      });
    });

    vocabList.querySelectorAll('[data-reveal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        revealedIds.add(btn.dataset.reveal);
        renderVocab();
      });
    });
  }

  body.querySelector('#l5-crutch-tabs').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-mode]');
    if (!btn) return;
    crutchMode = btn.dataset.mode;
    revealedIds = new Set();
    body.querySelectorAll('#l5-crutch-tabs button').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    renderVocab();
  });

  body.querySelectorAll('[data-say-ex]').forEach((btn) => {
    btn.addEventListener('click', () => {
      speakChinese(btn.dataset.sayEx, { speed: state.speed });
    });
  });

  renderVocab();
}

// УРОК 6: Контекстные мини-диалоги (80/20)
function renderLesson6(body, state, showToast, refreshChrome) {
  let showPinyin = true;
  let selectedToken = null;

  function render() {
    body.innerHTML = `
      <div class="card row-between">
        <div>
          <strong>Подсказка пиньиня в тексте</strong>
          <div class="small muted">Отключите пиньинь, когда запомните фразы</div>
        </div>
        <button type="button" class="btn btn-outline btn-sm" id="l6-toggle-py">
          ${showPinyin ? 'Скрыть пиньинь' : 'Показать пиньинь'}
        </button>
      </div>

      ${selectedToken ? `
        <div class="card hero-card stack-sm" id="l6-token-inspector">
          <div class="row-between">
            <div>
              <span class="hanzi-md">${selectedToken.char}</span>
              <strong style="margin-left:8px">${selectedToken.py}</strong>
              <span class="muted">— ${selectedToken.ru}</span>
            </div>
            <div class="row">
              <button type="button" class="btn btn-outline btn-sm" id="l6-say-token" aria-label="Произнести">${icon('volume', 14)}</button>
              <button type="button" class="btn btn-primary btn-sm" id="l6-save-token">${icon('bookmark', 14)} В тетрадь</button>
            </div>
          </div>
        </div>
      ` : ''}

      ${HSK1_DIALOGUES.map((dlg) => `
        <section class="card stack">
          <div class="row-between">
            <strong>${dlg.title}</strong>
            <span class="tag tag-jade">${dlg.level}</span>
          </div>
          <div class="stack-sm">
            ${dlg.lines.map((line, lIdx) => `
              <div class="dialogue-line">
                <div class="row-between">
                  <span class="dialogue-speaker">${line.speaker}</span>
                  <button type="button" class="btn btn-ghost btn-sm" data-say-line="${dlg.id}:${lIdx}">${icon('volume', 14)} Реплика</button>
                </div>
                <div class="row wrap" style="gap:4px">
                  ${line.tokens.map((tok, tIdx) => `
                    <button type="button" class="word-chip-inline" data-tok="${dlg.id}:${lIdx}:${tIdx}">
                      <span class="hanzi">${tok.char}</span>
                      ${showPinyin ? `<span class="py">${tok.py}</span>` : ''}
                    </button>
                  `).join('')}
                </div>
                <div class="small">${line.ru}</div>
                <div class="small muted">${line.sandhi}</div>
              </div>
            `).join('')}
          </div>
        </section>
      `).join('')}
    `;

    body.querySelector('#l6-toggle-py').addEventListener('click', () => {
      showPinyin = !showPinyin;
      render();
    });

    if (selectedToken) {
      body.querySelector('#l6-say-token').addEventListener('click', () => {
        speakChinese(selectedToken.char, { speed: state.speed });
      });
      body.querySelector('#l6-save-token').addEventListener('click', () => {
        const res = addWordToNotebook(state, selectedToken);
        refreshChrome();
        showToast(res.added ? `«${selectedToken.char}» сохранено в тетрадь` : 'Уже в тетради');
      });
    }

    body.querySelectorAll('[data-say-line]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [dId, lIdx] = btn.dataset.sayLine.split(':');
        const dlg = HSK1_DIALOGUES.find((d) => d.id === dId);
        const line = dlg.lines[Number(lIdx)];
        speakChinese(line.fullText, { speed: state.speed });
      });
    });

    body.querySelectorAll('[data-tok]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [dId, lIdx, tIdx] = btn.dataset.tok.split(':');
        const dlg = HSK1_DIALOGUES.find((d) => d.id === dId);
        const tok = dlg.lines[Number(lIdx)].tokens[Number(tIdx)];
        selectedToken = tok;
        speakChinese(tok.char, { speed: state.speed });
        render();
      });
    });
  }

  render();
}
