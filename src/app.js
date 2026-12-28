import { loadState, saveState } from './storage.js';
import { BLOCKS, getTopicById } from './data/curriculum.js';
import { renderPathView } from './components/lessonView.js';
import { renderQuizView } from './components/quizView.js';
import { renderProfileView } from './components/profileView.js';
import { icon } from './icons.js';

const APP_VERSION = '4.0';
const SITE_URL = 'https://maga17mm-hub.github.io/zhongwen-pwa/';

let state = loadState();
let currentTab = 'path';
let activeBlockId = state.lastBlockId || 'block-0';
let activeLessonId = getTopicById(state.lastTopicId) ? state.lastTopicId : 'b0-t1';
let activeBlockTestId = null;
let activeQuizMode = null;
let deferredInstallPrompt = null;
let expandedDrawerBlockId = null;

const topBarEl = document.querySelector('.top-bar');
const mainEl = document.getElementById('main-content');
const speedBtn = document.getElementById('btn-speed-toggle');
const speedBadge = document.getElementById('speed-badge');
const installBanner = document.getElementById('install-banner');
const installBtn = document.getElementById('btn-install-pwa');
const installCloseBtn = document.getElementById('btn-dismiss-install');
const toastContainer = document.getElementById('toast-container');

const drawerBtn = document.getElementById('btn-nav-drawer');
const drawerCloseBtn = document.getElementById('btn-close-drawer');
const drawerBackdrop = document.getElementById('drawer-backdrop');
const drawerEl = document.getElementById('blocks-drawer');
const drawerTreeEl = document.getElementById('drawer-tree');

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function showToast(text) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = text;
  toastContainer.appendChild(el);
  setTimeout(() => el.remove(), 2500);
}

function refreshChrome() {
  if (speedBadge) {
    speedBadge.textContent = `${state.speed < 0.9 ? '0.7×' : '1.0×'}`;
  }
}

// Умное появление верхней шапки при малейшем скролле вверх
let lastScrollY = typeof window !== 'undefined' ? window.scrollY : 0;
let upScrollAccum = 0;

if (typeof window !== 'undefined' && topBarEl) {
  window.addEventListener('scroll', () => {
    const currY = Math.max(0, window.scrollY || window.pageYOffset || 0);
    const dy = currY - lastScrollY;
    lastScrollY = currY;

    if (drawerEl?.classList.contains('open') || currY <= 48) {
      topBarEl.classList.remove('top-bar-hidden');
      upScrollAccum = 0;
      return;
    }

    if (dy > 8 && currY > 74) {
      topBarEl.classList.add('top-bar-hidden');
      upScrollAccum = 0;
    } else if (dy < 0) {
      upScrollAccum += -dy;
      if (upScrollAccum >= 4 || dy <= -4) {
        topBarEl.classList.remove('top-bar-hidden');
      }
    }
  }, { passive: true });
}

function renderDrawerTree() {
  if (!drawerTreeEl) return;

  drawerTreeEl.innerHTML = `
    <div class="stack-sm">
      ${BLOCKS.map((block) => {
        const isExpanded = expandedDrawerBlockId === block.id;
        return `
          <div class="drawer-block-item ${isExpanded ? 'expanded' : ''}">
            <button type="button" class="drawer-block-trigger" data-drawer-block="${block.id}" aria-expanded="${isExpanded ? 'true' : 'false'}">
              <div class="drawer-block-meta">
                <span class="drawer-block-kicker">Блок ${block.number}${block.number === 0 ? ' · Старт' : ''}</span>
                <strong class="drawer-block-title">${escapeHtml(block.title)}</strong>
              </div>
              <span class="drawer-chevron">${icon('chevronDown', 16)}</span>
            </button>

            <div class="drawer-sublist">
              ${block.sections.map((section) => {
                const secTopics = section.topicIds.map((tid) => getTopicById(tid)).filter(Boolean);
                return `
                  <div class="drawer-section-label">${escapeHtml(section.title)}</div>
                  ${secTopics.map((topic) => {
                    const isActive = activeLessonId === topic.id && currentTab === 'path' && !activeBlockTestId;
                    return `
                      <button type="button" class="drawer-topic-btn ${isActive ? 'active' : ''}" data-drawer-topic="${topic.id}">
                        <span><b>${escapeHtml(topic.number)}</b> ${escapeHtml(topic.title)}</span>
                      </button>
                    `;
                  }).join('')}
                `;
              }).join('')}
              <button type="button" class="btn btn-outline btn-sm" style="margin-top:6px" data-drawer-final="${block.id}">
                Итоговая проверка блока ${block.number}
              </button>
            </div>
          </div>
        `;
      }).join('')}
    </div>

    <div class="stack-sm" style="margin-top:8px; padding-top:10px; border-top:1px solid var(--border)">
      <div class="grid-2">
        <button type="button" class="btn btn-outline btn-sm" id="drawer-go-quiz">${icon('target', 14)} Тренажёры</button>
        <button type="button" class="btn btn-outline btn-sm" id="drawer-go-settings">${icon('sliders', 14)} Настройки</button>
      </div>
    </div>
  `;

  drawerTreeEl.querySelectorAll('[data-drawer-block]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const bid = btn.dataset.drawerBlock;
      expandedDrawerBlockId = expandedDrawerBlockId === bid ? null : bid;
      renderDrawerTree();
    });
  });

  drawerTreeEl.querySelectorAll('[data-drawer-topic]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tid = btn.dataset.drawerTopic;
      closeDrawer();
      openTopicFromAnywhere(tid);
    });
  });

  drawerTreeEl.querySelectorAll('[data-drawer-final]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const bid = btn.dataset.drawerFinal;
      closeDrawer();
      currentTab = 'path';
      document.querySelectorAll('.nav-item').forEach((nb) => {
        nb.classList.toggle('active', nb.dataset.tab === 'path');
      });
      setActiveBlockTest(bid);
    });
  });

  drawerTreeEl.querySelector('#drawer-go-quiz').addEventListener('click', () => {
    closeDrawer();
    setTab('quiz');
  });

  drawerTreeEl.querySelector('#drawer-go-settings').addEventListener('click', () => {
    closeDrawer();
    setTab('profile');
  });
}

function openDrawer() {
  if (!drawerEl || !drawerBackdrop) return;
  if (topBarEl) topBarEl.classList.remove('top-bar-hidden');
  renderDrawerTree();
  drawerBackdrop.classList.add('open');
  drawerEl.classList.add('open');
  drawerBackdrop.setAttribute('aria-hidden', 'false');
  drawerEl.setAttribute('aria-hidden', 'false');
  if (drawerBtn) drawerBtn.setAttribute('aria-expanded', 'true');
}

function closeDrawer() {
  if (!drawerEl || !drawerBackdrop) return;
  drawerBackdrop.classList.remove('open');
  drawerEl.classList.remove('open');
  drawerBackdrop.setAttribute('aria-hidden', 'true');
  drawerEl.setAttribute('aria-hidden', 'true');
  if (drawerBtn) drawerBtn.setAttribute('aria-expanded', 'false');
}

if (drawerBtn) drawerBtn.addEventListener('click', () => {
  if (drawerEl?.classList.contains('open')) closeDrawer();
  else openDrawer();
});
if (drawerCloseBtn) drawerCloseBtn.addEventListener('click', closeDrawer);
if (drawerBackdrop) drawerBackdrop.addEventListener('click', closeDrawer);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && drawerEl?.classList.contains('open')) closeDrawer();
});

function setTab(tab) {
  const sameTab = currentTab === tab;
  currentTab = tab;
  if (topBarEl) topBarEl.classList.remove('top-bar-hidden');
  if (tab === 'path') {
    activeBlockTestId = null;
    if (!activeLessonId) {
      activeLessonId = getTopicById(state.lastTopicId) ? state.lastTopicId : 'b0-t1';
    }
  }
  if (tab === 'quiz' && sameTab) {
    activeQuizMode = null;
  }
  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });
  renderCurrentView();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function setActiveLesson(topicId) {
  const resolved = getTopicById(topicId) ? topicId : 'b0-t1';
  activeLessonId = resolved;
  activeBlockTestId = null;
  if (topBarEl) topBarEl.classList.remove('top-bar-hidden');
  const topic = getTopicById(resolved);
  if (topic) {
    activeBlockId = topic.blockId;
    state.lastBlockId = topic.blockId;
    state.lastTopicId = topic.id;
    saveState(state);
  }
  renderCurrentView();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function setActiveBlockTest(blockId) {
  activeBlockTestId = blockId;
  if (blockId) activeBlockId = blockId;
  if (topBarEl) topBarEl.classList.remove('top-bar-hidden');
  renderCurrentView();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function setActiveQuizMode(mode) {
  activeQuizMode = mode;
  if (topBarEl) topBarEl.classList.remove('top-bar-hidden');
  renderCurrentView();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function openTopicFromAnywhere(topicId) {
  currentTab = 'path';
  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === 'path');
  });
  setActiveLesson(topicId);
}

function renderCurrentView() {
  const ctx = {
    state,
    activeBlockId,
    activeLessonId,
    activeBlockTestId,
    activeQuizMode,
    setTab,
    setActiveLesson,
    setActiveBlockTest,
    setActiveQuizMode,
    openTopicFromAnywhere,
    openDrawer,
    closeDrawer,
    showToast,
    refreshChrome,
    deferredInstallPrompt,
    triggerInstall,
    appVersion: APP_VERSION,
    siteUrl: SITE_URL,
    updateAppFromSettings
  };

  if (currentTab === 'path') {
    renderPathView(mainEl, ctx);
  } else if (currentTab === 'quiz') {
    renderQuizView(mainEl, ctx);
  } else if (currentTab === 'profile') {
    renderProfileView(mainEl, ctx);
  }
}

document.querySelectorAll('.nav-item').forEach((btn) => {
  btn.addEventListener('click', () => setTab(btn.dataset.tab));
});

speedBtn.addEventListener('click', () => {
  state.speed = state.speed < 0.9 ? 1.0 : 0.7;
  saveState(state);
  refreshChrome();
  showToast(state.speed < 0.9 ? 'Скорость озвучки: медленно (0.7×)' : 'Скорость озвучки: обычная (1.0×)');
});

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  installBanner.classList.remove('hidden');
});

async function triggerInstall() {
  if (!deferredInstallPrompt) {
    showToast('Нажмите «Поделиться» / Меню браузера → «На экран Домой»');
    return;
  }
  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  installBanner.classList.add('hidden');
}

if (installBtn) {
  installBtn.addEventListener('click', triggerInstall);
}
if (installCloseBtn) {
  installCloseBtn.addEventListener('click', () => installBanner.classList.add('hidden'));
}

async function updateAppFromSettings(onStatus) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    showToast('Нет подключения к интернету для обновления');
    return { ok: false, reason: 'offline' };
  }

  if (onStatus) onStatus('Проверяем обновления на сервере...');

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration('./');
      if (reg) {
        await reg.update().catch(() => {});
        if (reg.waiting) {
          reg.waiting.postMessage({ type: 'SKIP_WAITING' });
        }
      }
    }

    if (typeof caches !== 'undefined') {
      const cacheNames = await caches.keys();
      await Promise.all(
        cacheNames.map(async (name) => {
          const cache = await caches.open(name);
          const requests = await cache.keys();
          await Promise.all(
            requests
              .filter((req) => !req.url.includes('/audio/') && !req.url.includes('/icons/'))
              .map((req) => cache.delete(req))
          );
        })
      );
    }

    await fetch(`./sw.js?v=${Date.now()}`, { cache: 'no-store' }).catch(() => {});

    if (onStatus) onStatus('Применяем свежую версию...');
    try {
      sessionStorage.setItem('hanlu_just_updated', '1');
    } catch (_) {}

    setTimeout(() => {
      window.location.reload();
    }, 350);

    return { ok: true };
  } catch (_) {
    if (onStatus) onStatus('Не удалось проверить обновление. Попробуйте ещё раз.');
    showToast('Ошибка при проверке обновления');
    return { ok: false, reason: 'error' };
  }
}

try {
  if (sessionStorage.getItem('hanlu_just_updated') === '1') {
    sessionStorage.removeItem('hanlu_just_updated');
    setTimeout(() => showToast('Сайт обновлён до актуальной версии'), 250);
  }
} catch (_) {}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    let refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    });
    navigator.serviceWorker.register('./sw.js').then((reg) => reg.update()).catch(() => {});
  });
}

refreshChrome();
renderCurrentView();
