import {
  PINYIN_BUILDER_INITIALS,
  PINYIN_BUILDER_FINALS,
  VALID_COMBINATIONS,
  RANDOM_SYLLABLE_BANK,
  READING_PROGRESSIVE_DRILLS
} from '../data/block0.js';
import { speakChinese, playSyllable } from '../audio.js';
import { icon } from '../icons.js';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Тренажёр 4: Интерактивный конструктор слогов (Инициаль + Финаль → Pinyin + правило + аудио)
export function mountSyllableBuilder(container, { getSpeed = () => 1.0 } = {}) {
  let selInit = 'j';
  let selFinal = 'ü';

  const challenges = [
    { targetInit: 'q', targetFinal: 'ü', label: 'Соберите слог «qù» (где u читается как ü)' },
    { targetInit: '', targetFinal: 'ü', label: 'Соберите одиночный звук «yu» без инициали' },
    { targetInit: 'sh', targetFinal: 'ui', label: 'Соберите слог «shui» (сокращение sh + uei)' },
    { targetInit: 'l', targetFinal: 'ü', label: 'Соберите «lü» (где точки над ü остаются)' },
    { targetInit: 'zh', targetFinal: 'ong', label: 'Соберите слог «zhong»' }
  ];
  let challengeIdx = 0;

  function draw() {
    const key = `${selInit}|${selFinal}`;
    const combo = VALID_COMBINATIONS[key];
    const challenge = challenges[challengeIdx % challenges.length];
    const challengeSolved = selInit === challenge.targetInit && selFinal === challenge.targetFinal;

    container.innerHTML = `
      <div class="stack">
        <div class="card-soft stack-sm">
          <div class="row-between">
            <strong class="small">Задание на сборку:</strong>
            <button type="button" class="btn btn-outline btn-sm" id="sb-next-chal">Другое задание →</button>
          </div>
          <div class="small">${escapeHtml(challenge.label)}</div>
          ${challengeSolved ? `<div class="small" style="color:var(--jade)"><strong>Верно собрано: ${escapeHtml(combo?.py || '')}!</strong></div>` : ''}
        </div>

        <div class="stack-sm">
          <div class="small muted"><strong>1. Выберите инициаль (начальный согласный):</strong></div>
          <div class="row wrap" id="sb-init-chips">
            ${PINYIN_BUILDER_INITIALS.map((ini) => `
              <button type="button" class="chip ${selInit === ini.id ? 'active' : ''}" data-sbi="${escapeHtml(ini.id)}">${escapeHtml(ini.label)}</button>
            `).join('')}
          </div>
        </div>

        <div class="stack-sm">
          <div class="small muted"><strong>2. Выберите финаль (гласное окончание):</strong></div>
          <div class="row wrap" id="sb-final-chips">
            ${PINYIN_BUILDER_FINALS.map((fin) => `
              <button type="button" class="chip ${selFinal === fin ? 'active' : ''}" data-sbf="${escapeHtml(fin)}">${escapeHtml(fin)}</button>
            `).join('')}
          </div>
        </div>

        <div class="card-soft stack-sm">
          ${combo ? `
            <div class="row-between">
              <div>
                <span class="muted small">${escapeHtml(selInit || '∅')} + ${escapeHtml(selFinal)} →</span>
                <strong style="font-size:24px; margin-left:6px">${escapeHtml(combo.py)}</strong>
              </div>
              <button type="button" class="btn btn-primary btn-sm" id="sb-play-built">${icon('volume', 14)} Слушать</button>
            </div>
            <div class="small">${escapeHtml(combo.rule)}</div>
          ` : `
            <strong class="small" style="color:var(--danger)">Сочетание «${escapeHtml(selInit || '∅')} + ${escapeHtml(selFinal)}» в путунхуа не встречается</strong>
            <div class="small muted">В китайском языке согласные и гласные сочетаются избирательно (например, j/q/x не сочетаются с a/o/e, а g/k/h/zh/ch/sh/z/c/s не идут с рядом i/ü).</div>
          `}
        </div>
      </div>
    `;

    container.querySelector('#sb-next-chal').addEventListener('click', () => {
      challengeIdx += 1;
      draw();
    });

    container.querySelectorAll('[data-sbi]').forEach((b) => {
      b.addEventListener('click', () => {
        selInit = b.dataset.sbi;
        draw();
        const c = VALID_COMBINATIONS[`${selInit}|${selFinal}`];
        if (c?.syll) playSyllable(c.syll, getSpeed());
      });
    });

    container.querySelectorAll('[data-sbf]').forEach((b) => {
      b.addEventListener('click', () => {
        selFinal = b.dataset.sbf;
        draw();
        const c = VALID_COMBINATIONS[`${selInit}|${selFinal}`];
        if (c?.syll) playSyllable(c.syll, getSpeed());
      });
    });

    const playBtn = container.querySelector('#sb-play-built');
    if (playBtn && combo?.syll) {
      playBtn.addEventListener('click', () => playSyllable(combo.syll, getSpeed()));
    }
  }

  draw();
}

// Тренажёр 6: Чтение случайно сгенерированных слогов
export function mountRandomSyllables(container, { getSpeed = () => 1.0 } = {}) {
  let currentIdx = 0;
  let hintOpen = false;

  function pickNext() {
    let next = Math.floor(Math.random() * RANDOM_SYLLABLE_BANK.length);
    if (next === currentIdx && RANDOM_SYLLABLE_BANK.length > 1) {
      next = (next + 1) % RANDOM_SYLLABLE_BANK.length;
    }
    currentIdx = next;
    hintOpen = false;
    draw();
  }

  function draw() {
    const item = RANDOM_SYLLABLE_BANK[currentIdx];
    container.innerHTML = `
      <div class="stack">
        <div class="card-soft stack-sm" style="text-align:center; padding:22px 14px">
          <div class="small muted">Сначала прочитайте этот слог вслух сами, затем проверьте аудио:</div>
          <div style="font-size:38px; font-weight:700; letter-spacing:0.01em; margin:6px 0">${escapeHtml(item.py)}</div>
          <div class="row" style="justify-content:center; gap:8px">
            <button type="button" class="btn btn-primary btn-sm" id="rs-play">${icon('volume', 15)} Проверить звучание</button>
            <button type="button" class="btn btn-outline btn-sm" id="rs-slow">${icon('slow', 14)} 0.7×</button>
          </div>
          ${hintOpen ? `<div class="small" style="margin-top:8px"><strong>Разбор:</strong> ${escapeHtml(item.hint)}</div>` : ''}
        </div>
        <div class="grid-2">
          <button type="button" class="btn btn-outline btn-sm" id="rs-toggle-hint">${hintOpen ? 'Скрыть подсказку' : 'Показать разбор'}</button>
          <button type="button" class="btn btn-primary btn-sm" id="rs-next">Случайный слог →</button>
        </div>
      </div>
    `;

    container.querySelector('#rs-play').addEventListener('click', () => playSyllable(item.syll, getSpeed()));
    container.querySelector('#rs-slow').addEventListener('click', () => playSyllable(item.syll, 0.7));
    container.querySelector('#rs-toggle-hint').addEventListener('click', () => {
      hintOpen = !hintOpen;
      draw();
    });
    container.querySelector('#rs-next').addEventListener('click', pickNext);
  }

  draw();
}

// Тренажёр 7: Постепенное чтение — слова и короткие предложения
export function mountReadingDrills(container, { getSpeed = () => 1.0 } = {}) {
  let hideTranslation = false;

  function draw() {
    container.innerHTML = `
      <div class="stack">
        <div class="row-between">
          <span class="small muted">Читайте сначала с опорой, потом скрывайте подсказку перевода.</span>
          <button type="button" class="btn btn-outline btn-sm" id="rd-toggle-ru">
            ${hideTranslation ? `${icon('eyeOff', 14)} Показать перевод` : `${icon('eye', 14)} Скрыть перевод`}
          </button>
        </div>
        ${READING_PROGRESSIVE_DRILLS.map((lvl, li) => `
          <div class="stack-sm">
            <strong class="small">${escapeHtml(lvl.level)}</strong>
            ${lvl.items.map((item, ii) => `
              <div class="card-soft row-between" style="gap:10px">
                <div style="min-width:0">
                  <div style="font-size:17px; font-weight:700">${escapeHtml(item.py)}</div>
                  <div class="small muted">${escapeHtml(item.hanzi)} ${hideTranslation ? '' : `— ${escapeHtml(item.ru)}`}</div>
                </div>
                <button type="button" class="btn btn-outline btn-sm" data-rd-li="${li}" data-rd-ii="${ii}" aria-label="Слушать">${icon('volume', 14)}</button>
              </div>
            `).join('')}
          </div>
        `).join('')}
      </div>
    `;

    container.querySelector('#rd-toggle-ru').addEventListener('click', () => {
      hideTranslation = !hideTranslation;
      draw();
    });
    container.querySelectorAll('[data-rd-li]').forEach((b) => {
      b.addEventListener('click', () => {
        const it = READING_PROGRESSIVE_DRILLS[Number(b.dataset.rdLi)]?.items[Number(b.dataset.rdIi)];
        if (it) speakChinese(it.hanzi, { speed: getSpeed(), pinyinHint: it.py });
      });
    });
  }

  draw();
}
