import { speakChinese } from '../audio.js';
import { icon } from '../icons.js';
import { LESSONS, LESSON_THEORY } from '../data/curriculum.js';
import { formatLessonNoteBody } from './lessonView.js';
import { mountVoiceNotePlayer } from './voicePlayer.js';
import { addWordToNotebook, getDueSrsWords, saveState, addXp } from '../storage.js';

export function renderNotebookView(root, ctx) {
  const { state, showToast, refreshChrome, setTab, setActiveQuizMode } = ctx;
  let subTab = 'words'; // 'words' | 'notes'
  let searchQuery = '';

  function render() {
    const dueCount = getDueSrsWords(state).length;
    const filteredWords = state.notebookWords.filter((w) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.trim().toLowerCase();
      return (
        w.char.toLowerCase().includes(q) ||
        w.py.toLowerCase().includes(q) ||
        w.ru.toLowerCase().includes(q) ||
        (w.mnemonic || '').toLowerCase().includes(q)
      );
    });

    root.innerHTML = `
      <section class="card hero-card stack-sm">
        <div class="row-between">
          <h1 class="section-title">Тетрадь и личный словарь</h1>
          <span class="tag tag-primary">${state.notebookWords.length} слов</span>
        </div>
        <p class="muted">Записывайте свои ассоциации, новые слова и конспекты правил — всё сохраняется на устройстве.</p>
        <div class="grid-2">
          <button type="button" class="btn btn-primary btn-sm" id="nb-start-srs">
            ${icon('target', 15)} Повторить SRS (${dueCount})
          </button>
          <button type="button" class="btn btn-outline btn-sm" id="nb-export-json">
            ${icon('download', 15)} Экспорт JSON
          </button>
        </div>
      </section>

      <div class="segmented" id="nb-subtabs">
        <button type="button" class="${subTab === 'words' ? 'active' : ''}" data-sub="words">Слова и карточки (${state.notebookWords.length})</button>
        <button type="button" class="${subTab === 'notes' ? 'active' : ''}" data-sub="notes">Конспекты (${state.freeNotes.length})</button>
      </div>

      <div id="nb-body" class="stack"></div>
    `;

    root.querySelector('#nb-start-srs').addEventListener('click', () => {
      setActiveQuizMode('srs');
      setTab('quiz');
    });

    root.querySelector('#nb-export-json').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify({ notebookWords: state.notebookWords, freeNotes: state.freeNotes }, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `zhongwen-notebook-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Тетрадь экспортирована в JSON');
    });

    root.querySelectorAll('#nb-subtabs button').forEach((btn) => {
      btn.addEventListener('click', () => {
        subTab = btn.dataset.sub;
        render();
      });
    });

    const body = root.querySelector('#nb-body');
    if (subTab === 'words') {
      renderWordsTab(body, filteredWords);
    } else {
      renderNotesTab(body);
    }
  }

  function renderWordsTab(body, words) {
    body.innerHTML = `
      <form class="card stack-sm" id="nb-add-word-form">
        <strong>+ Записать новое слово</strong>
        <div class="grid-2">
          <input class="input" name="char" placeholder="Иероглиф (напр. 水)" required>
          <input class="input" name="py" placeholder="Пиньинь (напр. shuǐ)" required>
        </div>
        <input class="input" name="ru" placeholder="Перевод (напр. вода)" required>
        <input class="input" name="mnemonic" placeholder="Своя подсказка / ассоциация (необязательно)">
        <button type="submit" class="btn btn-primary btn-sm">Сохранить в словарь</button>
      </form>

      <input class="input" id="nb-search" placeholder="Поиск по иероглифу, пиньиню или переводу..." value="${searchQuery}">

      <div class="stack-sm" id="nb-word-list">
        ${words.length === 0 ? '<div class="card-soft muted">Совпадений не найдено.</div>' : words.map((w) => `
          <article class="card stack-sm" style="padding:12px">
            <div class="row-between">
              <div class="row">
                <span class="hanzi-md">${w.char}</span>
                <div class="stack-sm" style="gap:1px">
                  <strong>${w.py}</strong>
                  <span class="small">${w.ru}</span>
                </div>
              </div>
              <div class="row">
                <button type="button" class="btn btn-outline btn-sm" data-say-w="${w.id}" aria-label="Произнести">${icon('volume', 14)}</button>
                <button type="button" class="btn btn-ghost btn-sm" data-del-w="${w.id}" title="Удалить" aria-label="Удалить">${icon('trash', 15)}</button>
              </div>
            </div>
            <div class="small muted">Повторений: ${w.reps || 0} · Интервал: ${w.interval || 0} дн.</div>
            <input class="input small" data-edit-mnemonic="${w.id}" value="${(w.mnemonic || '').replace(/"/g, '&quot;')}" placeholder="Добавить свою заметку или мнемонику...">
          </article>
        `).join('')}
      </div>
    `;

    body.querySelector('#nb-add-word-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const res = addWordToNotebook(state, {
        char: String(fd.get('char')).trim(),
        py: String(fd.get('py')).trim(),
        ru: String(fd.get('ru')).trim(),
        mnemonic: String(fd.get('mnemonic')).trim()
      });
      addXp(state, 5, 'notebook', 5);
      refreshChrome();
      showToast(res.added ? 'Слово записано в тетрадь (+5 XP)' : 'Слово обновлено');
      render();
    });

    const searchInput = body.querySelector('#nb-search');
    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value;
      const listEl = body.querySelector('#nb-word-list');
      const filtered = state.notebookWords.filter((w) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.trim().toLowerCase();
        return (
          w.char.toLowerCase().includes(q) ||
          w.py.toLowerCase().includes(q) ||
          w.ru.toLowerCase().includes(q) ||
          (w.mnemonic || '').toLowerCase().includes(q)
        );
      });
      // Перерисовываем только список, чтобы не терять фокус
      listEl.innerHTML = filtered.length === 0 ? '<div class="card-soft muted">Совпадений не найдено.</div>' : filtered.map((w) => `
        <article class="card stack-sm" style="padding:12px">
          <div class="row-between">
            <div class="row">
              <span class="hanzi-md">${w.char}</span>
              <div class="stack-sm" style="gap:1px">
                <strong>${w.py}</strong>
                <span class="small">${w.ru}</span>
              </div>
            </div>
            <div class="row">
              <button type="button" class="btn btn-outline btn-sm" data-say-w="${w.id}" aria-label="Произнести">${icon('volume', 14)}</button>
              <button type="button" class="btn btn-ghost btn-sm" data-del-w="${w.id}" title="Удалить" aria-label="Удалить">${icon('trash', 15)}</button>
            </div>
          </div>
          <div class="small muted">Повторений: ${w.reps || 0} · Интервал: ${w.interval || 0} дн.</div>
          <input class="input small" data-edit-mnemonic="${w.id}" value="${(w.mnemonic || '').replace(/"/g, '&quot;')}" placeholder="Добавить свою заметку или мнемонику...">
        </article>
      `).join('');
      bindWordListEvents(listEl);
    });

    bindWordListEvents(body.querySelector('#nb-word-list'));
  }

  function bindWordListEvents(listEl) {
    listEl.querySelectorAll('[data-say-w]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const w = state.notebookWords.find((x) => x.id === btn.dataset.sayW);
        if (w) speakChinese(w.char, { speed: state.speed, pinyinHint: w.py });
      });
    });

    listEl.querySelectorAll('[data-del-w]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.notebookWords = state.notebookWords.filter((x) => x.id !== btn.dataset.delW);
        saveState(state);
        refreshChrome();
        showToast('Слово удалено');
        render();
      });
    });

    listEl.querySelectorAll('[data-edit-mnemonic]').forEach((inp) => {
      inp.addEventListener('change', () => {
        const w = state.notebookWords.find((x) => x.id === inp.dataset.editMnemonic);
        if (w) {
          w.mnemonic = inp.value;
          saveState(state);
          showToast('Заметка к слову сохранена');
        }
      });
    });
  }

  function renderNotesTab(body) {
    body.innerHTML = `
      <div class="card stack-sm">
        <div class="row-between">
          <strong class="row">${icon('book', 16)} Конспекты уроков (1–6)</strong>
          <button type="button" class="btn btn-outline btn-sm" id="nb-add-all-notes">+ Все уроки</button>
        </div>
        <p class="small muted">Нажмите на урок, чтобы сохранить его теорию и шпаргалку в свою тетрадь:</p>
        <div class="row wrap" id="nb-lesson-chips">
          ${LESSONS.map((l) => {
            const saved = state.freeNotes.some((n) => n.id === `theory-${l.id}`);
            return `
              <button type="button" class="chip ${saved ? 'active' : ''}" data-add-lesson-note="${l.id}">
                ${saved ? icon('check', 13) : icon('plus', 13)} Урок ${l.step}
              </button>
            `;
          }).join('')}
        </div>
      </div>

      <form class="card stack-sm" id="nb-add-note-form">
        <strong>+ Новый конспект / правило</strong>
        <input class="input" name="title" placeholder="Тема (напр. Разница 不 и 没)" required>
        <textarea class="textarea" name="body" placeholder="Ваши записи, примеры или подсказки..." required></textarea>
        <button type="submit" class="btn btn-primary btn-sm">Сохранить заметку</button>
      </form>

      <div class="stack-sm">
        ${state.freeNotes.map((n) => `
          <article class="card stack-sm">
            <div class="row-between">
              <strong>${n.title}</strong>
              <button type="button" class="btn btn-ghost btn-sm" data-del-note="${n.id}" title="Удалить заметку" aria-label="Удалить заметку">${icon('trash', 15)}</button>
            </div>
            <div class="note-voice-slot" data-voice-note="${n.id}"></div>
            <p class="small" style="white-space:pre-line">${n.body}</p>
          </article>
        `).join('')}
      </div>
    `;

    body.querySelectorAll('.note-voice-slot').forEach((slot) => {
      const nId = slot.dataset.voiceNote;
      const note = state.freeNotes.find((x) => x.id === nId);
      if (!note) return;
      if (nId.startsWith('theory-')) {
        const lId = nId.replace('theory-', '');
        const theory = LESSON_THEORY[lId];
        mountVoiceNotePlayer(slot, {
          audioSrc: `./audio/notes/${lId}.mp3`,
          title: note.title,
          subtitle: 'Голосовой конспект урока',
          fallbackText: theory?.audioScript || note.body
        });
      } else {
        mountVoiceNotePlayer(slot, {
          audioSrc: null,
          title: note.title,
          subtitle: 'Озвучка заметки',
          fallbackText: `${note.title}. ${note.body}`
        });
      }
    });

    body.querySelector('#nb-add-all-notes').addEventListener('click', () => {
      let addedCount = 0;
      [...LESSONS].reverse().forEach((l) => {
        const noteId = `theory-${l.id}`;
        if (!state.freeNotes.some((n) => n.id === noteId) && LESSON_THEORY[l.id]) {
          state.freeNotes.unshift({
            id: noteId,
            title: `Урок ${l.step}: ${LESSON_THEORY[l.id].title}`,
            body: formatLessonNoteBody(LESSON_THEORY[l.id]),
            updatedAt: Date.now()
          });
          addedCount += 1;
        }
      });
      if (addedCount > 0) {
        addXp(state, addedCount * 2, 'notebook', addedCount * 2);
        saveState(state);
        refreshChrome();
        showToast(`Добавлено конспектов: ${addedCount}`);
        render();
      } else {
        showToast('Все конспекты уроков уже в тетради');
      }
    });

    body.querySelectorAll('[data-add-lesson-note]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const lId = btn.dataset.addLessonNote;
        const lesson = LESSONS.find((l) => l.id === lId);
        const theory = LESSON_THEORY[lId];
        if (!lesson || !theory) return;
        const noteId = `theory-${lId}`;
        if (state.freeNotes.some((n) => n.id === noteId)) {
          showToast(`Конспект урока ${lesson.step} уже сохранён ниже`);
          return;
        }
        state.freeNotes.unshift({
          id: noteId,
          title: `Урок ${lesson.step}: ${theory.title}`,
          body: formatLessonNoteBody(theory),
          updatedAt: Date.now()
        });
        addXp(state, 3, 'notebook', 3);
        saveState(state);
        refreshChrome();
        showToast(`Конспект урока ${lesson.step} добавлен (+3 XP)`);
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
        updatedAt: Date.now()
      });
      addXp(state, 5, 'notebook', 5);
      saveState(state);
      refreshChrome();
      showToast('Конспект сохранён (+5 XP)');
      render();
    });

    body.querySelectorAll('[data-del-note]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.freeNotes = state.freeNotes.filter((n) => n.id !== btn.dataset.delNote);
        saveState(state);
        showToast('Конспект удалён');
        render();
      });
    });
  }

  render();
}
