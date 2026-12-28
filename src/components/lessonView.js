// Сфокусированный пошаговый урок (Один экран — одна задача) + Итоговая проверка модуля
// Сохраняет 100% контента всех 74 тем и всех 11 интерактивных виджетов.

import {
  BLOCKS,
  TOPICS,
  BLOCK_FINAL_TESTS,
  getBlockById,
  getTopicById,
  getNextTopic,
  PINYIN_INITIAL_GROUPS,
  PINYIN_FINALS,
  RUSSIAN_PHONETIC_TRAPS,
  TONE_QUARTETS,
  TONE_PAIRS_MATRIX,
  TONE_SANDHI_RULES,
  STROKE_ORDER_RULES,
  KEY_RADICALS
} from '../data/curriculum.js';
import {
  saveState,
  completeTopic,
  recordActivity,
  toggleFavoriteWord,
  enrollWordInSrs
} from '../storage.js';
import { createPitchLab } from './pitchLab.js';
import { createHanziPad } from './hanziPad.js';
import { mountArticulationGuide } from './articulationGuide.js';
import { mountSyllableBuilder, mountRandomSyllables, mountReadingDrills } from './phoneticsLab.js';
import { icon } from '../icons.js';
import {
  escapeHtml,
  extractCjkAudioText,
  highlightInlineCjkHtml,
  getToneMeta,
  pluralizeRu,
  triggerSpeakWithFeedback
} from '../ui.js';

function runContainerCleanups(container) {
  if (Array.isArray(container._cleanups)) {
    container._cleanups.forEach((fn) => {
      try { if (typeof fn === 'function') fn(); } catch (_) {}
    });
  }
  container._cleanups = [];
}

function buildLessonStages(topic) {
  const stages = [];
  stages.push({ id: 'intro', label: 'Теория' });

  const hasPracticeMaterial =
    (topic.soundCards || []).length > 0 ||
    (topic.vocab || []).length > 0 ||
    (topic.examples || []).length > 0 ||
    (topic.tables || []).length > 0 ||
    Boolean(topic.dialogue) ||
    Boolean(topic.interactiveWidget) ||
    Boolean(topic.extraWidget);

  if (hasPracticeMaterial) {
    stages.push({ id: 'material', label: (topic.vocab || []).length ? 'Слова и примеры' : 'Звуки и примеры' });
  }

  if ((topic.remember || []).length > 0 || (topic.mistakes || []).length > 0) {
    stages.push({ id: 'keynotes', label: 'Запомни' });
  }

  if ((topic.exercises || []).length > 0) {
    stages.push({ id: 'exercises', label: 'Практика' });
  }

  if ((topic.quiz || []).length > 0) {
    stages.push({ id: 'quiz', label: 'Проверка' });
  }

  stages.push({ id: 'summary', label: 'Итог' });
  return stages;
}

export function renderLessonPlayer(container, ctx) {
  runContainerCleanups(container);

  if (ctx.activeBlockTestId) {
    renderBlockFinalTestView(container, ctx);
    return;
  }

  const topic = getTopicById(ctx.activeLessonId) || TOPICS[0];
  renderFocusedTopic(container, topic, ctx);
}

function renderFocusedTopic(container, topic, ctx) {
  const {
    state,
    openLesson,
    openBlockTest,
    exitLesson,
    showToast,
    refreshChrome,
    toggleSpeed
  } = ctx;

  const block = getBlockById(topic.blockId);
  const nextTopic = getNextTopic(topic.id);
  const stages = buildLessonStages(topic);
  let stageIndex = 0;
  let hidePinyin = false;
  let completionMeta = null;

  const quizAnswers = new Array((topic.quiz || []).length).fill(-1);
  let quizSubmitted = false;

  function renderTopBar() {
    const pct = Math.round(((stageIndex + 1) / stages.length) * 100);
    return `
      <header class="lesson-topbar" aria-label="Панель урока">
        <div class="lesson-topbar-row">
          <button type="button" class="icon-btn icon-btn-outline" id="lesson-exit-btn" aria-label="Выйти из урока на карту курса">
            ${icon('close', 18)}
          </button>
          <div style="flex:1; min-inline-size:0" class="stack-sm">
            <div class="row-between caption">
              <span>Урок ${escapeHtml(topic.number)} · ${escapeHtml(stages[stageIndex].label)}</span>
              <strong class="tabular">${stageIndex + 1} / ${stages.length}</strong>
            </div>
            <div class="progress-track" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Прогресс урока">
              <div class="progress-fill ${stageIndex === stages.length - 1 ? 'jade' : ''}" style="inline-size:${pct}%"></div>
            </div>
          </div>
          <button type="button" class="speed-pill" id="lesson-speed-btn" aria-label="Переключить скорость озвучки">
            ${icon('volume', 14)}
            <span>${state.speed < 0.9 ? '0.7×' : '1.0×'}</span>
          </button>
        </div>

        <nav class="lesson-stage-pills" aria-label="Этапы урока">
          ${stages.map((st, i) => `
            <button type="button" class="stage-pill ${i === stageIndex ? 'active' : i < stageIndex ? 'done' : ''}" data-stage-idx="${i}">
              ${i < stageIndex ? '✓ ' : `${i + 1}. `}${escapeHtml(st.label)}
            </button>
          `).join('')}
        </nav>
      </header>
    `;
  }

  function renderIntroStage() {
    return `
      <section class="card-elevated stack" aria-label="Введение в тему">
        <div class="row wrap" style="gap:0.45rem">
          <span class="tag tag-accent">Модуль ${block ? block.number : 0}</span>
          <span class="tag">Урок ${escapeHtml(topic.number)}</span>
        </div>
        <h1 class="section-title">${highlightInlineCjkHtml(topic.title)}</h1>
        <p class="secondary">${highlightInlineCjkHtml(topic.goal)}</p>

        ${(topic.outcomes || []).length ? `
          <div class="card-soft stack-sm">
            <strong class="small">После этого урока вы сможете:</strong>
            <ul class="theory-list">
              ${topic.outcomes.map((o) => `<li>${highlightInlineCjkHtml(o)}</li>`).join('')}
            </ul>
          </div>
        ` : ''}
      </section>

      <section class="card stack" aria-label="Объяснение темы">
        <div class="row-between">
          <h2 class="card-title">Объяснение темы</h2>
          <span class="caption">Нажимайте на иероглифы, чтобы услышать звук</span>
        </div>
        ${(topic.theory || []).map((sec) => `
          <div class="stack-sm">
            <h3 style="font-size:1rem; font-weight:650">${highlightInlineCjkHtml(sec.heading)}</h3>
            ${(sec.paragraphs || []).map((p) => `<p class="theory-paragraph">${highlightInlineCjkHtml(p)}</p>`).join('')}
          </div>
        `).join('')}
      </section>

      ${(topic.tables || []).length ? `
        <section class="card stack" aria-label="Справочные таблицы">
          <h2 class="card-title">Схемы и таблицы</h2>
          ${topic.tables.map((tbl) => `
            <div class="stack-sm">
              <div class="small muted"><strong>${escapeHtml(tbl.title)}</strong></div>
              <div class="topic-table-wrap">
                <table class="topic-table">
                  <thead>
                    <tr>
                      ${tbl.headers.map((h) => `<th scope="col">${escapeHtml(h)}</th>`).join('')}
                      <th scope="col" style="inline-size:44px"><span class="visually-hidden">Озвучка</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    ${tbl.rows.map((row) => {
                      const cjkRowText = extractCjkAudioText(row.join(' / '));
                      return `
                        <tr>
                          ${row.map((cell) => `<td>${highlightInlineCjkHtml(cell)}</td>`).join('')}
                          <td>${cjkRowText ? `<button type="button" class="inline-play-btn" data-speak-text="${escapeHtml(cjkRowText)}" aria-label="Слушать строку">${icon('volume', 13)}</button>` : ''}</td>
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
    `;
  }

  function renderMaterialStage() {
    return `
      ${(topic.vocab || []).length ? `
        <section class="stack" aria-label="Новые слова урока">
          <div class="row-between wrap">
            <div class="stack-sm" style="gap:0.15rem">
              <h2 class="section-title">Ключевые слова (${topic.vocab.length})</h2>
              <p class="caption">Слушайте в обычном и медленном темпе — слова автоматически сохранятся в словарь.</p>
            </div>
            <button type="button" class="btn btn-outline btn-sm" id="btn-toggle-topic-pinyin">
              ${hidePinyin ? `${icon('eyeOff', 14)} Показать Pinyin` : `${icon('eye', 14)} Скрыть Pinyin`}
            </button>
          </div>

          <div class="stack">
            ${topic.vocab.map((w, vi) => {
              const tone = getToneMeta(w.tone);
              const isFav = Boolean(state.srs?.[w.char]?.favorite);
              return `
                <article class="word-focus-card">
                  <div class="row-between">
                    <span class="tag">${escapeHtml(tone.short)} · ${escapeHtml(tone.mark)}</span>
                    <button type="button" class="star-btn ${isFav ? 'active' : ''}" data-fav-char="${escapeHtml(w.char)}" aria-label="${isFav ? 'Убрать из избранного' : 'Добавить в избранное'}" aria-pressed="${isFav ? 'true' : 'false'}">
                      ${icon(isFav ? 'starFilled' : 'star', 16)}
                    </button>
                  </div>

                  <div class="word-focus-center">
                    <div class="hanzi-hero ${tone.cls}" lang="zh-Hans">${escapeHtml(w.char)}</div>
                    <div class="word-focus-py topic-py-text ${hidePinyin ? 'hidden' : ''}">${escapeHtml(w.py)}</div>
                    <div class="word-focus-ru">${escapeHtml(w.ru)}</div>
                    <div class="row wrap" style="justify-content:center; margin-top:0.45rem">
                      <button type="button" class="btn btn-primary btn-sm" data-vocab-say="${vi}" data-speed-mode="normal">
                        ${icon('volume', 15)} Произношение
                      </button>
                      <button type="button" class="btn btn-outline btn-sm" data-vocab-say="${vi}" data-speed-mode="slow">
                        ${icon('slow', 15)} Медленно 0.7×
                      </button>
                    </div>
                  </div>

                  ${w.breakdown ? `<div class="small muted"><strong>Разбор:</strong> ${highlightInlineCjkHtml(w.breakdown)}</div>` : ''}

                  ${w.example ? `
                    <div class="card-soft row-between" style="align-items:flex-start; gap:0.75rem">
                      <div class="stack-sm" style="gap:0.2rem; min-inline-size:0">
                        <span class="caption">Пример использования</span>
                        <div class="hanzi" lang="zh-Hans" style="font-size:1.15rem; font-weight:600">${escapeHtml(w.example)}</div>
                        <div class="small secondary topic-py-inline ${hidePinyin ? 'hidden' : ''}">${escapeHtml(w.examplePy || '')}</div>
                        <div class="small muted">${escapeHtml(w.exampleRu || '')}</div>
                      </div>
                      <button type="button" class="icon-btn icon-btn-outline" data-speak-text="${escapeHtml(w.example)}" data-speak-py="${escapeHtml(w.examplePy || '')}" aria-label="Прослушать пример">
                        ${icon('volume', 16)}
                      </button>
                    </div>
                  ` : ''}
                </article>
              `;
            }).join('')}
          </div>
        </section>
      ` : ''}

      ${(topic.soundCards || []).length ? renderSoundCardsSectionHtml(topic.soundCards) : ''}

      <div id="topic-special-widgets" class="stack"></div>

      ${(topic.examples || []).length ? `
        <section class="card stack" aria-label="Примеры и разбор">
          <div class="row-between wrap">
            <h2 class="card-title">Примеры и разбор</h2>
            ${!(topic.vocab || []).length ? `
              <button type="button" class="btn btn-outline btn-sm" id="btn-toggle-topic-pinyin">
                ${hidePinyin ? `${icon('eyeOff', 14)} Показать Pinyin` : `${icon('eye', 14)} Скрыть Pinyin`}
              </button>
            ` : ''}
          </div>
          <div class="stack">
            ${topic.examples.map((ex, idx) => `
              <div class="card-soft stack-sm">
                <div class="row-between" style="align-items:flex-start">
                  <div>
                    <div class="hanzi-md" lang="zh-Hans">${escapeHtml(ex.hanzi)}</div>
                    <div class="small topic-py-text ${hidePinyin ? 'hidden' : ''}" style="font-weight:700; margin-top:2px">${escapeHtml(ex.py)}</div>
                  </div>
                  <button type="button" class="btn btn-outline btn-sm" data-ex-say="${idx}" aria-label="Произнести пример">
                    ${icon('volume', 15)} Слушать
                  </button>
                </div>
                <div class="small">${highlightInlineCjkHtml(ex.ru)}</div>
                ${ex.highlight ? `<div><span class="example-highlight">Правило: ${highlightInlineCjkHtml(ex.highlight)}</span></div>` : ''}
                ${(ex.breakdown || []).length ? `
                  <div class="breakdown-chips">
                    ${ex.breakdown.map((b) => `
                      <button type="button" class="breakdown-chip" data-speak-text="${escapeHtml(b.hanzi)}" data-speak-py="${escapeHtml(b.py || '')}" aria-label="Произнести ${escapeHtml(b.hanzi)}">
                        ${icon('volume', 12)} <b lang="zh-Hans">${escapeHtml(b.hanzi)}</b>
                        <span class="topic-py-inline ${hidePinyin ? 'hidden' : ''}">(${escapeHtml(b.py)})</span> — ${escapeHtml(b.ru)}
                      </button>
                    `).join('')}
                  </div>
                ` : ''}
              </div>
            `).join('')}
          </div>
        </section>
      ` : ''}

      ${topic.dialogue ? renderDialogueSectionHtml(topic.dialogue, hidePinyin) : ''}
    `;
  }

  function renderKeynotesStage() {
    return `
      ${(topic.remember || []).length ? `
        <section class="card-elevated stack" aria-label="Главное для запоминания">
          <div class="row-between">
            <h2 class="section-title">Главное, что нужно запомнить</h2>
            <span class="tag tag-jade">Памятка</span>
          </div>
          <ul class="theory-list">
            ${topic.remember.map((r) => `<li>${highlightInlineCjkHtml(r)}</li>`).join('')}
          </ul>
        </section>
      ` : ''}

      ${(topic.mistakes || []).length ? `
        <section class="card stack" aria-label="Типичные ошибки">
          <h2 class="card-title">Частые ошибки новичков</h2>
          <p class="small muted">Обратите внимание на разницу, чтобы сразу закрепить правильную привычку.</p>
          ${topic.mistakes.map((m) => {
            const cjkRight = extractCjkAudioText(m.right);
            return `
              <div class="mistake-card">
                <div class="mistake-wrong"><strong>Неправильно:</strong> ${escapeHtml(m.wrong)}</div>
                <div class="mistake-right row-between" style="align-items:flex-start">
                  <span><strong>Правильно:</strong> ${highlightInlineCjkHtml(m.right)}</span>
                  ${cjkRight ? `<button type="button" class="inline-play-btn" style="flex-shrink:0" data-speak-text="${escapeHtml(cjkRight)}" aria-label="Слушать правильный вариант">${icon('volume', 12)}</button>` : ''}
                </div>
                ${m.why ? `<div class="small"><strong>Почему:</strong> ${highlightInlineCjkHtml(m.why)}</div>` : ''}
                ${m.tip ? `<div class="small muted"><strong>Подсказка:</strong> ${highlightInlineCjkHtml(m.tip)}</div>` : ''}
              </div>
            `;
          }).join('')}
        </section>
      ` : ''}
    `;
  }

  function renderSummaryStage() {
    if (!completionMeta) {
      completionMeta = completeTopic(state, topic);
      refreshChrome?.();
    }
    const sameBlockNext = nextTopic && nextTopic.blockId === topic.blockId;
    const isBlock0Lock = Boolean(block?.number === 0 && !state.block0Completed);
    const wordsMsg = completionMeta.newWordsCount > 0
      ? `Добавлено в словарь: ${completionMeta.newWordsCount} ${pluralizeRu(completionMeta.newWordsCount, 'новое слово', 'новых слова', 'новых слов')}`
      : 'Материал закреплён в вашей истории обучения';

    return `
      <section class="celebration-card view-enter" aria-label="Урок завершён">
        <div class="celebration-badge" aria-hidden="true">${icon('check', 30)}</div>
        <div class="stack-sm" style="align-items:center">
          <span class="tag tag-jade">Урок ${escapeHtml(topic.number)} завершён · +${completionMeta.xpAwarded} XP</span>
          <h1 class="section-title">Отличная работа!</h1>
          <p class="small secondary">${escapeHtml(wordsMsg)}</p>
        </div>

        ${(topic.summary?.learned || []).length ? `
          <div class="card-soft stack-sm" style="inline-size:100%; text-align:start">
            <strong class="small">Что вы освоили в этом уроке:</strong>
            <ul class="theory-list">
              ${topic.summary.learned.map((l) => `<li>${highlightInlineCjkHtml(l)}</li>`).join('')}
            </ul>
          </div>
        ` : ''}

        <div class="stack-sm" style="inline-size:100%; padding-top:0.25rem">
          ${sameBlockNext ? `
            <button type="button" class="btn btn-primary btn-lg btn-block" id="btn-topic-next">
              Следующий урок: ${escapeHtml(nextTopic.number)} ${icon('arrowRight', 18)}
            </button>
          ` : block ? `
            <button type="button" class="btn btn-primary btn-lg btn-block" id="btn-topic-block-final">
              ${isBlock0Lock ? 'Пройти итоговый тест Блока 0' : `Итоговая проверка модуля ${block.number}`} ${icon('arrowRight', 18)}
            </button>
          ` : ''}

          <button type="button" class="btn btn-outline btn-block" id="btn-topic-back-map">
            Вернуться на карту обучения
          </button>
        </div>
      </section>
    `;
  }

  function renderStage() {
    runContainerCleanups(container);
    const stage = stages[stageIndex];
    const isLast = stageIndex === stages.length - 1;
    const nextStageLabel = !isLast ? stages[stageIndex + 1].label : '';

    let stageBody = '';
    if (stage.id === 'intro') stageBody = renderIntroStage();
    else if (stage.id === 'material') stageBody = renderMaterialStage();
    else if (stage.id === 'keynotes') stageBody = renderKeynotesStage();
    else if (stage.id === 'exercises') {
      stageBody = `
        <section class="stack" aria-label="Практические упражнения">
          <div class="stack-sm" style="gap:0.2rem">
            <h2 class="section-title">Практическое закрепление</h2>
            <p class="small muted">Выполните задания, чтобы перевести знания в активный навык.</p>
          </div>
          <div id="topic-exercises-mount" class="stack"></div>
        </section>
      `;
    } else if (stage.id === 'quiz') {
      stageBody = `
        <section class="stack" aria-label="Проверка понимания">
          <div class="row-between">
            <div class="stack-sm" style="gap:0.2rem">
              <h2 class="section-title">Проверка понимания</h2>
              <p class="small muted">Ответьте на короткие вопросы и сразу посмотрите разбор.</p>
            </div>
            <span class="tag">${(topic.quiz || []).length} вопр.</span>
          </div>
          <div id="topic-quiz-mount" class="stack"></div>
        </section>
      `;
    } else {
      stageBody = renderSummaryStage();
    }

    container.innerHTML = `
      <div class="stack view-enter">
        ${renderTopBar()}
        <div class="stack">${stageBody}</div>
        ${!isLast ? `
          <footer class="lesson-footer-nav">
            ${stageIndex > 0
              ? `<button type="button" class="btn btn-outline" id="btn-stage-prev">${icon('back', 16)} Назад</button>`
              : `<button type="button" class="btn btn-ghost" id="btn-stage-exit">К карте курса</button>`}
            <button type="button" class="btn btn-primary" id="btn-stage-next">
              ${stageIndex === stages.length - 2 ? 'Завершить урок' : `Далее: ${escapeHtml(nextStageLabel)}`} ${icon('arrowRight', 16)}
            </button>
          </footer>
        ` : ''}
      </div>
    `;

    // Центрируем активный шаг в мобильной полосе этапов
    const activePill = container.querySelector('.stage-pill.active');
    if (activePill && typeof activePill.scrollIntoView === 'function') {
      try { activePill.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'instant' }); } catch (_) {}
    }

    // Шапка и переключение этапов
    container.querySelector('#lesson-exit-btn')?.addEventListener('click', () => exitLesson());
    container.querySelector('#btn-stage-exit')?.addEventListener('click', () => exitLesson());
    container.querySelector('#lesson-speed-btn')?.addEventListener('click', () => {
      toggleSpeed();
      renderStage();
    });

    container.querySelectorAll('[data-stage-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        stageIndex = Number(btn.dataset.stageIdx);
        renderStage();
        window.scrollTo({ top: 0, behavior: 'auto' });
      });
    });

    container.querySelector('#btn-stage-prev')?.addEventListener('click', () => {
      stageIndex = Math.max(0, stageIndex - 1);
      renderStage();
      window.scrollTo({ top: 0, behavior: 'auto' });
    });

    container.querySelector('#btn-stage-next')?.addEventListener('click', () => {
      stageIndex = Math.min(stages.length - 1, stageIndex + 1);
      renderStage();
      window.scrollTo({ top: 0, behavior: 'auto' });
    });

    // Обработчики контента этапа material
    if (stage.id === 'material') {
      const togglePyBtn = container.querySelector('#btn-toggle-topic-pinyin');
      togglePyBtn?.addEventListener('click', () => {
        hidePinyin = !hidePinyin;
        container.querySelectorAll('.topic-py-text, .topic-py-inline').forEach((el) => {
          el.classList.toggle('hidden', hidePinyin);
        });
        togglePyBtn.innerHTML = hidePinyin
          ? `${icon('eyeOff', 14)} Показать Pinyin`
          : `${icon('eye', 14)} Скрыть Pinyin`;
      });

      container.querySelectorAll('[data-fav-char]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const ch = btn.dataset.favChar;
          const nowFav = toggleFavoriteWord(state, ch);
          btn.classList.toggle('active', nowFav);
          btn.setAttribute('aria-pressed', nowFav ? 'true' : 'false');
          btn.innerHTML = icon(nowFav ? 'starFilled' : 'star', 16);
          showToast(nowFav ? `«${ch}» добавлено в избранное` : `«${ch}» убрано из избранного`);
        });
      });

      container.querySelectorAll('[data-vocab-say]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const w = topic.vocab[Number(btn.dataset.vocabSay)];
          if (!w) return;
          enrollWordInSrs(state, w.char, { sourceTopicId: topic.id, dueNow: false });
          const sp = btn.dataset.speedMode === 'slow' ? 0.7 : state.speed;
          triggerSpeakWithFeedback(btn, w.char, { speed: sp, pinyinHint: w.py, showToast });
        });
      });

      container.querySelectorAll('[data-syll-play]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const k = btn.dataset.syllPlay;
          if (k) triggerSpeakWithFeedback(btn, k, { speed: state.speed, isSyllable: true, showToast });
        });
      });

      container.querySelectorAll('[data-ex-say]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const ex = topic.examples[Number(btn.dataset.exSay)];
          if (ex) triggerSpeakWithFeedback(btn, ex.hanzi, { speed: state.speed, pinyinHint: ex.py, showToast });
        });
      });

      if (topic.dialogue) {
        container.querySelectorAll('[data-dlg-say]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const line = topic.dialogue.lines[Number(btn.dataset.dlgSay)];
            if (line) triggerSpeakWithFeedback(btn, line.hanzi, { speed: state.speed, pinyinHint: line.py, showToast });
          });
        });
        container.querySelector('#btn-reveal-dialogue-answer')?.addEventListener('click', () => {
          container.querySelector('#dialogue-suggested-answer')?.classList.toggle('hidden');
        });
        container.querySelector('#btn-say-dialogue-answer')?.addEventListener('click', (e) => {
          if (topic.dialogue.suggestedAnswer) {
            triggerSpeakWithFeedback(e.currentTarget, topic.dialogue.suggestedAnswer.hanzi, {
              speed: state.speed,
              pinyinHint: topic.dialogue.suggestedAnswer.py,
              showToast
            });
          }
        });
      }

      const widgetMount = container.querySelector('#topic-special-widgets');
      if (widgetMount) {
        mountSpecialTopicWidgets(widgetMount, topic, container._cleanups, state, showToast);
      }
    }

    // Упражнения
    if (stage.id === 'exercises') {
      renderTopicExercises(container.querySelector('#topic-exercises-mount'), topic.exercises || [], state, showToast);
    }

    // Проверка знаний
    if (stage.id === 'quiz') {
      mountTopicQuiz(container.querySelector('#topic-quiz-mount'), topic, quizAnswers, () => quizSubmitted, (v) => { quizSubmitted = v; }, state, showToast);
    }

    // Итог
    if (stage.id === 'summary') {
      container.querySelector('#btn-topic-next')?.addEventListener('click', () => openLesson(nextTopic.id));
      container.querySelector('#btn-topic-block-final')?.addEventListener('click', () => openBlockTest(block.id));
      container.querySelector('#btn-topic-back-map')?.addEventListener('click', () => exitLesson());
    }

    // Делегированная озвучка всех встроенных китайских кнопок вне exercises/quiz
    container.querySelectorAll('[data-speak-text]').forEach((btn) => {
      if (btn.closest('#topic-quiz-mount') || btn.closest('#topic-exercises-mount')) return;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const txt = btn.dataset.speakText;
        if (txt) {
          triggerSpeakWithFeedback(btn, txt, {
            speed: state.speed,
            pinyinHint: btn.dataset.speakPy || null,
            showToast
          });
        }
      });
    });
  }

  renderStage();
}

function renderSoundCardsSectionHtml(soundCards) {
  return `
    <section class="stack" aria-label="Разбор звуков и артикуляции">
      <div class="row-between">
        <h2 class="section-title">Разбор звуков и артикуляция</h2>
        <span class="tag">${soundCards.length} шт.</span>
      </div>
      <div class="stack">
        ${soundCards.map((c) => `
          <article class="sound-detail-card">
            <div class="sound-detail-head">
              <div class="row" style="gap:0.75rem">
                <div class="sound-symbol-badge">${escapeHtml(c.symbol)}</div>
                <div>
                  <div class="caption">${escapeHtml(c.role || '')}</div>
                  <strong>${escapeHtml(c.soundTitle || '')}</strong>
                </div>
              </div>
              ${c.audioKey ? `
                <button type="button" class="btn btn-primary btn-sm" data-syll-play="${escapeHtml(c.audioKey)}" aria-label="Слушать звук ${escapeHtml(c.symbol)}">
                  ${icon('volume', 14)} Слушать
                </button>
              ` : ''}
            </div>
            <div class="sound-meta-grid">
              <div><strong>Как произносится:</strong> ${escapeHtml(c.pronounce)}</div>
              <div><strong>Органы речи:</strong> ${escapeHtml(c.organs)}</div>
              <div><strong>Важно:</strong> ${highlightInlineCjkHtml(c.watchOut)}</div>
            </div>
            ${(c.examples || []).length ? `
              <div class="stack-sm">
                <span class="caption">Примеры (нажмите, чтобы услышать):</span>
                <div class="breakdown-chips">
                  ${c.examples.map((ex) => `
                    <button type="button" class="breakdown-chip" data-speak-text="${escapeHtml(ex.hanzi)}" data-speak-py="${escapeHtml(ex.py || '')}">
                      ${icon('volume', 12)} <b>${escapeHtml(ex.py)}</b> · <span lang="zh-Hans">${escapeHtml(ex.hanzi)}</span> — ${escapeHtml(ex.ru)}
                    </button>
                  `).join('')}
                </div>
              </div>
            ` : ''}
            ${c.compare ? `
              <div class="small muted" style="border-block-start:1px dashed var(--border); padding-block-start:0.5rem">
                <strong>Сравнение (${escapeHtml(c.compare.pair)}):</strong> ${highlightInlineCjkHtml(c.compare.note)}
              </div>
            ` : ''}
          </article>
        `).join('')}
      </div>
    </section>
  `;
}

function renderDialogueSectionHtml(dialogue, hidePinyin) {
  return `
    <section class="card stack" aria-label="Живой диалог">
      <div class="row-between">
        <h2 class="card-title">${escapeHtml(dialogue.title || 'Живой диалог')}</h2>
        <span class="tag tag-jade">Контекст</span>
      </div>
      <div class="stack-sm">
        ${(dialogue.lines || []).map((line, idx) => `
          <div class="card-soft stack-sm">
            <div class="row-between">
              <strong class="small">${escapeHtml(line.speaker)}</strong>
              <button type="button" class="btn btn-outline btn-sm" data-dlg-say="${idx}">${icon('volume', 14)} Реплика</button>
            </div>
            <div class="hanzi-md" lang="zh-Hans">${escapeHtml(line.hanzi)}</div>
            <div class="small topic-py-text ${hidePinyin ? 'hidden' : ''}" style="font-weight:600">${escapeHtml(line.py)}</div>
            <div class="small secondary">${escapeHtml(line.ru)}</div>
            ${line.note ? `<div class="caption">Разбор: ${highlightInlineCjkHtml(line.note)}</div>` : ''}
          </div>
        `).join('')}
      </div>
      ${dialogue.situationPrompt ? `
        <div class="card-soft stack-sm" style="background:var(--bg-surface)">
          <strong class="small">Практическая ситуация — попробуйте ответить сами:</strong>
          <p class="small secondary">${escapeHtml(dialogue.situationPrompt)}</p>
          ${dialogue.suggestedAnswer ? `
            <div>
              <button type="button" class="btn btn-outline btn-sm" id="btn-reveal-dialogue-answer">Показать пример ответа</button>
            </div>
            <div id="dialogue-suggested-answer" class="hidden card-soft stack-sm">
              <div class="row-between">
                <span class="hanzi-md" lang="zh-Hans">${escapeHtml(dialogue.suggestedAnswer.hanzi)}</span>
                <button type="button" class="icon-btn icon-btn-outline" id="btn-say-dialogue-answer" aria-label="Слушать пример ответа">${icon('volume', 16)}</button>
              </div>
              <div class="small topic-py-text ${hidePinyin ? 'hidden' : ''}"><strong>${escapeHtml(dialogue.suggestedAnswer.py)}</strong></div>
              <div class="small muted">${escapeHtml(dialogue.suggestedAnswer.ru)}</div>
            </div>
          ` : ''}
        </div>
      ` : ''}
    </section>
  `;
}

function mountTopicQuiz(quizMount, topic, quizAnswers, getSubmitted, setSubmitted, state, showToast) {
  function draw() {
    const questions = topic.quiz || [];
    const submitted = getSubmitted();
    const score = submitted
      ? questions.reduce((acc, q, i) => acc + (quizAnswers[i] === q.correctIndex ? 1 : 0), 0)
      : 0;

    quizMount.innerHTML = `
      ${questions.map((q, qi) => {
        const picked = quizAnswers[qi];
        const isRight = submitted && picked === q.correctIndex;
        return `
          <div class="card stack-sm">
            <div class="row-between">
              <span class="caption"><strong>Вопрос ${qi + 1} из ${questions.length}</strong></span>
              ${q.audio ? `<button type="button" class="btn btn-outline btn-sm" data-tq-audio="${escapeHtml(q.audio)}">${icon('volume', 14)} Послушать</button>` : ''}
            </div>
            <strong>${q.audio ? escapeHtml(q.prompt) : highlightInlineCjkHtml(q.prompt)}</strong>
            <div class="stack-sm">
              ${q.options.map((opt, oi) => {
                let cls = 'quiz-option';
                if (!submitted && picked === oi) cls += ' selected';
                if (submitted) {
                  if (oi === q.correctIndex) cls += ' correct';
                  else if (picked === oi) cls += ' wrong';
                }
                const cjkOpt = !q.audio ? extractCjkAudioText(opt) : '';
                return `
                  <div class="row" style="align-items:stretch">
                    <button type="button" class="${cls}" style="flex:1" data-tq-idx="${qi}" data-tq-opt="${oi}" ${submitted ? 'disabled' : ''}>
                      <span>${escapeHtml(opt)}</span>
                      ${submitted && oi === q.correctIndex ? icon('check', 16) : ''}
                    </button>
                    ${cjkOpt ? `<button type="button" class="icon-btn icon-btn-outline" data-speak-text="${escapeHtml(cjkOpt)}" aria-label="Слушать вариант">${icon('volume', 15)}</button>` : ''}
                  </div>
                `;
              }).join('')}
            </div>
            ${submitted ? `
              <div class="small" style="color:${isRight ? 'var(--jade)' : 'var(--danger)'}">
                <strong>${isRight ? '✓ Верно.' : '✕ Неверно.'}</strong> ${highlightInlineCjkHtml(q.explain || '')}
              </div>
            ` : ''}
          </div>
        `;
      }).join('')}

      ${!submitted ? `
        <button type="button" class="btn btn-primary btn-block" id="btn-submit-topic-quiz">
          Проверить ответы
        </button>
      ` : `
        <div class="card-soft row-between wrap">
          <strong>Результат: ${score} из ${questions.length}</strong>
          <button type="button" class="btn btn-outline btn-sm" id="btn-retry-topic-quiz">Пройти заново</button>
        </div>
      `}
    `;

    quizMount.querySelectorAll('[data-tq-audio]').forEach((btn) => {
      btn.addEventListener('click', () => triggerSpeakWithFeedback(btn, btn.dataset.tqAudio, { speed: state.speed, showToast }));
    });
    quizMount.querySelectorAll('[data-speak-text]').forEach((btn) => {
      btn.addEventListener('click', () => triggerSpeakWithFeedback(btn, btn.dataset.speakText, { speed: state.speed, showToast }));
    });

    if (!submitted) {
      quizMount.querySelectorAll('[data-tq-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          quizAnswers[Number(btn.dataset.tqIdx)] = Number(btn.dataset.tqOpt);
          draw();
        });
      });

      quizMount.querySelector('#btn-submit-topic-quiz')?.addEventListener('click', () => {
        if (quizAnswers.some((a) => a < 0)) {
          showToast('Ответьте на все вопросы перед проверкой');
          return;
        }
        setSubmitted(true);
        const s = questions.reduce((acc, q, i) => acc + (quizAnswers[i] === q.correctIndex ? 1 : 0), 0);
        const pct = Math.round((s / Math.max(1, questions.length)) * 100);
        state.topicQuizResults[topic.id] = { score: s, total: questions.length, pct };
        state.quizStats.answered += questions.length;
        state.quizStats.correct += s;
        recordActivity(state, { minutes: 1, exercises: questions.length, xp: s * 3 });
        draw();
      });
    } else {
      quizMount.querySelector('#btn-retry-topic-quiz')?.addEventListener('click', () => {
        quizAnswers.fill(-1);
        setSubmitted(false);
        draw();
      });
    }
  }
  draw();
}

function renderTopicExercises(mount, exercises, state, showToast) {
  if (!exercises || exercises.length === 0) {
    mount.innerHTML = '<div class="card small muted">Переходите к проверке понимания.</div>';
    return;
  }

  mount.innerHTML = '';

  exercises.forEach((ex, idx) => {
    const box = document.createElement('div');
    box.className = 'card stack-sm';
    mount.appendChild(box);

    if (ex.type === 'choice') {
      let picked = -1;
      const draw = () => {
        const done = picked >= 0;
        const ok = picked === ex.answer;
        box.innerHTML = `
          <div class="row-between">
            <span class="caption">Упражнение ${idx + 1} · Выбор ответа</span>
            ${ex.audio ? `<button type="button" class="btn btn-outline btn-sm" id="ex-say-${idx}">${icon('volume', 14)} Аудио</button>` : ''}
          </div>
          <strong>${ex.audio ? escapeHtml(ex.prompt) : highlightInlineCjkHtml(ex.prompt)}</strong>
          <div class="stack-sm">
            ${ex.options.map((opt, oi) => {
              let cls = 'quiz-option';
              if (done) {
                if (oi === ex.answer) cls += ' correct';
                else if (picked === oi) cls += ' wrong';
              }
              const cjkOpt = !ex.audio ? extractCjkAudioText(opt) : '';
              return `
                <div class="row" style="align-items:stretch">
                  <button type="button" class="${cls}" style="flex:1" data-ex-opt="${oi}" ${done ? 'disabled' : ''}>
                    <span>${escapeHtml(opt)}</span>
                    ${done && oi === ex.answer ? icon('check', 16) : ''}
                  </button>
                  ${cjkOpt ? `<button type="button" class="icon-btn icon-btn-outline" data-speak-text="${escapeHtml(cjkOpt)}" aria-label="Слушать вариант">${icon('volume', 15)}</button>` : ''}
                </div>
              `;
            }).join('')}
          </div>
          ${done ? `<div class="small" style="color:${ok ? 'var(--jade)' : 'var(--danger)'}"><strong>${ok ? '✓ Верно.' : '✕ Неточно.'}</strong> ${highlightInlineCjkHtml(ex.explain || '')}</div>` : ''}
        `;
        box.querySelector(`#ex-say-${idx}`)?.addEventListener('click', (e) => {
          triggerSpeakWithFeedback(e.currentTarget, ex.audio, { speed: state.speed, showToast });
        });
        box.querySelectorAll('[data-speak-text]').forEach((b) => {
          b.addEventListener('click', () => triggerSpeakWithFeedback(b, b.dataset.speakText, { speed: state.speed, showToast }));
        });
        if (!done) {
          box.querySelectorAll('[data-ex-opt]').forEach((b) => {
            b.addEventListener('click', () => {
              picked = Number(b.dataset.exOpt);
              state.quizStats.answered += 1;
              if (picked === ex.answer) state.quizStats.correct += 1;
              recordActivity(state, { minutes: 0.5, exercises: 1, xp: picked === ex.answer ? 4 : 1 });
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
          <span class="caption">Упражнение ${idx + 1} · Сборка предложения</span>
          <strong>${highlightInlineCjkHtml(ex.prompt)}</strong>
          <div class="sentence-dropzone">
            ${picked.length === 0
              ? '<span class="small muted">Нажимайте на слова ниже в правильном порядке...</span>'
              : picked.map((p, pi) => `<button type="button" class="word-tile picked" data-rem="${pi}"><span lang="zh-Hans">${escapeHtml(p.char)}</span> <span class="caption">${escapeHtml(p.py)}</span></button>`).join('')}
          </div>
          <div class="row wrap">
            ${bank.map((t, bi) => `<button type="button" class="word-tile" data-add="${bi}" ${pickedSet.has(t._id) || checked ? 'disabled' : ''}><span lang="zh-Hans">${escapeHtml(t.char)}</span> <span class="caption">${escapeHtml(t.py)}</span></button>`).join('')}
          </div>
          <div class="grid-2">
            <button type="button" class="btn btn-outline btn-sm" id="ord-reset-${idx}">Сбросить</button>
            <button type="button" class="btn btn-primary btn-sm" id="ord-check-${idx}" ${picked.length === 0 || checked ? 'disabled' : ''}>Проверить</button>
          </div>
          ${checked ? `<div class="small" style="color:${ok ? 'var(--jade)' : 'var(--danger)'}"><strong>${ok ? '✓ Правильно.' : '✕ Порядок другой.'}</strong> Верный вариант: <button type="button" class="inline-cjk-btn" data-speak-text="${escapeHtml(targetStr)}"><span lang="zh-Hans">${escapeHtml(targetStr)}</span> ${icon('volume', 12)}</button></div>` : ''}
        `;

        box.querySelectorAll('[data-add]').forEach((b) => {
          b.addEventListener('click', () => {
            const tile = bank[Number(b.dataset.add)];
            picked.push(tile);
            triggerSpeakWithFeedback(b, tile.char, { speed: state.speed, pinyinHint: tile.py, showToast });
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
        box.querySelectorAll('[data-speak-text]').forEach((b) => {
          b.addEventListener('click', () => triggerSpeakWithFeedback(b, b.dataset.speakText, { speed: state.speed, showToast }));
        });
        box.querySelector(`#ord-reset-${idx}`)?.addEventListener('click', () => {
          picked = [];
          checked = false;
          draw();
        });
        box.querySelector(`#ord-check-${idx}`)?.addEventListener('click', (e) => {
          checked = true;
          const isRight = picked.map((p) => p.char).join('') === targetStr;
          recordActivity(state, { minutes: 0.5, exercises: 1, xp: isRight ? 6 : 2 });
          triggerSpeakWithFeedback(e.currentTarget, targetStr, { speed: state.speed, showToast });
          draw();
        });
      };
      draw();
    } else if (ex.type === 'match') {
      const pairs = ex.pairs || [];
      const leftItems = pairs.map((p, i) => ({ idx: i, text: p.left, say: extractCjkAudioText(p.left) }));
      const rightItems = pairs.map((p, i) => ({ idx: i, text: p.right, say: extractCjkAudioText(p.right) }));
      if (rightItems.length > 1) rightItems.push(rightItems.shift());
      let selLeft = null;
      const matched = new Set();

      const draw = () => {
        box.innerHTML = `
          <span class="caption">Упражнение ${idx + 1} · Соедините пары</span>
          <strong>${escapeHtml(ex.prompt)}</strong>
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
          ${matched.size === pairs.length ? `<div class="small" style="color:var(--jade)"><strong>✓ Все пары соединены верно!</strong></div>` : '<div class="caption">Выберите слово слева, затем подходящий перевод справа.</div>'}
        `;

        box.querySelectorAll('[data-ml]').forEach((b) => {
          b.addEventListener('click', () => {
            selLeft = Number(b.dataset.ml);
            const item = leftItems.find((x) => x.idx === selLeft);
            if (item?.say) triggerSpeakWithFeedback(b, item.say, { speed: state.speed, showToast });
            draw();
          });
        });

        box.querySelectorAll('[data-mr]').forEach((b) => {
          b.addEventListener('click', () => {
            if (selLeft === null) {
              showToast('Сначала выберите элемент слева');
              return;
            }
            const mrIdx = Number(b.dataset.mr);
            if (mrIdx === selLeft) {
              const rItem = rightItems.find((x) => x.idx === mrIdx);
              if (rItem?.say) triggerSpeakWithFeedback(b, rItem.say, { speed: state.speed, showToast });
              matched.add(mrIdx);
              selLeft = null;
              if (matched.size === pairs.length) {
                recordActivity(state, { minutes: 1, exercises: 1, xp: 6 });
              }
              draw();
            } else {
              selLeft = null;
              showToast('Пара не совпадает — попробуйте ещё раз');
              draw();
            }
          });
        });
      };
      draw();
    }
  });
}

function mountSpecialTopicWidgets(mount, topic, cleanups, state, showToast) {
  if (!topic.interactiveWidget && !topic.extraWidget) return;

  const widgets = [topic.interactiveWidget, topic.extraWidget].filter(Boolean);

  widgets.forEach((wType) => {
    const slot = document.createElement('div');
    mount.appendChild(slot);

    if (wType === 'articulation') {
      slot.className = 'card stack';
      slot.innerHTML = `
        <h2 class="card-title">Схемы артикуляции: язык и губы</h2>
        <p class="small muted">Переключайте вкладки, чтобы увидеть положение языка и услышать звук.</p>
        <div id="w-articulation"></div>
      `;
      mountArticulationGuide(slot.querySelector('#w-articulation'), { getSpeed: () => state.speed, showToast });
    } else if (wType === 'initials') {
      let selectedGroupId = PINYIN_INITIAL_GROUPS[0].id;
      let selectedItem = PINYIN_INITIAL_GROUPS[0].items[0];
      slot.className = 'card stack';
      slot.innerHTML = `
        <div class="row-between">
          <h2 class="card-title">Интерактивная таблица 21 инициали</h2>
          <span class="tag" lang="zh-Hans">声母</span>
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
                <span>${item.sample} · <span lang="zh-Hans">${item.hanzi}</span></span>
              </button>
            `).join('')}
          </div>
        `;
        gBox.querySelectorAll('[data-ipy]').forEach((b) => {
          b.addEventListener('click', () => {
            selectedItem = grp.items.find((x) => x.py === b.dataset.ipy);
            triggerSpeakWithFeedback(b, selectedItem.callKey, { speed: state.speed, isSyllable: true, showToast });
            drawInit();
          });
        });
        dBox.innerHTML = `
          <div><span class="hanzi-md" lang="zh-Hans">${selectedItem.hanzi}</span> <strong style="margin-inline-start:0.5rem">${selectedItem.sample}</strong> <span class="muted">(${selectedItem.meaning})</span></div>
          <p class="small">${escapeHtml(selectedItem.guide)}</p>
          <div class="grid-2">
            <button type="button" class="btn btn-primary btn-sm" id="w-say-icall">${icon('volume', 14)} Звук «${selectedItem.py}»</button>
            <button type="button" class="btn btn-outline btn-sm" id="w-say-isample">${icon('volume', 14)} Слог: ${selectedItem.sample}</button>
          </div>
        `;
        dBox.querySelector('#w-say-icall')?.addEventListener('click', (e) => triggerSpeakWithFeedback(e.currentTarget, selectedItem.callKey, { speed: state.speed, isSyllable: true, showToast }));
        dBox.querySelector('#w-say-isample')?.addEventListener('click', (e) => triggerSpeakWithFeedback(e.currentTarget, selectedItem.sampleKey, { speed: state.speed, isSyllable: true, showToast }));
      };
      slot.querySelector('#w-init-tabs')?.addEventListener('click', (e) => {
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
        <h2 class="card-title">Интерактивные финали и звуковые пары</h2>
        ${PINYIN_FINALS.map((grp) => `
          <div class="stack-sm">
            <div class="caption"><strong>${escapeHtml(grp.group)}</strong></div>
            <div class="grid-3">
              ${grp.items.map((f) => `
                <button type="button" class="syllable-btn" data-fkey="${f.key}" data-fsample="${f.sample}" data-fdesc="${escapeHtml(f.desc)}">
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
          slot.querySelector('#w-final-hint').textContent = `${b.dataset.fsample}: ${b.dataset.fdesc}`;
          triggerSpeakWithFeedback(b, b.dataset.fkey, { speed: state.speed, isSyllable: true, showToast });
        });
      });
      slot.querySelectorAll('[data-ft-say]').forEach((b) => {
        b.addEventListener('click', () => triggerSpeakWithFeedback(b, b.dataset.ftSay, { speed: state.speed, showToast }));
      });
    } else if (wType === 'pitch-lab') {
      slot.className = 'card stack';
      slot.innerHTML = `
        <div class="row-between">
          <h2 class="card-title">Визуализация тонов и микрофон</h2>
          <span class="tag tag-jade" lang="zh-Hans">五度标记法</span>
        </div>
        <div id="w-pitch-mount"></div>
      `;
      const stop = createPitchLab(slot.querySelector('#w-pitch-mount'), { showToast });
      cleanups.push(stop);
    } else if (wType === 'quartets') {
      let qi = 0;
      slot.className = 'card stack';
      slot.innerHTML = `
        <h2 class="card-title">Сравнение квартетов тонов на слух</h2>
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
            <span class="hanzi-md tone-${item.tone}" lang="zh-Hans">${item.hanzi}</span>
            <strong class="tone-${item.tone}">${item.py}</strong>
            <span>${item.tone}-й тон · ${item.meaning}</span>
          </button>
        `).join('');
        qGrid.querySelectorAll('[data-qpy]').forEach((b) => {
          b.addEventListener('click', () => triggerSpeakWithFeedback(b, b.dataset.qpy, { speed: state.speed, showToast }));
        });
      };
      slot.querySelector('#w-qt-tabs')?.addEventListener('click', (e) => {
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
          <h2 class="card-title">Матрица 20 пар тонов (4 × 5)</h2>
          <span class="tag">Сандхи</span>
        </div>
        <div class="tone-matrix" id="w-matrix">
          ${TONE_PAIRS_MATRIX.map((p, i) => `
            <button type="button" class="matrix-cell ${i === 1 ? 'selected' : ''}" data-mi="${i}">
              <span class="pair-code">${p.t1}+${p.t2}</span>
              <span class="hanzi" lang="zh-Hans">${p.hanzi}</span>
            </button>
          `).join('')}
        </div>
        <div class="card-soft stack-sm" id="w-matrix-detail"></div>
        ${TONE_SANDHI_RULES.map((r) => `
          <div class="card-soft stack-sm">
            <strong class="small">${escapeHtml(r.title)}</strong>
            <div class="row-between">
              <span class="small"><b class="hanzi-md" lang="zh-Hans">${r.example}</b> · ${r.written} → <b>${r.spoken}</b></span>
              <button type="button" class="icon-btn icon-btn-outline" data-msay="${r.example}" aria-label="Слушать пример">${icon('volume', 15)}</button>
            </div>
          </div>
        `).join('')}
      `;
      const mDet = slot.querySelector('#w-matrix-detail');
      const drawDet = () => {
        mDet.innerHTML = `
          <div class="row-between">
            <div><span class="hanzi-md" lang="zh-Hans">${sel.hanzi}</span> <strong style="margin-inline-start:0.45rem">${sel.py}</strong> — ${sel.meaning}</div>
            <span class="tag tag-accent">${sel.t1}+${sel.t2}</span>
          </div>
          <div class="small muted">${sel.note}</div>
          <button type="button" class="btn btn-primary btn-sm" id="w-m-play">${icon('volume', 14)} Произнести</button>
        `;
        mDet.querySelector('#w-m-play')?.addEventListener('click', (e) => triggerSpeakWithFeedback(e.currentTarget, sel.hanzi, { speed: state.speed, pinyinHint: sel.py, showToast }));
      };
      slot.querySelector('#w-matrix')?.addEventListener('click', (e) => {
        const c = e.target.closest('[data-mi]');
        if (!c) return;
        sel = TONE_PAIRS_MATRIX[Number(c.dataset.mi)];
        slot.querySelectorAll('#w-matrix .matrix-cell').forEach((x) => x.classList.remove('selected'));
        c.classList.add('selected');
        drawDet();
        triggerSpeakWithFeedback(c, sel.hanzi, { speed: state.speed, pinyinHint: sel.py, showToast });
      });
      slot.querySelectorAll('[data-msay]').forEach((b) => {
        b.addEventListener('click', () => triggerSpeakWithFeedback(b, b.dataset.msay, { speed: state.speed, showToast }));
      });
      drawDet();
    } else if (wType === 'hanzi-pad') {
      slot.className = 'card stack';
      slot.innerHTML = `
        <h2 class="card-title">Тренажёр порядка черт (田字格)</h2>
        <div id="w-hanzi-mount"></div>
        <div class="card-soft stack-sm">
          <strong class="small">6 правил порядка написания:</strong>
          ${STROKE_ORDER_RULES.map((r) => `
            <div class="small row-between">
              <span>${escapeHtml(r.rule)}</span>
              <button type="button" class="inline-play-btn" data-speak-text="${escapeHtml(r.ex)}">${icon('volume', 12)} <b lang="zh-Hans">${r.ex}</b> (${r.py})</button>
            </div>
          `).join('')}
        </div>
      `;
      const stopPad = createHanziPad(slot.querySelector('#w-hanzi-mount'), {
        speed: state.speed,
        showToast,
        onCharacterPracticed: (item, offlineFallback) => {
          if (offlineFallback) {
            showToast('Анимация черт требует сеть — используйте сетку 田字格 для прописи');
            return;
          }
          if (!state.studiedHanzi.includes(item.char)) {
            state.studiedHanzi.push(item.char);
          }
          recordActivity(state, { minutes: 1, exercises: 1, xp: 5 });
          showToast(`Иероглиф ${item.char} засчитан (+5 XP)`);
        }
      });
      cleanups.push(stopPad);
    } else if (wType === 'radicals-grid') {
      slot.className = 'card stack';
      slot.innerHTML = `
        <div class="row-between">
          <h2 class="card-title">Справочник ключевых радикалов (${KEY_RADICALS.length})</h2>
          <span class="tag" lang="zh-Hans">部首</span>
        </div>
        <div class="grid-2">
          ${KEY_RADICALS.map((r) => {
            const cjkEx = extractCjkAudioText(r.examples);
            return `
              <div class="card-soft stack-sm" style="padding:0.75rem">
                <div class="row-between">
                  <span class="hanzi-md" lang="zh-Hans">${escapeHtml(r.rad)}</span>
                  ${cjkEx ? `<button type="button" class="inline-play-btn" data-speak-text="${escapeHtml(cjkEx)}" aria-label="Слушать примеры">${icon('volume', 12)} ${escapeHtml(r.py)}</button>` : `<span class="caption"><b>${escapeHtml(r.py)}</b></span>`}
                </div>
                <div class="small"><strong>${escapeHtml(r.name)}</strong> — ${escapeHtml(r.meaning)}</div>
                <div class="caption">${escapeHtml(r.examples)}</div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    } else if (wType === 'syllable-builder') {
      slot.className = 'card stack';
      slot.innerHTML = `
        <div class="row-between">
          <h2 class="card-title">Конструктор слогов Pinyin</h2>
          <span class="tag tag-accent">Практика</span>
        </div>
        <div id="w-syll-builder"></div>
      `;
      mountSyllableBuilder(slot.querySelector('#w-syll-builder'), { getSpeed: () => state.speed, showToast });
    } else if (wType === 'random-syllables') {
      slot.className = 'card stack';
      slot.innerHTML = `
        <div class="row-between">
          <h2 class="card-title">Чтение случайных слогов</h2>
          <span class="tag">Самопроверка</span>
        </div>
        <div id="w-rand-syll"></div>
      `;
      mountRandomSyllables(slot.querySelector('#w-rand-syll'), { getSpeed: () => state.speed, showToast });
    } else if (wType === 'reading-drills') {
      slot.className = 'card stack';
      slot.innerHTML = `
        <div class="row-between">
          <h2 class="card-title">Постепенное чтение: от слогов к фразам</h2>
          <span class="tag tag-jade">Практика</span>
        </div>
        <div id="w-read-drills"></div>
      `;
      mountReadingDrills(slot.querySelector('#w-read-drills'), { getSpeed: () => state.speed, showToast });
    }
  });
}

// Итоговая проверка знаний по модулю (блоку)
function renderBlockFinalTestView(container, ctx) {
  const { state, activeBlockTestId, exitLesson, openLesson, showToast, refreshChrome } = ctx;
  const block = getBlockById(activeBlockTestId);
  const test = BLOCK_FINAL_TESTS[activeBlockTestId];
  if (!block || !test) {
    exitLesson();
    return;
  }

  const answers = new Array(test.questions.length).fill(-1);
  let submitted = false;

  function render() {
    const total = test.questions.length;
    const answeredCount = answers.filter((a) => a >= 0).length;
    const pctDone = Math.round((answeredCount / Math.max(1, total)) * 100);
    const score = submitted
      ? test.questions.reduce((acc, q, i) => acc + (answers[i] === q.correctIndex ? 1 : 0), 0)
      : 0;
    const pct = submitted ? Math.round((score / Math.max(1, total)) * 100) : 0;
    const passThreshold = test.passScorePct || 70;
    const passed = submitted && pct >= passThreshold;
    const nextBlock = BLOCKS.find((b) => b.number === block.number + 1) || null;

    container.innerHTML = `
      <div class="stack view-enter">
        <header class="lesson-topbar">
          <div class="lesson-topbar-row">
            <button type="button" class="icon-btn icon-btn-outline" id="btn-back-to-topic" aria-label="Вернуться на карту обучения">
              ${icon('close', 18)}
            </button>
            <div style="flex:1" class="stack-sm">
              <div class="row-between caption">
                <span>Итоговая проверка · Модуль ${block.number}</span>
                <strong class="tabular">${answeredCount} / ${total}</strong>
              </div>
              <div class="progress-track">
                <div class="progress-fill ${passed ? 'jade' : ''}" style="inline-size:${submitted ? 100 : pctDone}%"></div>
              </div>
            </div>
          </div>
        </header>

        <section class="card-elevated stack-sm">
          <span class="tag tag-accent">Модуль ${block.number}</span>
          <h1 class="section-title">${escapeHtml(test.title)}</h1>
          <p class="small secondary">${escapeHtml(test.subtitle)}. Проходной порог: ${passThreshold}%.</p>
        </section>

        ${test.questions.map((q, qi) => {
          const picked = answers[qi];
          const isRight = submitted && picked === q.correctIndex;
          return `
            <div class="card stack-sm">
              <div class="row-between">
                <span class="caption"><strong>Вопрос ${qi + 1} из ${total}</strong>${q.topicNumber ? ` · Урок ${escapeHtml(q.topicNumber)}` : ''}</span>
                ${q.audio ? `<button type="button" class="btn btn-outline btn-sm" data-ft-audio="${escapeHtml(q.audio)}">${icon('volume', 14)} Послушать</button>` : ''}
              </div>
              <strong>${q.audio ? escapeHtml(q.prompt) : highlightInlineCjkHtml(q.prompt)}</strong>
              <div class="stack-sm">
                ${q.options.map((opt, oi) => {
                  let cls = 'quiz-option';
                  if (!submitted && picked === oi) cls += ' selected';
                  if (submitted) {
                    if (oi === q.correctIndex) cls += ' correct';
                    else if (picked === oi) cls += ' wrong';
                  }
                  const cjkOpt = !q.audio ? extractCjkAudioText(opt) : '';
                  return `
                    <div class="row" style="align-items:stretch">
                      <button type="button" class="${cls}" style="flex:1" data-ft-q="${qi}" data-ft-opt="${oi}" ${submitted ? 'disabled' : ''}>
                        <span>${escapeHtml(opt)}</span>
                        ${submitted && oi === q.correctIndex ? icon('check', 16) : ''}
                      </button>
                      ${cjkOpt ? `<button type="button" class="icon-btn icon-btn-outline" data-ft-opt-say="${escapeHtml(cjkOpt)}" aria-label="Слушать вариант">${icon('volume', 15)}</button>` : ''}
                    </div>
                  `;
                }).join('')}
              </div>
              ${submitted ? `
                <div class="small" style="color:${isRight ? 'var(--jade)' : 'var(--danger)'}">
                  <strong>${isRight ? '✓ Верно.' : '✕ Неверно.'}</strong> ${highlightInlineCjkHtml(q.explain || '')}
                </div>
              ` : ''}
            </div>
          `;
        }).join('')}

        ${!submitted ? `
          <button type="button" class="btn btn-primary btn-lg btn-block" id="btn-submit-final-test">
            Проверить ответы
          </button>
        ` : `
          <div class="celebration-card">
            <div class="celebration-badge" style="${passed ? '' : 'background:var(--amber-soft); color:var(--amber)'}">
              ${icon(passed ? 'award' : 'refresh', 28)}
            </div>
            <h2 class="section-title">Результат: ${score} из ${total} (${pct}%)</h2>
            <p class="small secondary">
              ${passed
                ? `Отлично! Модуль ${block.number} успешно зачтён.`
                : `Для зачёта нужно от ${passThreshold}%. Просмотрите разбор ошибок выше и попробуйте ещё раз.`}
            </p>
            <div class="grid-2" style="inline-size:100%">
              <button type="button" class="btn btn-outline" id="btn-retry-final">Пройти снова</button>
              <button type="button" class="btn btn-primary" id="btn-finish-final">
                ${nextBlock ? `К модулю ${nextBlock.number} →` : 'На карту курса'}
              </button>
            </div>
          </div>
        `}
      </div>
    `;

    container.querySelector('#btn-back-to-topic')?.addEventListener('click', () => exitLesson());
    container.querySelectorAll('[data-ft-audio]').forEach((btn) => {
      btn.addEventListener('click', () => triggerSpeakWithFeedback(btn, btn.dataset.ftAudio, { speed: state.speed, showToast }));
    });
    container.querySelectorAll('[data-ft-opt-say], [data-speak-text]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const txt = btn.dataset.ftOptSay || btn.dataset.speakText;
        if (txt) triggerSpeakWithFeedback(btn, txt, { speed: state.speed, showToast });
      });
    });

    if (!submitted) {
      container.querySelectorAll('[data-ft-q]').forEach((btn) => {
        btn.addEventListener('click', () => {
          answers[Number(btn.dataset.ftQ)] = Number(btn.dataset.ftOpt);
          render();
        });
      });

      container.querySelector('#btn-submit-final-test')?.addEventListener('click', () => {
        if (answers.some((a) => a < 0)) {
          showToast('Ответьте на все вопросы перед проверкой');
          return;
        }
        submitted = true;
        const s = test.questions.reduce((acc, q, i) => acc + (answers[i] === q.correctIndex ? 1 : 0), 0);
        const p = Math.round((s / Math.max(1, test.questions.length)) * 100);
        state.blockTestResults[block.id] = { score: s, total: test.questions.length, pct: p };
        if (test.isMandatoryBlock0 && p >= passThreshold) {
          state.block0Completed = true;
        }
        recordActivity(state, { minutes: 3, exercises: test.questions.length, xp: p >= passThreshold ? 40 : 15 });
        saveState(state);
        refreshChrome?.();
        render();
      });
    } else {
      container.querySelector('#btn-retry-final')?.addEventListener('click', () => {
        answers.fill(-1);
        submitted = false;
        render();
        window.scrollTo({ top: 0, behavior: 'auto' });
      });
      container.querySelector('#btn-finish-final')?.addEventListener('click', () => {
        if (nextBlock) {
          const nbTopic = TOPICS.find((t) => t.blockId === nextBlock.id);
          if (nbTopic) {
            openLesson(nbTopic.id);
            return;
          }
        }
        exitLesson();
      });
    }
  }

  render();
}
