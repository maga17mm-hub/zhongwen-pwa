import { loadState, saveState, getDueSrsWords, getProgramStats } from './storage.js';
import { BLOCKS, TOPICS, getTopicById, getTopicsForBlock } from './data/curriculum.js';
import { renderPathView } from './components/lessonView.js';
import { renderQuizView } from './components/quizView.js';
import { renderNotebookView } from './components/notebookView.js';
import { renderProfileView } from './components/profileView.js';
import { icon } from './icons.js';

const APP_VERSION = '2.10';
const SITE_URL = 'https://maga17mm-hub.github.io/zhongwen-pwa/';

let state = loadState();
let currentTab = 'path';
let activeBlockId = null;
let activeLessonId = null; // active topicId
let activeBlockTestId = null; // active blockId for Final Block Test
let activeQuizMode = null;
let deferredInstallPrompt = null;
let expandedDrawerBlockId = null;

const mainEl = document.getElementById('main-content');
const speedBtn = document.getElementById('btn-speed-toggle');
const speedBadge = document.getElementById('speed-badge');
const srsBadgeEl = document.getElementById('srs-due-badge');
const installBanner = document.getElementById('install-banner');
const installBtn = document.getElementById('btn-install-pwa');
const installCloseBtn = document.getElementById('btn-dismiss-install');
const toastContainer = document.getElementById('toast-container');

const drawerBtn = document.getElementById('btn-nav-drawer');
const drawerCloseBtn = document.getElementById('btn-close-drawer');
const drawerBackdrop = document.getElementById('drawer-backdrop');
const drawerEl = document.getElementById('blocks-drawer');
const drawerTreeEl = document.getElementById('drawer-tree');
const drawerProgressLabel = document.getElementById('drawer-progress-label');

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
  const due = getDueSrsWords(state).length;
  if (srsBadgeEl) {
    if (due > 0) {
      srsBadgeEl.textContent = due > 99 ? '99+' : String(due);
      srsBadgeEl.classList.remove('hidden');
    } else {
      srsBadgeEl.classList.add('hidden');
    }
  }
}

function renderDrawerTree() {
  if (!drawerTreeEl) return;
  const stats = getProgramStats(state, BLOCKS, TOPICS);
  const completedSet = new Set(state.completedTopics || []);
  const strict = Boolean(state.settings?.strictProgression);

  if (drawerProgressLabel) {
    drawerProgressLabel.textContent = `${stats.completedTopicsCount}/${stats.totalTopics} тем · ${stats.programPct}%`;
  }

  drawerTreeEl.innerHTML = BLOCKS.map((block) => {
    const bp = stats.blockProgress.find((b) => b.blockId === block.id) || {
      completedCount: 0,
      totalTopics: 0,
      pct: 0
    };
    const isExpanded = expandedDrawerBlockId === block.id;

    return `
      <div class="drawer-block-item ${isExpanded ? 'expanded' : ''}">
        <button type="button" class="drawer-block-trigger" data-drawer-block="${block.id}" aria-expanded="${isExpanded ? 'true' : 'false'}">
          <div class="stack-sm" style="gap:2px; min-width:0; flex:1">
            <div class="row" style="gap:6px">
              <span class="block-num-badge" style="min-width:58px; font-size:10px">БЛОК ${block.number}</span>
              <span class="small muted">${bp.completedCount}/${bp.totalTopics} тем</span>
            </div>
            <strong style="font-size:13px; line-height:1.3">${escapeHtml(block.title)}</strong>
          </div>
          <span class="drawer-chevron">${icon('chevronDown', 16)}</span>
        </button>

        <div class="drawer-sublist">
          ${block.sections.map((section) => {
            const secTopics = section.topicIds.map((tid) => getTopicById(tid)).filter(Boolean);
            return `
              <div class="drawer-section-label">${escapeHtml(section.title)}</div>
              ${secTopics.map((topic) => {
                const idx = TOPICS.findIndex((t) => t.id === topic.id);
                const prevTopic = idx > 0 ? TOPICS[idx - 1] : null;
                const isDone = completedSet.has(topic.id);
                const isActive = activeLessonId === topic.id;
                const isLocked = strict && !isDone && prevTopic && !completedSet.has(prevTopic.id);

                return `
                  <button type="button" class="drawer-topic-btn ${isActive ? 'active' : ''}" data-drawer-topic="${topic.id}" data-locked="${isLocked ? '1' : '0'}" ${isLocked ? 'style="opacity:0.55"' : ''}>
                    <span style="min-width:0; overflow:hidden; text-overflow:ellipsis">
                      <b>${escapeHtml(topic.number)}</b> ${escapeHtml(topic.title)}
                    </span>
                    <span style="flex-shrink:0; color:${isDone ? 'var(--jade)' : 'var(--ink-muted)'}">
                      ${isLocked ? icon('lock', 12) : isDone ? icon('check', 13) : ''}
                    </span>
                  </button>
                `;
              }).join('')}
            `;
          }).join('')}
          <div class="grid-2" style="margin-top:6px">
            <button type="button" class="btn btn-outline btn-sm" data-drawer-open-block="${block.id}">Весь блок ${block.number}</button>
            <button type="button" class="btn btn-primary btn-sm" data-drawer-final="${block.id}">Итоговый тест</button>
          </div>
        </div>
      </div>
    `;
  }).join('');

  drawerTreeEl.querySelectorAll('[data-drawer-block]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const bid = btn.dataset.drawerBlock;
      expandedDrawerBlockId = expandedDrawerBlockId === bid ? null : bid;
      renderDrawerTree();
    });
  });

  drawerTreeEl.querySelectorAll('[data-drawer-topic]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.locked === '1') {
        showToast('Включён строгий порядок: сначала завершите тест предыдущей темы');
        return;
      }
      const tid = btn.dataset.drawerTopic;
      closeDrawer();
      openTopicFromAnywhere(tid);
    });
  });

  drawerTreeEl.querySelectorAll('[data-drawer-open-block]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const bid = btn.dataset.drawerOpenBlock;
      closeDrawer();
      openBlockAndScroll(bid);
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
}

function openDrawer() {
  if (!drawerEl || !drawerBackdrop) return;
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
  if (tab === 'path' && sameTab) {
    activeLessonId = null;
    activeBlockTestId = null;
    activeBlockId = null;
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

function setActiveBlock(blockId) {
  activeBlockId = blockId;
  activeLessonId = null;
  activeBlockTestId = null;
  if (blockId) {
    state.lastBlockId = blockId;
    saveState(state);
  }
  renderCurrentView();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function setActiveLesson(topicId) {
  activeLessonId = topicId;
  activeBlockTestId = null;
  if (topicId) {
    const topic = getTopicById(topicId);
    if (topic) {
      activeBlockId = topic.blockId;
      state.lastBlockId = topic.blockId;
      state.lastTopicId = topic.id;
      saveState(state);
    }
  }
  renderCurrentView();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function setActiveBlockTest(blockId) {
  activeBlockTestId = blockId;
  activeLessonId = null;
  if (blockId) activeBlockId = blockId;
  renderCurrentView();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function setActiveQuizMode(mode) {
  activeQuizMode = mode;
  renderCurrentView();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function openBlockAndScroll(blockId) {
  currentTab = 'path';
  activeBlockId = blockId;
  activeLessonId = null;
  activeBlockTestId = null;
  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === 'path');
  });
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

function setState(newState) {
  state = newState;
  refreshChrome();
  renderCurrentView();
}

function renderCurrentView() {
  const ctx = {
    state,
    activeBlockId,
    activeLessonId,
    activeBlockTestId,
    activeQuizMode,
    setTab,
    setActiveBlock,
    setActiveLesson,
    setActiveBlockTest,
    setActiveQuizMode,
    openBlockAndScroll,
    openTopicFromAnywhere,
    openDrawer,
    closeDrawer,
    setState,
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
  } else if (currentTab === 'notebook') {
    renderNotebookView(mainEl, ctx);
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
