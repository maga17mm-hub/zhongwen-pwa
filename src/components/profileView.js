import { saveState } from '../storage.js';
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
    showToast,
    triggerInstall,
    refreshChrome,
    appVersion,
    siteUrl,
    updateAppFromSettings
  } = ctx;

  let settingsSubView = 'main'; // 'main' | 'install'

  function render() {
    if (settingsSubView === 'install') {
      root.innerHTML = `
        <div class="stack">
          <div class="row-between">
            <button type="button" class="btn btn-ghost btn-sm" id="prof-back-settings">
              ${icon('back', 15)} Назад в настройки
            </button>
          </div>
          <section class="card stack">
            <strong>Установка на экран «Домой»</strong>
            <p class="small">Вы можете добавить сайт на главный экран телефона как отдельное приложение:</p>
            <div class="card-soft stack-sm">
              <strong class="small">iPhone / iPad (Safari)</strong>
              <span class="small muted">Нажмите «Поделиться» внизу экрана → выберите «На экран Домой» → «Добавить».</span>
            </div>
            <div class="card-soft stack-sm">
              <strong class="small">Android (Chrome)</strong>
              <span class="small muted">Нажмите меню ⋮ в правом верхнем углу → «Установить приложение» или «Добавить на гл. экран».</span>
            </div>
            <button type="button" class="btn btn-primary btn-sm" id="prof-install-btn">
              ${icon('smartphone', 15)} Установить на устройство
            </button>
          </section>
        </div>
      `;

      root.querySelector('#prof-back-settings').addEventListener('click', () => {
        settingsSubView = 'main';
        render();
      });
      root.querySelector('#prof-install-btn').addEventListener('click', triggerInstall);
      return;
    }

    root.innerHTML = `
      <div class="stack">
        <section class="card stack">
          <div class="row-between">
            <h1 class="section-title">Настройки</h1>
            <span class="tag">v${escapeHtml(appVersion || '3.0')}</span>
          </div>

          <div class="row-between">
            <span class="small"><strong>Скорость озвучки речи</strong></span>
            <button type="button" class="btn btn-outline btn-sm" id="prof-speed-btn">
              ${state.speed < 0.9 ? '0.7× (Медленно)' : '1.0× (Обычно)'}
            </button>
          </div>
        </section>

        <section class="card stack-sm">
          <strong>Обновление сайта и ссылка</strong>
          <p class="small muted" id="prof-update-status">
            Нажмите, чтобы загрузить свежую версию прямо здесь без перехода по новым ссылкам.
          </p>
          <button type="button" class="btn btn-primary btn-sm" id="prof-update-btn">
            ${icon('refresh', 15)} Обновить сайт сейчас
          </button>
          <div class="card-soft stack-sm" style="margin-top:4px">
            <a href="${escapeHtml(siteUrl || 'https://maga17mm-hub.github.io/zhongwen-pwa/')}" target="_blank" rel="noopener noreferrer" class="small" style="word-break:break-all; color:var(--ink); font-weight:600">
              ${escapeHtml(siteUrl || 'https://maga17mm-hub.github.io/zhongwen-pwa/')}
            </a>
            <button type="button" class="btn btn-outline btn-sm" id="prof-copy-url-btn">
              ${icon('copy', 14)} Скопировать ссылку
            </button>
          </div>
        </section>

        <section class="card">
          <button type="button" class="topic-row" style="border:none; padding:0" id="prof-open-install-page">
            <span class="row" style="gap:8px">${icon('smartphone', 16)} <strong>Установка на телефон («Домой»)</strong></span>
            ${icon('arrowRight', 15)}
          </button>
        </section>
      </div>
    `;

    root.querySelector('#prof-speed-btn').addEventListener('click', () => {
      state.speed = state.speed < 0.9 ? 1.0 : 0.7;
      saveState(state);
      refreshChrome();
      render();
    });

    root.querySelector('#prof-open-install-page').addEventListener('click', () => {
      settingsSubView = 'install';
      render();
    });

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
          showToast('Ссылка скопирована');
        } catch (_) {
          showToast(targetUrl);
        }
      });
    }
  }

  render();
}
