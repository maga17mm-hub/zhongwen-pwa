import { LESSONS } from '../data/curriculum.js';
import { getAudioStatus, speakChinese } from '../audio.js';
import { resetState } from '../storage.js';
import { icon } from '../icons.js';

export function renderProfileView(root, ctx) {
  const { state, showToast, refreshChrome, setState, deferredInstallPrompt, triggerInstall } = ctx;
  const audioStatus = getAudioStatus();
  let confirmReset = false;

  const skills = [
    { key: 'phonetics', label: 'Фонетика и тоны', cls: '' },
    { key: 'hanzi', label: 'Иероглифы и ключи', cls: 'indigo' },
    { key: 'context', label: 'Контекст HSK 1', cls: 'jade' },
    { key: 'notebook', label: 'Личный актив (тетрадь)', cls: 'amber' }
  ];

  function render() {
    const accuracy = state.quizStats.answered
      ? Math.round((state.quizStats.correct / state.quizStats.answered) * 100)
      : 0;

    root.innerHTML = `
      <section class="card hero-card stack">
        <div class="row-between">
          <h1 class="section-title">Ваш прогресс</h1>
          <span class="tag tag-primary">Уровень 0 → HSK 1</span>
        </div>
        <div class="grid-2">
          <div class="card-soft" style="text-align:center">
            <strong style="font-size:20px">${state.xp}</strong>
            <div class="small muted">Опыт XP</div>
          </div>
          <div class="card-soft" style="text-align:center">
            <strong style="font-size:20px">${state.streak || 1}</strong>
            <div class="small muted">Дней подряд</div>
          </div>
          <div class="card-soft" style="text-align:center">
            <strong style="font-size:20px">${state.completedLessons.length}/${LESSONS.length}</strong>
            <div class="small muted">Уроков</div>
          </div>
          <div class="card-soft" style="text-align:center">
            <strong style="font-size:20px">${accuracy}%</strong>
            <div class="small muted">Точность</div>
          </div>
        </div>
      </section>

      <section class="card stack">
        <strong>4 раздельные шкалы навыков</strong>
        <p class="small muted">В китайском важно видеть баланс между слухом, письмом и пониманием фраз.</p>
        ${skills.map((s) => `
          <div class="stack-sm">
            <div class="row-between small">
              <span>${s.label}</span>
              <strong>${state.skillScores[s.key] || 0}%</strong>
            </div>
            <div class="progress-track">
              <div class="progress-fill ${s.cls}" style="width:${state.skillScores[s.key] || 0}%"></div>
            </div>
          </div>
        `).join('')}
      </section>

      <section class="card stack-sm">
        <div class="row-between">
          <strong>Озвучка носителя</strong>
          <span class="tag tag-jade">${audioStatus.bundledCount} живых записей</span>
        </div>
        <p class="small muted">
          Все звуки пиньиня, тоны и слова HSK 1 озвучены реальными голосами носителей китайского языка (наборы audio-cmn CC-BY-SA и Public Domain).
          ${audioStatus.hasZhVoice ? ` Для произвольных новых слов также доступен системный голос: ${audioStatus.voiceName}.` : ''}
        </p>
        <button type="button" class="btn btn-outline btn-sm" id="prof-test-audio">${icon('volume', 15)} Проверить живой голос («你好»)</button>
      </section>

      <section class="card stack-sm">
        <strong>Установить на экран «Домой» (как приложение)</strong>
        ${deferredInstallPrompt ? `
          <button type="button" class="btn btn-primary btn-block" id="prof-install-btn">${icon('smartphone', 16)} Установить приложение</button>
        ` : ''}
        <div class="card-soft stack-sm small">
          <div><strong>iPhone (Safari):</strong> нажмите кнопку <em>«Поделиться»</em> (квадрат со стрелкой вверх) → <em>«На экран „Домой“»</em>.</div>
          <div><strong>Android (Chrome):</strong> нажмите меню <em>⋮</em> в углу → <em>«Добавить на гл. экран» / «Установить приложение»</em>.</div>
        </div>
      </section>

      <section class="card stack-sm">
        <strong>Проект и управление данными</strong>
        <a class="btn btn-outline btn-sm" href="https://github.com/maga17mm-hub/zhongwen-pwa" target="_blank" rel="noopener">
          Открыть репозиторий на GitHub ↗
        </a>
        ${!confirmReset ? `
          <button type="button" class="btn btn-danger btn-sm" id="prof-reset-ask">Сбросить весь прогресс</button>
        ` : `
          <div class="card-soft stack-sm">
            <div class="small">Точно сбросить уроки, XP и слова в тетради?</div>
            <div class="grid-2">
              <button type="button" class="btn btn-danger btn-sm" id="prof-reset-confirm">Да, сбросить</button>
              <button type="button" class="btn btn-outline btn-sm" id="prof-reset-cancel">Отмена</button>
            </div>
          </div>
        `}
      </section>
    `;

    root.querySelector('#prof-test-audio').addEventListener('click', () => {
      speakChinese('你好', { speed: state.speed });
      showToast('Воспроизведено «你好» (ní hǎo)');
    });

    const installBtn = root.querySelector('#prof-install-btn');
    if (installBtn) {
      installBtn.addEventListener('click', triggerInstall);
    }

    if (!confirmReset) {
      root.querySelector('#prof-reset-ask').addEventListener('click', () => {
        confirmReset = true;
        render();
      });
    } else {
      root.querySelector('#prof-reset-confirm').addEventListener('click', () => {
        const fresh = resetState();
        setState(fresh);
        confirmReset = false;
        refreshChrome();
        showToast('Прогресс сброшен к началу');
        render();
      });
      root.querySelector('#prof-reset-cancel').addEventListener('click', () => {
        confirmReset = false;
        render();
      });
    }
  }

  render();
}
