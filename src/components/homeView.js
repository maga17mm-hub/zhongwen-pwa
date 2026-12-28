// Главная страница (Dashboard) — за 3 секунды понятно, что делать дальше

import { getBlockById } from '../data/curriculum.js';
import {
  getRecommendedTopic,
  getCourseProgress,
  getTodayProgress,
  getEffectiveStreak,
  getSrsSummary,
  seedStarterSrsWords
} from '../storage.js';
import { icon } from '../icons.js';
import {
  escapeHtml,
  getGreetingByHour,
  pluralizeRu,
  renderProgressRing
} from '../ui.js';

function getLevelLabel(blockNumber) {
  if (blockNumber <= 1) return 'Уровень 0 · Основы и фонетика';
  if (blockNumber <= 4) return 'Уровень 1 · База HSK 1';
  if (blockNumber <= 6) return 'Уровень 2 · Разговорная речь';
  return 'Уровень 3 · Свободное владение';
}

export function renderHomeView(root, ctx) {
  const { state, openLesson, setTab, openPracticeMode, showToast } = ctx;

  const recTopic = getRecommendedTopic(state);
  const recBlock = getBlockById(recTopic.blockId);
  const course = getCourseProgress(state);
  const blockProg = course.blockProgress.find((b) => b.blockId === recTopic.blockId);
  const today = getTodayProgress(state);
  const streak = getEffectiveStreak(state);
  const srs = getSrsSummary(state);

  const isBrandNew = course.completedCount === 0 && (state.xp || 0) === 0;
  const greeting = getGreetingByHour();
  const subtitle = isBrandNew
    ? 'Начни свой путь в китайском — один шаг за раз.'
    : today.goalMet
      ? 'Отличный темп! Ежедневная цель уже выполнена.'
      : 'Продолжим изучать китайский?';

  const nextOutcome = (recTopic.outcomes && recTopic.outcomes[0]) || recTopic.goal;
  const ctaLabel = isBrandNew ? 'Начать обучение' : 'Продолжить обучение';
  const wordsLearnedCount = srs.totalTracked;

  root.innerHTML = `
    <div class="stack-lg view-enter">
      <!-- 1. Приветствие -->
      <header class="dash-header">
        <h1 class="page-title">${escapeHtml(greeting)}!</h1>
        <p class="secondary">${escapeHtml(subtitle)}</p>
      </header>

      <!-- 2. Главная карточка следующего шага (единственный главный акцент страницы) -->
      <section class="hero-lesson-card" aria-label="Текущий шаг обучения">
        <div class="hero-lesson-meta">
          <span class="tag tag-accent">${escapeHtml(getLevelLabel(recBlock?.number ?? 0))}</span>
          <span class="tag">Блок ${recBlock ? recBlock.number : 0} · Урок ${escapeHtml(recTopic.number)}</span>
        </div>

        <div class="stack-sm">
          <div class="caption">${escapeHtml(recBlock?.title || '')}</div>
          <h2 class="hero-lesson-title">${escapeHtml(recTopic.title)}</h2>
          <p class="hero-lesson-goal">${escapeHtml(nextOutcome)}</p>
        </div>

        <div class="stack-sm" style="gap:0.4rem">
          <div class="row-between caption">
            <span>Прогресс модуля</span>
            <strong class="tabular" style="color:var(--ink)">${blockProg ? `${blockProg.done} из ${blockProg.total} уроков (${blockProg.percent}%)` : '0%'}</strong>
          </div>
          <div class="progress-track" role="progressbar" aria-valuenow="${blockProg?.percent || 0}" aria-valuemin="0" aria-valuemax="100" aria-label="Прогресс текущего модуля">
            <div class="progress-fill" style="inline-size:${Math.max(blockProg?.percent || 0, isBrandNew ? 4 : 0)}%"></div>
          </div>
        </div>

        <div class="hero-cta-row">
          <button type="button" class="btn btn-primary btn-lg" id="home-cta-continue">
            ${escapeHtml(ctaLabel)} ${icon('arrowRight', 18)}
          </button>
          <button type="button" class="btn btn-outline" id="home-open-path">
            Карта курса
          </button>
        </div>
      </section>

      <!-- 3. Ежедневная цель + Повторение слов -->
      <div class="dash-split">
        <section class="card stack" aria-label="Ежедневная цель">
          <div class="row-between">
            <h2 class="card-title">Ежедневная цель</h2>
            <span class="tag ${today.goalMet ? 'tag-jade' : ''}">${today.goalMet ? 'Выполнена' : `${today.targetMinutes} мин`}</span>
          </div>

          <div class="goal-card">
            ${renderProgressRing(today.overallPct, { size: 76, stroke: 6, label: `Ежедневная цель выполнена на ${today.overallPct}%` })}
            <div class="goal-checklist">
              <div class="goal-row">
                <span class="goal-row-label">
                  <span class="goal-check ${today.minutes >= today.targetMinutes ? 'done' : ''}" aria-hidden="true">${icon('check', 11)}</span>
                  Обучение
                </span>
                <strong class="tabular">${today.minutes} / ${today.targetMinutes} мин</strong>
              </div>
              <div class="goal-row">
                <span class="goal-row-label">
                  <span class="goal-check ${today.words >= today.targetWords ? 'done' : ''}" aria-hidden="true">${icon('check', 11)}</span>
                  Новые слова
                </span>
                <strong class="tabular">${today.words} / ${today.targetWords}</strong>
              </div>
              <div class="goal-row">
                <span class="goal-row-label">
                  <span class="goal-check ${today.lessons >= today.targetLessons ? 'done' : ''}" aria-hidden="true">${icon('check', 11)}</span>
                  Уроки
                </span>
                <strong class="tabular">${today.lessons} / ${today.targetLessons}</strong>
              </div>
            </div>
          </div>
        </section>

        <section class="card review-prompt-card" aria-label="Интервальное повторение">
          <div class="stack-sm">
            <div class="row-between">
              <h2 class="card-title">Пора повторить слова</h2>
              <span class="tag ${srs.due > 0 ? 'tag-accent' : 'tag-jade'}">SRS</span>
            </div>

            ${srs.due > 0 ? `
              <div class="row" style="align-items:baseline; gap:0.5rem">
                <span class="review-count-big">${srs.due}</span>
                <span class="small muted">${pluralizeRu(srs.due, 'слово ждёт повторения', 'слова ждут повторения', 'слов ждут повторения')}</span>
              </div>
              <p class="caption">Интервальное повторение закрепляет иероглифы и тоны в долговременной памяти.</p>
            ` : srs.totalTracked === 0 ? `
              <p class="small secondary">Добавьте 8 базовых слов приветствий или пройдите первый урок — система сама напомнит, когда их повторить.</p>
            ` : `
              <div class="row" style="gap:0.45rem; color:var(--jade)">
                ${icon('checkCircle', 20)}
                <strong class="small">На сегодня все слова повторены</strong>
              </div>
              <p class="caption">В изучении ${srs.totalTracked} ${pluralizeRu(srs.totalTracked, 'слово', 'слова', 'слов')}, освоено ${srs.mastered}.</p>
            `}
          </div>

          ${srs.due > 0 ? `
            <button type="button" class="btn btn-ink btn-block" id="home-start-srs">
              ${icon('repeat', 16)} Повторить сейчас (${srs.due})
            </button>
          ` : srs.totalTracked === 0 ? `
            <button type="button" class="btn btn-outline btn-block" id="home-seed-srs">
              ${icon('sparkles', 16)} Выучить 8 первых слов
            </button>
          ` : `
            <button type="button" class="btn btn-outline btn-block" id="home-open-practice">
              ${icon('target', 16)} Свободная практика
            </button>
          `}
        </section>
      </div>

      <!-- 4. Прогресс — лаконичные метрики -->
      <section class="stack-sm" aria-label="Ваш прогресс">
        <div class="row-between">
          <h2 class="eyebrow">Ваш прогресс</h2>
          <button type="button" class="btn btn-ghost btn-sm" id="home-open-profile">Подробнее ${icon('chevronRight', 14)}</button>
        </div>
        <div class="stats-grid">
          <div class="metric-card">
            <span class="metric-value">${wordsLearnedCount}</span>
            <span class="metric-label">${pluralizeRu(wordsLearnedCount, 'изученное слово', 'изученных слова', 'изученных слов')}</span>
          </div>
          <div class="metric-card">
            <span class="metric-value">${course.completedCount}<span class="muted" style="font-size:0.95rem; font-weight:500"> / ${course.totalTopics}</span></span>
            <span class="metric-label">завершено уроков</span>
          </div>
          <div class="metric-card">
            <span class="metric-value">${streak}</span>
            <span class="metric-label">${pluralizeRu(streak, 'день подряд', 'дня подряд', 'дней подряд')}</span>
          </div>
          <div class="metric-card">
            <span class="metric-value">${course.percent}%</span>
            <span class="metric-label">общий прогресс</span>
          </div>
        </div>
      </section>
    </div>
  `;

  root.querySelector('#home-cta-continue')?.addEventListener('click', () => openLesson(recTopic.id));
  root.querySelector('#home-open-path')?.addEventListener('click', () => setTab('learn'));
  root.querySelector('#home-open-profile')?.addEventListener('click', () => setTab('profile'));

  root.querySelector('#home-start-srs')?.addEventListener('click', () => openPracticeMode('srs'));
  root.querySelector('#home-open-practice')?.addEventListener('click', () => setTab('practice'));
  root.querySelector('#home-seed-srs')?.addEventListener('click', () => {
    seedStarterSrsWords(state);
    showToast('Добавлено 8 базовых слов в повторение');
    openPracticeMode('srs');
  });
}
