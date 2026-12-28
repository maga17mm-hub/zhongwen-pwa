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
import { speakChinese, playSyllable } from '../audio.js';
import { saveState } from '../storage.js';
import { createPitchLab } from './pitchLab.js';
import { createHanziPad } from './hanziPad.js';
import { mountArticulationGuide } from './articulationGuide.js';
import { mountSyllableBuilder, mountRandomSyllables, mountReadingDrills } from './phoneticsLab.js';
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
  if (/请问.*Wi-Fi.*多少/.test(raw)) return '请问，Wi-Fi 密码是多少？';
  const cleaned = String(raw)
    .replace(/\([^)]*\)/g, '')
    .replace(/（[^）]*）/g, '');
  const parts = cleaned
    .split(/\s*(?:\/|\bvs\b|,|—)\s*/)
    .map((p) => (p.match(/[\u4e00-\u9fff][\u4e00-\u9fff，。！？、：；…]{0,220}/)?.[0] || '').trim())
    .filter(Boolean);
  return parts.join(' / ');
}

// Подсвечивает и делает кликабельными для озвучки ВСЕ китайские слова и фразы внутри русского текста
function highlightInlineCjkHtml(plainText) {
  const s = String(plainText ?? '');
  if (!s) return '';
  if (/[\u4e00-\u9fff]/.test(s) === false) return escapeHtml(s);

  const re = /请问，?Wi-Fi\s*密码是多少？?|[\u4e00-\u9fff][\u4e00-\u9fff，。！？、：；…]{0,220}/g;
  let out = '';
  let last = 0;
  let match;
  while ((match = re.exec(s)) !== null) {
    if (match.index > last) {
      out += escapeHtml(s.slice(last, match.index));
    }
    const rawCjk = match[0];
    const clean = rawCjk.replace(/^[\s,，、。！？：；…]+|[\s,，、。！？：；…]+$/g, '');
    if (!clean) {
      out += escapeHtml(rawCjk);
    } else {
      const lead = rawCjk.slice(0, rawCjk.indexOf(clean));
      const trail = rawCjk.slice(rawCjk.indexOf(clean) + clean.length);
      out += escapeHtml(lead);
      out += `<button type="button" class="inline-cjk-btn" data-speak-text="${escapeHtml(clean)}" aria-label="Произнести ${escapeHtml(clean)}">${escapeHtml(clean)} ${icon('volume', 11)}</button>`;
      out += escapeHtml(trail);
    }
    last = re.lastIndex;
  }
  if (last < s.length) out += escapeHtml(s.slice(last));
  return out;
}

function getPrevTopic(topicId) {
  const idx = TOPICS.findIndex((t) => t.id === topicId);
  if (idx <= 0) return null;
  return TOPICS[idx - 1];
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

  const topic = getTopicById(ctx.activeLessonId) || TOPICS[0];
  renderTopicDetail(container, topic, ctx);
}

// Итоговая проверка знаний по блоку (без системы баллов/прогресса — только самопроверка и разбор)
function renderBlockFinalTestView(container, ctx) {
  const { state, activeBlockTestId, setActiveBlockTest, setActiveLesson, showToast } = ctx;
  const block = getBlockById(activeBlockTestId);
  const test = BLOCK_FINAL_TESTS[activeBlockTestId];
  if (!block || !test) {
    setActiveBlockTest(null);
    return;
  }

  const answers = new Array(test.questions.length).fill(-1);
  let submitted = false;

  function render() {
    const total = test.questions.length;
    const score = submitted
      ? test.questions.reduce((acc, q, i) => acc + (answers[i] === q.correctIndex ? 1 : 0), 0)
      : 0;
    const pct = submitted ? Math.round((score / Math.max(1, total)) * 100) : 0;
    const passThreshold = test.passScorePct || 70;
    const passed = submitted && pct >= passThreshold;
    const isGateBlocked = Boolean(test.isMandatoryBlock0 && submitted && !passed);
    const nextBlock = BLOCKS.find((b) => b.number === block.number + 1) || null;

    container.innerHTML = `
      <div class="stack">
        <div class="row-between">
          <button type="button" class="btn btn-ghost btn-sm" id="btn-back-to-topic">
            ${icon('back', 15)} Вернуться к теме
          </button>
          <span class="tag">Блок ${block.number}</span>
        </div>

        <div class="card hero-card stack-sm">
          <h2>${escapeHtml(test.title)}</h2>
          <p class="small muted">${escapeHtml(test.subtitle)}. Вопросы по всему блоку для самопроверки.</p>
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
              <strong>${q.audio ? escapeHtml(q.prompt) : highlightInlineCjkHtml(q.prompt)}</strong>
              <div class="stack-sm">
                ${q.options.map((opt, oi) => {
                  let cls = 'btn btn-outline btn-sm';
                  if (!submitted && picked === oi) cls = 'btn btn-primary btn-sm';
                  if (submitted) {
                    if (oi === q.correctIndex) cls = 'btn btn-jade btn-sm';
                    else if (picked === oi) cls = 'btn btn-danger btn-sm';
                  }
                  const cjkOpt = !q.audio ? extractCjkAudioText(opt) : '';
                  return `
                    <div class="row" style="gap:6px; align-items:stretch">
                      <button type="button" class="${cls}" style="flex:1; justify-content:flex-start; text-align:left" data-ft-q="${qi}" data-ft-opt="${oi}" ${submitted ? 'disabled' : ''}>
                        ${escapeHtml(opt)}
                      </button>
                      ${cjkOpt ? `<button type="button" class="inline-play-btn" style="margin:0; flex-shrink:0" data-ft-opt-say="${escapeHtml(cjkOpt)}" aria-label="Слушать">${icon('volume', 13)}</button>` : ''}
                    </div>
                  `;
                }).join('')}
              </div>
              ${submitted ? `
                <div class="small" style="color:${isRight ? 'var(--jade)' : 'var(--danger)'}">
                  <strong>${isRight ? 'Верно.' : 'Неверно.'}</strong> ${highlightInlineCjkHtml(q.explain || '')}
                </div>
              ` : ''}
            </div>
          `;
        }).join('')}

        ${!submitted ? `
          <button type="button" class="btn btn-primary btn-block" id="btn-submit-final-test">
            Проверить ответы
          </button>
        ` : `
          <div class="card-soft stack-sm">
            <div class="row-between">
              <strong>Результат: ${score} из ${total} (${pct}%)</strong>
              <span class="tag ${passed ? 'tag-jade' : 'tag-primary'}">${passed ? 'Зачтено' : `Нужно от ${passThreshold}%`}</span>
            </div>
            ${test.isMandatoryBlock0 ? (
              passed
                ? '<div class="small" style="color:var(--jade)">Блок 0 успешно пройден! Вы научились читать Pinyin, тоны и сочетания звуков и можете переходить к Блоку 1.</div>'
                : `<div class="small" style="color:var(--danger)">Нельзя считать Блок 0 пройденным только после теории: для перехода к Блоку 1 наберите минимум ${passThreshold}%. Разберите ошибки выше и повторите тест.</div>`
            ) : '<div class="small muted">Разбор каждого ответа показан выше.</div>'}
          </div>
          <div class="grid-2">
            <button type="button" class="btn btn-outline" id="btn-retry-final">Пройти снова</button>
            <button type="button" class="btn btn-primary" id="btn-finish-final" ${isGateBlocked ? 'disabled' : ''}>
              ${isGateBlocked
                ? `Сдайте от ${passThreshold}% →`
                : nextBlock
                  ? `Блок ${nextBlock.number} →`
                  : 'К Теме 1.1'}
            </button>
          </div>
        `}
      </div>
    `;

    container.querySelector('#btn-back-to-topic').addEventListener('click', () => setActiveBlockTest(null));

    container.querySelectorAll('[data-ft-audio]').forEach((btn) => {
      btn.addEventListener('click', () => speakChinese(btn.dataset.ftAudio, { speed: state.speed }));
    });
    container.querySelectorAll('[data-ft-opt-say], [data-speak-text]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const txt = btn.dataset.ftOptSay || btn.dataset.speakText;
        if (txt) speakChinese(txt, { speed: state.speed });
      });
    });

    if (!submitted) {
      container.querySelectorAll('[data-ft-q]').forEach((btn) => {
        btn.addEventListener('click', () => {
          answers[Number(btn.dataset.ftQ)] = Number(btn.dataset.ftOpt);
          render();
        });
      });

      container.querySelector('#btn-submit-final-test').addEventListener('click', () => {
        if (answers.some((a) => a < 0)) {
          showToast('Ответьте на все вопросы перед проверкой');
          return;
        }
        submitted = true;
        if (test.isMandatoryBlock0) {
          const s = test.questions.reduce((acc, q, i) => acc + (answers[i] === q.correctIndex ? 1 : 0), 0);
          const p = Math.round((s / Math.max(1, test.questions.length)) * 100);
          if (p >= (test.passScorePct || 70)) {
            state.block0Completed = true;
            saveState(state);
          }
        }
        render();
      });
    } else {
      container.querySelector('#btn-retry-final').addEventListener('click', () => {
        answers.fill(-1);
        submitted = false;
        render();
        window.scrollTo({ top: 0, behavior: 'auto' });
      });
      const finishBtn = container.querySelector('#btn-finish-final');
      if (finishBtn && !finishBtn.disabled) {
        finishBtn.addEventListener('click', () => {
          const nb = BLOCKS.find((b) => b.number === block.number + 1);
          const targetBlockId = nb ? nb.id : 'block-1';
          const nextBlockTopic = TOPICS.find((t) => t.blockId === targetBlockId) || TOPICS[0];
          setActiveLesson(nextBlockTopic.id);
        });
      }
    }
  }

  render();
}

function renderSoundCardsSectionHtml(soundCards) {
  return `
    <section class="card stack" aria-label="Подробный разбор каждого звука">
      <div class="row-between">
        <strong>Разбор каждого звука и правила (аудио + артикуляция)</strong>
        <span class="tag">${soundCards.length} шт.</span>
      </div>
      <div class="stack">
        ${soundCards.map((c) => `
          <article class="sound-detail-card stack-sm">
            <div class="sound-detail-head">
              <div class="row" style="gap:10px; align-items:center">
                <div class="sound-symbol-badge">${escapeHtml(c.symbol)}</div>
                <div>
                  <div class="small muted">${escapeHtml(c.role || '')}</div>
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
              <div><strong>Язык, губы и органы речи:</strong> ${escapeHtml(c.organs)}</div>
              <div><strong>На что обратить внимание:</strong> ${highlightInlineCjkHtml(c.watchOut)}</div>
            </div>
            ${(c.examples || []).length ? `
              <div class="stack-sm">
                <div class="small muted"><strong>Примеры (нажмите, чтобы услышать):</strong></div>
                <div class="row wrap" style="gap:6px">
                  ${c.examples.map((ex) => `
                    <button type="button" class="breakdown-chip" style="cursor:pointer; font-family:inherit; color:var(--ink)" data-speak-text="${escapeHtml(ex.hanzi)}" data-speak-py="${escapeHtml(ex.py || '')}">
                      ${icon('volume', 11)} <b>${escapeHtml(ex.py)}</b> · ${escapeHtml(ex.hanzi)} — ${escapeHtml(ex.ru)}
                    </button>
                  `).join('')}
                </div>
              </div>
            ` : ''}
            ${c.compare ? `
              <div class="small muted" style="border-top:1px dashed var(--border); padding-top:6px">
                <strong>Сравнение (${escapeHtml(c.compare.pair)}):</strong> ${highlightInlineCjkHtml(c.compare.note)}
              </div>
            ` : ''}
          </article>
        `).join('')}
      </div>
    </section>
  `;
}

// Основной экран: открывается сразу выбранная тема (без словаря, без прогресса, вся китайская речь озвучена)
function renderTopicDetail(container, topic, ctx) {
  const { state, setActiveLesson, setActiveBlockTest, showToast, openDrawer } = ctx;
  const block = getBlockById(topic.blockId);
  const nextTopic = getNextTopic(topic.id);
  const prevTopic = getPrevTopic(topic.id);
  const nextBlock = block ? BLOCKS.find((b) => b.number === block.number + 1) : null;
  const block0Locked = Boolean(block?.number === 0 && !state.block0Completed);
  let hidePinyin = false;

  const quizAnswers = new Array((topic.quiz || []).length).fill(-1);
  let quizSubmitted = false;

  container.innerHTML = `
    <div class="stack">
      <!-- 1. НАЗВАНИЕ И ЦЕЛЬ ТЕМЫ -->
      <section class="card hero-card stack-sm" aria-label="Название и цель темы">
        <div>
          <span class="tag tag-primary">Блок ${block ? block.number : ''} · Тема ${escapeHtml(topic.number)}</span>
        </div>
        <h2>${highlightInlineCjkHtml(topic.title)}</h2>
        <p class="muted">${highlightInlineCjkHtml(topic.goal)}</p>
        ${(topic.outcomes || []).length ? `
          <div class="card-soft stack-sm" style="margin-top:4px">
            <strong class="small">Чему вы научитесь в этой теме:</strong>
            <ul class="theory-list">
              ${topic.outcomes.map((o) => `<li>${highlightInlineCjkHtml(o)}</li>`).join('')}
            </ul>
          </div>
        ` : ''}
      </section>

      <!-- 2. ПОДРОБНЫЙ КОНСПЕКТ (включая озвучку всех китайских слов прямо в тексте) -->
      <section class="card stack" aria-label="Подробный конспект">
        <div class="row-between">
          <strong>Подробный конспект</strong>
          <span class="tag">Теория</span>
        </div>
        ${(topic.theory || []).map((sec) => `
          <div class="stack-sm">
            <strong style="font-size:15px">${highlightInlineCjkHtml(sec.heading)}</strong>
            ${(sec.paragraphs || []).map((p) => `<p class="theory-paragraph">${highlightInlineCjkHtml(p)}</p>`).join('')}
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
                <div>${highlightInlineCjkHtml(ex.ru)}</div>
                ${ex.highlight ? `<div><span class="example-highlight">Правило: ${highlightInlineCjkHtml(ex.highlight)}</span></div>` : ''}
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

      ${(topic.soundCards || []).length ? renderSoundCardsSectionHtml(topic.soundCards) : ''}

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
                          ${row.map((cell) => `<td>${highlightInlineCjkHtml(cell)}</td>`).join('')}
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
          <strong>Слова темы (${topic.vocab.length})</strong>
          <div class="stack-sm">
            ${topic.vocab.map((w, vi) => `
              <div class="card-soft stack-sm">
                <div class="row-between">
                  <div>
                    <span class="hanzi-md tone-${w.tone || 1}">${escapeHtml(w.char)}</span>
                    <strong class="topic-py-text" style="margin-left:8px">${escapeHtml(w.py)}</strong>
                  </div>
                  <button type="button" class="btn btn-outline btn-sm" data-vocab-say="${vi}" aria-label="Произнести слово">${icon('volume', 14)} Слушать</button>
                </div>
                <div><strong>${escapeHtml(w.ru)}</strong> ${w.breakdown ? `<span class="small muted">· ${highlightInlineCjkHtml(w.breakdown)}</span>` : ''}</div>
                ${w.example ? `
                  <div class="row-between small muted" style="align-items:flex-start; gap:8px">
                    <span>${escapeHtml(w.example)} <span class="topic-py-inline">(${escapeHtml(w.examplePy || '')})</span> — ${escapeHtml(w.exampleRu || '')}</span>
                    <button type="button" class="inline-play-btn" style="margin:0; flex-shrink:0" data-speak-text="${escapeHtml(w.example)}" data-speak-py="${escapeHtml(w.examplePy || '')}" aria-label="Слушать пример">${icon('volume', 12)} Пример</button>
                  </div>
                ` : ''}
              </div>
            `).join('')}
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
              ${topic.remember.map((r) => `<li>${highlightInlineCjkHtml(r)}</li>`).join('')}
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
                  <span><strong>Правильно:</strong> ${highlightInlineCjkHtml(m.right)}</span>
                  ${cjkRight ? `<button type="button" class="inline-play-btn" style="margin:0; flex-shrink:0" data-speak-text="${escapeHtml(cjkRight)}" aria-label="Слушать правильный вариант">${icon('volume', 12)}</button>` : ''}
                </div>
                ${m.why ? `<div class="small"><strong>Почему:</strong> ${highlightInlineCjkHtml(m.why)}</div>` : ''}
                ${m.tip ? `<div class="small muted"><strong>Как запомнить:</strong> ${highlightInlineCjkHtml(m.tip)}</div>` : ''}
              </div>
            `;
          }).join('')}
        </section>
      ` : ''}

      <!-- 7. ПРАКТИЧЕСКИЕ УПРАЖНЕНИЯ -->
      <section class="card stack" id="topic-exercises-section" aria-label="Практические упражнения">
        <strong>Практические упражнения</strong>
        <div id="topic-exercises-mount" class="stack"></div>
      </section>

      <!-- 8. САМОПРОВЕРКА ПО ТЕМЕ -->
      <section class="card stack" id="topic-quiz-section" aria-label="Проверка знаний">
        <div class="row-between">
          <strong>Вопросы для самопроверки</strong>
          <span class="tag">${(topic.quiz || []).length} вопросов</span>
        </div>
        <div id="topic-quiz-mount" class="stack"></div>
      </section>

      <!-- 9. ИТОГ И ПЕРЕХОД -->
      <section class="card hero-card stack" id="topic-summary-section" aria-label="Итог темы">
        <strong>Итог темы ${escapeHtml(topic.number)}</strong>
        ${(topic.summary?.learned || []).length ? `
          <ul class="theory-list">
            ${topic.summary.learned.map((l) => `<li>${highlightInlineCjkHtml(l)}</li>`).join('')}
          </ul>
        ` : ''}
        <div class="grid-2" style="margin-top:4px">
          ${prevTopic
            ? `<button type="button" class="btn btn-outline" id="btn-topic-prev">${icon('back', 14)} ${escapeHtml(prevTopic.number)}</button>`
            : '<span></span>'}
          ${nextTopic && nextTopic.blockId === topic.blockId
            ? `<button type="button" class="btn btn-primary" id="btn-topic-next">Следующая: ${escapeHtml(nextTopic.number)} ${icon('arrowRight', 15)}</button>`
            : block
              ? `<button type="button" class="btn btn-primary" id="btn-topic-block-final">Тест блока ${block.number} ${icon('arrowRight', 15)}</button>`
              : ''}
        </div>
        <div class="grid-2" style="margin-top:2px">
          <button type="button" class="btn btn-outline btn-sm" id="btn-topic-open-drawer-bottom">${icon('menu', 14)} Все блоки и темы</button>
          ${nextBlock
            ? `<button type="button" class="btn btn-outline btn-sm" id="btn-topic-next-block">${block0Locked ? 'Итоговый тест Блока 0 →' : `К Блоку ${nextBlock.number} →`}</button>`
            : '<span></span>'}
        </div>
      </section>
    </div>
  `;

  // Переключатель скрытия Pinyin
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

  container.querySelectorAll('[data-syll-play]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const k = btn.dataset.syllPlay;
      if (k) playSyllable(k, state.speed);
    });
  });

  container.querySelectorAll('[data-ex-say]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const ex = topic.examples[Number(btn.dataset.exSay)];
      if (ex) speakChinese(ex.hanzi, { speed: state.speed, pinyinHint: ex.py });
    });
  });

  container.querySelectorAll('[data-vocab-say]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const w = topic.vocab[Number(btn.dataset.vocabSay)];
      if (w) speakChinese(w.char, { speed: state.speed, pinyinHint: w.py });
    });
  });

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

  mountSpecialTopicWidgets(
    container.querySelector('#topic-special-widgets'),
    topic,
    container._cleanups,
    state
  );

  renderTopicExercises(container.querySelector('#topic-exercises-mount'), topic.exercises || [], state, showToast);

  // Вопросы самопроверки
  const quizMount = container.querySelector('#topic-quiz-mount');

  function renderQuiz() {
    const questions = topic.quiz || [];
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
            <strong>${q.audio ? escapeHtml(q.prompt) : highlightInlineCjkHtml(q.prompt)}</strong>
            <div class="stack-sm">
              ${q.options.map((opt, oi) => {
                let cls = 'btn btn-outline btn-sm';
                if (!quizSubmitted && picked === oi) cls = 'btn btn-primary btn-sm';
                if (quizSubmitted) {
                  if (oi === q.correctIndex) cls = 'btn btn-jade btn-sm';
                  else if (picked === oi) cls = 'btn btn-danger btn-sm';
                }
                const cjkOpt = !q.audio ? extractCjkAudioText(opt) : '';
                return `
                  <div class="row" style="gap:6px; align-items:stretch">
                    <button type="button" class="${cls}" style="flex:1; justify-content:flex-start; text-align:left" data-tq-idx="${qi}" data-tq-opt="${oi}" ${quizSubmitted ? 'disabled' : ''}>
                      ${escapeHtml(opt)}
                    </button>
                    ${cjkOpt ? `<button type="button" class="inline-play-btn" style="margin:0; flex-shrink:0" data-speak-text="${escapeHtml(cjkOpt)}" aria-label="Слушать вариант">${icon('volume', 13)}</button>` : ''}
                  </div>
                `;
              }).join('')}
            </div>
            ${quizSubmitted ? `
              <div class="small" style="color:${isRight ? 'var(--jade)' : 'var(--danger)'}">
                <strong>${isRight ? 'Верно.' : 'Неверно.'}</strong> ${highlightInlineCjkHtml(q.explain || '')}
              </div>
            ` : ''}
          </div>
        `;
      }).join('')}

      ${!quizSubmitted ? `
        <button type="button" class="btn btn-primary btn-block" id="btn-submit-topic-quiz">
          Проверить ответы
        </button>
      ` : `
        <button type="button" class="btn btn-outline btn-sm" id="btn-retry-topic-quiz">Ответить заново</button>
      `}
    `;

    quizMount.querySelectorAll('[data-tq-audio]').forEach((btn) => {
      btn.addEventListener('click', () => speakChinese(btn.dataset.tqAudio, { speed: state.speed }));
    });
    quizMount.querySelectorAll('[data-speak-text]').forEach((btn) => {
      btn.addEventListener('click', () => speakChinese(btn.dataset.speakText, { speed: state.speed }));
    });

    if (!quizSubmitted) {
      quizMount.querySelectorAll('[data-tq-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          quizAnswers[Number(btn.dataset.tqIdx)] = Number(btn.dataset.tqOpt);
          renderQuiz();
        });
      });

      quizMount.querySelector('#btn-submit-topic-quiz').addEventListener('click', () => {
        if (quizAnswers.some((a) => a < 0)) {
          showToast('Ответьте на все вопросы перед проверкой');
          return;
        }
        quizSubmitted = true;
        renderQuiz();
      });
    } else {
      quizMount.querySelector('#btn-retry-topic-quiz').addEventListener('click', () => {
        quizAnswers.fill(-1);
        quizSubmitted = false;
        renderQuiz();
      });
    }
  }

  renderQuiz();

  // Навигация между темами внизу
  const prevBtn = container.querySelector('#btn-topic-prev');
  if (prevBtn && prevTopic) prevBtn.addEventListener('click', () => setActiveLesson(prevTopic.id));

  const nextBtn = container.querySelector('#btn-topic-next');
  if (nextBtn && nextTopic) nextBtn.addEventListener('click', () => setActiveLesson(nextTopic.id));

  const finalBtn = container.querySelector('#btn-topic-block-final');
  if (finalBtn && block) finalBtn.addEventListener('click', () => setActiveBlockTest(block.id));

  const drawerBottomBtn = container.querySelector('#btn-topic-open-drawer-bottom');
  if (drawerBottomBtn && openDrawer) drawerBottomBtn.addEventListener('click', () => openDrawer());

  const nextBlockBtn = container.querySelector('#btn-topic-next-block');
  if (nextBlockBtn && nextBlock) {
    nextBlockBtn.addEventListener('click', () => {
      if (block0Locked) {
        setActiveBlockTest('block-0');
        return;
      }
      const nbTopic = TOPICS.find((t) => t.blockId === nextBlock.id);
      if (nbTopic) setActiveLesson(nbTopic.id);
    });
  }

  // Делегированная озвучка всех встроенных китайских кнопок [data-speak-text] внутри темы (за исключением отдельно привязанных в exercises/quiz выше — исключаем дубли через один обработчик!)
  container.querySelectorAll('[data-speak-text]').forEach((btn) => {
    if (btn.closest('#topic-quiz-mount') || btn.closest('#topic-exercises-mount')) return;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const txt = btn.dataset.speakText;
      if (txt) speakChinese(txt, { speed: state.speed, pinyinHint: btn.dataset.speakPy || null });
    });
  });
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
            ${line.note ? `<div class="small muted">Разбор: ${highlightInlineCjkHtml(line.note)}</div>` : ''}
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

function mountSpecialTopicWidgets(mount, topic, cleanups, state) {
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
      const stop = createPitchLab(slot.querySelector('#w-pitch-mount'), {});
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
          <button type="button" class="btn btn-primary btn-sm" id="w-m-play">${icon('volume', 14)} Произнести</button>
        `;
        mDet.querySelector('#w-m-play').addEventListener('click', () => speakChinese(sel.hanzi, { speed: state.speed, pinyinHint: sel.py }));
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
      const stopPad = createHanziPad(slot.querySelector('#w-hanzi-mount'), { speed: state.speed });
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
    } else if (wType === 'syllable-builder') {
      slot.className = 'card stack';
      slot.innerHTML = `
        <div class="row-between">
          <strong>Тренажёр: составление слогов (инициаль + финаль)</strong>
          <span class="tag tag-primary">Практика Pinyin</span>
        </div>
        <div id="w-syll-builder"></div>
      `;
      mountSyllableBuilder(slot.querySelector('#w-syll-builder'), { getSpeed: () => state.speed });
    } else if (wType === 'random-syllables') {
      slot.className = 'card stack';
      slot.innerHTML = `
        <div class="row-between">
          <strong>Тренажёр: чтение случайно сгенерированных слогов</strong>
          <span class="tag">Самопроверка</span>
        </div>
        <div id="w-rand-syll"></div>
      `;
      mountRandomSyllables(slot.querySelector('#w-rand-syll'), { getSpeed: () => state.speed });
    } else if (wType === 'reading-drills') {
      slot.className = 'card stack';
      slot.innerHTML = `
        <div class="row-between">
          <strong>Тренажёр: чтение слогов, слов и коротких предложений</strong>
          <span class="tag tag-jade">От простого к фразам</span>
        </div>
        <div id="w-read-drills"></div>
      `;
      mountReadingDrills(slot.querySelector('#w-read-drills'), { getSpeed: () => state.speed });
    }
  });
}

function renderTopicExercises(mount, exercises, state, showToast) {
  if (!exercises || exercises.length === 0) {
    mount.innerHTML = '<div class="small muted">Переходите к вопросам самопроверки ниже.</div>';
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
            <span class="small muted">Упражнение ${idx + 1}</span>
            ${ex.audio ? `<button type="button" class="btn btn-outline btn-sm" id="ex-say-${idx}">${icon('volume', 14)} Аудио</button>` : ''}
          </div>
          <strong class="small">${ex.audio ? escapeHtml(ex.prompt) : highlightInlineCjkHtml(ex.prompt)}</strong>
          <div class="stack-sm">
            ${ex.options.map((opt, oi) => {
              let cls = 'btn btn-outline btn-sm';
              if (done) {
                if (oi === ex.answer) cls = 'btn btn-jade btn-sm';
                else if (picked === oi) cls = 'btn btn-danger btn-sm';
              }
              const cjkOpt = !ex.audio ? extractCjkAudioText(opt) : '';
              return `
                <div class="row" style="gap:6px; align-items:stretch">
                  <button type="button" class="${cls}" style="flex:1; justify-content:flex-start; text-align:left" data-ex-opt="${oi}" ${done ? 'disabled' : ''}>${escapeHtml(opt)}</button>
                  ${cjkOpt ? `<button type="button" class="inline-play-btn" style="margin:0; flex-shrink:0" data-speak-text="${escapeHtml(cjkOpt)}" aria-label="Слушать вариант">${icon('volume', 13)}</button>` : ''}
                </div>
              `;
            }).join('')}
          </div>
          ${done ? `<div class="small" style="color:${ok ? 'var(--jade)' : 'var(--danger)'}"><strong>${ok ? 'Верно.' : 'Неточно.'}</strong> ${highlightInlineCjkHtml(ex.explain || '')}</div>` : ''}
        `;
        const audioBtn = box.querySelector(`#ex-say-${idx}`);
        if (audioBtn) audioBtn.addEventListener('click', () => speakChinese(ex.audio, { speed: state.speed }));
        box.querySelectorAll('[data-speak-text]').forEach((b) => {
          b.addEventListener('click', () => speakChinese(b.dataset.speakText, { speed: state.speed }));
        });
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
          <span class="small muted">Упражнение ${idx + 1} · Сборка фразы</span>
          <strong class="small">${highlightInlineCjkHtml(ex.prompt)}</strong>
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
          ${checked ? `<div class="small" style="color:${ok ? 'var(--jade)' : 'var(--danger)'}"><strong>${ok ? 'Правильно.' : 'Порядок другой.'}</strong> Верный вариант: <button type="button" class="inline-cjk-btn" data-speak-text="${escapeHtml(targetStr)}">${escapeHtml(targetStr)} ${icon('volume', 11)}</button></div>` : ''}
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
        box.querySelectorAll('[data-speak-text]').forEach((b) => {
          b.addEventListener('click', () => speakChinese(b.dataset.speakText, { speed: state.speed }));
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
      const leftItems = pairs.map((p, i) => ({ idx: i, text: p.left, say: extractCjkAudioText(p.left) }));
      const rightItems = pairs.map((p, i) => ({ idx: i, text: p.right, say: extractCjkAudioText(p.right) }));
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
            const item = leftItems.find((x) => x.idx === selLeft);
            if (item?.say) speakChinese(item.say, { speed: state.speed });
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
              const rItem = rightItems.find((x) => x.idx === mrIdx);
              if (rItem?.say) speakChinese(rItem.say, { speed: state.speed });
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
