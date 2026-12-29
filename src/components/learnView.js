// Карта обучения — Уровни → Модули (Блоки 0–8) → Последовательные уроки

import { BLOCKS, getTopicsForBlock, getTopicById } from '../data/curriculum.js';
import { getCourseProgress, getRecommendedTopic } from '../storage.js';
import { icon } from '../icons.js';
import { escapeHtml, pluralizeRu } from '../ui.js';

const YOUTUBE_VIDEO_RESOURCES = [
  {
    num: '1',
    badge: 'Старт',
    title: 'Как учить китайский и с чего начинать',
    meta: 'Видео-разбор для полного старта с нуля · YouTube',
    url: 'https://www.youtube.com/watch?v=Tf0v1MSg8rk'
  },
  {
    num: '2',
    badge: 'Плейлист',
    title: 'Китайский язык для начинающих',
    meta: 'Полный учебный плейлист на YouTube',
    url: 'https://www.youtube.com/playlist?list=PLQkmpub-bPbJMAqFrUZ3FqMuZhQEcPY6K'
  },
  {
    num: '3',
    badge: 'Темы и реплики',
    title: 'Серия уроков: реплики и разные темы',
    meta: 'Разговорные реплики и тематические видеоуроки · YouTube',
    url: 'https://www.youtube.com/watch?v=tX55r_Xw8n4&list=PLMAGlpHoMm6k'
  }
];

const LEVEL_GROUPS = [
  {
    id: 'lvl-0',
    title: 'Уровень 0 · Основы и произношение',
    subtitle: 'Чтение Pinyin, 4 тона и постановка звуков с нуля',
    blockIds: ['block-0', 'block-1']
  },
  {
    id: 'lvl-1',
    title: 'Уровень 1 · Базовый китайский (HSK 1)',
    subtitle: 'Первые слова, порядок слов, грамматика и иероглифы',
    blockIds: ['block-2', 'block-3', 'block-4']
  },
  {
    id: 'lvl-2',
    title: 'Уровень 2 · Разговорная практика (HSK 2–3)',
    subtitle: 'Живые ситуации, диалоги, чтение и аудирование',
    blockIds: ['block-5', 'block-6']
  },
  {
    id: 'lvl-3',
    title: 'Уровень 3 · Свободное владение (HSK 4–6)',
    subtitle: 'Аргументация, связная речь, идиомы и стилистика',
    blockIds: ['block-7', 'block-8']
  }
];

function getStatusBadge(status) {
  if (status === 'completed') return '<span class="tag tag-jade">Завершён</span>';
  if (status === 'in_progress') return '<span class="tag tag-accent">В процессе</span>';
  return '<span class="tag">Доступен</span>';
}

export function renderLearnView(root, ctx) {
  const { state, openLesson, openBlockTest } = ctx;
  const course = getCourseProgress(state);
  const completedSet = new Set(state.completedTopics || []);
  const recTopic = getRecommendedTopic(state);

  // По умолчанию раскрыт текущий модуль пользователя
  let expandedBlockId = ctx.expandedLearnBlockId || recTopic.blockId || 'block-0';

  function render() {
    root.innerHTML = `
      <div class="stack-lg view-enter">
        <!-- Заголовок раздела + общий прогресс -->
        <header class="stack-sm">
          <div class="row-between wrap">
            <div class="stack-sm" style="gap:0.2rem">
              <h1 class="page-title">Обучение</h1>
              <p class="small muted">Последовательный маршрут от первых звуков до свободного владения</p>
            </div>
            <button type="button" class="btn btn-primary btn-sm" id="learn-resume-btn">
              Урок ${escapeHtml(recTopic.number)} ${icon('arrowRight', 15)}
            </button>
          </div>

          <div class="card stack-sm" style="padding:var(--space-4)">
            <div class="row-between small">
              <span class="secondary">Пройдено уроков</span>
              <strong class="tabular">${course.completedCount} из ${course.totalTopics} (${course.percent}%)</strong>
            </div>
            <div class="progress-track" role="progressbar" aria-valuenow="${course.percent}" aria-valuemin="0" aria-valuemax="100" aria-label="Общий прогресс курса">
              <div class="progress-fill jade" style="inline-size:${course.percent}%"></div>
            </div>
          </div>
        </header>

        <!-- Отдельный блок со ссылками на видеоуроки (альтернатива для тех, кому удобнее учиться по видео) -->
        <section class="level-group" aria-label="Видеоуроки на YouTube">
          <article class="card stack-sm" style="padding:var(--space-4)">
            <div class="row-between wrap" style="gap:0.4rem">
              <div class="stack-sm" style="gap:0.15rem">
                <span class="eyebrow">Альтернативный формат</span>
                <h2 class="card-title">Видеоуроки на YouTube</h2>
              </div>
              <span class="tag">${YOUTUBE_VIDEO_RESOURCES.length} видео-подборки</span>
            </div>
            <p class="small muted">Если вам удобнее или понятнее изучать язык по видео — начните с первого ролика и переходите к плейлистам:</p>
            <div class="stack-sm" style="margin-top:0.25rem">
              ${YOUTUBE_VIDEO_RESOURCES.map((item) => `
                <a class="lesson-row ${item.num === '1' ? 'is-current' : ''}" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none; color:inherit; box-sizing:border-box">
                  <span class="lesson-status-dot" aria-hidden="true">${icon('play', 14)}</span>
                  <span class="lesson-row-info">
                    <span class="lesson-row-title">${escapeHtml(item.num)}. ${escapeHtml(item.title)}</span>
                    <span class="lesson-row-meta">${escapeHtml(item.badge)} · ${escapeHtml(item.meta)}</span>
                  </span>
                  <span class="muted" aria-hidden="true">${icon('arrowRight', 15)}</span>
                </a>
              `).join('')}
            </div>
          </article>
        </section>

        <!-- Уровни и модули -->
        ${LEVEL_GROUPS.map((lvl) => {
          const lvlBlocks = lvl.blockIds
            .map((bid) => BLOCKS.find((b) => b.id === bid))
            .filter(Boolean);

          return `
            <section class="level-group" aria-label="${escapeHtml(lvl.title)}">
              <div class="level-header">
                <div class="stack-sm" style="gap:0.15rem">
                  <h2 class="card-title">${escapeHtml(lvl.title)}</h2>
                  <p class="caption">${escapeHtml(lvl.subtitle)}</p>
                </div>
              </div>

              <div class="stack-sm">
                ${lvlBlocks.map((block) => {
                  const prog = course.blockProgress.find((p) => p.blockId === block.id) || { done: 0, total: 0, percent: 0, status: 'available' };
                  const isExpanded = expandedBlockId === block.id;
                  const isCurrentBlock = recTopic.blockId === block.id;
                  const topics = getTopicsForBlock(block.id);
                  const testScore = state.blockTestResults?.[block.id];

                  return `
                    <article class="module-card ${isExpanded ? 'is-expanded' : ''} ${isCurrentBlock ? 'is-current' : ''}">
                      <button type="button" class="module-trigger" data-toggle-block="${block.id}" aria-expanded="${isExpanded ? 'true' : 'false'}">
                        <div class="row-between" style="inline-size:100%">
                          <div class="row wrap" style="gap:0.45rem">
                            <span class="eyebrow">Модуль ${block.number}</span>
                            ${getStatusBadge(prog.status)}
                          </div>
                          <span class="module-chevron" aria-hidden="true">${icon('chevronDown', 18)}</span>
                        </div>

                        <div class="stack-sm" style="gap:0.2rem; inline-size:100%">
                          <strong style="font-size:1.05rem; line-height:1.3">${escapeHtml(block.title)}</strong>
                          <span class="small muted">${escapeHtml(block.goal)}</span>
                        </div>

                        <div class="stack-sm" style="gap:0.35rem; inline-size:100%">
                          <div class="row-between caption">
                            <span>${topics.length} ${pluralizeRu(topics.length, 'урок', 'урока', 'уроков')}</span>
                            <strong class="tabular" style="color:var(--ink)">${prog.done}/${prog.total} · ${prog.percent}%</strong>
                          </div>
                          <div class="progress-track">
                            <div class="progress-fill ${prog.status === 'completed' ? 'jade' : ''}" style="inline-size:${prog.percent}%"></div>
                          </div>
                        </div>
                      </button>

                      <div class="module-body">
                        ${block.sections.map((section) => {
                          const secTopics = section.topicIds.map((tid) => getTopicById(tid)).filter(Boolean);
                          return `
                            <div class="module-section-title">${escapeHtml(section.title)}</div>
                            <div class="stack-sm">
                              ${secTopics.map((topic) => {
                                const isDone = completedSet.has(topic.id);
                                const isCurrent = recTopic.id === topic.id;
                                const vocabCount = (topic.vocab || []).length;
                                return `
                                  <button type="button" class="lesson-row ${isDone ? 'is-done' : ''} ${isCurrent ? 'is-current' : ''}" data-open-lesson="${topic.id}">
                                    <span class="lesson-status-dot" aria-hidden="true">
                                      ${isDone ? icon('check', 15) : escapeHtml(topic.number)}
                                    </span>
                                    <span class="lesson-row-info">
                                      <span class="lesson-row-title">${escapeHtml(topic.title)}</span>
                                      <span class="lesson-row-meta">
                                        Урок ${escapeHtml(topic.number)}${vocabCount ? ` · ${vocabCount} ${pluralizeRu(vocabCount, 'слово', 'слова', 'слов')}` : ''}${isCurrent ? ' · Следующий шаг' : isDone ? ' · Пройден' : ''}
                                      </span>
                                    </span>
                                    <span class="muted" aria-hidden="true">${icon('chevronRight', 16)}</span>
                                  </button>
                                `;
                              }).join('')}
                            </div>
                          `;
                        }).join('')}

                        <div style="padding-top:0.5rem">
                          <button type="button" class="btn btn-outline btn-block" data-open-test="${block.id}">
                            ${icon('award', 16)} Итоговая проверка модуля ${block.number}
                            ${typeof testScore?.pct === 'number' ? `<span class="tag tag-jade" style="margin-inline-start:auto">${testScore.pct}%</span>` : ''}
                          </button>
                        </div>
                      </div>
                    </article>
                  `;
                }).join('')}
              </div>
            </section>
          `;
        }).join('')}
      </div>
    `;

    root.querySelector('#learn-resume-btn')?.addEventListener('click', () => openLesson(recTopic.id));

    root.querySelectorAll('[data-toggle-block]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const bid = btn.dataset.toggleBlock;
        expandedBlockId = expandedBlockId === bid ? null : bid;
        ctx.setExpandedLearnBlock?.(expandedBlockId);
        render();
      });
    });

    root.querySelectorAll('[data-open-lesson]').forEach((btn) => {
      btn.addEventListener('click', () => openLesson(btn.dataset.openLesson));
    });

    root.querySelectorAll('[data-open-test]').forEach((btn) => {
      btn.addEventListener('click', () => openBlockTest(btn.dataset.openTest));
    });
  }

  render();
}
