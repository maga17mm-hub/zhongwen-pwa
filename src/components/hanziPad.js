import { HANZI_PRACTICE_LIST } from '../data/curriculum.js';
import { icon } from '../icons.js';
import { pluralizeRu, triggerSpeakWithFeedback } from '../ui.js';

let hanziWriterLoadPromise = null;

function ensureHanziWriter() {
  if (window.HanziWriter) return Promise.resolve(true);
  if (hanziWriterLoadPromise) return hanziWriterLoadPromise;

  hanziWriterLoadPromise = new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/hanzi-writer@3.5/dist/hanzi-writer.min.js';
    script.async = true;
    script.onload = () => resolve(Boolean(window.HanziWriter));
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
    setTimeout(() => resolve(Boolean(window.HanziWriter)), 3000);
  });
  return hanziWriterLoadPromise;
}

// Интерактивная сетка 田字格 (Tianzige) с поддержкой офлайн-рисования + HanziWriter онлайн
export function createHanziPad(container, { speed = 1.0, onCharacterPracticed, showToast = null } = {}) {
  let activeIndex = 0;
  let showGhost = true;
  let strokeCount = 0;
  let writerInstance = null;
  let mode = 'draw'; // 'draw' | 'animate'

  container.innerHTML = `
    <div class="stack">
      <div class="row wrap" id="hanzi-selector">
        ${HANZI_PRACTICE_LIST.map((item, idx) => `
          <button type="button" class="chip ${idx === 0 ? 'active' : ''}" data-idx="${idx}">
            <span class="hanzi" lang="zh-Hans">${item.char}</span> ${item.py}
          </button>
        `).join('')}
      </div>

      <div id="hanzi-meta" class="card-soft stack-sm"></div>

      <div class="tianzige-wrap">
        <svg class="tianzige-grid" viewBox="0 0 240 240" aria-hidden="true">
          <line x1="120" y1="0" x2="120" y2="240" stroke="#E2D7C6" stroke-width="1.5" stroke-dasharray="5 5"/>
          <line x1="0" y1="120" x2="240" y2="120" stroke="#E2D7C6" stroke-width="1.5" stroke-dasharray="5 5"/>
          <line x1="0" y1="0" x2="240" y2="240" stroke="#EFE8DC" stroke-width="1" stroke-dasharray="4 6"/>
          <line x1="240" y1="0" x2="0" y2="240" stroke="#EFE8DC" stroke-width="1" stroke-dasharray="4 6"/>
        </svg>
        <div class="hanzi-ghost" id="hanzi-ghost">${HANZI_PRACTICE_LIST[0].char}</div>
        <canvas id="hanzi-draw-canvas" width="240" height="240"></canvas>
        <div id="hanzi-writer-target" class="hidden"></div>
      </div>

      <div class="grid-2">
        <button type="button" class="btn btn-outline btn-sm" id="btn-hanzi-speak">${icon('volume', 15)} Озвучить</button>
        <button type="button" class="btn btn-outline btn-sm" id="btn-hanzi-animate">${icon('play', 15)} Порядок черт</button>
        <button type="button" class="btn btn-outline btn-sm" id="btn-hanzi-ghost">${icon('eye', 15)} Скрыть образец</button>
        <button type="button" class="btn btn-outline btn-sm" id="btn-hanzi-clear">${icon('eraser', 15)} Очистить</button>
      </div>

      <button type="button" class="btn btn-jade btn-block" id="btn-hanzi-done">
        ${icon('check', 16)} Я прописал(а) иероглиф (+5 XP)
      </button>
    </div>
  `;

  const metaEl = container.querySelector('#hanzi-meta');
  const ghostEl = container.querySelector('#hanzi-ghost');
  const canvas = container.querySelector('#hanzi-draw-canvas');
  const ctx = canvas.getContext('2d');
  const writerTarget = container.querySelector('#hanzi-writer-target');
  const ghostBtn = container.querySelector('#btn-hanzi-ghost');

  let drawing = false;
  let lastPt = null;

  function renderMeta() {
    const item = HANZI_PRACTICE_LIST[activeIndex];
    metaEl.innerHTML = `
      <div class="row-between">
        <div>
          <span class="hanzi-md" lang="zh-Hans">${item.char}</span>
          <strong style="margin-inline-start:0.5rem">${item.py}</strong>
          <span class="muted">— ${item.meaning}</span>
        </div>
        <span class="tag tag-indigo">${item.strokes} ${pluralizeRu(item.strokes, 'черта', 'черты', 'черт')}</span>
      </div>
      <div class="small muted"><strong>Ключ:</strong> ${item.radical}</div>
      <div class="small"><strong>Порядок черт:</strong> ${item.rule}</div>
    `;
    ghostEl.textContent = item.char;
  }

  function clearCanvas() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    strokeCount = 0;
  }

  function switchToDrawMode() {
    mode = 'draw';
    writerTarget.classList.add('hidden');
    canvas.classList.remove('hidden');
    ghostEl.style.opacity = showGhost ? '1' : '0';
  }

  function getPoint(ev) {
    const rect = canvas.getBoundingClientRect();
    const clientX = ev.touches ? ev.touches[0].clientX : ev.clientX;
    const clientY = ev.touches ? ev.touches[0].clientY : ev.clientY;
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height
    };
  }

  const startStroke = (ev) => {
    ev.preventDefault();
    switchToDrawMode();
    drawing = true;
    lastPt = getPoint(ev);
    ctx.strokeStyle = '#1C1917';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(lastPt.x, lastPt.y);
  };

  const moveStroke = (ev) => {
    if (!drawing) return;
    ev.preventDefault();
    const pt = getPoint(ev);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    lastPt = pt;
  };

  const endStroke = () => {
    if (!drawing) return;
    drawing = false;
    strokeCount += 1;
  };

  canvas.addEventListener('pointerdown', startStroke);
  canvas.addEventListener('pointermove', moveStroke);
  window.addEventListener('pointerup', endStroke);

  container.querySelector('#hanzi-selector').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-idx]');
    if (!btn) return;
    activeIndex = Number(btn.dataset.idx);
    container.querySelectorAll('#hanzi-selector .chip').forEach((c) => c.classList.remove('active'));
    btn.classList.add('active');
    switchToDrawMode();
    clearCanvas();
    renderMeta();
    const item = HANZI_PRACTICE_LIST[activeIndex];
    triggerSpeakWithFeedback(btn, item.char, { speed, pinyinHint: item.py, showToast });
  });

  container.querySelector('#btn-hanzi-speak').addEventListener('click', (e) => {
    const item = HANZI_PRACTICE_LIST[activeIndex];
    triggerSpeakWithFeedback(e.currentTarget, item.char, { speed, pinyinHint: item.py, showToast });
  });

  container.querySelector('#btn-hanzi-clear').addEventListener('click', () => {
    switchToDrawMode();
    clearCanvas();
  });

  ghostBtn.addEventListener('click', () => {
    showGhost = !showGhost;
    ghostEl.style.opacity = showGhost ? '1' : '0';
    ghostBtn.innerHTML = showGhost ? `${icon('eye', 15)} Скрыть образец` : `${icon('eyeOff', 15)} Показать образец`;
  });

  container.querySelector('#btn-hanzi-animate').addEventListener('click', async () => {
    const item = HANZI_PRACTICE_LIST[activeIndex];
    const ok = await ensureHanziWriter();
    if (ok && window.HanziWriter) {
      mode = 'animate';
      canvas.classList.add('hidden');
      ghostEl.style.opacity = '0';
      writerTarget.classList.remove('hidden');
      writerTarget.innerHTML = '';
      writerInstance = window.HanziWriter.create(writerTarget, item.char, {
        width: 240,
        height: 240,
        padding: 12,
        strokeColor: '#C93B2B',
        radicalColor: '#1F7A5C',
        outlineColor: '#E5DDD0',
        strokeAnimationSpeed: 1,
        delayBetweenStrokes: 260
      });
      writerInstance.animateCharacter();
    } else {
      // Офлайн-подсказка, если CDN недоступен
      switchToDrawMode();
      triggerSpeakWithFeedback(null, item.char, { speed, pinyinHint: item.py, showToast });
      if (onCharacterPracticed) {
        onCharacterPracticed(item, true);
      }
    }
  });

  container.querySelector('#btn-hanzi-done').addEventListener('click', () => {
    const item = HANZI_PRACTICE_LIST[activeIndex];
    if (onCharacterPracticed) onCharacterPracticed(item, false);
    clearCanvas();
    switchToDrawMode();
  });

  renderMeta();

  return () => {
    window.removeEventListener('pointerup', endStroke);
  };
}
