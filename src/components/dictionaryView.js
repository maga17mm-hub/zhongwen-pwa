// Самостоятельный словарь: поиск по иероглифам, пиньиню и переводу, избранное, категории, история и статус освоения

import { BLOCKS } from '../data/curriculum.js';
import { getAllDictionaryWords, searchDictionary } from '../data/dictionary.js';
import {
  saveState,
  toggleFavoriteWord,
  setWordMastery,
  enrollWordInSrs,
  getSrsSummary
} from '../storage.js';
import { icon } from '../icons.js';
import {
  escapeHtml,
  getToneMeta,
  openModal,
  pluralizeRu,
  renderEmptyState,
  triggerSpeakWithFeedback
} from '../ui.js';

export function renderDictionaryView(root, ctx) {
  const { state, openLesson, openPracticeMode, showToast, refreshChrome } = ctx;

  let query = '';
  let filterTab = 'all'; // 'all' | 'learning' | 'mastered' | 'favorites' | 'due' | 'history'
  let blockFilter = 'all';
  let visibleLimit = 40;

  function getMasteryInfo(char) {
    const entry = state.srs?.[char];
    if (!entry) return { status: 'new', label: 'Новое', cls: '' };
    if (entry.mastery === 'mastered') return { status: 'mastered', label: 'Освоено', cls: 'tag-jade' };
    if (entry.nextReview <= Date.now()) return { status: 'due', label: 'Повторить', cls: 'tag-accent' };
    return { status: 'learning', label: 'Изучаю', cls: 'tag-amber' };
  }

  function filterWords() {
    const all = getAllDictionaryWords(state);
    let list = searchDictionary(all, query);

    if (blockFilter !== 'all') {
      list = list.filter((w) => w.blockId === blockFilter);
    }

    const now = Date.now();
    if (filterTab === 'favorites') {
      list = list.filter((w) => Boolean(state.srs?.[w.char]?.favorite));
    } else if (filterTab === 'learning') {
      list = list.filter((w) => state.srs?.[w.char] && state.srs[w.char].mastery !== 'mastered');
    } else if (filterTab === 'mastered') {
      list = list.filter((w) => state.srs?.[w.char]?.mastery === 'mastered');
    } else if (filterTab === 'due') {
      list = list.filter((w) => state.srs?.[w.char] && state.srs[w.char].nextReview <= now);
    } else if (filterTab === 'history') {
      list = list
        .filter((w) => Boolean(state.srs?.[w.char]))
        .sort((a, b) => {
          const tA = state.srs[a.char]?.lastReviewed || new Date(state.srs[a.char]?.addedAt || 0).getTime();
          const tB = state.srs[b.char]?.lastReviewed || new Date(state.srs[b.char]?.addedAt || 0).getTime();
          return tB - tA;
        });
    }

    return list;
  }

  function openWordDetailModal(word) {
    const tone = getToneMeta(word.tone);
    const meta = state.srs?.[word.char];
    const isFav = Boolean(meta?.favorite);
    const isMastered = meta?.mastery === 'mastered';

    openModal({
      title: `Слово · ${word.char}`,
      bodyHtml: `
        <div class="stack">
          <div class="word-focus-center">
            <span class="tag">${escapeHtml(tone.short)} · ${escapeHtml(tone.mark)}</span>
            <div class="hanzi-hero ${tone.cls}" lang="zh-Hans">${escapeHtml(word.char)}</div>
            <div class="word-focus-py">${escapeHtml(word.py)}</div>
            <div class="word-focus-ru">${escapeHtml(word.ru)}</div>
            <div class="row wrap" style="justify-content:center; margin-top:0.5rem">
              <button type="button" class="btn btn-primary btn-sm" id="wdm-say-1">${icon('volume', 15)} Произношение</button>
              <button type="button" class="btn btn-outline btn-sm" id="wdm-say-slow">${icon('slow', 15)} 0.7×</button>
            </div>
          </div>

          ${word.breakdown ? `
            <div class="card-soft stack-sm" style="gap:0.2rem">
              <span class="caption">Состав / мнемоника</span>
              <span class="small">${escapeHtml(word.breakdown)}</span>
            </div>
          ` : ''}

          ${word.example ? `
            <div class="card-soft row-between" style="align-items:flex-start">
              <div class="stack-sm" style="gap:0.2rem">
                <span class="caption">Пример в предложении</span>
                <div class="hanzi" lang="zh-Hans" style="font-size:1.15rem; font-weight:600">${escapeHtml(word.example)}</div>
                ${word.examplePy ? `<div class="small secondary">${escapeHtml(word.examplePy)}</div>` : ''}
                ${word.exampleRu ? `<div class="small muted">${escapeHtml(word.exampleRu)}</div>` : ''}
              </div>
              <button type="button" class="icon-btn icon-btn-outline" id="wdm-say-ex" aria-label="Слушать пример">${icon('volume', 15)}</button>
            </div>
          ` : ''}

          <div class="grid-2">
            <button type="button" class="btn btn-outline btn-sm" id="wdm-fav">
              ${icon(isFav ? 'starFilled' : 'star', 15)} ${isFav ? 'В избранном' : 'В избранное'}
            </button>
            <button type="button" class="btn ${isMastered ? 'btn-soft' : 'btn-jade'} btn-sm" id="wdm-master">
              ${icon('check', 15)} ${isMastered ? 'Вернуть в изучение' : 'Отметить освоенным'}
            </button>
          </div>

          ${word.topicId ? `
            <button type="button" class="btn btn-ghost btn-block" id="wdm-open-lesson">
              Открыть урок ${escapeHtml(word.topicNumber || '')} · ${escapeHtml(word.topicTitle || '')} ${icon('arrowRight', 15)}
            </button>
          ` : ''}
        </div>
      `,
      onMount: (body, close) => {
        body.querySelector('#wdm-say-1')?.addEventListener('click', (e) => {
          triggerSpeakWithFeedback(e.currentTarget, word.char, { speed: state.speed, pinyinHint: word.py, showToast });
        });
        body.querySelector('#wdm-say-slow')?.addEventListener('click', (e) => {
          triggerSpeakWithFeedback(e.currentTarget, word.char, { speed: 0.7, pinyinHint: word.py, showToast });
        });
        body.querySelector('#wdm-say-ex')?.addEventListener('click', (e) => {
          triggerSpeakWithFeedback(e.currentTarget, word.example, { speed: state.speed, pinyinHint: word.examplePy, showToast });
        });
        body.querySelector('#wdm-fav')?.addEventListener('click', () => {
          const nowFav = toggleFavoriteWord(state, word.char);
          showToast(nowFav ? 'Добавлено в избранное' : 'Убрано из избранного');
          refreshChrome?.();
          close();
          renderListOnly();
        });
        body.querySelector('#wdm-master')?.addEventListener('click', () => {
          const nextStatus = isMastered ? 'learning' : 'mastered';
          setWordMastery(state, word.char, nextStatus);
          showToast(nextStatus === 'mastered' ? 'Слово отмечено как освоенное' : 'Слово возвращено на повторение');
          refreshChrome?.();
          close();
          renderListOnly();
        });
        body.querySelector('#wdm-open-lesson')?.addEventListener('click', () => {
          close();
          openLesson(word.topicId);
        });
      }
    });
  }

  function openAddCustomWordModal() {
    openModal({
      title: 'Добавить своё слово',
      bodyHtml: `
        <form id="add-word-form" class="stack">
          <div class="stack-sm">
            <label for="cw-char" class="small"><strong>Иероглифы</strong></label>
            <input id="cw-char" class="input" type="text" required placeholder="Например: 朋友" autocomplete="off">
          </div>
          <div class="stack-sm">
            <label for="cw-py" class="small"><strong>Pinyin</strong></label>
            <input id="cw-py" class="input" type="text" required placeholder="Например: péngyou" autocomplete="off">
          </div>
          <div class="stack-sm">
            <label for="cw-ru" class="small"><strong>Перевод на русский</strong></label>
            <input id="cw-ru" class="input" type="text" required placeholder="Например: друг" autocomplete="off">
          </div>
          <div class="stack-sm">
            <label for="cw-ex" class="small"><strong>Пример (необязательно)</strong></label>
            <input id="cw-ex" class="input" type="text" placeholder="Например: 他是我的朋友。" autocomplete="off">
          </div>
          <button type="submit" class="btn btn-primary btn-block">Сохранить в словарь</button>
        </form>
      `,
      onMount: (body, close) => {
        body.querySelector('#add-word-form')?.addEventListener('submit', (e) => {
          e.preventDefault();
          const char = body.querySelector('#cw-char').value.trim();
          const py = body.querySelector('#cw-py').value.trim();
          const ru = body.querySelector('#cw-ru').value.trim();
          const example = body.querySelector('#cw-ex').value.trim();
          if (!char || !py || !ru) return;

          state.customWords.unshift({
            id: `custom-${Date.now()}`,
            char,
            py,
            tone: 1,
            ru,
            example,
            breakdown: 'Личное слово'
          });
          enrollWordInSrs(state, char, { dueNow: true, countAsNewWord: true });
          saveState(state);
          refreshChrome?.();
          showToast(`Слово «${char}» добавлено в словарь и повторение`);
          close();
          renderFull();
        });
      }
    });
  }

  function refreshTabCounts() {
    const srs = getSrsSummary(state);
    const allCount = getAllDictionaryWords(state).length;
    const labels = {
      all: `Все (${allCount})`,
      learning: `Изучаю (${srs.learning})`,
      mastered: `Освоено (${srs.mastered})`,
      favorites: `Избранное (${srs.favorites})`,
      due: `Повторить (${srs.due})`,
      history: 'История'
    };
    root.querySelectorAll('[data-dict-tab]').forEach((b) => {
      const id = b.dataset.dictTab;
      if (labels[id]) b.textContent = labels[id];
    });
  }

  function renderListOnly() {
    refreshTabCounts();
    const mount = root.querySelector('#dict-results-mount');
    const summaryEl = root.querySelector('#dict-count-label');
    if (!mount) return;

    const filtered = filterWords();
    if (summaryEl) {
      summaryEl.textContent = `${filtered.length} ${pluralizeRu(filtered.length, 'слово', 'слова', 'слов')}`;
    }

    if (filtered.length === 0) {
      let emptyTitle = 'Ничего не найдено';
      let emptyDesc = 'Попробуйте искать по иероглифам (你好), пиньиню (ni hao) или русскому переводу (привет).';
      let actionHtml = query || blockFilter !== 'all' || filterTab !== 'all'
        ? '<button type="button" class="btn btn-outline btn-sm" id="dict-reset-filters">Сбросить фильтры</button>'
        : '';

      if (filterTab === 'favorites' && !query) {
        emptyTitle = 'В избранном пока пусто';
        emptyDesc = 'Нажимайте на звёздочку рядом с важными словами в уроках или словаре, чтобы быстро к ним возвращаться.';
        actionHtml = '<button type="button" class="btn btn-outline btn-sm" id="dict-reset-filters">Показать все слова</button>';
      } else if ((filterTab === 'learning' || filterTab === 'history') && !query) {
        emptyTitle = 'История изучения пока пуста';
        emptyDesc = 'Слова появятся здесь автоматически после прохождения уроков или добавления на повторение.';
        actionHtml = '<button type="button" class="btn btn-primary btn-sm" id="dict-go-learn">Перейти к обучению</button>';
      } else if (filterTab === 'due' && !query) {
        emptyTitle = 'Нет слов для срочного повторения';
        emptyDesc = 'Отлично! На сегодня все запланированные слова повторены.';
        actionHtml = '<button type="button" class="btn btn-outline btn-sm" id="dict-reset-filters">Открыть весь словарь</button>';
      }

      mount.innerHTML = renderEmptyState({ iconName: 'bookOpen', title: emptyTitle, description: emptyDesc, actionHtml });
      mount.querySelector('#dict-reset-filters')?.addEventListener('click', () => {
        query = '';
        filterTab = 'all';
        blockFilter = 'all';
        renderFull();
      });
      mount.querySelector('#dict-go-learn')?.addEventListener('click', () => ctx.setTab('learn'));
      return;
    }

    const slice = filtered.slice(0, visibleLimit);
    mount.innerHTML = `
      <div class="dict-grid">
        ${slice.map((w, idx) => {
          const tone = getToneMeta(w.tone);
          const mastery = getMasteryInfo(w.char);
          const isFav = Boolean(state.srs?.[w.char]?.favorite);
          return `
            <article class="dict-card">
              <div class="row-between" style="align-items:flex-start">
                <button type="button" class="dict-card-open" data-dict-open="${idx}">
                  <div class="row" style="align-items:baseline; gap:0.5rem">
                    <span class="hanzi-md ${tone.cls}" lang="zh-Hans">${escapeHtml(w.char)}</span>
                    <span class="small" style="font-weight:650">${escapeHtml(w.py)}</span>
                  </div>
                  <div class="small secondary">${escapeHtml(w.ru)}</div>
                </button>
                <div class="row" style="gap:0.35rem; flex-shrink:0">
                  <button type="button" class="icon-btn icon-btn-outline" data-dict-say="${idx}" aria-label="Произнести ${escapeHtml(w.char)}">
                    ${icon('volume', 16)}
                  </button>
                  <button type="button" class="star-btn ${isFav ? 'active' : ''}" data-dict-fav="${escapeHtml(w.char)}" aria-label="${isFav ? 'Убрать из избранного' : 'В избранное'}" aria-pressed="${isFav ? 'true' : 'false'}">
                    ${icon(isFav ? 'starFilled' : 'star', 15)}
                  </button>
                </div>
              </div>

              <div class="row-between" style="padding-top:0.2rem">
                <span class="caption">${w.isCustom ? 'Мои слова' : `Модуль ${w.blockNumber}`}</span>
                <span class="tag ${mastery.cls}">${escapeHtml(mastery.label)}</span>
              </div>
            </article>
          `;
        }).join('')}
      </div>

      ${filtered.length > visibleLimit ? `
        <button type="button" class="btn btn-outline btn-block" id="dict-load-more">
          Показать ещё (${filtered.length - visibleLimit})
        </button>
      ` : ''}
    `;

    mount.querySelectorAll('[data-dict-open]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const word = slice[Number(btn.dataset.dictOpen)];
        if (word) openWordDetailModal(word);
      });
    });

    mount.querySelectorAll('[data-dict-say]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const word = slice[Number(btn.dataset.dictSay)];
        if (word) triggerSpeakWithFeedback(btn, word.char, { speed: state.speed, pinyinHint: word.py, showToast });
      });
    });

    mount.querySelectorAll('[data-dict-fav]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const ch = btn.dataset.dictFav;
        const nowFav = toggleFavoriteWord(state, ch);
        btn.classList.toggle('active', nowFav);
        btn.setAttribute('aria-pressed', nowFav ? 'true' : 'false');
        btn.innerHTML = icon(nowFav ? 'starFilled' : 'star', 15);
        showToast(nowFav ? `«${ch}» в избранном` : `«${ch}» убрано из избранного`);
        refreshChrome?.();
        renderListOnly();
      });
    });

    mount.querySelector('#dict-load-more')?.addEventListener('click', () => {
      visibleLimit += 40;
      renderListOnly();
    });
  }

  function renderFull() {
    const srs = getSrsSummary(state);
    const allCount = getAllDictionaryWords(state).length;
    const tabs = [
      { id: 'all', label: `Все (${allCount})` },
      { id: 'learning', label: `Изучаю (${srs.learning})` },
      { id: 'mastered', label: `Освоено (${srs.mastered})` },
      { id: 'favorites', label: `Избранное (${srs.favorites})` },
      { id: 'due', label: `Повторить (${srs.due})` },
      { id: 'history', label: 'История' }
    ];

    root.innerHTML = `
      <div class="stack view-enter">
        <header class="row-between wrap">
          <div class="stack-sm" style="gap:0.2rem">
            <h1 class="page-title">Словарь</h1>
            <p class="small muted">Поиск по иероглифам, пиньиню (с тонами и без) и переводу</p>
          </div>
          <div class="row">
            ${srs.due > 0 ? `<button type="button" class="btn btn-soft btn-sm" id="dict-go-srs">${icon('repeat', 14)} Повторить (${srs.due})</button>` : ''}
            <button type="button" class="btn btn-primary btn-sm" id="dict-add-word">${icon('plus', 15)} Своё слово</button>
          </div>
        </header>

        <section class="stack-sm" aria-label="Поиск и фильтры словаря">
          <div class="search-wrap">
            <label for="dict-search-input" class="visually-hidden">Поиск слова по иероглифам, пиньиню или переводу</label>
            <span class="search-icon" aria-hidden="true">${icon('search', 17)}</span>
            <input id="dict-search-input" class="input" type="search" value="${escapeHtml(query)}" placeholder="Поиск: 你好, ni hao, привет..." autocomplete="off">
          </div>

          <div class="row-between wrap" style="gap:0.6rem">
            <div class="row wrap" role="tablist" aria-label="Фильтр по статусу">
              ${tabs.map((t) => `
                <button type="button" class="chip ${filterTab === t.id ? 'active' : ''}" data-dict-tab="${t.id}" role="tab" aria-selected="${filterTab === t.id ? 'true' : 'false'}">
                  ${escapeHtml(t.label)}
                </button>
              `).join('')}
            </div>

            <div class="row" style="gap:0.5rem">
              <label for="dict-block-select" class="visually-hidden">Фильтр по модулю</label>
              <select id="dict-block-select" class="select" style="min-block-size:38px; padding:0.35rem 0.7rem; font-size:0.8125rem; inline-size:auto">
                <option value="all" ${blockFilter === 'all' ? 'selected' : ''}>Все категории</option>
                ${(state.customWords || []).length ? `<option value="custom" ${blockFilter === 'custom' ? 'selected' : ''}>Мои слова</option>` : ''}
                ${BLOCKS.filter((b) => b.number > 0).map((b) => `
                  <option value="${b.id}" ${blockFilter === b.id ? 'selected' : ''}>Модуль ${b.number}: ${escapeHtml(b.title.slice(0, 26))}${b.title.length > 26 ? '…' : ''}</option>
                `).join('')}
              </select>
              <span class="caption tabular" id="dict-count-label"></span>
            </div>
          </div>
        </section>

        <div id="dict-results-mount" class="stack"></div>
      </div>
    `;

    const inputEl = root.querySelector('#dict-search-input');
    inputEl?.addEventListener('input', () => {
      query = inputEl.value;
      visibleLimit = 40;
      renderListOnly();
    });

    root.querySelectorAll('[data-dict-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        filterTab = btn.dataset.dictTab;
        visibleLimit = 40;
        root.querySelectorAll('[data-dict-tab]').forEach((b) => {
          const active = b.dataset.dictTab === filterTab;
          b.classList.toggle('active', active);
          b.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        renderListOnly();
      });
    });

    root.querySelector('#dict-block-select')?.addEventListener('change', (e) => {
      blockFilter = e.target.value;
      visibleLimit = 40;
      renderListOnly();
    });

    root.querySelector('#dict-add-word')?.addEventListener('click', openAddCustomWordModal);
    root.querySelector('#dict-go-srs')?.addEventListener('click', () => openPracticeMode('srs'));

    renderListOnly();
  }

  renderFull();
}
