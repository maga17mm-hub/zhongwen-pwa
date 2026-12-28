import { speakChinese } from '../audio.js';
import { icon } from '../icons.js';
import { BLOCKS } from '../data/curriculum.js';
import {
  addWordToNotebook,
  deleteWordFromNotebook,
  toggleFavoriteWord,
  getWordMemoryStatus,
  getDueSrsWords,
  saveState,
  addXp
} from '../storage.js';
import { runSrsSession } from './quizView.js';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderNotebookView(root, ctx) {
  const { state, showToast, refreshChrome, openTopicFromAnywhere } = ctx;
  let subTab = 'words'; // 'words' | 'srs' | 'bookmarks'
  let searchQuery = '';
  let blockFilter = 'all';
  let onlyFav = false;
  let showAddForm = false;

  function render() {
    const dueCount = getDueSrsWords(state).length;
    const filteredWords = state.notebookWords.filter((w) => {
      if (onlyFav && !w.favorite) return false;
      if (blockFilter === 'manual' && w.blockId) return false;
      if (blockFilter !== 'all' && blockFilter !== 'manual' && w.blockId !== blockFilter) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.trim().toLowerCase();
      return (
        (w.char || '').toLowerCase().includes(q) ||
        (w.py || '').toLowerCase().includes(q) ||
        (w.ru || '').toLowerCase().includes(q) ||
        (w.mnemonic || '').toLowerCase().includes(q)
      );
    });

    root.innerHTML = `
      <section class="card hero-card stack-sm">
        <div class="row-between">
          <h1 class="section-title">Мой словарь и повторение</h1>
          <span class="tag tag-primary">${state.notebookWords.length} слов</span>
        </div>
        <p class="muted">Все изученные и добавленные вручную слова с тонами, примерами, датой изучения и интервальным повторением.</p>
        <div class="grid-2">
          <button type="button" class="btn btn-primary btn-sm" id="nb-go-srs">
            ${icon('target', 15)} Повторять (${dueCount})
          </button>
          <button type="button" class="btn btn-outline btn-sm" id="nb-export-json">
            ${icon('download', 15)} Экспорт JSON
          </button>
        </div>
      </section>

      <div class="segmented" id="nb-subtabs">
        <button type="button" class="${subTab === 'words' ? 'active' : ''}" data-sub="words">Словарь (${state.notebookWords.length})</button>
        <button type="button" class="${subTab === 'srs' ? 'active' : ''}" data-sub="srs">Повторение (${dueCount})</button>
        <button type="button" class="${subTab === 'bookmarks' ? 'active' : ''}" data-sub="bookmarks">Закладки (${(state.bookmarks || []).length})</button>
      </div>

      <div id="nb-body" class="stack"></div>
    `;

    root.querySelector('#nb-go-srs').addEventListener('click', () => {
      subTab = 'srs';
      render();
    });

    root.querySelector('#nb-export-json').addEventListener('click', () => {
      const payload = {
        notebookWords: state.notebookWords,
        bookmarks: state.bookmarks,
        freeNotes: state.freeNotes
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `hanlu-dictionary-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Словарь экспортирован в JSON');
    });

    root.querySelectorAll('#nb-subtabs button').forEach((btn) => {
      btn.addEventListener('click', () => {
        subTab = btn.dataset.sub;
        render();
      });
    });

    const body = root.querySelector('#nb-body');
    if (subTab === 'words') renderWordsTab(body, filteredWords);
    else if (subTab === 'srs') runSrsSession(body, state, showToast, refreshChrome);
    else renderBookmarksAndNotesTab(body);
  }

  function renderWordsTab(body, words) {
    body.innerHTML = `
      <div class="stack-sm">
        <div class="row-between">
          <button type="button" class="btn btn-outline btn-sm" id="nb-toggle-add">
            ${icon(showAddForm ? 'close' : 'plus', 14)} ${showAddForm ? 'Скрыть форму' : 'Добавить слово вручную'}
          </button>
          <button type="button" class="star-btn ${onlyFav ? 'active' : ''}" id="nb-filter-fav" title="Только избранное">
            ${icon('star', 14)} <span class="small" style="margin-left:4px">Избранное</span>
          </button>
        </div>

        <form class="card stack-sm ${showAddForm ? '' : 'hidden'}" id="nb-add-word-form">
          <strong>Новое слово в словарь</strong>
          <div class="grid-2">
            <input class="input" name="char" placeholder="Иероглиф (напр. 茶)" required>
            <input class="input" name="py" placeholder="Pinyin (напр. chá)" required>
          </div>
          <div class="grid-2">
            <input class="input" name="ru" placeholder="Перевод (напр. чай)" required>
            <select class="input" name="tone">
              <option value="1">1-й тон (ровный)</option>
              <option value="2">2-й тон (вверх)</option>
              <option value="3">3-й тон (низкий)</option>
              <option value="4">4-й тон (вниз)</option>
              <option value="0">Нейтральный тон</option>
            </select>
          </div>
          <input class="input" name="example" placeholder="Пример предложения (необязательно)">
          <input class="input" name="mnemonic" placeholder="Своя подсказка / разбор">
          <button type="submit" class="btn btn-primary btn-sm">Сохранить слово</button>
        </form>

        <div class="grid-2">
          <input class="input" id="nb-search" placeholder="Поиск (иероглиф, Pinyin, рус)..." value="${escapeHtml(searchQuery)}">
          <select class="input" id="nb-block-filter">
            <option value="all" ${blockFilter === 'all' ? 'selected' : ''}>Все блоки</option>
            ${BLOCKS.map((b) => `<option value="${b.id}" ${blockFilter === b.id ? 'selected' : ''}>Блок ${b.number}</option>`).join('')}
            <option value="manual" ${blockFilter === 'manual' ? 'selected' : ''}>Добавленные вручную</option>
          </select>
        </div>
      </div>

      ${words.length === 0 ? `
        <div class="card small muted" style="text-align:center">Ничего не найдено по текущему фильтру.</div>
      ` : `
        <div class="stack-sm">
          ${words.map((w) => {
            const mem = getWordMemoryStatus(w);
            return `
              <article class="card stack-sm" data-word-id="${w.id}">
                <div class="row-between">
                  <div>
                    <span class="hanzi-md tone-${w.tone ?? 1}">${escapeHtml(w.char)}</span>
                    <strong style="margin-left:8px">${escapeHtml(w.py)}</strong>
                    <span class="tag" style="margin-left:4px">${w.tone === 0 ? 'нейтр.' : `${w.tone || 1} тон`}</span>
                  </div>
                  <div class="row">
                    <button type="button" class="star-btn ${w.favorite ? 'active' : ''}" data-fav-word="${w.id}" title="В избранное">${icon('star', 14)}</button>
                    <button type="button" class="btn btn-outline btn-sm" data-say-word="${w.id}" aria-label="Произнести">${icon('volume', 14)}</button>
                    <button type="button" class="btn btn-ghost btn-sm" data-del-word="${w.id}" aria-label="Удалить">${icon('trash', 14)}</button>
                  </div>
                </div>
                <div><strong>${escapeHtml(w.ru)}</strong></div>
                ${w.example ? `<div class="small muted">${escapeHtml(w.example)} ${w.exampleRu ? `— ${escapeHtml(w.exampleRu)}` : ''}</div>` : ''}
                ${w.mnemonic ? `<div class="small muted">Подсказка: ${escapeHtml(w.mnemonic)}</div>` : ''}
                <div class="row-between small muted">
                  <span>Статус: <b>${mem.label}</b> · Интервал: ${w.interval || 0} дн.</span>
                  <span>${w.addedAt ? `Изучено: ${escapeHtml(w.addedAt)}` : ''}</span>
                </div>
              </article>
            `;
          }).join('')}
        </div>
      `}
    `;

    body.querySelector('#nb-toggle-add').addEventListener('click', () => {
      showAddForm = !showAddForm;
      render();
    });

    body.querySelector('#nb-filter-fav').addEventListener('click', () => {
      onlyFav = !onlyFav;
      render();
    });

    const addForm = body.querySelector('#nb-add-word-form');
    addForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(addForm);
      const res = addWordToNotebook(state, {
        char: String(fd.get('char')).trim(),
        py: String(fd.get('py')).trim(),
        ru: String(fd.get('ru')).trim(),
        tone: Number(fd.get('tone') || 1),
        example: String(fd.get('example') || '').trim(),
        mnemonic: String(fd.get('mnemonic') || '').trim()
      });
      showAddForm = false;
      refreshChrome();
      showToast(res.added ? 'Слово добавлено в словарь' : 'Такое слово уже есть');
      render();
    });

    const searchInput = body.querySelector('#nb-search');
    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value;
      const pos = searchInput.selectionStart;
      render();
      const nextInput = root.querySelector('#nb-search');
      if (nextInput) {
        nextInput.focus();
        nextInput.setSelectionRange(pos, pos);
      }
    });

    body.querySelector('#nb-block-filter').addEventListener('change', (e) => {
      blockFilter = e.target.value;
      render();
    });

    body.querySelectorAll('[data-say-word]').forEach((b) => {
      b.addEventListener('click', () => {
        const w = state.notebookWords.find((x) => x.id === b.dataset.sayWord);
        if (w) speakChinese(w.char, { speed: state.speed, pinyinHint: w.py });
      });
    });

    body.querySelectorAll('[data-fav-word]').forEach((b) => {
      b.addEventListener('click', () => {
        const isFav = toggleFavoriteWord(state, b.dataset.favWord);
        showToast(isFav ? 'Добавлено в избранное' : 'Убрано из избранного');
        render();
      });
    });

    body.querySelectorAll('[data-del-word]').forEach((b) => {
      b.addEventListener('click', () => {
        deleteWordFromNotebook(state, b.dataset.delWord);
        refreshChrome();
        showToast('Слово удалено');
        render();
      });
    });
  }

  function renderBookmarksAndNotesTab(body) {
    const bookmarks = state.bookmarks || [];

    body.innerHTML = `
      <div class="stack">
        <strong>Сохранённые закладки правил (${bookmarks.length})</strong>
        ${bookmarks.length === 0 ? `
          <div class="card-soft small muted">В открытой теме нажмите «В закладки» вверху справа — важные правила появятся здесь.</div>
        ` : bookmarks.map((bm) => `
          <article class="card stack-sm">
            <div class="row-between">
              <span class="tag tag-primary">Тема ${escapeHtml(bm.number)}</span>
              <span class="small muted">${escapeHtml(bm.addedAt || '')}</span>
            </div>
            <strong>${escapeHtml(bm.title)}</strong>
            ${(bm.remember || []).length ? `
              <ul class="theory-list">
                ${bm.remember.map((r) => `<li>${escapeHtml(r)}</li>`).join('')}
              </ul>
            ` : ''}
            <div class="grid-2">
              <button type="button" class="btn btn-outline btn-sm" data-open-bm="${bm.topicId}">Открыть тему →</button>
              <button type="button" class="btn btn-ghost btn-sm" data-del-bm="${bm.topicId}">${icon('trash', 14)} Убрать</button>
            </div>
          </article>
        `).join('')}

        <hr class="divider">

        <strong>Личные текстовые заметки</strong>
        <form class="card stack-sm" id="nb-add-note-form">
          <input class="input" name="title" placeholder="Заголовок заметки" required>
          <textarea class="input" name="body" placeholder="Напишите правило или ассоциацию своими словами..." required></textarea>
          <button type="submit" class="btn btn-primary btn-sm">Сохранить заметку</button>
        </form>

        ${(state.freeNotes || []).map((n) => `
          <article class="card stack-sm">
            <div class="row-between">
              <strong>${escapeHtml(n.title)}</strong>
              <button type="button" class="btn btn-ghost btn-sm" data-del-note="${n.id}" aria-label="Удалить заметку">${icon('trash', 14)}</button>
            </div>
            <p class="theory-paragraph">${escapeHtml(n.body)}</p>
          </article>
        `).join('')}
      </div>
    `;

    body.querySelectorAll('[data-open-bm]').forEach((b) => {
      b.addEventListener('click', () => openTopicFromAnywhere(b.dataset.openBm));
    });

    body.querySelectorAll('[data-del-bm]').forEach((b) => {
      b.addEventListener('click', () => {
        state.bookmarks = state.bookmarks.filter((x) => x.topicId !== b.dataset.delBm);
        saveState(state);
        render();
      });
    });

    body.querySelector('#nb-add-note-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      state.freeNotes.unshift({
        id: `note-${Date.now()}`,
        title: String(fd.get('title')).trim(),
        body: String(fd.get('body')).trim(),
        updatedAt: new Date().toISOString().slice(0, 10)
      });
      addXp(state, 5, 'notebook', 3);
      saveState(state);
      refreshChrome();
      showToast('Заметка сохранена');
      render();
    });

    body.querySelectorAll('[data-del-note]').forEach((b) => {
      b.addEventListener('click', () => {
        state.freeNotes = state.freeNotes.filter((n) => n.id !== b.dataset.delNote);
        saveState(state);
        render();
      });
    });
  }

  render();
}
