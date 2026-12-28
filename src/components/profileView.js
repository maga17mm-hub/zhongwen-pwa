// Профиль, история активности, достижения, проверка звука, тема и PWA-настройки

import {
  saveState,
  resetAllProgress,
  getCourseProgress,
  getEffectiveStreak,
  getSrsSummary,
  getLast7DaysActivity,
  getAchievements
} from '../storage.js';
import { testAudioPlayback } from '../audio.js';
import { icon } from '../icons.js';
import { escapeHtml, openModal, pluralizeRu } from '../ui.js';

const GOAL_LABELS = {
  travel: 'Путешествия',
  communication: 'Общение',
  work: 'Работа и учёба',
  general: 'Общее развитие'
};

export function renderProfileView(root, ctx) {
  const {
    state,
    showToast,
    triggerInstall,
    refreshChrome,
    applyTheme,
    openOnboarding,
    appVersion,
    siteUrl,
    updateAppFromSettings
  } = ctx;

  let subView = 'main'; // 'main' | 'install'

  function render() {
    if (subView === 'install') {
      root.innerHTML = `
        <div class="stack view-enter">
          <div>
            <button type="button" class="btn btn-ghost btn-sm" id="prof-back-settings">
              ${icon('back', 15)} Назад в профиль
            </button>
          </div>
          <section class="card-elevated stack">
            <h1 class="section-title">Установка на экран «Домой»</h1>
            <p class="small secondary">Добавьте 汉路 как отдельное приложение — без адресной строки и с поддержкой офлайн-режима:</p>
            <div class="card-soft stack-sm">
              <strong class="small">iPhone / iPad (Safari)</strong>
              <span class="small muted">Нажмите кнопку «Поделиться» внизу экрана → «На экран Домой» → «Добавить».</span>
            </div>
            <div class="card-soft stack-sm">
              <strong class="small">Android (Chrome)</strong>
              <span class="small muted">Откройте меню ⋮ в правом верхнем углу → «Установить приложение» или «Добавить на гл. экран».</span>
            </div>
            <button type="button" class="btn btn-primary" id="prof-install-btn">
              ${icon('smartphone', 16)} Установить на устройство
            </button>
          </section>
        </div>
      `;

      root.querySelector('#prof-back-settings')?.addEventListener('click', () => {
        subView = 'main';
        render();
      });
      root.querySelector('#prof-install-btn')?.addEventListener('click', triggerInstall);
      return;
    }

    const course = getCourseProgress(state);
    const streak = getEffectiveStreak(state);
    const srs = getSrsSummary(state);
    const days7 = getLast7DaysActivity(state);
    const achievements = getAchievements(state);
    const unlockedCount = achievements.filter((a) => a.unlocked).length;
    const accuracy = state.quizStats?.answered
      ? Math.round((state.quizStats.correct / state.quizStats.answered) * 100)
      : null;

    root.innerHTML = `
      <div class="stack-lg view-enter">
        <header class="row-between wrap">
          <div class="stack-sm" style="gap:0.2rem">
            <h1 class="page-title">Профиль</h1>
            <p class="small muted">Цель: ${escapeHtml(GOAL_LABELS[state.goal] || 'Общее развитие')} · ${state.dailyMinutesGoal} мин в день</p>
          </div>
          <span class="tag">v${escapeHtml(appVersion || '5.0')}</span>
        </header>

        <!-- Сводка прогресса -->
        <section class="stats-grid" aria-label="Статистика обучения">
          <div class="metric-card">
            <span class="metric-value">${state.xp || 0}</span>
            <span class="metric-label">опыта (XP)</span>
          </div>
          <div class="metric-card">
            <span class="metric-value">${streak}</span>
            <span class="metric-label">${pluralizeRu(streak, 'день подряд', 'дня подряд', 'дней подряд')}</span>
          </div>
          <div class="metric-card">
            <span class="metric-value">${srs.totalTracked}</span>
            <span class="metric-label">слов в словаре</span>
          </div>
          <div class="metric-card">
            <span class="metric-value">${accuracy !== null ? `${accuracy}%` : `${course.percent}%`}</span>
            <span class="metric-label">${accuracy !== null ? 'точность ответов' : 'прогресс курса'}</span>
          </div>
        </section>

        <!-- История последних 7 дней -->
        <section class="card stack" aria-label="История занятий за 7 дней">
          <div class="row-between">
            <h2 class="card-title">Активность за неделю</h2>
            <span class="caption">Лучшая серия: ${Math.max(state.bestStreak || 0, streak)} дн.</span>
          </div>
          <div class="activity-strip">
            ${days7.map((d) => `
              <div class="activity-day ${d.active ? 'active' : ''} ${d.isToday ? 'today' : ''}">
                <span>${escapeHtml(d.label)}</span>
                <span class="activity-dot" aria-hidden="true"></span>
                <span class="tabular" style="font-size:0.68rem">${d.minutes > 0 ? `${d.minutes}м` : '·'}</span>
              </div>
            `).join('')}
          </div>
        </section>

        <!-- Достижения -->
        <section class="card stack" aria-label="Достижения">
          <div class="row-between">
            <h2 class="card-title">Достижения</h2>
            <span class="tag tag-jade">${unlockedCount} из ${achievements.length}</span>
          </div>
          <div class="achievement-grid">
            ${achievements.map((a) => `
              <div class="achievement-card ${a.unlocked ? 'unlocked' : ''}">
                <div class="row-between">
                  <span style="color:${a.unlocked ? 'var(--jade)' : 'var(--ink-muted)'}">${icon(a.unlocked ? 'checkCircle' : 'award', 18)}</span>
                  ${a.unlocked ? '<span class="tag tag-jade">Открыто</span>' : ''}
                </div>
                <strong class="small">${escapeHtml(a.title)}</strong>
                <span class="caption">${escapeHtml(a.desc)}</span>
              </div>
            `).join('')}
          </div>
        </section>

        <!-- Настройки обучения и звука -->
        <section class="card stack-sm" aria-label="Настройки обучения и звука">
          <h2 class="card-title" style="margin-bottom:0.25rem">Настройки обучения</h2>

          <div class="setting-row">
            <div>
              <strong class="small">Ежедневная цель</strong>
              <div class="caption">Сколько минут заниматься каждый день</div>
            </div>
            <div class="row" style="gap:0.3rem">
              ${[5, 10, 15, 20].map((m) => `
                <button type="button" class="chip ${state.dailyMinutesGoal === m ? 'active' : ''}" data-set-min="${m}">${m}м</button>
              `).join('')}
            </div>
          </div>

          <div class="setting-row">
            <div>
              <strong class="small">Скорость озвучки</strong>
              <div class="caption">Обычная речь носителя или замедленная для разбора тонов</div>
            </div>
            <button type="button" class="btn btn-outline btn-sm" id="prof-speed-btn">
              ${state.speed < 0.9 ? '0.7× Медленно' : '1.0× Обычная'}
            </button>
          </div>

          <div class="setting-row">
            <div>
              <strong class="small">Проверка воспроизведения звука</strong>
              <div class="caption" id="prof-audio-status">Протестируйте звук носителя (你好 · nǐ hǎo)</div>
            </div>
            <button type="button" class="btn btn-primary btn-sm" id="prof-test-audio">
              ${icon('volume', 15)} Проверить
            </button>
          </div>

          <div class="setting-row">
            <div>
              <strong class="small">Тема оформления</strong>
              <div class="caption">Тёплая светлая, спокойная тёмная или системная</div>
            </div>
            <div class="segmented" style="inline-size:210px">
              <button type="button" class="${state.theme === 'light' ? 'active' : ''}" data-set-theme="light">Светлая</button>
              <button type="button" class="${state.theme === 'dark' ? 'active' : ''}" data-set-theme="dark">Тёмная</button>
              <button type="button" class="${state.theme === 'system' ? 'active' : ''}" data-set-theme="system">Авто</button>
            </div>
          </div>

          <div class="setting-row">
            <div>
              <strong class="small">Вводная настройка</strong>
              <div class="caption">Пройти выбор цели и знакомство с курсом заново</div>
            </div>
            <button type="button" class="btn btn-outline btn-sm" id="prof-replay-ob">Открыть</button>
          </div>
        </section>

        <!-- Приложение PWA и обновления -->
        <section class="card stack-sm" aria-label="Приложение и обновления">
          <h2 class="card-title">Приложение и обновления</h2>
          <p class="small muted" id="prof-update-status">
            Установите 汉路 на экран «Домой» или загрузите свежую версию прямо здесь.
          </p>

          <div class="grid-2">
            <button type="button" class="btn btn-outline btn-sm" id="prof-open-install-page">
              ${icon('smartphone', 15)} На экран «Домой»
            </button>
            <button type="button" class="btn btn-ink btn-sm" id="prof-update-btn">
              ${icon('refresh', 15)} Обновить сайт
            </button>
          </div>

          <div class="card-soft row-between wrap" style="margin-top:0.25rem">
            <a href="${escapeHtml(siteUrl || 'https://maga17mm-hub.github.io/zhongwen-pwa/')}" target="_blank" rel="noopener noreferrer" class="small" style="word-break:break-all; color:var(--ink); font-weight:600">
              ${escapeHtml(siteUrl || 'https://maga17mm-hub.github.io/zhongwen-pwa/')}
            </a>
            <button type="button" class="btn btn-outline btn-sm" id="prof-copy-url-btn">
              ${icon('copy', 14)} Копировать
            </button>
          </div>
        </section>

        <!-- Сброс прогресса -->
        <section class="card row-between wrap">
          <div>
            <strong class="small">Сбросить прогресс обучения</strong>
            <div class="caption">Очистит пройденные уроки, серию и историю повторений</div>
          </div>
          <button type="button" class="btn btn-danger btn-sm" id="prof-reset-btn">
            ${icon('trash', 14)} Сбросить
          </button>
        </section>
      </div>
    `;

    root.querySelectorAll('[data-set-min]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.dailyMinutesGoal = Number(btn.dataset.setMin);
        saveState(state);
        showToast(`Ежедневная цель: ${state.dailyMinutesGoal} минут`);
        render();
      });
    });

    root.querySelector('#prof-speed-btn')?.addEventListener('click', () => {
      state.speed = state.speed < 0.9 ? 1.0 : 0.7;
      saveState(state);
      refreshChrome?.();
      showToast(state.speed < 0.9 ? 'Скорость озвучки: медленно (0.7×)' : 'Скорость озвучки: обычная (1.0×)');
      render();
    });

    root.querySelector('#prof-test-audio')?.addEventListener('click', async (e) => {
      const statusEl = root.querySelector('#prof-audio-status');
      const btn = e.currentTarget;
      btn.classList.add('is-speaking');
      const res = await testAudioPlayback(state.speed);
      setTimeout(() => btn.classList.remove('is-speaking'), 900);
      if (res?.ok) {
        if (statusEl) statusEl.textContent = `Звук работает отлично (${res.mode === 'tts' ? 'системный голос' : 'живая запись носителя'})`;
        showToast('Звук воспроизводится корректно');
      } else {
        if (statusEl) statusEl.textContent = 'Не удалось воспроизвести. Проверьте громкость устройства и подключение к сети.';
        showToast('Не удалось воспроизвести звук');
      }
    });

    root.querySelectorAll('[data-set-theme]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.theme = btn.dataset.setTheme;
        saveState(state);
        applyTheme?.(state.theme);
        render();
      });
    });

    root.querySelector('#prof-replay-ob')?.addEventListener('click', () => openOnboarding?.());

    root.querySelector('#prof-open-install-page')?.addEventListener('click', () => {
      subView = 'install';
      render();
    });

    const updateBtn = root.querySelector('#prof-update-btn');
    const updateStatusEl = root.querySelector('#prof-update-status');
    updateBtn?.addEventListener('click', async () => {
      if (!updateAppFromSettings) return;
      updateBtn.disabled = true;
      const res = await updateAppFromSettings((msg) => {
        if (updateStatusEl) updateStatusEl.textContent = msg;
      });
      if (!res?.ok) updateBtn.disabled = false;
    });

    root.querySelector('#prof-copy-url-btn')?.addEventListener('click', async () => {
      const targetUrl = siteUrl || 'https://maga17mm-hub.github.io/zhongwen-pwa/';
      try {
        await navigator.clipboard.writeText(targetUrl);
        showToast('Ссылка скопирована');
      } catch (_) {
        showToast(targetUrl);
      }
    });

    root.querySelector('#prof-reset-btn')?.addEventListener('click', () => {
      openModal({
        title: 'Сбросить весь прогресс?',
        bodyHtml: `
          <div class="stack">
            <p class="small secondary">Все пройденные уроки, серия дней, опыт и история интервального повторения будут очищены. Настройки темы и цели сохранятся.</p>
            <div class="grid-2">
              <button type="button" class="btn btn-outline" id="confirm-reset-cancel">Отмена</button>
              <button type="button" class="btn btn-danger" id="confirm-reset-ok">Да, сбросить</button>
            </div>
          </div>
        `,
        onMount: (body, close) => {
          body.querySelector('#confirm-reset-cancel')?.addEventListener('click', close);
          body.querySelector('#confirm-reset-ok')?.addEventListener('click', () => {
            resetAllProgress(state);
            refreshChrome?.();
            showToast('Прогресс обучения сброшен');
            close();
            render();
          });
        }
      });
    });
  }

  render();
}
