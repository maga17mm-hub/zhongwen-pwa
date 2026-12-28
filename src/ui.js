// Единые переиспользуемые примитивы дизайн-системы (экранирование, CJK-озвучка, диалоги, бейджи, SVG-кольцо)

import { icon } from './icons.js';
import { speakChinese, playSyllable } from './audio.js';

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function pluralizeRu(n, one, few, many) {
  const num = Math.abs(Number(n) || 0);
  const mod100 = num % 100;
  const mod10 = num % 10;
  if (mod100 >= 11 && mod100 <= 19) return many;
  if (mod10 === 1) return one;
  if (mod10 >= 2 && mod10 <= 4) return few;
  return many;
}

export function extractCjkAudioText(raw) {
  if (!raw) return '';
  if (/请问.*Wi-Fi.*多少/.test(raw)) return '请问，Wi-Fi 密码是多少？';
  const cleaned = String(raw)
    .replace(/\([^)]*\)/g, '')
    .replace(/（[^）]*）/g, '');
  const parts = cleaned
    .split(/\s*(?:\/|\bvs\b|,|—)\s*/)
    .map((p) => (p.match(/[\u4e00-\u9fff][\u4e00-\u9fff，。！？、：；…]{0,220}/)?.[0] || '').trim())
    .filter(Boolean);
  return parts.join(' / ');
}

// Подсвечивает и делает кликабельными для озвучки ВСЕ китайские слова и фразы внутри русского текста
export function highlightInlineCjkHtml(plainText) {
  const s = String(plainText ?? '');
  if (!s) return '';
  if (/[\u4e00-\u9fff]/.test(s) === false) return escapeHtml(s);

  const re = /请问，?Wi-Fi\s*密码是多少？?|[\u4e00-\u9fff][\u4e00-\u9fff，。！？、：；…]{0,220}/g;
  let out = '';
  let last = 0;
  let match;
  while ((match = re.exec(s)) !== null) {
    if (match.index > last) {
      out += escapeHtml(s.slice(last, match.index));
    }
    const rawCjk = match[0];
    const clean = rawCjk.replace(/^[\s,，、。！？：；…]+|[\s,，、。！？：；…]+$/g, '');
    if (!clean) {
      out += escapeHtml(rawCjk);
    } else {
      const lead = rawCjk.slice(0, rawCjk.indexOf(clean));
      const trail = rawCjk.slice(rawCjk.indexOf(clean) + clean.length);
      out += escapeHtml(lead);
      out += `<button type="button" class="inline-cjk-btn" data-speak-text="${escapeHtml(clean)}" aria-label="Произнести ${escapeHtml(clean)}"><span lang="zh-Hans">${escapeHtml(clean)}</span> ${icon('volume', 12)}</button>`;
      out += escapeHtml(trail);
    }
    last = re.lastIndex;
  }
  if (last < s.length) out += escapeHtml(s.slice(last));
  return out;
}

export function getToneMeta(tone) {
  switch (Number(tone)) {
    case 1: return { num: 1, short: '1-й тон', mark: '55 · ровно', cls: 'tone-1' };
    case 2: return { num: 2, short: '2-й тон', mark: '35 · вверх', cls: 'tone-2' };
    case 3: return { num: 3, short: '3-й тон', mark: '214 · вниз', cls: 'tone-3' };
    case 4: return { num: 4, short: '4-й тон', mark: '51 · резко вниз', cls: 'tone-4' };
    case 0:
    default: return { num: 0, short: 'Нейтр.', mark: '0 · легко', cls: 'tone-0' };
  }
}

export function renderProgressRing(percent, { size = 72, stroke = 6, label = '' } = {}) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent || 0)));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - clamped / 100);
  return `
    <div class="progress-ring" style="--ring-size:${size}px" aria-label="${escapeHtml(label || `${clamped}%`)}">
      <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true">
        <circle class="progress-ring-track" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${stroke}" fill="none"/>
        <circle class="progress-ring-fill" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${stroke}" fill="none"
          stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}" stroke-linecap="round"/>
      </svg>
      <span class="progress-ring-value">${clamped}%</span>
    </div>
  `;
}

export function renderEmptyState({ iconName = 'bookOpen', title, description, actionHtml = '' }) {
  return `
    <div class="empty-state">
      <div class="empty-state-icon">${icon(iconName, 26)}</div>
      <h3 class="empty-state-title">${escapeHtml(title)}</h3>
      <p class="empty-state-desc">${escapeHtml(description)}</p>
      ${actionHtml ? `<div class="empty-state-action">${actionHtml}</div>` : ''}
    </div>
  `;
}

// Проигрывание с мгновенной визуальной пульсацией на кнопке и понятным уведомлением при ошибке
export async function triggerSpeakWithFeedback(btn, textOrKey, { speed = 1.0, pinyinHint = null, isSyllable = false, showToast = null } = {}) {
  if (btn) {
    document.querySelectorAll('.is-speaking').forEach((el) => el.classList.remove('is-speaking'));
    btn.classList.add('is-speaking');
  }
  const res = isSyllable
    ? await playSyllable(textOrKey, speed)
    : await speakChinese(textOrKey, { speed, pinyinHint });

  setTimeout(() => {
    if (btn) btn.classList.remove('is-speaking');
  }, 900);

  if (!res?.ok && showToast) {
    showToast(
      typeof navigator !== 'undefined' && navigator.onLine === false
        ? 'Эта запись ещё не сохранена офлайн — подключитесь к интернету'
        : 'Не удалось воспроизвести запись. Попробуйте ещё раз.'
    );
  }
  return res;
}

// Нативный <dialog> с showModal() — браузер сам управляет инертностью фона, Esc и возвратом фокуса
let modalEl = null;

export function initModalRoot(dialogElement) {
  modalEl = dialogElement;
  if (!modalEl) return;
  modalEl.addEventListener('click', (e) => {
    // Лёгкое закрытие при клике по backdrop вокруг содержимого диалога
    if (e.target === modalEl) {
      modalEl.close();
    }
  });
}

export function openModal({ title, bodyHtml, onMount = null }) {
  if (!modalEl) return;
  modalEl.innerHTML = `
    <div class="modal-sheet">
      <div class="modal-head">
        <h2 class="modal-title" id="app-modal-title">${escapeHtml(title)}</h2>
        <button type="button" class="icon-btn" id="app-modal-close" aria-label="Закрыть окно">
          ${icon('close', 18)}
        </button>
      </div>
      <div class="modal-body" id="app-modal-body">${bodyHtml}</div>
    </div>
  `;
  modalEl.setAttribute('aria-labelledby', 'app-modal-title');
  modalEl.querySelector('#app-modal-close')?.addEventListener('click', () => modalEl.close());
  if (typeof onMount === 'function') {
    onMount(modalEl.querySelector('#app-modal-body'), () => modalEl.close());
  }
  if (!modalEl.open) {
    modalEl.showModal();
  }
}

export function closeModal() {
  if (modalEl && modalEl.open) modalEl.close();
}

export function getGreetingByHour() {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return 'Доброе утро';
  if (h >= 12 && h < 18) return 'Добрый день';
  if (h >= 18 && h < 23) return 'Добрый вечер';
  return 'Доброй ночи';
}
