// 5-шаговый онбординг для абсолютных новичков — быстрый, спокойный, без барьеров

import { saveState } from '../storage.js';
import { icon } from '../icons.js';
import { escapeHtml, triggerSpeakWithFeedback } from '../ui.js';

const GOALS = [
  { id: 'travel', iconName: 'globe', title: 'Для путешествий', desc: 'Ориентироваться в Китае, заказывать еду и общаться в поездках' },
  { id: 'communication', iconName: 'message', title: 'Для общения', desc: 'Понимать живую речь, друзей и носителей языка' },
  { id: 'work', iconName: 'briefcase', title: 'Для работы и учёбы', desc: 'Подготовиться к HSK, переговорам и чтению иероглифов' },
  { id: 'general', iconName: 'sparkles', title: 'Для общего развития', desc: 'Открыть культуру Китая и освоить язык системно с нуля' }
];

const PACES = [
  { minutes: 5, label: '5 минут в день', desc: 'Лёгкий темп · 3 слова и короткий шаг' },
  { minutes: 10, label: '10 минут в день', desc: 'Оптимальный баланс · 5 слов и 1 урок', recommended: true },
  { minutes: 15, label: '15 минут в день', desc: 'Уверенный прогресс · 8 слов и практика' },
  { minutes: 20, label: '20 минут в день', desc: 'Интенсив · 10 слов, урок и повторение' }
];

export function renderOnboardingView(root, ctx) {
  const { state, finishOnboarding, showToast } = ctx;
  let step = 1;
  let selectedGoal = state.goal || 'general';
  let selectedMinutes = state.dailyMinutesGoal || 10;

  function render() {
    const dotsHtml = [1, 2, 3, 4, 5].map((n) => `
      <span class="step-dot ${n === step ? 'active' : n < step ? 'done' : ''}" aria-hidden="true"></span>
    `).join('');

    let bodyHtml = '';

    if (step === 1) {
      bodyHtml = `
        <div class="stack-sm">
          <span class="eyebrow">Добро пожаловать в 汉路</span>
          <h1 class="page-title">Начни изучать китайский с нуля</h1>
          <p class="secondary">Пошаговый курс от первых звуков и тонов до живых диалогов — спокойно, понятно и без перегрузки.</p>
        </div>

        <div class="onboarding-word-demo">
          <span class="caption">Нажмите, чтобы услышать своё первое слово</span>
          <div class="hanzi-hero" lang="zh-Hans">你好</div>
          <div class="word-focus-py">Nǐ hǎo</div>
          <div class="small muted">Привет / Здравствуйте</div>
          <button type="button" class="btn btn-outline btn-sm" id="ob-demo-say" style="margin-top:0.5rem">
            ${icon('volume', 16)} Послушать произношение
          </button>
        </div>

        <button type="button" class="btn btn-primary btn-lg btn-block" id="ob-next">
          Настроить обучение ${icon('arrowRight', 18)}
        </button>
      `;
    } else if (step === 2) {
      bodyHtml = `
        <div class="stack-sm">
          <span class="eyebrow">Шаг 2 из 5</span>
          <h1 class="section-title">Какая у тебя главная цель?</h1>
          <p class="small muted">Это поможет точнее подбирать акценты и темп на главном экране.</p>
        </div>

        <div class="stack-sm" role="radiogroup" aria-label="Выбор цели обучения">
          ${GOALS.map((g) => `
            <button type="button" class="choice-tile ${selectedGoal === g.id ? 'selected' : ''}" data-goal="${g.id}" role="radio" aria-checked="${selectedGoal === g.id ? 'true' : 'false'}">
              <span class="choice-tile-icon">${icon(g.iconName, 19)}</span>
              <span class="stack-sm" style="gap:0.15rem">
                <strong>${escapeHtml(g.title)}</strong>
                <span class="caption">${escapeHtml(g.desc)}</span>
              </span>
            </button>
          `).join('')}
        </div>

        <div class="row-between">
          <button type="button" class="btn btn-ghost" id="ob-prev">${icon('back', 16)} Назад</button>
          <button type="button" class="btn btn-primary" id="ob-next">Далее ${icon('arrowRight', 16)}</button>
        </div>
      `;
    } else if (step === 3) {
      bodyHtml = `
        <div class="stack-sm">
          <span class="eyebrow">Шаг 3 из 5</span>
          <h1 class="section-title">Сколько времени в день удобно заниматься?</h1>
          <p class="small muted">Регулярность важнее длительности. Цель можно изменить в любой момент.</p>
        </div>

        <div class="stack-sm" role="radiogroup" aria-label="Ежедневная цель">
          ${PACES.map((p) => `
            <button type="button" class="choice-tile ${selectedMinutes === p.minutes ? 'selected' : ''}" data-min="${p.minutes}" role="radio" aria-checked="${selectedMinutes === p.minutes ? 'true' : 'false'}">
              <span class="choice-tile-icon"><strong class="tabular">${p.minutes}</strong></span>
              <span class="stack-sm" style="gap:0.15rem; flex:1">
                <span class="row-between">
                  <strong>${escapeHtml(p.label)}</strong>
                  ${p.recommended ? '<span class="tag tag-jade">Рекомендуем</span>' : ''}
                </span>
                <span class="caption">${escapeHtml(p.desc)}</span>
              </span>
            </button>
          `).join('')}
        </div>

        <div class="row-between">
          <button type="button" class="btn btn-ghost" id="ob-prev">${icon('back', 16)} Назад</button>
          <button type="button" class="btn btn-primary" id="ob-next">Далее ${icon('arrowRight', 16)}</button>
        </div>
      `;
    } else if (step === 4) {
      bodyHtml = `
        <div class="stack-sm">
          <span class="eyebrow">Шаг 4 из 5</span>
          <h1 class="section-title">Как устроено обучение</h1>
          <p class="small muted">Мы разбили сложный язык на короткие понятные шаги — вам не придётся гадать, что делать дальше.</p>
        </div>

        <div class="stack-sm">
          <div class="card-soft row" style="align-items:flex-start; gap:0.85rem">
            <span class="choice-tile-icon" style="background:var(--accent-soft); color:var(--accent-text)">${icon('compass', 19)}</span>
            <div class="stack-sm" style="gap:0.15rem">
              <strong>1. Последовательный маршрут</strong>
              <span class="small muted">От чтения Pinyin и 4 тонов (Уровень 0) к первым словам, грамматике и свободным диалогам.</span>
            </div>
          </div>

          <div class="card-soft row" style="align-items:flex-start; gap:0.85rem">
            <span class="choice-tile-icon" style="background:var(--jade-soft); color:var(--jade)">${icon('volume', 19)}</span>
            <div class="stack-sm" style="gap:0.15rem">
              <strong>2. Живое произношение в каждом слове</strong>
              <span class="small muted">Более 2 000 записей носителей языка с обычной (1.0×) и медленной (0.7×) скоростью.</span>
            </div>
          </div>

          <div class="card-soft row" style="align-items:flex-start; gap:0.85rem">
            <span class="choice-tile-icon" style="background:var(--indigo-soft); color:var(--indigo)">${icon('repeat', 19)}</span>
            <div class="stack-sm" style="gap:0.15rem">
              <strong>3. Умное интервальное повторение</strong>
              <span class="small muted">Изученные слова автоматически попадают в словарь и напоминают о себе ровно перед забыванием.</span>
            </div>
          </div>
        </div>

        <div class="row-between">
          <button type="button" class="btn btn-ghost" id="ob-prev">${icon('back', 16)} Назад</button>
          <button type="button" class="btn btn-primary" id="ob-next">Понятно ${icon('arrowRight', 16)}</button>
        </div>
      `;
    } else {
      const goalObj = GOALS.find((g) => g.id === selectedGoal) || GOALS[3];
      bodyHtml = `
        <div class="stack-sm" style="text-align:center; align-items:center">
          <span class="celebration-badge" style="inline-size:54px; block-size:54px">${icon('check', 26)}</span>
          <span class="eyebrow">Всё готово к старту</span>
          <h1 class="section-title">Твой план обучения создан</h1>
          <p class="small muted" style="max-inline-size:40ch">Начнём с Уровня 0: разберём, как устроен Pinyin и как читать китайские звуки с первой минуты.</p>
        </div>

        <div class="card-soft stack-sm">
          <div class="row-between small">
            <span class="muted">Цель</span>
            <strong>${escapeHtml(goalObj.title)}</strong>
          </div>
          <div class="row-between small">
            <span class="muted">Ежедневный ритм</span>
            <strong>${selectedMinutes} минут в день</strong>
          </div>
          <div class="row-between small">
            <span class="muted">Первый урок</span>
            <strong>0.1 · Что такое Pinyin</strong>
          </div>
        </div>

        <div class="stack-sm">
          <button type="button" class="btn btn-primary btn-lg btn-block" id="ob-start-lesson">
            Начать первый урок ${icon('arrowRight', 18)}
          </button>
          <button type="button" class="btn btn-ghost btn-block" id="ob-go-home">
            Перейти на главную
          </button>
        </div>
      `;
    }

    root.innerHTML = `
      <div class="onboarding-shell view-enter">
        <div class="onboarding-top">
          <div class="row" style="gap:0.6rem">
            <span class="brand-seal brand-seal-sm" aria-hidden="true" lang="zh-Hans">汉</span>
            <div class="step-dots" aria-label="Шаг ${step} из 5">${dotsHtml}</div>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" id="ob-skip">Пропустить</button>
        </div>

        <section class="onboarding-card">
          ${bodyHtml}
        </section>
      </div>
    `;

    root.querySelector('#ob-skip')?.addEventListener('click', () => {
      state.goal = selectedGoal;
      state.dailyMinutesGoal = selectedMinutes;
      state.onboardingCompleted = true;
      saveState(state);
      finishOnboarding({ startFirstLesson: false });
    });

    root.querySelector('#ob-demo-say')?.addEventListener('click', (e) => {
      triggerSpeakWithFeedback(e.currentTarget, '你好', {
        speed: state.speed,
        pinyinHint: 'nǐ hǎo',
        showToast
      });
    });

    root.querySelectorAll('[data-goal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedGoal = btn.dataset.goal;
        render();
      });
    });

    root.querySelectorAll('[data-min]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedMinutes = Number(btn.dataset.min);
        render();
      });
    });

    root.querySelector('#ob-prev')?.addEventListener('click', () => {
      step = Math.max(1, step - 1);
      render();
    });

    root.querySelector('#ob-next')?.addEventListener('click', () => {
      step = Math.min(5, step + 1);
      render();
    });

    root.querySelector('#ob-start-lesson')?.addEventListener('click', () => {
      state.goal = selectedGoal;
      state.dailyMinutesGoal = selectedMinutes;
      state.onboardingCompleted = true;
      saveState(state);
      finishOnboarding({ startFirstLesson: true });
    });

    root.querySelector('#ob-go-home')?.addEventListener('click', () => {
      state.goal = selectedGoal;
      state.dailyMinutesGoal = selectedMinutes;
      state.onboardingCompleted = true;
      saveState(state);
      finishOnboarding({ startFirstLesson: false });
    });
  }

  render();
}
