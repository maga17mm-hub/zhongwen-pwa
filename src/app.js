import { loadState, saveState, getDueSrsWords } from './storage.js';
import { getTopicById } from './data/curriculum.js';
import { renderPathView } from './components/lessonView.js';
import { renderQuizView } from './components/quizView.js';
import { renderNotebookView } from './components/notebookView.js';
import { renderProfileView } from './components/profileView.js';

let state = loadState();
let currentTab = 'path';
let activeBlockId = null;
let activeLessonId = null; // active topicId
let activeBlockTestId = null; // active blockId for Final Block Test
let activeQuizMode = null;
let deferredInstallPrompt = null;

const mainEl = document.getElementById('main-content');
const speedBtn = document.getElementById('btn-speed-toggle');
const speedBadge = document.getElementById('speed-badge');
const srsBadgeEl = document.getElementById('srs-due-badge');
const installBanner = document.getElementById('install-banner');
const installBtn = document.getElementById('btn-install-pwa');
const installCloseBtn = document.getElementById('btn-dismiss-install');
const toastContainer = document.getElementById('toast-container');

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
    setState,
    showToast,
    refreshChrome,
    deferredInstallPrompt,
    triggerInstall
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
