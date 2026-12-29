// Чистый словарь: поиск слов, добавление своих слов и тематические паки пользователя (создал пак — закинул слова — читаешь)

import { getAllDictionaryWords, searchDictionary } from '../data/dictionary.js';
import {
  saveState,
  createVocabPack,
  deleteVocabPack,
  addWordToPack,
  removeWordFromPack,
  getWordPacksForChar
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
  const { state, showToast } = ctx;
  if (!Array.isArray(state.vocabPacks)) state.vocabPacks = [];
  if (!Array.isArray(state.customWords)) state.customWords = [];

  let query = '';
  let activePackId = null; // null = корень (поиск + паки + добавление + слова), string = чтение слов внутри пака
  let hideTranslation = false;
  let visibleLimit = 40;

  function getActivePack() {
    if (!activePackId) return null;
    const found = state.vocabPacks.find((p) => p.id === activePackId) || null;
    if (!found) activePackId = null;
    return found;
  }

  function getScopedWords() {
    const all = getAllDictionaryWords(state);
    const activePack = getActivePack();
    let list = all;

    if (activePack) {
      const wordOrder = new Map((activePack.words || []).map((c, idx) => [c, idx]));
      list = all
        .filter((w) => wordOrder.has(w.char))
        .sort((a, b) => wordOrder.get(a.char) - wordOrder.get(b.char));
    }

    return searchDictionary(list, query);
  }

  function deleteCustomWord(word) {
    if (!word?.isCustom) return;
    state.customWords = state.customWords.filter((w) => w.id !== word.id && w.char !== word.char);
    state.vocabPacks.forEach((p) => {
      if (Array.isArray(p.words)) {
        p.words = p.words.filter((c) => c !== word.char);
      }
    });
    saveState(state);
    showToast(`Слово «${word.char}» удалено`);
  }

  function openWordDetailModal(word) {
    const tone = getToneMeta(word.tone);
    const packs = state.vocabPacks || [];

    openModal({
      title: `Слово · ${word.char}`,
      bodyHtml: `
        <div class="stack">
          <div class="word-focus-center">
            <span class="tag">${escapeHtml(tone.short)} · ${escapeHtml(tone.mark)}</span>
            <div class="hanzi-hero ${tone.cls}" lang="zh-Hans">${escapeHtml(word.char)}</div>
            ${word.py ? `<div class="word-focus-py">${escapeHtml(word.py)}</div>` : ''}
            <div class="word-focus-ru">${escapeHtml(word.ru)}</div>
            <div class="row wrap" style="justify-content:center; margin-top:0.5rem">
              <button type="button" class="btn btn-primary btn-sm" id="wdm-say-1">${icon('volume', 15)} Произношение</button>
              <button type="button" class="btn btn-outline btn-sm" id="wdm-say-slow">${icon('slow', 15)} 0.7×</button>
            </div>
          </div>

          ${word.breakdown ? `
            <div class="card-soft stack-sm" style="gap:0.2rem">
              <span class="caption">Состав / заметка</span>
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

          ${packs.length > 0 ? `
            <div class="card-soft stack-sm">
              <span class="caption">Тематические паки (нажмите, чтобы закинуть или убрать)</span>
              <div class="row wrap" style="gap:0.45rem" id="wdm-pack-chips">
                ${packs.map((p) => {
                  const inPack = Array.isArray(p.words) && p.words.includes(word.char);
                  return `
                    <button type="button" class="chip ${inPack ? 'active' : ''}" data-wdm-pack="${escapeHtml(p.id)}">
                      ${inPack ? icon('check', 13) : icon('plus', 13)} ${escapeHtml(p.name)}
                    </button>
                  `;
                }).join('')}
              </div>
            </div>
          ` : ''}

          ${word.isCustom ? `
            <button type="button" class="btn btn-outline btn-sm" id="wdm-delete-custom" style="color:var(--danger)">
              ${icon('trash', 15)} Удалить добавленное слово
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
        body.querySelectorAll('[data-wdm-pack]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const pid = btn.dataset.wdmPack;
            const pack = state.vocabPacks.find((p) => p.id === pid);
            if (!pack) return;
            const inPack = Array.isArray(pack.words) && pack.words.includes(word.char);
            if (inPack) {
              removeWordFromPack(state, pid, word.char);
              showToast(`Убрано из пака «${pack.name}»`);
            } else {
              addWordToPack(state, pid, word.char);
              showToast(`Добавлено в пак «${pack.name}»`);
            }
            const nowIn = !inPack;
            btn.classList.toggle('active', nowIn);
            btn.innerHTML = `${nowIn ? icon('check', 13) : icon('plus', 13)} ${escapeHtml(pack.name)}`;
            renderPacksSection();
            renderListOnly();
          });
        });
        body.querySelector('#wdm-delete-custom')?.addEventListener('click', () => {
          deleteCustomWord(word);
          close();
          renderPacksSection();
          renderListOnly();
        });
      }
    });
  }

  function openAddCustomWordModal(presetPackId = null) {
    const packs = state.vocabPacks || [];
    const defaultPackId = presetPackId || activePackId || '';

    openModal({
      title: 'Добавить слово',
      bodyHtml: `
        <form id="add-word-form" class="stack">
          <div class="stack-sm">
            <label for="cw-char" class="small"><strong>Иероглифы</strong></label>
            <input id="cw-char" class="input" type="text" required placeholder="Например: 森林" autocomplete="off">
          </div>
          <div class="stack-sm">
            <label for="cw-py" class="small"><strong>Pinyin (необязательно)</strong></label>
            <input id="cw-py" class="input" type="text" placeholder="Например: sēnlín" autocomplete="off">
          </div>
          <div class="stack-sm">
            <label for="cw-ru" class="small"><strong>Перевод на русский</strong></label>
            <input id="cw-ru" class="input" type="text" required placeholder="Например: лес" autocomplete="off">
          </div>
          <div class="stack-sm">
            <label for="cw-ex" class="small"><strong>Пример (необязательно)</strong></label>
            <input id="cw-ex" class="input" type="text" placeholder="Например: 这片森林很大。" autocomplete="off">
          </div>
          ${packs.length > 0 ? `
            <div class="stack-sm">
              <label for="cw-pack" class="small"><strong>Добавить сразу в тематический пак</strong></label>
              <select id="cw-pack" class="select">
                <option value="" ${!defaultPackId ? 'selected' : ''}>Без пака (общий словарь)</option>
                ${packs.map((p) => `<option value="${escapeHtml(p.id)}" ${defaultPackId === p.id ? 'selected' : ''}>${escapeHtml(p.name)}</option>`).join('')}
              </select>
            </div>
          ` : ''}
          <button type="submit" class="btn btn-primary btn-block">Сохранить слово</button>
        </form>
      `,
      onMount: (body, close) => {
        body.querySelector('#add-word-form')?.addEventListener('submit', (e) => {
          e.preventDefault();
          const char = body.querySelector('#cw-char').value.trim();
          const py = body.querySelector('#cw-py').value.trim();
          const ru = body.querySelector('#cw-ru').value.trim();
          const example = body.querySelector('#cw-ex').value.trim();
          const chosenPackId = body.querySelector('#cw-pack')?.value || (activePackId || '');
          if (!char || !ru) return;

          state.customWords.unshift({
            id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            char,
            py,
            tone: 1,
            ru,
            example,
            breakdown: ''
          });
          if (chosenPackId) {
            addWordToPack(state, chosenPackId, char);
          } else {
            saveState(state);
          }

          const targetPack = state.vocabPacks.find((p) => p.id === chosenPackId);
          showToast(targetPack ? `Слово «${char}» добавлено в пак «${targetPack.name}»` : `Слово «${char}» добавлено в словарь`);
          close();
          renderFull();
        });
      }
    });
  }

  function openPickWordsModal(pack) {
    let pickQuery = '';
    const allWords = getAllDictionaryWords(state);

    openModal({
      title: `Добавить слова в «${pack.name}»`,
      bodyHtml: `
        <div class="stack">
          <div class="search-wrap">
            <label for="pick-words-search" class="visually-hidden">Поиск слов для добавления в пак</label>
            <span class="search-icon" aria-hidden="true">${icon('search', 16)}</span>
            <input id="pick-words-search" class="input" type="search" placeholder="Найти слово (напр. природа, 山, дерево)..." autocomplete="off">
          </div>
          <div id="pick-words-list" class="stack-sm" style="max-block-size:52dvh; overflow:auto"></div>
        </div>
      `,
      onMount: (body) => {
        const listEl = body.querySelector('#pick-words-list');
        const searchEl = body.querySelector('#pick-words-search');

        const drawPicker = () => {
          const matches = searchDictionary(allWords, pickQuery).slice(0, 60);
          if (matches.length === 0) {
            listEl.innerHTML = '<div class="small muted" style="padding:1rem; text-align:center">Ничего не найдено</div>';
            return;
          }
          listEl.innerHTML = matches.map((w) => {
            const inPack = Array.isArray(pack.words) && pack.words.includes(w.char);
            return `
              <button type="button" class="quiz-option ${inPack ? 'correct' : ''}" data-pick-char="${escapeHtml(w.char)}">
                <span style="min-width:0">
                  <strong class="hanzi" lang="zh-Hans">${escapeHtml(w.char)}</strong>
                  ${w.py ? `<span class="small muted" style="margin-left:0.35rem">${escapeHtml(w.py)}</span>` : ''}
                  <span class="small" style="margin-left:0.35rem">— ${escapeHtml(w.ru)}</span>
                </span>
                <span class="tag ${inPack ? 'tag-jade' : ''}">${inPack ? 'В паке ✓' : '+ Добавить'}</span>
              </button>
            `;
          }).join('');

          listEl.querySelectorAll('[data-pick-char]').forEach((btn) => {
            btn.addEventListener('click', () => {
              const ch = btn.dataset.pickChar;
              const inPack = Array.isArray(pack.words) && pack.words.includes(ch);
              if (inPack) {
                removeWordFromPack(state, pack.id, ch);
              } else {
                addWordToPack(state, pack.id, ch);
              }
              drawPicker();
              renderFull();
            });
          });
        };

        searchEl?.addEventListener('input', () => {
          pickQuery = searchEl.value;
          drawPicker();
        });
        drawPicker();
      }
    });
  }

  function renderPacksSection() {
    const mount = root.querySelector('#dict-packs-mount');
    if (!mount) return;
    const packs = state.vocabPacks || [];

    if (packs.length === 0) {
      mount.innerHTML = '<p class="small muted">Создайте тематический пак (например, «Природа» или «Человек»), чтобы закидывать туда нужные слова и читать их отдельным списком.</p>';
      return;
    }

    mount.innerHTML = `
      <div class="pack-grid">
        ${packs.map((p) => {
          const cnt = Array.isArray(p.words) ? p.words.length : 0;
          return `
            <div class="pack-card">
              <button type="button" class="pack-open-btn" data-open-pack="${escapeHtml(p.id)}">
                ${icon('folder', 18)}
                <div style="min-width:0; flex:1">
                  <div style="font-weight:700; overflow:hidden; text-overflow:ellipsis; white-space:nowrap">${escapeHtml(p.name)}</div>
                  <div class="caption">${cnt} ${pluralizeRu(cnt, 'слово', 'слова', 'слов')} · открыть и читать</div>
                </div>
              </button>
              <button type="button" class="icon-btn" data-del-pack="${escapeHtml(p.id)}" aria-label="Удалить пак ${escapeHtml(p.name)}" title="Удалить пак">
                ${icon('trash', 15)}
              </button>
            </div>
          `;
        }).join('')}
      </div>
    `;

    mount.querySelectorAll('[data-open-pack]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activePackId = btn.dataset.openPack;
        query = '';
        visibleLimit = 40;
        renderFull();
        window.scrollTo({ top: 0, behavior: 'auto' });
      });
    });

    mount.querySelectorAll('[data-del-pack]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = state.vocabPacks.find((x) => x.id === btn.dataset.delPack);
        deleteVocabPack(state, btn.dataset.delPack);
        showToast(p ? `Пак «${p.name}» удалён (слова остались в словаре)` : 'Пак удалён');
        renderFull();
      });
    });
  }

  function renderListOnly() {
    const mount = root.querySelector('#dict-results-mount');
    const summaryEl = root.querySelector('#dict-count-label');
    if (!mount) return;

    const activePack = getActivePack();
    const filtered = getScopedWords();
    if (summaryEl) {
      summaryEl.textContent = `${filtered.length} ${pluralizeRu(filtered.length, 'слово', 'слова', 'слов')}`;
    }

    if (filtered.length === 0) {
      let emptyTitle = 'Ничего не найдено';
      let emptyDesc = 'Попробуйте искать по иероглифу (山), пиньиню (shan) или русскому переводу (гора).';
      let actionHtml = query
        ? '<button type="button" class="btn btn-outline btn-sm" id="dict-reset-query">Очистить поиск</button>'
        : '';

      if (activePack && !query) {
        emptyTitle = `В паке «${activePack.name}» пока нет слов`;
        emptyDesc = 'Нажмите «+ Добавить слово» или «+ Закинуть слова из списка», чтобы собрать слова этой темы.';
        actionHtml = `<button type="button" class="btn btn-primary btn-sm" id="dict-empty-pick">${icon('plus', 14)} Закинуть слова</button>`;
      }

      mount.innerHTML = renderEmptyState({ iconName: 'bookOpen', title: emptyTitle, description: emptyDesc, actionHtml });
      mount.querySelector('#dict-reset-query')?.addEventListener('click', () => {
        query = '';
        const inputEl = root.querySelector('#dict-search-input');
        if (inputEl) inputEl.value = '';
        renderListOnly();
      });
      mount.querySelector('#dict-empty-pick')?.addEventListener('click', () => {
        if (activePack) openPickWordsModal(activePack);
      });
      return;
    }

    const packs = state.vocabPacks || [];
    const slice = activePack ? filtered : filtered.slice(0, visibleLimit);

    mount.innerHTML = `
      <div class="dict-grid">
        ${slice.map((w, idx) => {
          const tone = getToneMeta(w.tone);
          const wordPacks = getWordPacksForChar(state, w.char);
          return `
            <article class="dict-card">
              <div class="row-between" style="align-items:flex-start">
                <button type="button" class="dict-card-open" data-dict-open="${idx}">
                  <div class="row" style="align-items:baseline; gap:0.5rem">
                    <span class="hanzi-md ${tone.cls}" lang="zh-Hans">${escapeHtml(w.char)}</span>
                    ${w.py ? `<span class="small" style="font-weight:650">${escapeHtml(w.py)}</span>` : ''}
                  </div>
                  ${hideTranslation && activePack
                    ? '<div class="caption" style="font-style:italic">Перевод скрыт — вспомните значение</div>'
                    : `<div class="small secondary">${escapeHtml(w.ru)}</div>`}
                  ${activePack && w.example ? `<div class="caption" style="margin-top:0.15rem" lang="zh-Hans">${escapeHtml(w.example)}</div>` : ''}
                </button>
                <div class="row" style="gap:0.35rem; flex-shrink:0">
                  <button type="button" class="icon-btn icon-btn-outline" data-dict-say="${idx}" aria-label="Произнести ${escapeHtml(w.char)}">
                    ${icon('volume', 16)}
                  </button>
                  ${activePack ? `
                    <button type="button" class="icon-btn" data-pack-remove-word="${escapeHtml(w.char)}" aria-label="Убрать из пака" title="Убрать из пака">
                      ${icon('close', 15)}
                    </button>
                  ` : ''}
                </div>
              </div>

              ${!activePack && packs.length > 0 ? `
                <div class="row-between wrap" style="gap:0.4rem; padding-top:0.25rem; border-top:1px dashed var(--border)">
                  <span class="caption">
                    ${wordPacks.length ? `Паки: ${wordPacks.map((p) => escapeHtml(p.name)).join(', ')}` : 'Без пака'}
                  </span>
                  <select class="pack-assign-select" data-pack-assign="${idx}" aria-label="Закинуть слово в пак">
                    <option value="">+ В пак...</option>
                    ${packs.map((p) => {
                      const inP = Array.isArray(p.words) && p.words.includes(w.char);
                      return `<option value="${escapeHtml(p.id)}">${inP ? '✓ Убрать из: ' : '+ В пак: '}${escapeHtml(p.name)}</option>`;
                    }).join('')}
                  </select>
                </div>
              ` : ''}
            </article>
          `;
        }).join('')}
      </div>

      ${!activePack && filtered.length > visibleLimit ? `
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

    mount.querySelectorAll('[data-pack-remove-word]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!activePack) return;
        const ch = btn.dataset.packRemoveWord;
        removeWordFromPack(state, activePack.id, ch);
        showToast(`«${ch}» убрано из пака «${activePack.name}»`);
        renderFull();
      });
    });

    mount.querySelectorAll('[data-pack-assign]').forEach((sel) => {
      sel.addEventListener('change', () => {
        const word = slice[Number(sel.dataset.packAssign)];
        const packId = sel.value;
        sel.value = '';
        if (!word || !packId) return;
        const pack = state.vocabPacks.find((p) => p.id === packId);
        if (!pack) return;
        const alreadyIn = Array.isArray(pack.words) && pack.words.includes(word.char);
        if (alreadyIn) {
          removeWordFromPack(state, packId, word.char);
          showToast(`«${word.char}» убрано из пака «${pack.name}»`);
        } else {
          addWordToPack(state, packId, word.char);
          showToast(`«${word.char}» закинуто в пак «${pack.name}»`);
        }
        renderPacksSection();
        renderListOnly();
      });
    });

    mount.querySelector('#dict-load-more')?.addEventListener('click', () => {
      visibleLimit += 40;
      renderListOnly();
    });
  }

  function renderFull() {
    const activePack = getActivePack();

    root.innerHTML = `
      <div class="stack view-enter">
        ${activePack ? `
          <div class="row-between wrap">
            <button type="button" class="btn btn-ghost btn-sm" id="dict-pack-back">
              ${icon('back', 15)} Все слова и паки
            </button>
            <div class="row">
              <button type="button" class="btn btn-outline btn-sm" id="dict-pack-toggle-ru">
                ${hideTranslation ? `${icon('eyeOff', 14)} Показать перевод` : `${icon('eye', 14)} Скрыть перевод`}
              </button>
              <button type="button" class="btn btn-primary btn-sm" id="dict-add-word">
                ${icon('plus', 15)} Новое слово
              </button>
            </div>
          </div>

          <section class="card stack-sm">
            <div class="row-between wrap">
              <div class="row" style="gap:0.55rem">
                ${icon('folder', 20)}
                <h1 class="page-title">${escapeHtml(activePack.name)}</h1>
              </div>
              <span class="tag" id="dict-count-label"></span>
            </div>
            <p class="small muted">Читайте слова этой темы, слушайте произношение или добавляйте сюда новые слова.</p>
            <div>
              <button type="button" class="btn btn-outline btn-sm" id="dict-pack-pick-words">
                ${icon('plus', 14)} Закинуть слова из списка
              </button>
            </div>
          </section>
        ` : `
          <header class="row-between wrap">
            <div class="stack-sm" style="gap:0.2rem">
              <h1 class="page-title">Словарь</h1>
              <p class="small muted">Поиск, добавление своих слов и тематические паки</p>
            </div>
            <button type="button" class="btn btn-primary btn-sm" id="dict-add-word">
              ${icon('plus', 15)} Добавить слово
            </button>
          </header>

          <section class="card stack" aria-label="Тематические паки слов">
            <div class="row-between">
              <h2 class="card-title">Тематические паки</h2>
            </div>
            <form id="dict-pack-create-form" class="row" style="gap:0.5rem">
              <input id="dict-pack-name" class="input" type="text" maxlength="40" required placeholder="Название темы (напр. Природа, Человек)" autocomplete="off">
              <button type="submit" class="btn btn-primary btn-sm" style="flex-shrink:0">
                ${icon('plus', 15)} Создать
              </button>
            </form>
            <div id="dict-packs-mount"></div>
          </section>
        `}

        <section class="stack-sm" aria-label="Поиск слов">
          <div class="row-between wrap" style="gap:0.5rem">
            <div class="search-wrap" style="flex:1 1 240px">
              <label for="dict-search-input" class="visually-hidden">Поиск слова по иероглифам, пиньиню или переводу</label>
              <span class="search-icon" aria-hidden="true">${icon('search', 17)}</span>
              <input id="dict-search-input" class="input" type="search" value="${escapeHtml(query)}" placeholder="${activePack ? `Поиск в паке «${escapeHtml(activePack.name)}»...` : 'Поиск: слово, pinyin или перевод...'}" autocomplete="off">
            </div>
            ${!activePack ? '<span class="caption tabular" id="dict-count-label"></span>' : ''}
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

    root.querySelector('#dict-add-word')?.addEventListener('click', () => {
      openAddCustomWordModal(activePack?.id || null);
    });

    if (activePack) {
      root.querySelector('#dict-pack-back')?.addEventListener('click', () => {
        activePackId = null;
        hideTranslation = false;
        query = '';
        visibleLimit = 40;
        renderFull();
      });
      root.querySelector('#dict-pack-toggle-ru')?.addEventListener('click', () => {
        hideTranslation = !hideTranslation;
        renderFull();
      });
      root.querySelector('#dict-pack-pick-words')?.addEventListener('click', () => {
        openPickWordsModal(activePack);
      });
    } else {
      renderPacksSection();
      root.querySelector('#dict-pack-create-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const nameInput = root.querySelector('#dict-pack-name');
        const res = createVocabPack(state, nameInput?.value);
        if (!res) return;
        if (res.duplicate) {
          showToast(`Пак «${res.pack.name}» уже существует`);
          return;
        }
        if (nameInput) nameInput.value = '';
        showToast(`Создан пак «${res.pack.name}»`);
        renderPacksSection();
        renderListOnly();
      });
    }

    renderListOnly();
  }

  renderFull();
}
