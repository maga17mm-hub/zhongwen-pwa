import { BLOCKS, TOPICS } from '../data/curriculum.js';
import { getAudioStatus } from '../audio.js';
import { getProgramStats, resetState, saveState } from '../storage.js';
import { icon } from '../icons.js';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderProfileView(root, ctx) {
  const {
    state,
    setState,
    showToast,
    triggerInstall,
    openBlockAndScroll,
    setActiveQuizMode,
    setTab,
    refreshChrome,
    appVersion,
    siteUrl,
    updateAppFromSettings
  } = ctx;

  const audio = getAudioStatus();
  const stats = getProgramStats(state, BLOCKS, TOPICS);

  root.innerHTML = `
    <div class="stack">
      <section class="card hero-card stack-sm">
        <div class="row-between">
          <h1 class="section-title">Прогресс и статистика</h1>
          <span class="tag tag-primary">${stats.programPct}%</span>
        </div>
        <p class="muted">Личная статистика прохождения 8 образовательных блоков, словаря и контрольных тестов.</p>
        <div class="progress-track">
          <div class="progress-fill" style="width:${stats.programPct}%"></div>
        </div>
      </section>

      <section class="stats-grid">
        <div class="stat-tile">
          <span class="val">${stats.completedTopicsCount}/${stats.totalTopics}</span>
          <span class="lbl">Изучено тем</span>
        </div>
        <div class="stat-tile">
          <span class="val">${stats.wordsCount}</span>
          <span class="lbl">Слов в словаре</span>
        </div>
        <div class="stat-tile">
          <span class="val">${stats.hanziCount}</span>
          <span class="lbl">Иероглифов</span>
        </div>
        <div class="stat-tile">
          <span class="val">${stats.quizAccuracy}%</span>
          <span class="lbl">Точность тестов</span>
        </div>
        <div class="stat-tile">
          <span class="val">${stats.studyDaysCount} дн.</span>
          <span class="lbl">Дней обучения (серия ${state.streak})</span>
        </div>
        <div class="stat-tile">
          <span class="val">${stats.dueCount} / ${stats.wrongCount}</span>
          <span class="lbl">Повтор SRS / Ошибки</span>
        </div>
      </section>

      <section class="card stack">
        <div class="row-between">
          <strong>Карта прогресса (8 блоков)</strong>
          <span class="small muted">Нажмите для перехода</span>
        </div>
        <div class="stack-sm">
          ${stats.blockProgress.map((bp) => `
            <button type="button" class="topic-row" data-jump-block="${bp.blockId}">
              <div class="stack-sm" style="gap:3px; flex:1; min-width:0">
                <div class="row-between">
                  <strong class="small">Блок ${bp.number}. ${escapeHtml(bp.title)}</strong>
                  <span class="status-badge ${bp.status === 'завершён' ? 'status-done' : bp.status === 'изучается' ? 'status-active' : 'status-idle'}">
                    ${bp.status}
                  </span>
                </div>
                <div class="progress-track">
                  <div class="progress-fill" style="width:${bp.pct}%"></div>
                </div>
                <div class="small muted">
                  Тем: ${bp.completedCount}/${bp.totalTopics} (${bp.pct}%)${bp.finalBestPct ? ` · Итоговый тест: ${bp.finalBestPct}%` : ''}
                </div>
              </div>
            </button>
          `).join('')}
        </div>
      </section>

      ${stats.wrongCount > 0 ? `
        <section class="card stack-sm">
          <div class="row-between">
            <strong>Работа над ошибками</strong>
            <span class="tag tag-primary">${stats.wrongCount} шт.</span>
          </div>
          <p class="small muted">Проработайте вопросы из тестов, где были ошибки.</p>
          <button type="button" class="btn btn-primary btn-sm" id="prof-go-mistakes">Открыть «Повторение ошибок» →</button>
        </section>
      ` : ''}

      <section class="card stack">
        <strong>Настройки обучения</strong>
        <label class="toggle-switch">
          <input type="checkbox" id="set-strict-mode" ${state.settings?.strictProgression ? 'checked' : ''}>
          <span>Строгий порядок: открывать следующую тему только после сдачи предыдущей</span>
        </label>
        <div class="row-between">
          <span class="small">Скорость озвучки китайской речи</span>
          <button type="button" class="btn btn-outline btn-sm" id="prof-speed-btn">${state.speed < 0.9 ? '0.7× (Медленно)' : '1.0× (Обычно)'}</button>
        </div>
        <div class="small muted">
          Озвучка: <strong>${audio.bundledCount} живых записей путунхуа (.mp3)</strong>${audio.hasZhVoice ? ` + системный голос (${escapeHtml(audio.voiceName)})` : ''}.
        </div>
      </section>

      <section class="card stack-sm">
        <div class="row-between">
          <strong>Обновление сайта и ссылка</strong>
          <span class="tag">v${escapeHtml(appVersion || '2.9')}</span>
        </div>
        <p class="small muted" id="prof-update-status">
          Загрузите новые изменения прямо здесь — прогресс, словарь и закладки полностью сохранятся.
        </p>
        <button type="button" class="btn btn-primary btn-sm" id="prof-update-btn">
          ${icon('refresh', 15)} Обновить сайт сейчас
        </button>
        <div class="card-soft stack-sm" style="margin-top:4px">
          <span class="small muted">Постоянная ссылка на сайт:</span>
          <a href="${escapeHtml(siteUrl || 'https://maga17mm-hub.github.io/zhongwen-pwa/')}" target="_blank" rel="noopener noreferrer" class="small" style="word-break:break-all; color:var(--ink); font-weight:600">
            ${escapeHtml(siteUrl || 'https://maga17mm-hub.github.io/zhongwen-pwa/')}
          </a>
          <button type="button" class="btn btn-outline btn-sm" id="prof-copy-url-btn">
            ${icon('copy', 14)} Скопировать ссылку
          </button>
        </div>
      </section>

      <section class="card stack-sm">
        <strong>Установить на телефон («Домой»)</strong>
        <p class="small muted"><strong>iPhone (Safari):</strong> «Поделиться» → «На экран Домой». <strong>Android (Chrome):</strong> меню ⋮ → «Установить приложение».</p>
        <button type="button" class="btn btn-outline btn-sm" id="prof-install-btn">${icon('smartphone', 15)} Проверить установку</button>
      </section>

      <section class="card stack-sm">
        <strong>Репозиторий и данные</strong>
        <div class="grid-2">
          <a class="btn btn-outline btn-sm" href="https://github.com/maga17mm-hub/zhongwen-pwa" target="_blank" rel="noopener noreferrer">GitHub репозиторий ↗</a>
          <button type="button" class="btn btn-danger btn-sm" id="prof-reset-btn">Сбросить прогресс</button>
        </div>
      </section>
    </div>
  `;

  root.querySelectorAll('[data-jump-block]').forEach((btn) => {
    btn.addEventListener('click', () => openBlockAndScroll(btn.dataset.jumpBlock));
  });

  const errBtn = root.querySelector('#prof-go-mistakes');
  if (errBtn) {
    errBtn.addEventListener('click', () => {
      setActiveQuizMode('mistakes');
      setTab('quiz');
    });
  }

  root.querySelector('#set-strict-mode').addEventListener('change', (e) => {
    state.settings.strictProgression = e.target.checked;
    saveState(state);
    showToast(e.target.checked ? 'Включён строгий порядок тем' : 'Включён свободный выбор тем внутри блоков');
  });

  root.querySelector('#prof-speed-btn').addEventListener('click', () => {
    state.speed = state.speed < 0.9 ? 1.0 : 0.7;
    saveState(state);
    refreshChrome();
    renderProfileView(root, ctx);
  });

  root.querySelector('#prof-install-btn').addEventListener('click', triggerInstall);

  const updateBtn = root.querySelector('#prof-update-btn');
  const updateStatusEl = root.querySelector('#prof-update-status');
  if (updateBtn && updateAppFromSettings) {
    updateBtn.addEventListener('click', async () => {
      updateBtn.disabled = true;
      const res = await updateAppFromSettings((msg) => {
        if (updateStatusEl) updateStatusEl.textContent = msg;
      });
      if (!res?.ok) updateBtn.disabled = false;
    });
  }

  const copyUrlBtn = root.querySelector('#prof-copy-url-btn');
  if (copyUrlBtn) {
    copyUrlBtn.addEventListener('click', async () => {
      const targetUrl = siteUrl || 'https://maga17mm-hub.github.io/zhongwen-pwa/';
      try {
        await navigator.clipboard.writeText(targetUrl);
        showToast('Ссылка скопирована в буфер обмена');
      } catch (_) {
        showToast(targetUrl);
      }
    });
  }

  root.querySelector('#prof-reset-btn').addEventListener('click', () => {
    if (window.confirm('Удалить весь прогресс, словарь и результаты тестов на этом устройстве?')) {
      const fresh = resetState();
      setState(fresh);
      showToast('Прогресс сброшен');
    }
  });
}
