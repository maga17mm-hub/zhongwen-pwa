import { loadState, saveState, getDueSrsWords } from './storage.js';
import { renderPathView } from './components/lessonView.js';
import { renderQuizView } from './components/quizView.js';
import { renderNotebookView } from './components/notebookView.js';
import { renderProfileView } from './components/profileView.js';

let state = loadState();
let currentTab = 'path';
let activeLessonId = null;
let activeQuizMode = null;
let deferredInstallPrompt = null;

const mainEl = document.getElementById('main-content');
const streakEl = document.getElementById('stat-streak');
const xpEl = document.getElementById('stat-xp');
const speedBtn = document.getElementById('btn-speed-toggle');
const speedBadge = document.getElementById('speed-badge');
const dueBadge = document.getElementById('srs-due-badge');
const installBanner = document.getElementById('install-banner');
const installBtn = document.getElementById('btn-install-pwa');
const dismissInstallBtn = document.getElementById('btn-dismiss-install');
const toastContainer = document.getElementById('toast-container');

function showToast(message) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  toastContainer.appendChild(el);
  setTimeout(() => {
    el.remove();
  }, 2600);
}

function refreshChrome() {
  if (streakEl) streakEl.textContent = String(state.streak || 1);
  if (xpEl) xpEl.textContent = String(state.xp || 0);
  if (speedBadge) speedBadge.textContent = state.speed < 0.9 ? '0.7×' : '1.0×';

  const due = getDueSrsWords(state).length;
  if (dueBadge) {
    if (due > 0) {
      dueBadge.textContent = String(due);
      dueBadge.classList.remove('hidden');
    } else {
      dueBadge.classList.add('hidden');
    }
  }
}

function setTab(tabName) {
  currentTab = tabName;
  document.querySelectorAll('.bottom-nav .nav-item').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tabName);
  });
  renderCurrentView();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function setActiveLesson(lessonId) {
  activeLessonId = lessonId;
  renderCurrentView();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function setActiveQuizMode(mode) {
  activeQuizMode = mode;
  renderCurrentView();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function setState(newState) {
  state = newState;
}

async function triggerInstall() {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  const choice = await deferredInstallPrompt.userChoice;
  if (choice && choice.outcome === 'accepted') {
    showToast('Приложение установлено!');
  }
  deferredInstallPrompt = null;
  installBanner.classList.add('hidden');
  renderCurrentView();
}

function renderCurrentView() {
  const ctx = {
    state,
    activeLessonId,
    activeQuizMode,
    setTab,
    setActiveLesson,
    setActiveQuizMode,
    setState,
    showToast,
    refreshChrome,
    deferredInstallPrompt,
    triggerInstall
  };

  if (currentTab === 'path') renderPathView(mainEl, ctx);
  else if (currentTab === 'quiz') renderQuizView(mainEl, ctx);
  else if (currentTab === 'notebook') renderNotebookView(mainEl, ctx);
  else if (currentTab === 'profile') renderProfileView(mainEl, ctx);
}

// Навигация нижней панели
document.querySelectorAll('.bottom-nav .nav-item').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (btn.dataset.tab === 'path' && currentTab === 'path' && activeLessonId) {
      activeLessonId = null;
    }
    if (btn.dataset.tab === 'quiz' && currentTab === 'quiz' && activeQuizMode) {
      activeQuizMode = null;
    }
    setTab(btn.dataset.tab);
  });
});

// Переключатель скорости звука (0.7x / 1.0x)
speedBtn.addEventListener('click', () => {
  state.speed = state.speed < 0.9 ? 1.0 : 0.7;
  saveState(state);
  refreshChrome();
  showToast(state.speed < 0.9 ? 'Скорость речи: 0.7× (медленно)' : 'Скорость речи: 1.0× (обычно)');
});

// PWA установка
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  if (!sessionStorage.getItem('install_dismissed')) {
    installBanner.classList.remove('hidden');
  }
});

installBtn.addEventListener('click', triggerInstall);
dismissInstallBtn.addEventListener('click', () => {
  installBanner.classList.add('hidden');
  sessionStorage.setItem('install_dismissed', '1');
});

// Регистрация Service Worker с автообновлением версии
if ('serviceWorker' in navigator) {
  let refreshing = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (refreshing) return;
    refreshing = true;
    window.location.reload();
  });
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').then((reg) => reg.update()).catch(() => {});
  });
}

refreshChrome();
renderCurrentView();
