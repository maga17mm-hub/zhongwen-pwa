import {
  BLOCKS,
  TOPICS,
  BLOCK_FINAL_TESTS,
  getBlockById,
  getTopicById,
  getTopicsForBlock,
  getNextTopic,
  PINYIN_INITIAL_GROUPS,
  PINYIN_FINALS,
  RUSSIAN_PHONETIC_TRAPS,
  TONE_QUARTETS,
  TONE_PAIRS_MATRIX,
  TONE_SANDHI_RULES,
  BASIC_STROKES,
  STROKE_ORDER_RULES,
  KEY_RADICALS
} from '../data/curriculum.js';
import {
  addXp,
  saveState,
  addWordToNotebook,
  addStudiedHanzi,
  recordTopicQuizResult,
  recordBlockTestResult,
  toggleBookmark,
  isTopicBookmarked,
  getProgramStats
} from '../storage.js';
import { speakChinese, playSyllable } from '../audio.js';
import { createPitchLab } from './pitchLab.js';
import { createHanziPad } from './hanziPad.js';
import { mountArticulationGuide } from './articulationGuide.js';
import { icon } from '../icons.js';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function extractCjkAudioText(raw) {
  if (!raw) return '';
  const cleaned = String(raw)
    .replace(/\([^)]*\)/g, '')
    .replace(/（[^）]*）/g, '');
  const parts = cleaned
    .split(/\s*(?:\/|\bvs\b|,|—)\s*/)
    .map((p) => (p.match(/[\u4e00-\u9fff][\u4e00-\u9fff，。！？、：；“”‘’……\s]{0,280}/)?.[0] || '').trim())
    .filter(Boolean);
  return parts.join(' / ');
}

function statusBadgeHtml(status) {
  if (status === 'завершён') {
    return `<span class="status-badge status-done">${icon('check', 12)} Завершён</span>`;
  }
  if (status === 'изучается') {
    return `<span class="status-badge status-active">Изучается</span>`;
  }
  return `<span class="status-badge status-idle">Не начат</span>`;
}

function runContainerCleanups(container) {
  if (Array.isArray(container._cleanups)) {
    container._cleanups.forEach((fn) => {
      try { if (typeof fn === 'function') fn(); } catch (_) {}
    });
  }
  container._cleanups = [];
}

export function renderPathView(container, ctx) {
  runContainerCleanups(container);

  if (ctx.activeBlockTestId) {
    renderBlockFinalTestView(container, ctx);
    return;
  }

  if (ctx.activeLessonId) {
    const topic = getTopicById(ctx.activeLessonId);
    if (topic) {
      renderTopicDetail(container, topic, ctx);
      return;
    }
  }

  if (ctx.activeBlockId) {
    const block = getBlockById(ctx.activeBlockId);
    if (block) {
      renderBlockDetail(container, block, ctx);
      return;
    }
  }

  renderBlocksOverview(container, ctx);
}

// УРОВЕНЬ 1: Компактный главный экран (все 8 блоков вынесены в левую выдвижную навигацию)
function renderBlocksOverview(container, ctx) {
  const { state, setActiveBlock, setActiveLesson, openDrawer } = ctx;
  const stats = getProgramStats(state, BLOCKS, TOPICS);
  const nextTopic = stats.nextRecommendedTopic || TOPICS[0];
  const currentBlock = getBlockById(state.lastBlockId) || (nextTopic ? getBlockById(nextTopic.blockId) : BLOCKS[0]) || BLOCKS[0];
  const bp = stats.blockProgress.find((b) => b.blockId === currentBlock.id) || {
    completedCount: 0,
    totalTopics: 0,
    pct: 0,
    status: 'не начат'
  };
  const currentTopics = getTopicsForBlock(currentBlock.id);
  const strict = Boolean(state.settings?.strictProgression);

  container.innerHTML = `
    <div class="stack">
      <div class="card hero-card stack">
        <div class="row-between">
          <span class="tag tag-primary">Программа · 8 блоков</span>
          <span class="small muted"><strong>${stats.programPct}%</strong> (${stats.completedTopicsCount}/${stats.totalTopics} тем)</span>
        </div>
        <h2>Систематический курс китайского с нуля</h2>
        <p class="muted">
          От звуков Pinyin и тонов до свободной речи. Все 8 блоков всегда под рукой в выдвижном меню слева.
        </p>
        <div class="progress-track">
          <div class="progress-fill" style="width:${stats.programPct}%"></div>
        </div>
        <div class="grid-2">
          <button type="button" class="btn btn-primary" id="btn-continue-topic">
            ${nextTopic ? `Продолжить: ${nextTopic.number}` : 'Начать обучение'} ${icon('arrowRight', 15)}
          </button>
          <button type="button" class="btn btn-outline" id="btn-open-drawer-home">
            ${icon('menu', 15)} Все 8 блоков
          </button>
        </div>
      </div>

      <div class="card stack">
        <div class="row-between">
          <span class="block-num-badge">ТЕКУЩИЙ · БЛОК ${currentBlock.number}</span>
          ${statusBadgeHtml(bp.status)}
        </div>
        <div class="stack-sm" style="gap:3px">
          <strong style="font-size:16px">${escapeHtml(currentBlock.title)}</strong>
          <span class="small muted">${bp.completedCount} из ${bp.totalTopics} тем · ${bp.pct}%</span>
        </div>
        <div class="stack-sm">
          ${currentTopics.map((topic) => {
            const idx = TOPICS.findIndex((t) => t.id === topic.id);
            const prevTopic = idx > 0 ? TOPICS[idx - 1] : null;
            const isDone = state.completedTopics.includes(topic.id);
            const isLocked = strict && !isDone && prevTopic && !state.completedTopics.includes(prevTopic.id);
            return `
              <button type="button" class="topic-row ${isLocked ? 'topic-locked' : ''}" data-home-topic="${topic.id}" data-locked="${isLocked ? '1' : '0'}">
                <div class="row" style="gap:10px; min-width:0">
                  <span class="topic-num-pill">${escapeHtml(topic.number)}</span>
                  <strong style="font-size:13px">${escapeHtml(topic.title)}</strong>
                </div>
                <div style="flex-shrink:0">
                  ${isLocked ? icon('lock', 13) : isDone ? `<span class="status-badge status-done">${icon('check', 12)}</span>` : icon('arrowRight', 14)}
                </div>
              </button>
            `;
          }).join('')}
        </div>
        <button type="button" class="btn btn-outline btn-sm" id="btn-open-rec-block">
          Открыть весь Блок ${currentBlock.number} и итоговый тест →
        </button>
      </div>
    </div>
  `;

  container.querySelector('#btn-continue-topic').addEventListener('click', () => {
    if (nextTopic) setActiveLesson(nextTopic.id);
    else setActiveBlock(currentBlock.id);
  });

  container.querySelector('#btn-open-drawer-home').addEventListener('click', () => {
    if (openDrawer) openDrawer();
  });

  container.querySelector('#btn-open-rec-block').addEventListener('click', () => {
    setActiveBlock(currentBlock.id);
  });

  container.querySelectorAll('[data-home-topic]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.locked === '1') {
        ctx.showToast('Включён строгий порядок: сначала завершите тест предыдущей темы');
        return;
      }
      setActiveLesson(btn.dataset.homeTopic);
    });
  });
}

// УРОВЕНЬ 2: Страница выбранного блока -> Разделы, темы и итоговая проверка
function renderBlockDetail(container, block, ctx) {
  const { state, setActiveBlock, setActiveLesson, setActiveBlockTest, showToast } = ctx;
  const stats = getProgramStats(state, BLOCKS, TOPICS);
  const bp = stats.blockProgress.find((b) => b.blockId === block.id) || {
    completedCount: 0,
    totalTopics: 0,
    pct: 0,
    status: 'не начат'
  };
  const blockTopics = getTopicsForBlock(block.id);
  const finalTest = BLOCK_FINAL_TESTS[block.id];
  const finalRes = state.blockTestResults[block.id];
  const strict = Boolean(state.settings?.strictProgression);

  container.innerHTML = `
    <div class="stack">
      <div class="row-between">
        <button type="button" class="btn btn-ghost btn-sm" id="btn-back-blocks">
          ${icon('back', 15)} Все 8 блоков
        </button>
        ${statusBadgeHtml(bp.status)}
      </div>

      <div class="card hero-card stack">
        <div class="row-between">
          <span class="block-num-badge">БЛОК ${block.number}</span>
          <span class="tag">${escapeHtml(block.level)}</span>
        </div>
        <h2>${escapeHtml(block.title)}</h2>
        <p class="muted">${escapeHtml(block.goal)}</p>
        <div class="progress-track">
          <div class="progress-fill" style="width:${bp.pct}%"></div>
        </div>
        <div class="row-between small muted">
          <span>Изучено тем: <strong>${bp.completedCount} из ${bp.totalTopics}</strong></span>
          <span>${bp.pct}%</span>
        </div>
      </div>

      ${block.sections.map((section) => {
        const secTopics = section.topicIds
          .map((tid) => getTopicById(tid))
          .filter(Boolean);
        return `
          <div class="stack-sm">
            <h3 style="margin:6px 0 2px; font-size:15px">${escapeHtml(section.title)}</h3>
            <div class="stack-sm">
              ${secTopics.map((topic) => {
                const idx = TOPICS.findIndex((t) => t.id === topic.id);
                const prevTopic = idx > 0 ? TOPICS[idx - 1] : null;
                const isDone = state.completedTopics.includes(topic.id);
                const quizRes = state.topicQuizResults[topic.id];
                const isLocked = strict && !isDone && prevTopic && !state.completedTopics.includes(prevTopic.id);

                return `
                  <button type="button" class="topic-row ${isLocked ? 'topic-locked' : ''}" data-topic-id="${topic.id}" data-locked="${isLocked ? '1' : '0'}">
                    <div class="row" style="align-items:flex-start; gap:10px; min-width:0">
                      <span class="topic-num-pill">${escapeHtml(topic.number)}</span>
                      <div class="stack-sm" style="gap:3px; min-width:0">
                        <strong style="font-size:14px">${escapeHtml(topic.title)}</strong>
                        <span class="small muted">${escapeHtml(topic.goal)}</span>
                      </div>
                    </div>
                    <div style="flex-shrink:0">
                      ${isLocked
                        ? `<span class="tag">${icon('lock', 13)}</span>`
                        : isDone
                          ? `<span class="status-badge status-done">${icon('check', 12)} ${quizRes ? `${quizRes.bestPct}%` : 'Пройдено'}</span>`
                          : quizRes
                            ? `<span class="status-badge status-active">${quizRes.bestPct}%</span>`
                            : `<span class="small muted">${icon('arrowRight', 15)}</span>`}
                    </div>
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        `;
      }).join('')}

      ${finalTest ? `
        <div class="card hero-card stack">
          <div class="row-between">
            <strong>Итоговая проверка знаний блока</strong>
            ${finalRes?.passed
              ? `<span class="status-badge status-done">${icon('check', 12)} Сдано (${finalRes.bestPct}%)</span>`
              : `<span class="tag tag-primary">${finalTest.questions.length} вопросов</span>`}
          </div>
          <p class="small muted">
            Комплексный тест по всем разделам Блока ${block.number}. Ошибки автоматически попадут в раздел «Повторение ошибок».
          </p>
          <button type="button" class="btn btn-primary btn-block" id="btn-start-block-test">
            ${finalRes?.passed ? 'Перепройти итоговый тест' : 'Начать итоговую проверку'} ${icon('arrowRight', 15)}
          </button>
        </div>
      ` : ''}

      <div class="row-between" style="padding-top:4px">
        ${block.number > 1 ? `<button type="button" class="btn btn-outline btn-sm" id="btn-prev-block">${icon('back', 14)} Блок ${block.number - 1}</button>` : '<span></span>'}
        ${block.number < BLOCKS.length ? `<button type="button" class="btn btn-outline btn-sm" id="btn-next-block">Блок ${block.number + 1} ${icon('arrowRight', 14)}</button>` : '<span></span>'}
      </div>
    </div>
  `;

  container.querySelector('#btn-back-blocks').addEventListener('click', () => setActiveBlock(null));

  container.querySelectorAll('[data-topic-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.locked === '1') {
        showToast('Включён строгий режим: сначала завершите тест предыдущей темы.');
        return;
      }
      setActiveLesson(btn.dataset.topicId);
    });
  });

  const testBtn = container.querySelector('#btn-start-block-test');
  if (testBtn) {
    testBtn.addEventListener('click', () => setActiveBlockTest(block.id));
  }

  const prevBtn = container.querySelector('#btn-prev-block');
  if (prevBtn) prevBtn.addEventListener('click', () => setActiveBlock(`block-${block.number - 1}`));

  const nextBtn = container.querySelector('#btn-next-block');
  if (nextBtn) nextBtn.addEventListener('click', () => setActiveBlock(`block-${block.number + 1}`));
}

// Экран итоговой проверки знаний блока
function renderBlockFinalTestView(container, ctx) {
  const { state, activeBlockTestId, setActiveBlockTest, setActiveBlock, refreshChrome, showToast } = ctx;
  const block = getBlockById(activeBlockTestId);
  const test = BLOCK_FINAL_TESTS[activeBlockTestId];
  if (!block || !test) {
    setActiveBlockTest(null);
    return;
  }

  const answers = new Array(test.questions.length).fill(-1);
  let submitted = false;

  function render() {
    let score = 0;
    const wrongItems = [];
    if (submitted) {
      test.questions.forEach((q, i) => {
        if (answers[i] === q.correctIndex) score += 1;
        else wrongItems.push(q);
      });
    }
    const total = test.questions.length;
    const pct = total ? Math.round((score / total) * 100) : 0;

    container.innerHTML = `
      <div class="stack">
        <div class="row-between">
          <button type="button" class="btn btn-ghost btn-sm" id="btn-back-to-block">
            ${icon('back', 15)} Блок ${block.number}
          </button>
          <span class="tag tag-primary">Итоговый тест</span>
        </div>

        <div class="card hero-card stack-sm">
          <h2>${escapeHtml(test.title)}</h2>
          <p class="small muted">${escapeHtml(test.subtitle)}. Минимум для зачёта — ${test.passScorePct}%.</p>
        </div>

        ${test.questions.map((q, qi) => {
          const picked = answers[qi];
          const isRight = submitted && picked === q.correctIndex;
          return `
            <div class="card stack-sm">
              <div class="row-between">
                <span class="small muted"><strong>Вопрос ${qi + 1} из ${total}</strong> · Тема ${escapeHtml(q.topicNumber || '')}</span>
                ${q.audio ? `<button type="button" class="btn btn-outline btn-sm" data-ft-audio="${escapeHtml(q.audio)}">${icon('volume', 14)} Послушать</button>` : ''}
              </div>
              <strong>${escapeHtml(q.prompt)}</strong>
              <div class="stack-sm">
                ${q.options.map((opt, oi) => {
                  let cls = 'btn btn-outline btn-sm';
                  if (!submitted && picked === oi) cls = 'btn btn-primary btn-sm';
                  if (submitted) {
                    if (oi === q.correctIndex) cls = 'btn btn-jade btn-sm';
                    else if (picked === oi) cls = 'btn btn-danger btn-sm';
                  }
                  return `
                    <button type="button" class="${cls}" style="justify-content:flex-start; text-align:left" data-ft-q="${qi}" data-ft-opt="${oi}" ${submitted ? 'disabled' : ''}>
                      ${escapeHtml(opt)}
                    </button>
                  `;
                }).join('')}
              </div>
              ${submitted ? `
                <div class="small" style="color:${isRight ? 'var(--jade)' : 'var(--danger)'}">
                  <strong>${isRight ? 'Верно.' : 'Ошибка.'}</strong> ${escapeHtml(q.explain || '')}
                </div>
              ` : ''}
            </div>
          `;
        }).join('')}

        ${!submitted ? `
          <button type="button" class="btn btn-primary btn-block" id="btn-submit-final-test">
            Завершить итоговую проверку
          </button>
        ` : `
          <div class="card hero-card stack">
            <div class="row-between">
              <strong>Результат: ${score} из ${total} (${pct}%)</strong>
              <span class="status-badge ${pct >= test.passScorePct ? 'status-done' : 'status-active'}">
                ${pct >= test.passScorePct ? 'Блок зачтён!' : 'Нужно повторить'}
              </span>
            </div>
            <p class="small muted">
              ${wrongItems.length > 0
                ? `Ошибок: ${wrongItems.length}. Они добавлены в «Тренажёры → Повторение ошибок».`
                : 'Безупречный результат! Все темы блока усвоены отлично.'}
            </p>
            <div class="grid-2">
              <button type="button" class="btn btn-outline" id="btn-retry-final">Пройти снова</button>
              <button type="button" class="btn btn-primary" id="btn-finish-final">
                ${block.number < BLOCKS.length ? `К Блоку ${block.number + 1} →` : 'К карте блоков →'}
              </button>
            </div>
          </div>
        `}
      </div>
    `;

    container.querySelector('#btn-back-to-block').addEventListener('click', () => setActiveBlockTest(null));

    container.querySelectorAll('[data-ft-audio]').forEach((btn) => {
      btn.addEventListener('click', () => speakChinese(btn.dataset.ftAudio, { speed: state.speed }));
    });

    if (!submitted) {
      container.querySelectorAll('[data-ft-q]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const qi = Number(btn.dataset.ftQ);
          const oi = Number(btn.dataset.ftOpt);
          answers[qi] = oi;
          render();
        });
      });

      container.querySelector('#btn-submit-final-test').addEventListener('click', () => {
        if (answers.some((a) => a < 0)) {
          showToast('Ответьте на все вопросы перед проверкой');
          return;
        }
        submitted = true;
        const missed = test.questions.filter((q, i) => answers[i] !== q.correctIndex);
        const rightCount = total - missed.length;
        recordBlockTestResult(state, block.id, rightCount, total, missed);
        refreshChrome();
        render();
      });
    } else {
      container.querySelector('#btn-retry-final').addEventListener('click', () => {
        answers.fill(-1);
        submitted = false;
        render();
        window.scrollTo({ top: 0, behavior: 'auto' });
      });
      container.querySelector('#btn-finish-final').addEventListener('click', () => {
        if (block.number < BLOCKS.length) setActiveBlock(`block-${block.number + 1}`);
        else setActiveBlock(null);
      });
    }
  }

  render();
}

// УРОВЕНЬ 3: Полноценный шаблон учебной темы (строго 9 частей)
function renderTopicDetail(container, topic, ctx) {
  const { state, setActiveLesson, setActiveBlockTest, refreshChrome, showToast } = ctx;
  const block = getBlockById(topic.blockId);
  const nextTopic = getNextTopic(topic.id);
  let hidePinyin = false;

  const existingQuiz = state.topicQuizResults[topic.id];
  const quizAnswers = new Array((topic.quiz || []).length).fill(-1);
  let quizSubmitted = false;
  let lastQuizSummary = null;

  const bookmarked = isTopicBookmarked(state, topic.id);

  container.innerHTML = `
    <div class="stack">
      <div class="row-between">
        <button type="button" class="btn btn-ghost btn-sm" id="btn-back-block-topics">
          ${icon('back', 15)} Блок ${block ? block.number : ''}
        </button>
        <div class="row">
          <button type="button" class="star-btn ${bookmarked ? 'active' : ''}" id="btn-topic-bookmark" title="Добавить правило в закладки">
            ${icon('bookmark', 14)} <span class="small" style="margin-left:4px">${bookmarked ? 'В закладках' : 'В закладки'}</span>
          </button>
        </div>
      </div>

      <!-- 1. НАЗВАНИЕ И ЦЕЛЬ ТЕМЫ -->
      <section class="card hero-card stack-sm" aria-label="Название и цель темы">
        <div class="row-between">
          <span class="tag tag-primary">Тема ${escapeHtml(topic.number)} · ${escapeHtml(block ? block.title : '')}</span>
          ${existingQuiz?.passed ? `<span class="status-badge status-done">${icon('check', 12)} Пройдено (${existingQuiz.bestPct}%)</span>` : ''}
        </div>
        <h2>${escapeHtml(topic.title)}</h2>
        <p class="muted">${escapeHtml(topic.goal)}</p>
        ${(topic.outcomes || []).length ? `
          <div class="card-soft stack-sm" style="margin-top:4px">
            <strong class="small">Чему вы научитесь в этой теме:</strong>
            <ul class="theory-list">
              ${topic.outcomes.map((o) => `<li>${escapeHtml(o)}</li>`).join('')}
            </ul>
          </div>
        ` : ''}
      </section>

      <!-- 2. ПОДРОБНЫЙ КОНСПЕКТ -->
      <section class="card stack" aria-label="Подробный конспект">
        <div class="row-between">
          <strong>Подробный конспект</strong>
          <span class="tag">Теория</span>
        </div>
        ${(topic.theory || []).map((sec) => `
          <div class="stack-sm">
            <strong style="font-size:15px">${escapeHtml(sec.heading)}</strong>
            ${(sec.paragraphs || []).map((p) => `<p class="theory-paragraph">${escapeHtml(p)}</p>`).join('')}
          </div>
        `).join('')}
      </section>

      <!-- 3. ПРИМЕРЫ С ОБЪЯСНЕНИЕМ И РАЗБОРОМ -->
      ${(topic.examples || []).length ? `
        <section class="card stack" aria-label="Примеры">
          <div class="row-between">
            <strong>Примеры и разбор</strong>
            <button type="button" class="btn btn-outline btn-sm" id="btn-toggle-topic-pinyin">
              ${icon('eye', 14)} Скрыть Pinyin
            </button>
          </div>
          <div class="stack">
            ${topic.examples.map((ex, idx) => `
              <div class="card-soft stack-sm">
                <div class="row-between" style="align-items:flex-start">
                  <div>
                    <div class="hanzi-md">${escapeHtml(ex.hanzi)}</div>
                    <div class="small topic-py-text" style="font-weight:700; margin-top:2px">${escapeHtml(ex.py)}</div>
                  </div>
                  <button type="button" class="btn btn-outline btn-sm" data-ex-say="${idx}" aria-label="Произнести пример">
                    ${icon('volume', 15)}
                  </button>
                </div>
                <div>${escapeHtml(ex.ru)}</div>
                ${ex.highlight ? `<div><span class="example-highlight">Правило: ${escapeHtml(ex.highlight)}</span></div>` : ''}
                ${(ex.breakdown || []).length ? `
                  <div class="breakdown-chips">
                    ${ex.breakdown.map((b) => `
                      <button type="button" class="breakdown-chip" style="cursor:pointer; font-family:inherit; color:var(--ink)" data-speak-text="${escapeHtml(b.hanzi)}" data-speak-py="${escapeHtml(b.py || '')}" title="Прослушать">
                        ${icon('volume', 11)} <b>${escapeHtml(b.hanzi)}</b>
                        <span class="topic-py-inline"> (${escapeHtml(b.py)})</span> — ${escapeHtml(b.ru)}
                      </button>
                    `).join('')}
                  </div>
                ` : ''}
              </div>
            `).join('')}
          </div>
        </section>
      ` : ''}

      <!-- 4. ТАБЛИЦЫ, СЛОВА, ДИАЛОГ И ВИЗУАЛЬНЫЕ МОДУЛИ -->
      ${(topic.tables || []).length ? `
        <section class="card stack" aria-label="Таблицы и схемы">
          <strong>Таблицы и схемы</strong>
          ${topic.tables.map((tbl) => `
            <div class="stack-sm">
              <div class="small muted"><strong>${escapeHtml(tbl.title)}</strong></div>
              <div class="topic-table-wrap">
                <table class="topic-table">
                  <thead>
                    <tr>${tbl.headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}<th style="width:42px"></th></tr>
                  </thead>
                  <tbody>
                    ${tbl.rows.map((row) => {
                      const cjkRowText = extractCjkAudioText(row.join(' / '));
                      return `
                        <tr>
                          ${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join('')}
                          <td>${cjkRowText ? `<button type="button" class="inline-play-btn" style="margin:0; padding:4px 7px" data-speak-text="${escapeHtml(cjkRowText)}" aria-label="Слушать строку">${icon('volume', 13)}</button>` : ''}</td>
                        </tr>
                      `;
                    }).join('')}
                  </tbody>
                </table>
              </div>
            </div>
          `).join('')}
        </section>
      ` : ''}

      <div id="topic-special-widgets" class="stack"></div>

      ${(topic.vocab || []).length ? `
        <section class="card stack" aria-label="Слова темы">
          <div class="row-between">
            <strong>Слова темы (${topic.vocab.length})</strong>
            <button type="button" class="btn btn-outline btn-sm" id="btn-add-all-vocab">
              ${icon('plus', 14)} Все в словарь
            </button>
          </div>
          <div class="stack-sm">
            ${topic.vocab.map((w, vi) => {
              const saved = state.notebookWords.some((nw) => nw.char === w.char && nw.py === w.py);
              return `
                <div class="card-soft stack-sm">
                  <div class="row-between">
                    <div>
                      <span class="hanzi-md tone-${w.tone || 1}">${escapeHtml(w.char)}</span>
                      <strong class="topic-py-text" style="margin-left:8px">${escapeHtml(w.py)}</strong>
                    </div>
                    <div class="row">
                      <button type="button" class="btn btn-outline btn-sm" data-vocab-say="${vi}" aria-label="Произнести слово">${icon('volume', 14)}</button>
                      <button type="button" class="btn ${saved ? 'btn-jade' : 'btn-outline'} btn-sm" data-vocab-save="${vi}">
                        ${saved ? `${icon('check', 13)} В словаре` : `${icon('plus', 13)} В словарь`}
                      </button>
                    </div>
                  </div>
                  <div><strong>${escapeHtml(w.ru)}</strong> ${w.breakdown ? `<span class="small muted">· ${escapeHtml(w.breakdown)}</span>` : ''}</div>
                  ${w.example ? `
                    <div class="row-between small muted" style="align-items:flex-start; gap:8px">
                      <span>${escapeHtml(w.example)} <span class="topic-py-inline">(${escapeHtml(w.examplePy || '')})</span> — ${escapeHtml(w.exampleRu || '')}</span>
                      <button type="button" class="inline-play-btn" style="margin:0; flex-shrink:0" data-speak-text="${escapeHtml(w.example)}" data-speak-py="${escapeHtml(w.examplePy || '')}" aria-label="Слушать пример">${icon('volume', 12)} Пример</button>
                    </div>
                  ` : ''}
                </div>
              `;
            }).join('')}
          </div>
        </section>
      ` : ''}

      ${topic.dialogue ? renderDialogueSectionHtml(topic.dialogue) : ''}

      <!-- 5. БЛОК «ЗАПОМНИ» -->
      ${(topic.remember || []).length ? `
        <section class="card stack-sm" aria-label="Запомни">
          <div class="row-between">
            <strong>Блок «Запомни»</strong>
            <span class="tag tag-jade">Главное</span>
          </div>
          <div class="theory-cheatsheet">
            <ul class="theory-list">
              ${topic.remember.map((r) => `<li>${escapeHtml(r)}</li>`).join('')}
            </ul>
          </div>
        </section>
      ` : ''}

      <!-- 6. ТИПИЧНЫЕ ОШИБКИ -->
      ${(topic.mistakes || []).length ? `
        <section class="card stack" aria-label="Типичные ошибки">
          <strong>Типичные ошибки новичков</strong>
          ${topic.mistakes.map((m) => {
            const cjkRight = extractCjkAudioText(m.right);
            return `
              <div class="mistake-card">
                <div class="mistake-wrong"><strong>Неправильно:</strong> ${escapeHtml(m.wrong)}</div>
                <div class="mistake-right row-between" style="gap:8px; align-items:flex-start">
                  <span><strong>Правильно:</strong> ${escapeHtml(m.right)}</span>
                  ${cjkRight ? `<button type="button" class="inline-play-btn" style="margin:0; flex-shrink:0" data-speak-text="${escapeHtml(cjkRight)}" aria-label="Слушать правильный вариант">${icon('volume', 12)}</button>` : ''}
                </div>
                ${m.why ? `<div class="small"><strong>Почему:</strong> ${escapeHtml(m.why)}</div>` : ''}
                ${m.tip ? `<div class="small muted"><strong>Как запомнить:</strong> ${escapeHtml(m.tip)}</div>` : ''}
              </div>
            `;
          }).join('')}
        </section>
      ` : ''}

      <!-- 7. ПРАКТИЧЕСКИЕ УПРАЖНЕНИЯ -->
      <section class="card stack" id="topic-exercises-section" aria-label="Практические упражнения">
        <div class="row-between">
          <strong>Практические упражнения</strong>
          <span class="tag">Тренировка</span>
        </div>
        <div id="topic-exercises-mount" class="stack"></div>
      </section>

      <!-- 8. КОНТРОЛЬНЫЙ ТЕСТ (ПРОВЕРКА ЗНАНИЙ) -->
      <section class="card stack" id="topic-quiz-section" aria-label="Контрольный тест">
        <div class="row-between">
          <strong>Проверка знаний по теме</strong>
          <span class="tag tag-primary">${(topic.quiz || []).length} вопросов</span>
        </div>
        <p class="small muted">Ответьте на контрольные вопросы (минимум 60% верных ответов), чтобы завершить тему и автоматически добавить её слова в «Мой словарь».</p>
        <div id="topic-quiz-mount" class="stack"></div>
      </section>

      <!-- 9. ИТОГ ТЕМЫ -->
      <section class="card hero-card stack" id="topic-summary-section" aria-label="Итог темы"></section>
    </div>
  `;

  container.querySelector('#btn-back-block-topics').addEventListener('click', () => {
    setActiveLesson(null);
  });

  // Закладки правил темы
  const bmBtn = container.querySelector('#btn-topic-bookmark');
  bmBtn.addEventListener('click', () => {
    const added = toggleBookmark(state, topic);
    bmBtn.classList.toggle('active', added);
    bmBtn.innerHTML = `${icon('bookmark', 14)} <span class="small" style="margin-left:4px">${added ? 'В закладках' : 'В закладки'}</span>`;
    showToast(added ? 'Правило добавлено в закладки' : 'Удалено из закладок');
  });

  // Переключатель скрытия Pinyin в примерах/словах/диалоге
  const togglePyBtn = container.querySelector('#btn-toggle-topic-pinyin');
  if (togglePyBtn) {
    togglePyBtn.addEventListener('click', () => {
      hidePinyin = !hidePinyin;
      container.querySelectorAll('.topic-py-text, .topic-py-inline').forEach((el) => {
        el.classList.toggle('hidden', hidePinyin);
      });
      togglePyBtn.innerHTML = hidePinyin ? `${icon('eyeOff', 14)} Показать Pinyin` : `${icon('eye', 14)} Скрыть Pinyin`;
    });
  }

  // Озвучка примеров
  container.querySelectorAll('[data-ex-say]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const ex = topic.examples[Number(btn.dataset.exSay)];
      if (ex) speakChinese(ex.hanzi, { speed: state.speed, pinyinHint: ex.py });
    });
  });

  // Озвучка и сохранение слов темы
  container.querySelectorAll('[data-vocab-say]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const w = topic.vocab[Number(btn.dataset.vocabSay)];
      if (w) speakChinese(w.char, { speed: state.speed, pinyinHint: w.py });
    });
  });

  container.querySelectorAll('[data-vocab-save]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const w = topic.vocab[Number(btn.dataset.vocabSave)];
      if (!w) return;
      const res = addWordToNotebook(state, { ...w, blockId: topic.blockId, topicId: topic.id });
      btn.className = 'btn btn-jade btn-sm';
      btn.innerHTML = `${icon('check', 13)} В словаре`;
      refreshChrome();
      showToast(res.added ? `«${w.char}» добавлено в словарь` : 'Слово уже в словаре');
    });
  });

  const addAllBtn = container.querySelector('#btn-add-all-vocab');
  if (addAllBtn) {
    addAllBtn.addEventListener('click', () => {
      let count = 0;
      (topic.vocab || []).forEach((w) => {
        const res = addWordToNotebook(state, { ...w, blockId: topic.blockId, topicId: topic.id });
        if (res.added) count += 1;
      });
      container.querySelectorAll('[data-vocab-save]').forEach((b) => {
        b.className = 'btn btn-jade btn-sm';
        b.innerHTML = `${icon('check', 13)} В словаре`;
      });
      refreshChrome();
      showToast(count > 0 ? `Добавлено новых слов: ${count}` : 'Все слова темы уже в словаре');
    });
  }

  // Диалог: озвучка и практическая ситуация
  if (topic.dialogue) {
    container.querySelectorAll('[data-dlg-say]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const line = topic.dialogue.lines[Number(btn.dataset.dlgSay)];
        if (line) speakChinese(line.hanzi, { speed: state.speed, pinyinHint: line.py });
      });
    });
    const revealDlgBtn = container.querySelector('#btn-reveal-dialogue-answer');
    const ansBox = container.querySelector('#dialogue-suggested-answer');
    if (revealDlgBtn && ansBox) {
      revealDlgBtn.addEventListener('click', () => {
        ansBox.classList.toggle('hidden');
      });
    }
    const sayAnsBtn = container.querySelector('#btn-say-dialogue-answer');
    if (sayAnsBtn && topic.dialogue.suggestedAnswer) {
      sayAnsBtn.addEventListener('click', () => {
        speakChinese(topic.dialogue.suggestedAnswer.hanzi, {
          speed: state.speed,
          pinyinHint: topic.dialogue.suggestedAnswer.py
        });
      });
    }
  }

  // Специализированные интерактивные виджеты (артикуляция, pitch-lab, прописи, ключи и т.д.)
  mountSpecialTopicWidgets(
    container.querySelector('#topic-special-widgets'),
    topic,
    container._cleanups,
    state,
    showToast,
    refreshChrome
  );

  // Озвучка любых элементов с data-speak-text (таблицы, разборы, примеры слов, ошибки, ключи и правила черт)
  container.querySelectorAll('[data-speak-text]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const txt = btn.dataset.speakText;
      if (txt) speakChinese(txt, { speed: state.speed, pinyinHint: btn.dataset.speakPy || null });
    });
  });

  // Часть 7: Интерактивные упражнения
  renderTopicExercises(container.querySelector('#topic-exercises-mount'), topic.exercises || [], state, showToast);

  // Часть 8 и 9: Тест и Итог темы
  const quizMount = container.querySelector('#topic-quiz-mount');
  const summaryMount = container.querySelector('#topic-summary-section');

  function renderQuizAndSummary() {
    const questions = topic.quiz || [];
    let score = 0;
    const missed = [];
    if (quizSubmitted) {
      questions.forEach((q, idx) => {
        if (quizAnswers[idx] === q.correctIndex) score += 1;
        else missed.push(q);
      });
    }

    quizMount.innerHTML = `
      ${questions.map((q, qi) => {
        const picked = quizAnswers[qi];
        const isRight = quizSubmitted && picked === q.correctIndex;
        return `
          <div class="card-soft stack-sm">
            <div class="row-between">
              <span class="small muted"><strong>Вопрос ${qi + 1} из ${questions.length}</strong></span>
              ${q.audio ? `<button type="button" class="btn btn-outline btn-sm" data-tq-audio="${escapeHtml(q.audio)}">${icon('volume', 14)} Аудио</button>` : ''}
            </div>
            <strong>${escapeHtml(q.prompt)}</strong>
            <div class="stack-sm">
              ${q.options.map((opt, oi) => {
                let cls = 'btn btn-outline btn-sm';
                if (!quizSubmitted && picked === oi) cls = 'btn btn-primary btn-sm';
                if (quizSubmitted) {
                  if (oi === q.correctIndex) cls = 'btn btn-jade btn-sm';
                  else if (picked === oi) cls = 'btn btn-danger btn-sm';
                }
                return `
                  <button type="button" class="${cls}" style="justify-content:flex-start; text-align:left" data-tq-idx="${qi}" data-tq-opt="${oi}" ${quizSubmitted ? 'disabled' : ''}>
                    ${escapeHtml(opt)}
                  </button>
                `;
              }).join('')}
            </div>
            ${quizSubmitted ? `
              <div class="small" style="color:${isRight ? 'var(--jade)' : 'var(--danger)'}">
                <strong>${isRight ? 'Верно.' : 'Неверно.'}</strong> ${escapeHtml(q.explain || '')}
              </div>
            ` : ''}
          </div>
        `;
      }).join('')}

      ${!quizSubmitted ? `
        <button type="button" class="btn btn-primary btn-block" id="btn-submit-topic-quiz">
          Проверить тест и завершить тему
        </button>
      ` : `
        <div class="row-between">
          <strong>Итог теста: ${score} из ${questions.length} (${lastQuizSummary ? lastQuizSummary.pct : 0}%)</strong>
          <button type="button" class="btn btn-outline btn-sm" id="btn-retry-topic-quiz">Пройти заново</button>
        </div>
      `}
    `;

    quizMount.querySelectorAll('[data-tq-audio]').forEach((btn) => {
      btn.addEventListener('click', () => speakChinese(btn.dataset.tqAudio, { speed: state.speed }));
    });

    if (!quizSubmitted) {
      quizMount.querySelectorAll('[data-tq-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          quizAnswers[Number(btn.dataset.tqIdx)] = Number(btn.dataset.tqOpt);
          renderQuizAndSummary();
        });
      });

      quizMount.querySelector('#btn-submit-topic-quiz').addEventListener('click', () => {
        if (quizAnswers.some((a) => a < 0)) {
          showToast('Ответьте на все вопросы теста');
          return;
        }
        quizSubmitted = true;
        const wrongItems = questions.filter((q, i) => quizAnswers[i] !== q.correctIndex);
        const rightCount = questions.length - wrongItems.length;
        lastQuizSummary = recordTopicQuizResult(state, topic, rightCount, questions.length, wrongItems);
        refreshChrome();
        renderQuizAndSummary();
        if (lastQuizSummary.passed) {
          showToast(`Тема пройдена! ${lastQuizSummary.autoAddedCount > 0 ? `+${lastQuizSummary.autoAddedCount} сл. в словарь` : ''}`);
        } else {
          showToast(`Набрано ${lastQuizSummary.pct}%. Повторите ошибки (нужно 60%+).`);
        }
      });
    } else {
      quizMount.querySelector('#btn-retry-topic-quiz').addEventListener('click', () => {
        quizAnswers.fill(-1);
        quizSubmitted = false;
        lastQuizSummary = null;
        renderQuizAndSummary();
      });
    }

    // Часть 9: ИТОГ ТЕМЫ
    const topicResult = state.topicQuizResults[topic.id];
    const isPassed = Boolean(topicResult?.passed);
    const sameBlockNext = nextTopic && nextTopic.blockId === topic.blockId;

    summaryMount.innerHTML = `
      <div class="row-between">
        <strong>Итог темы ${escapeHtml(topic.number)}</strong>
        ${isPassed
          ? `<span class="status-badge status-done">${icon('check', 12)} Тема зачтена (${topicResult.bestPct}%)</span>`
          : `<span class="status-badge status-idle">Тест не сдан</span>`}
      </div>
      ${(topic.summary?.learned || []).length ? `
        <div class="stack-sm">
          <div class="small"><strong>Что изучено:</strong></div>
          <ul class="theory-list">
            ${topic.summary.learned.map((l) => `<li>${escapeHtml(l)}</li>`).join('')}
          </ul>
        </div>
      ` : ''}
      ${(topic.summary?.skills || []).length ? `
        <div class="stack-sm">
          <div class="small"><strong>Приобретённые навыки:</strong></div>
          <ul class="theory-list">
            ${topic.summary.skills.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}
          </ul>
        </div>
      ` : ''}
      ${(topic.vocab || []).length ? `
        <div class="small muted">
          <strong>Слова для повторения:</strong> ${(topic.vocab || []).map((v) => `${v.char} (${v.py})`).join(', ')}
        </div>
      ` : ''}
      ${quizSubmitted && missed.length ? `
        <div class="small" style="color:var(--danger)">
          Ошибки теста (${missed.length}) сохранены в разделе «Тренажёры → Повторение ошибок».
        </div>
      ` : ''}
      <div class="stack-sm" style="margin-top:4px">
        ${isPassed ? `
          <div class="small" style="color:var(--jade)">Можно переходить к следующему этапу!</div>
          <div class="grid-2">
            <button type="button" class="btn btn-outline" id="btn-summary-back-block">К списку тем блока</button>
            ${sameBlockNext ? `
              <button type="button" class="btn btn-primary" id="btn-summary-next-topic">Следующая тема ${icon('arrowRight', 15)}</button>
            ` : `
              <button type="button" class="btn btn-primary" id="btn-summary-block-final">Итоговый тест блока ${icon('arrowRight', 15)}</button>
            `}
          </div>
        ` : `
          <div class="small muted">Чтобы разблокировать переход к следующей теме отсюда, завершите проверку знаний (шаг 8) на 60% и выше.</div>
          <button type="button" class="btn btn-outline btn-block" disabled>
            ${icon('lock', 14)} Следующая тема →
          </button>
        `}
      </div>
    `;

    const backBlkBtn = summaryMount.querySelector('#btn-summary-back-block');
    if (backBlkBtn) backBlkBtn.addEventListener('click', () => setActiveLesson(null));

    const nextTopicBtn = summaryMount.querySelector('#btn-summary-next-topic');
    if (nextTopicBtn && nextTopic) nextTopicBtn.addEventListener('click', () => setActiveLesson(nextTopic.id));

    const blockFinalBtn = summaryMount.querySelector('#btn-summary-block-final');
    if (blockFinalBtn && block) blockFinalBtn.addEventListener('click', () => setActiveBlockTest(block.id));
  }

  renderQuizAndSummary();
}

function renderDialogueSectionHtml(dialogue) {
  return `
    <section class="card stack" aria-label="Диалог и разговорная практика">
      <div class="row-between">
        <strong>${escapeHtml(dialogue.title || 'Живой диалог')}</strong>
        <span class="tag">Контекст</span>
      </div>
      <div class="stack-sm">
        ${(dialogue.lines || []).map((line, idx) => `
          <div class="card-soft stack-sm">
            <div class="row-between">
              <span class="small"><strong>${escapeHtml(line.speaker)}</strong></span>
              <button type="button" class="btn btn-outline btn-sm" data-dlg-say="${idx}">${icon('volume', 14)} Реплика</button>
            </div>
            <div class="hanzi-md">${escapeHtml(line.hanzi)}</div>
            <div class="small topic-py-text" style="font-weight:600">${escapeHtml(line.py)}</div>
            <div class="small">${escapeHtml(line.ru)}</div>
            ${line.note ? `<div class="small muted">Разбор: ${escapeHtml(line.note)}</div>` : ''}
          </div>
        `).join('')}
      </div>
      ${dialogue.situationPrompt ? `
        <div class="theory-cheatsheet stack-sm">
          <strong>Практическая ситуация (попробуйте ответить сами):</strong>
          <p class="small" style="margin:0">${escapeHtml(dialogue.situationPrompt)}</p>
          ${dialogue.suggestedAnswer ? `
            <div>
              <button type="button" class="btn btn-outline btn-sm" id="btn-reveal-dialogue-answer">Показать пример ответа</button>
            </div>
            <div id="dialogue-suggested-answer" class="hidden card-soft stack-sm">
              <div class="row-between">
                <span class="hanzi-md">${escapeHtml(dialogue.suggestedAnswer.hanzi)}</span>
                <button type="button" class="btn btn-outline btn-sm" id="btn-say-dialogue-answer">${icon('volume', 14)}</button>
              </div>
              <div class="small topic-py-text"><strong>${escapeHtml(dialogue.suggestedAnswer.py)}</strong></div>
              <div class="small muted">${escapeHtml(dialogue.suggestedAnswer.ru)}</div>
            </div>
          ` : ''}
        </div>
      ` : ''}
    </section>
  `;
}

// Встраиваемые интерактивные лаборатории для Блоков 1 и 4
function mountSpecialTopicWidgets(mount, topic, cleanups, state, showToast, refreshChrome) {
  if (!topic.interactiveWidget && !topic.extraWidget) return;

  const widgets = [topic.interactiveWidget, topic.extraWidget].filter(Boolean);

  widgets.forEach((wType) => {
    const slot = document.createElement('div');
    mount.appendChild(slot);

    if (wType === 'articulation') {
      slot.className = 'card stack';
      slot.innerHTML = `
        <strong>Интерактивные схемы: положение языка и губ</strong>
        <p class="small muted">Переключайте вкладки, чтобы увидеть разрез речевого аппарата и сразу услышать звук.</p>
        <div id="w-articulation"></div>
      `;
      mountArticulationGuide(slot.querySelector('#w-articulation'), { getSpeed: () => state.speed });
    } else if (wType === 'initials') {
      let selectedGroupId = PINYIN_INITIAL_GROUPS[0].id;
      let selectedItem = PINYIN_INITIAL_GROUPS[0].items[0];
      slot.className = 'card stack';
      slot.innerHTML = `
        <div class="row-between">
          <strong>Интерактивная таблица 21 инициали (声母)</strong>
          <span class="tag">汉语拼音</span>
        </div>
        <div class="row wrap" id="w-init-tabs">
          ${PINYIN_INITIAL_GROUPS.map((g) => `<button type="button" class="chip ${g.id === selectedGroupId ? 'active' : ''}" data-gid="${g.id}">${escapeHtml(g.name.split(' ')[0])}</button>`).join('')}
        </div>
        <div id="w-init-grid" class="stack-sm"></div>
        <div id="w-init-detail" class="card-soft stack-sm"></div>
      `;

      const gBox = slot.querySelector('#w-init-grid');
      const dBox = slot.querySelector('#w-init-detail');
      const drawInit = () => {
        const grp = PINYIN_INITIAL_GROUPS.find((g) => g.id === selectedGroupId);
        gBox.innerHTML = `
          <div class="small"><strong>${escapeHtml(grp.name)}</strong> · ${escapeHtml(grp.place)}</div>
          <div class="grid-4">
            ${grp.items.map((item) => `
              <button type="button" class="syllable-btn ${selectedItem.py === item.py ? 'selected' : ''}" data-ipy="${item.py}">
                <strong>${item.py}</strong>
                <span>${item.sample} · ${item.hanzi}</span>
              </button>
            `).join('')}
          </div>
        `;
        gBox.querySelectorAll('[data-ipy]').forEach((b) => {
          b.addEventListener('click', () => {
            selectedItem = grp.items.find((x) => x.py === b.dataset.ipy);
            playSyllable(selectedItem.callKey, state.speed);
            drawInit();
          });
        });
        dBox.innerHTML = `
          <div><span class="hanzi-md">${selectedItem.hanzi}</span> <strong style="margin-left:8px">${selectedItem.sample}</strong> <span class="muted">(${selectedItem.meaning})</span></div>
          <p class="small" style="margin:0">${escapeHtml(selectedItem.guide)}</p>
          <div class="grid-2">
            <button type="button" class="btn btn-primary btn-sm" id="w-say-icall">${icon('volume', 14)} Звук «${selectedItem.py}»</button>
            <button type="button" class="btn btn-outline btn-sm" id="w-say-isample">${icon('volume', 14)} Слог: ${selectedItem.sample}</button>
          </div>
        `;
        dBox.querySelector('#w-say-icall').addEventListener('click', () => playSyllable(selectedItem.callKey, state.speed));
        dBox.querySelector('#w-say-isample').addEventListener('click', () => playSyllable(selectedItem.sampleKey, state.speed));
      };
      slot.querySelector('#w-init-tabs').addEventListener('click', (e) => {
        const b = e.target.closest('[data-gid]');
        if (!b) return;
        selectedGroupId = b.dataset.gid;
        selectedItem = PINYIN_INITIAL_GROUPS.find((g) => g.id === selectedGroupId).items[0];
        slot.querySelectorAll('#w-init-tabs .chip').forEach((c) => c.classList.remove('active'));
        b.classList.add('active');
        drawInit();
      });
      drawInit();
    } else if (wType === 'finals') {
      slot.className = 'card stack';
      slot.innerHTML = `
        <strong>Интерактивные финали (韵母) и звуковые пары</strong>
        ${PINYIN_FINALS.map((grp) => `
          <div class="stack-sm">
            <div class="small muted"><strong>${escapeHtml(grp.group)}</strong></div>
            <div class="grid-3">
              ${grp.items.map((f) => `
                <button type="button" class="syllable-btn" data-fkey="${f.key}" data-fsample="${f.sample}" title="${escapeHtml(f.desc)}">
                  <strong>${escapeHtml(f.py)}</strong>
                  <span>${escapeHtml(f.sample)}</span>
                </button>
              `).join('')}
            </div>
          </div>
        `).join('')}
        <div class="small muted" id="w-final-hint">Нажмите на любую финаль, чтобы услышать произношение и увидеть подсказку.</div>
        ${RUSSIAN_PHONETIC_TRAPS.map((t) => `
          <div class="card-soft stack-sm">
            <strong class="small">${escapeHtml(t.title)}</strong>
            <div class="grid-2">
              <button type="button" class="btn btn-outline btn-sm" data-ft-say="${t.pairA.py}">${icon('volume', 14)} ${t.pairA.py} (${t.pairA.hanzi})</button>
              <button type="button" class="btn btn-outline btn-sm" data-ft-say="${t.pairB.py}">${icon('volume', 14)} ${t.pairB.py} (${t.pairB.hanzi})</button>
            </div>
          </div>
        `).join('')}
      `;
      slot.querySelectorAll('[data-fkey]').forEach((b) => {
        b.addEventListener('click', () => {
          slot.querySelector('#w-final-hint').textContent = `${b.dataset.fsample}: ${b.title}`;
          playSyllable(b.dataset.fkey, state.speed);
        });
      });
      slot.querySelectorAll('[data-ft-say]').forEach((b) => {
        b.addEventListener('click', () => speakChinese(b.dataset.ftSay, { speed: state.speed }));
      });
    } else if (wType === 'pitch-lab') {
      slot.className = 'card stack';
      slot.innerHTML = `
        <div class="row-between">
          <strong>Интерактивная визуализация тонов (шкала Чжао и микрофон)</strong>
          <span class="tag tag-jade">五度标记法</span>
        </div>
        <div id="w-pitch-mount"></div>
      `;
      const stop = createPitchLab(slot.querySelector('#w-pitch-mount'), {
        onTonePracticed: () => {
          addXp(state, 3, 'phonetics', 4);
          refreshChrome();
        }
      });
      cleanups.push(stop);
    } else if (wType === 'quartets') {
      let qi = 0;
      slot.className = 'card stack';
      slot.innerHTML = `
        <strong>Сравнение квартетов тонов на слух</strong>
        <div class="row wrap" id="w-qt-tabs">
          ${TONE_QUARTETS.map((q, i) => `<button type="button" class="chip ${i === 0 ? 'active' : ''}" data-qi="${i}">Слог ${q.base}</button>`).join('')}
        </div>
        <div class="grid-2" id="w-qt-grid"></div>
      `;
      const qGrid = slot.querySelector('#w-qt-grid');
      const drawQ = () => {
        const q = TONE_QUARTETS[qi];
        qGrid.innerHTML = q.items.map((item) => `
          <button type="button" class="syllable-btn" data-qpy="${item.py}">
            <span class="hanzi-md tone-${item.tone}">${item.hanzi}</span>
            <strong class="tone-${item.tone}">${item.py}</strong>
            <span>${item.tone}-й тон · ${item.meaning}</span>
          </button>
        `).join('');
        qGrid.querySelectorAll('[data-qpy]').forEach((b) => {
          b.addEventListener('click', () => speakChinese(b.dataset.qpy, { speed: state.speed }));
        });
      };
      slot.querySelector('#w-qt-tabs').addEventListener('click', (e) => {
        const b = e.target.closest('[data-qi]');
        if (!b) return;
        qi = Number(b.dataset.qi);
        slot.querySelectorAll('#w-qt-tabs .chip').forEach((c) => c.classList.remove('active'));
        b.classList.add('active');
        drawQ();
      });
      drawQ();
    } else if (wType === 'tone-matrix') {
      let sel = TONE_PAIRS_MATRIX[1];
      slot.className = 'card stack';
      slot.innerHTML = `
        <div class="row-between">
          <strong>Интерактивная матрица 20 пар тонов (4 × 5)</strong>
          <span class="tag">Сандхи и связки</span>
        </div>
        <div class="tone-matrix" id="w-matrix">
          ${TONE_PAIRS_MATRIX.map((p, i) => `
            <button type="button" class="matrix-cell ${i === 1 ? 'selected' : ''}" data-mi="${i}">
              <span class="pair-code">${p.t1}+${p.t2}</span>
              <span class="hanzi">${p.hanzi}</span>
            </button>
          `).join('')}
        </div>
        <div class="card-soft stack-sm" id="w-matrix-detail"></div>
        ${TONE_SANDHI_RULES.map((r) => `
          <div class="card-soft stack-sm">
            <strong class="small">${escapeHtml(r.title)}</strong>
            <div class="row-between">
              <span class="small"><b class="hanzi-md">${r.example}</b> · ${r.written} → <b>${r.spoken}</b></span>
              <button type="button" class="btn btn-outline btn-sm" data-msay="${r.example}">${icon('volume', 14)}</button>
            </div>
          </div>
        `).join('')}
      `;
      const mDet = slot.querySelector('#w-matrix-detail');
      const drawDet = () => {
        mDet.innerHTML = `
          <div class="row-between">
            <div><span class="hanzi-md">${sel.hanzi}</span> <strong style="margin-left:8px">${sel.py}</strong> — ${sel.meaning}</div>
            <span class="tag tag-primary">${sel.t1}+${sel.t2}</span>
          </div>
          <div class="small muted">${sel.note}</div>
          <div class="grid-2">
            <button type="button" class="btn btn-primary btn-sm" id="w-m-play">${icon('volume', 14)} Произнести</button>
            <button type="button" class="btn btn-outline btn-sm" id="w-m-save">${icon('plus', 14)} В словарь</button>
          </div>
        `;
        mDet.querySelector('#w-m-play').addEventListener('click', () => speakChinese(sel.hanzi, { speed: state.speed, pinyinHint: sel.py }));
        mDet.querySelector('#w-m-save').addEventListener('click', () => {
          const res = addWordToNotebook(state, { char: sel.hanzi, py: sel.py, tone: sel.t1, ru: sel.meaning, blockId: topic.blockId, topicId: topic.id, mnemonic: sel.note });
          refreshChrome();
          showToast(res.added ? `«${sel.hanzi}» добавлено в словарь` : 'Уже в словаре');
        });
      };
      slot.querySelector('#w-matrix').addEventListener('click', (e) => {
        const c = e.target.closest('[data-mi]');
        if (!c) return;
        sel = TONE_PAIRS_MATRIX[Number(c.dataset.mi)];
        slot.querySelectorAll('#w-matrix .matrix-cell').forEach((x) => x.classList.remove('selected'));
        c.classList.add('selected');
        drawDet();
        speakChinese(sel.hanzi, { speed: state.speed, pinyinHint: sel.py });
      });
      slot.querySelectorAll('[data-msay]').forEach((b) => {
        b.addEventListener('click', () => speakChinese(b.dataset.msay, { speed: state.speed }));
      });
      drawDet();
    } else if (wType === 'hanzi-pad') {
      slot.className = 'card stack';
      slot.innerHTML = `
        <strong>Интерактивный тренажёр порядка черт (сетка 田字格)</strong>
        <div id="w-hanzi-mount"></div>
        <div class="card-soft stack-sm">
          <strong class="small">6 правил порядка написания:</strong>
          ${STROKE_ORDER_RULES.map((r) => `
            <div class="small row-between">
              <span>${escapeHtml(r.rule)}</span>
              <button type="button" class="inline-play-btn" style="margin:0" data-speak-text="${escapeHtml(r.ex)}">${icon('volume', 12)} <b>${r.ex} (${r.py})</b></button>
            </div>
          `).join('')}
        </div>
      `;
      const stopPad = createHanziPad(slot.querySelector('#w-hanzi-mount'), {
        speed: state.speed,
        onCharacterPracticed: (char) => {
          addStudiedHanzi(state, char);
          addXp(state, 4, 'hanzi', 6);
          refreshChrome();
        }
      });
      cleanups.push(stopPad);
    } else if (wType === 'radicals-grid') {
      slot.className = 'card stack';
      slot.innerHTML = `
        <div class="row-between">
          <strong>Справочник ключевых радикалов (${KEY_RADICALS.length})</strong>
          <span class="tag">部首</span>
        </div>
        <div class="grid-2">
          ${KEY_RADICALS.map((r) => {
            const cjkEx = extractCjkAudioText(r.examples);
            return `
              <div class="card-soft stack-sm" style="padding:10px">
                <div class="row-between">
                  <span class="hanzi-md">${escapeHtml(r.rad)}</span>
                  ${cjkEx ? `<button type="button" class="inline-play-btn" style="margin:0" data-speak-text="${escapeHtml(cjkEx)}" aria-label="Слушать примеры">${icon('volume', 12)} ${escapeHtml(r.py)}</button>` : `<span class="small muted"><b>${escapeHtml(r.py)}</b></span>`}
                </div>
                <div class="small"><strong>${escapeHtml(r.name)}</strong> — ${escapeHtml(r.meaning)}</div>
                <div class="small muted">${escapeHtml(r.examples)}</div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }
  });
}

// Часть 7: Разные типы интерактивных упражнений (choice, order, match)
function renderTopicExercises(mount, exercises, state, showToast) {
  if (!exercises || exercises.length === 0) {
    mount.innerHTML = '<div class="small muted">Переходите к контрольному тесту ниже.</div>';
    return;
  }

  mount.innerHTML = '';

  exercises.forEach((ex, idx) => {
    const box = document.createElement('div');
    box.className = 'card-soft stack-sm';
    mount.appendChild(box);

    if (ex.type === 'choice') {
      let picked = -1;
      const draw = () => {
        const done = picked >= 0;
        const ok = picked === ex.answer;
        box.innerHTML = `
          <div class="row-between">
            <span class="small muted">Упражнение ${idx + 1} · Выбор ответа</span>
            ${ex.audio ? `<button type="button" class="btn btn-outline btn-sm" id="ex-say-${idx}">${icon('volume', 14)} Аудио</button>` : ''}
          </div>
          <strong class="small">${escapeHtml(ex.prompt)}</strong>
          <div class="stack-sm">
            ${ex.options.map((opt, oi) => {
              let cls = 'btn btn-outline btn-sm';
              if (done) {
                if (oi === ex.answer) cls = 'btn btn-jade btn-sm';
                else if (picked === oi) cls = 'btn btn-danger btn-sm';
              }
              return `<button type="button" class="${cls}" style="justify-content:flex-start; text-align:left" data-ex-opt="${oi}" ${done ? 'disabled' : ''}>${escapeHtml(opt)}</button>`;
            }).join('')}
          </div>
          ${done ? `<div class="small" style="color:${ok ? 'var(--jade)' : 'var(--danger)'}"><strong>${ok ? 'Верно!' : 'Неточно.'}</strong> ${escapeHtml(ex.explain || '')}</div>` : ''}
        `;
        const audioBtn = box.querySelector(`#ex-say-${idx}`);
        if (audioBtn) audioBtn.addEventListener('click', () => speakChinese(ex.audio, { speed: state.speed }));
        if (!done) {
          box.querySelectorAll('[data-ex-opt]').forEach((b) => {
            b.addEventListener('click', () => {
              picked = Number(b.dataset.exOpt);
              draw();
            });
          });
        }
      };
      draw();
    } else if (ex.type === 'order') {
      const bank = (ex.tiles || []).map((t, i) => ({ ...t, _id: `${idx}-${i}` }));
      let picked = [];
      let checked = false;
      const draw = () => {
        const pickedSet = new Set(picked.map((p) => p._id));
        const userStr = picked.map((p) => p.char).join('');
        const targetStr = (ex.answer || []).join('');
        const ok = checked && userStr === targetStr;

        box.innerHTML = `
          <span class="small muted">Упражнение ${idx + 1} · Сборка предложения</span>
          <strong class="small">${escapeHtml(ex.prompt)}</strong>
          <div class="sentence-dropzone">
            ${picked.length === 0
              ? '<span class="small muted">Нажимайте на слова ниже по порядку...</span>'
              : picked.map((p, pi) => `<button type="button" class="word-tile picked" data-rem="${pi}">${escapeHtml(p.char)} <span class="small">${escapeHtml(p.py)}</span></button>`).join('')}
          </div>
          <div class="row wrap">
            ${bank.map((t, bi) => `<button type="button" class="word-tile" data-add="${bi}" ${pickedSet.has(t._id) || checked ? 'disabled' : ''}>${escapeHtml(t.char)} <span class="small muted">${escapeHtml(t.py)}</span></button>`).join('')}
          </div>
          <div class="grid-2">
            <button type="button" class="btn btn-outline btn-sm" id="ord-reset-${idx}">Сбросить</button>
            <button type="button" class="btn btn-primary btn-sm" id="ord-check-${idx}" ${picked.length === 0 || checked ? 'disabled' : ''}>Проверить</button>
          </div>
          ${checked ? `<div class="small" style="color:${ok ? 'var(--jade)' : 'var(--danger)'}"><strong>${ok ? 'Правильно!' : 'Порядок другой.'}</strong> Верный вариант: <b>${escapeHtml(targetStr)}</b></div>` : ''}
        `;

        box.querySelectorAll('[data-add]').forEach((b) => {
          b.addEventListener('click', () => {
            const tile = bank[Number(b.dataset.add)];
            picked.push(tile);
            speakChinese(tile.char, { speed: state.speed, pinyinHint: tile.py });
            draw();
          });
        });
        box.querySelectorAll('[data-rem]').forEach((b) => {
          b.addEventListener('click', () => {
            if (checked) return;
            picked.splice(Number(b.dataset.rem), 1);
            draw();
          });
        });
        box.querySelector(`#ord-reset-${idx}`).addEventListener('click', () => {
          picked = [];
          checked = false;
          draw();
        });
        box.querySelector(`#ord-check-${idx}`).addEventListener('click', () => {
          checked = true;
          speakChinese(targetStr, { speed: state.speed });
          draw();
        });
      };
      draw();
    } else if (ex.type === 'match') {
      const pairs = ex.pairs || [];
      const leftItems = pairs.map((p, i) => ({ idx: i, text: p.left }));
      const rightItems = pairs.map((p, i) => ({ idx: i, text: p.right }));
      // Детерминированная перестановка правого столбца для визуальной проверки
      if (rightItems.length > 1) {
        rightItems.push(rightItems.shift());
      }
      let selLeft = null;
      const matched = new Set();

      const draw = () => {
        box.innerHTML = `
          <span class="small muted">Упражнение ${idx + 1} · Сопоставление пар</span>
          <strong class="small">${escapeHtml(ex.prompt)}</strong>
          <div class="match-grid">
            <div class="stack-sm">
              ${leftItems.map((l) => `
                <button type="button" class="match-btn ${matched.has(l.idx) ? 'matched' : selLeft === l.idx ? 'selected' : ''}" data-ml="${l.idx}" ${matched.has(l.idx) ? 'disabled' : ''}>
                  ${escapeHtml(l.text)}
                </button>
              `).join('')}
            </div>
            <div class="stack-sm">
              ${rightItems.map((r) => `
                <button type="button" class="match-btn ${matched.has(r.idx) ? 'matched' : ''}" data-mr="${r.idx}" ${matched.has(r.idx) ? 'disabled' : ''}>
                  ${escapeHtml(r.text)}
                </button>
              `).join('')}
            </div>
          </div>
          ${matched.size === pairs.length ? `<div class="small" style="color:var(--jade)"><strong>Все пары соединены верно!</strong></div>` : '<div class="small muted">Выберите элемент слева, затем подходящее значение справа.</div>'}
        `;

        box.querySelectorAll('[data-ml]').forEach((b) => {
          b.addEventListener('click', () => {
            selLeft = Number(b.dataset.ml);
            draw();
          });
        });

        box.querySelectorAll('[data-mr]').forEach((b) => {
          b.addEventListener('click', () => {
            if (selLeft === null) {
              showToast('Сначала выберите элемент в левом столбце');
              return;
            }
            const mrIdx = Number(b.dataset.mr);
            if (mrIdx === selLeft) {
              matched.add(mrIdx);
              selLeft = null;
              draw();
            } else {
              selLeft = null;
              showToast('Пара не совпадает — попробуйте ещё');
              draw();
            }
          });
        });
      };
      draw();
    }
  });
}
