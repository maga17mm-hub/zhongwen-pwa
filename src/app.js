// Главный контроллер SPA-маршрутизации, состояния, темы, PWA-обновлений и фокус-режимов 汉路 Hanlu

import {
  loadState,
  saveState,
  getCourseProgress,
  getSrsSummary,
  getEffectiveStreak
} from './storage.js';
import { getTopicById } from './data/curriculum.js';
import { stopAllAudio } from './audio.js';
import { initModalRoot } from './ui.js';
import { renderOnboardingView } from './components/onboardingView.js';
import { renderHomeView } from './components/homeView.js';
import { renderLearnView } from './components/learnView.js';
import { renderLessonPlayer } from './components/lessonView.js';
import { renderQuizView } from './components/quizView.js';
import { renderDictionaryView } from './components/dictionaryView.js';
import { renderProfileView } from './components/profileView.js';

const APP_VERSION = '5.2';
const SITE_URL = 'https://maga17mm-hub.github.io/zhongwen-pwa/';

let state = loadState();
let currentTab = 'home'; // 'home' | 'learn' | 'practice' | 'dictionary' | 'profile'
let mode = state.onboardingCompleted ? 'tabs' : 'onboarding'; // 'onboarding' | 'tabs' | 'lesson' | 'block-test'
let activeLessonId = getTopicById(state.lastTopicId) ? state.lastTopicId : 'b0-t1';
let activeBlockTestId = null;
let activeQuizMode = null;
let expandedLearnBlockId = null;
let deferredInstallPrompt = null;

const layoutEl = document.getElementById('app-layout');
const mainEl = document.getElementById('main-content');
const speedBtn = document.getElementById('btn-speed-toggle');
const speedSidebarBtn = document.getElementById('btn-speed-sidebar');
const speedBadge = document.getElementById('speed-badge');
const speedBadgeSidebar = document.getElementById('speed-badge-sidebar');
const sidebarCoursePct = document.getElementById('sidebar-course-pct');
const sidebarReviewBadge = document.getElementById('sidebar-review-badge');
const mobileReviewBadge = document.getElementById('mobile-review-badge');
const sidebarStreakText = document.getElementById('sidebar-streak-text');
const installBanner = document.getElementById('install-banner');
const installBtn = document.getElementById('btn-install-pwa');
const installCloseBtn = document.getElementById('btn-dismiss-install');
const offlineBanner = document.getElementById('offline-banner');
const offlineIndicator = document.getElementById('offline-indicator');
const toastContainer = document.getElementById('toast-container');

initModalRoot(document.getElementById('app-modal'));

function showToast(text) {
  if (!toastContainer) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = text;
  toastContainer.appendChild(el);
  setTimeout(() => el.remove(), 2600);
}

// Тема оформления с поддержкой system media listener
const darkMql = typeof window !== 'undefined' && window.matchMedia
  ? window.matchMedia('(prefers-color-scheme: dark)')
  : null;

function applyTheme(themePref) {
  const pref = themePref || state.theme || 'light';
  const resolved = pref === 'system'
    ? (darkMql?.matches ? 'dark' : 'light')
    : pref;
  document.documentElement.dataset.theme = resolved;
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', resolved === 'dark' ? '#141312' : '#FAF8F5');
  }
}

if (darkMql && typeof darkMql.addEventListener === 'function') {
  darkMql.addEventListener('change', () => {
    if (state.theme === 'system') applyTheme('system');
  });
}

function updateDocumentTitle() {
  if (mode === 'onboarding') {
    document.title = 'Настройка обучения · 汉路';
    return;
  }
  if (mode === 'lesson') {
    const t = getTopicById(activeLessonId);
    document.title = t ? `Урок ${t.number}: ${t.title} · 汉路` : 'Урок · 汉路';
    return;
  }
  if (mode === 'block-test') {
    document.title = 'Итоговая проверка модуля · 汉路';
    return;
  }
  const map = {
    home: 'Главная · 汉路 Китайский с нуля',
    learn: 'Обучение · 汉路 Китайский с нуля',
    practice: 'Практика · 汉路 Китайский с нуля',
    dictionary: 'Словарь · 汉路 Китайский с нуля',
    profile: 'Профиль · 汉路 Китайский с нуля'
  };
  document.title = map[currentTab] || '汉路 · Китайский с нуля';
}

function refreshChrome() {
  const speedText = state.speed < 0.9 ? '0.7×' : '1.0×';
  if (speedBadge) speedBadge.textContent = speedText;
  if (speedBadgeSidebar) speedBadgeSidebar.textContent = speedText;

  const course = getCourseProgress(state);
  const srs = getSrsSummary(state);
  const streak = getEffectiveStreak(state);

  if (sidebarCoursePct) sidebarCoursePct.textContent = `${course.percent}%`;
  if (sidebarStreakText) sidebarStreakText.textContent = `Серия: ${streak} дн.`;

  [sidebarReviewBadge, mobileReviewBadge].forEach((badge) => {
    if (!badge) return;
    if (srs.due > 0) {
      badge.textContent = srs.due > 99 ? '99+' : String(srs.due);
      badge.classList.remove('hidden');
    } else {
      badge.classList.add('hidden');
    }
  });

  // Синхронизация активных кнопок мобильной и десктопной навигации
  document.querySelectorAll('[data-tab]').forEach((btn) => {
    const isActive = mode === 'tabs' && btn.dataset.tab === currentTab;
    btn.classList.toggle('active', isActive);
    if (isActive) btn.setAttribute('aria-current', 'page');
    else btn.removeAttribute('aria-current');
  });

  if (layoutEl) {
    layoutEl.classList.toggle('is-onboarding', mode === 'onboarding');
    layoutEl.classList.toggle('is-focus-mode', mode === 'lesson' || mode === 'block-test');
  }

  updateDocumentTitle();
}

function toggleSpeed() {
  state.speed = state.speed < 0.9 ? 1.0 : 0.7;
  saveState(state);
  refreshChrome();
  showToast(state.speed < 0.9 ? 'Скорость озвучки: медленно (0.7×)' : 'Скорость озвучки: обычная (1.0×)');
}

function setTab(tab) {
  stopAllAudio();
  const sameTab = mode === 'tabs' && currentTab === tab;
  mode = 'tabs';
  currentTab = tab;
  activeBlockTestId = null;
  if (tab === 'practice' && sameTab) {
    activeQuizMode = null;
  }
  refreshChrome();
  renderCurrentView();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function openLesson(topicId) {
  stopAllAudio();
  const resolved = getTopicById(topicId) ? topicId : 'b0-t1';
  const topic = getTopicById(resolved);
  activeLessonId = resolved;
  activeBlockTestId = null;
  mode = 'lesson';
  if (topic) {
    state.lastBlockId = topic.blockId;
    state.lastTopicId = topic.id;
    expandedLearnBlockId = topic.blockId;
    saveState(state);
  }
  refreshChrome();
  renderCurrentView();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function openBlockTest(blockId) {
  stopAllAudio();
  activeBlockTestId = blockId;
  mode = 'block-test';
  expandedLearnBlockId = blockId;
  refreshChrome();
  renderCurrentView();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function exitLesson() {
  stopAllAudio();
  activeBlockTestId = null;
  mode = 'tabs';
  currentTab = 'learn';
  refreshChrome();
  renderCurrentView();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function openPracticeMode(quizMode) {
  stopAllAudio();
  mode = 'tabs';
  currentTab = 'practice';
  activeQuizMode = quizMode;
  refreshChrome();
  renderCurrentView();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function setActiveQuizMode(quizMode) {
  stopAllAudio();
  activeQuizMode = quizMode;
  renderCurrentView();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function openOnboarding() {
  stopAllAudio();
  mode = 'onboarding';
  refreshChrome();
  renderCurrentView();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function finishOnboarding({ startFirstLesson = false } = {}) {
  if (startFirstLesson) {
    openLesson(state.lastTopicId || 'b0-t1');
  } else {
    setTab('home');
  }
}

function renderCurrentView() {
  const ctx = {
    state,
    activeLessonId,
    activeBlockTestId,
    activeQuizMode,
    expandedLearnBlockId,
    setExpandedLearnBlock: (bid) => { expandedLearnBlockId = bid; },
    setTab,
    openLesson,
    openBlockTest,
    exitLesson,
    openPracticeMode,
    setActiveQuizMode,
    openOnboarding,
    finishOnboarding,
    toggleSpeed,
    applyTheme,
    showToast,
    refreshChrome,
    triggerInstall,
    appVersion: APP_VERSION,
    siteUrl: SITE_URL,
    updateAppFromSettings
  };

  if (mode === 'onboarding') {
    renderOnboardingView(mainEl, ctx);
    return;
  }

  if (mode === 'lesson' || mode === 'block-test') {
    renderLessonPlayer(mainEl, ctx);
    return;
  }

  if (currentTab === 'home') renderHomeView(mainEl, ctx);
  else if (currentTab === 'learn') renderLearnView(mainEl, ctx);
  else if (currentTab === 'practice') renderQuizView(mainEl, ctx);
  else if (currentTab === 'dictionary') renderDictionaryView(mainEl, ctx);
  else if (currentTab === 'profile') renderProfileView(mainEl, ctx);
}

// Навигация и бренд-кнопки
document.querySelectorAll('[data-tab]').forEach((btn) => {
  btn.addEventListener('click', () => setTab(btn.dataset.tab));
});

document.getElementById('sidebar-brand-btn')?.addEventListener('click', () => setTab('home'));
document.getElementById('top-brand-btn')?.addEventListener('click', () => setTab('home'));
speedBtn?.addEventListener('click', toggleSpeed);
speedSidebarBtn?.addEventListener('click', toggleSpeed);

// Мониторинг сети (офлайн / онлайн)
function syncOnlineStatus() {
  const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
  offlineBanner?.classList.toggle('hidden', !offline);
  offlineIndicator?.classList.toggle('hidden', !offline);
}

window.addEventListener('online', () => {
  syncOnlineStatus();
  showToast('Соединение восстановлено');
});
window.addEventListener('offline', () => {
  syncOnlineStatus();
  showToast('Вы перешли в офлайн-режим');
});

// Установка PWA
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  installBanner?.classList.remove('hidden');
});

async function triggerInstall() {
  if (!deferredInstallPrompt) {
    showToast('Нажмите «Поделиться» / Меню браузера → «На экран Домой»');
    return;
  }
  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  installBanner?.classList.add('hidden');
}

installBtn?.addEventListener('click', triggerInstall);
installCloseBtn?.addEventListener('click', () => installBanner?.classList.add('hidden'));

// Обновление сайта прямо из настроек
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
        if (reg.waiting) reg.waiting.postMessage({ type: 'SKIP_WAITING' });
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
    try { sessionStorage.setItem('hanlu_just_updated', '1'); } catch (_) {}

    setTimeout(() => window.location.reload(), 350);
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

applyTheme(state.theme);
syncOnlineStatus();
refreshChrome();
renderCurrentView();
