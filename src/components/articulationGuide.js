import { icon } from '../icons.js';
import { triggerSpeakWithFeedback } from '../ui.js';

const ARTICULATION_TABS = [
  {
    id: 'zcs',
    tab: 'z / c / s',
    title: 'Плоский язык у самых зубов (z, c, s)',
    explain: 'Кончик языка упирается или почти касается задней стенки передних зубов. Язык лежит ровно, как лодочка.',
    howTo: 'Как в русском «ц» и «с». Для «c» сделайте более резкий толчок воздуха, как будто сдуваете пылинку с кончика языка.',
    samples: [
      { label: 'zì (цз)', key: 'zi4' },
      { label: 'cì (резко ц)', key: 'ci4' },
      { label: 'sì (с)', key: 'si4' }
    ],
    svg: `
      <svg class="articulation-svg" viewBox="0 0 340 205" role="img" aria-label="Схема положения языка для z, c, s">
        <rect x="0" y="0" width="340" height="205" rx="12" fill="#FFFFFF" stroke="#E6E4DF"/>
        <text x="14" y="22" font-size="11" font-weight="700" fill="#666666">Вид сбоку: лицо смотрит влево</text>
        <!-- Верхнее нёбо и бугорок -->
        <path d="M 86 68 C 102 68, 118 52, 145 48 C 190 42, 240 50, 275 74" fill="none" stroke="#111111" stroke-width="2.5" stroke-linecap="round"/>
        <!-- Губы -->
        <path d="M 62 66 Q 52 76 62 84" fill="none" stroke="#111111" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M 64 114 Q 52 124 64 134" fill="none" stroke="#111111" stroke-width="2.5" stroke-linecap="round"/>
        <!-- Верхние и нижние зубы -->
        <rect x="74" y="68" width="12" height="19" rx="2" fill="#F6F5F3" stroke="#111111" stroke-width="2"/>
        <rect x="74" y="114" width="12" height="19" rx="2" fill="#F6F5F3" stroke="#111111" stroke-width="2"/>
        <!-- Нижняя челюсть -->
        <path d="M 86 133 Q 160 154 270 150" fill="none" stroke="#111111" stroke-width="2"/>
        <!-- Язык: плоский, кончик упирается в зубы -->
        <path d="M 90 100 C 115 95, 175 95, 245 112 L 245 144 C 180 144, 120 135, 92 122 Z" fill="#F4D8D5" stroke="#9E2A2B" stroke-width="2.5" stroke-linejoin="round"/>
        <circle cx="92" cy="103" r="4.5" fill="#9E2A2B"/>
        <!-- Стрелка воздуха -->
        <path d="M 118 89 L 44 96" fill="none" stroke="#2A5C45" stroke-width="2.5" stroke-dasharray="4 3"/>
        <polygon points="38,97 48,91 49,101" fill="#2A5C45"/>
        <!-- Понятные подписи -->
        <text x="15" y="54" font-size="11" font-weight="600" fill="#111111">Губы</text>
        <line x1="44" y1="56" x2="57" y2="70" stroke="#999999" stroke-width="1"/>
        <text x="108" y="38" font-size="11" font-weight="600" fill="#111111">Нёбо</text>
        <line x1="126" y1="41" x2="144" y2="48" stroke="#999999" stroke-width="1"/>
        <text x="14" y="160" font-size="11" font-weight="700" fill="#9E2A2B">Кончик языка касается зубов</text>
        <line x1="88" y1="147" x2="92" y2="108" stroke="#9E2A2B" stroke-width="1.2"/>
        <text x="14" y="182" font-size="11" font-weight="600" fill="#2A5C45">Узкая струя воздуха прямо через зубы</text>
      </svg>
    `
  },
  {
    id: 'zhchsh',
    tab: 'zh / ch / sh / r',
    title: 'Кончик языка загнут вверх и назад (zh, ch, sh, r)',
    explain: 'Поднимите кончик языка и загните его назад — к твёрдому бугорку на «потолке» рта, за верхними зубами.',
    howTo: 'Потрогайте языком бугорки сразу за верхними зубами и сдвиньтесь ещё чуть глубже назад. Из этого положения скажите твёрдые «дж», «ч», «ш».',
    samples: [
      { label: 'zhī (тв. дж)', key: 'zhi1' },
      { label: 'chī (тв. ч)', key: 'chi1' },
      { label: 'shī (тв. ш)', key: 'shi1' },
      { label: 'rì (мягк. ж-р)', key: 'ri4' }
    ],
    svg: `
      <svg class="articulation-svg" viewBox="0 0 340 205" role="img" aria-label="Схема положения языка для zh, ch, sh, r">
        <rect x="0" y="0" width="340" height="205" rx="12" fill="#FFFFFF" stroke="#E6E4DF"/>
        <text x="14" y="22" font-size="11" font-weight="700" fill="#666666">Вид сбоку: лицо смотрит влево</text>
        <!-- Верхнее нёбо и заметный бугорок -->
        <path d="M 86 68 C 102 68, 114 55, 134 52 C 180 42, 240 50, 275 74" fill="none" stroke="#111111" stroke-width="2.5" stroke-linecap="round"/>
        <!-- Губы (чуть выдвинуты) -->
        <path d="M 60 66 Q 48 76 60 84" fill="none" stroke="#111111" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M 60 114 Q 48 124 60 134" fill="none" stroke="#111111" stroke-width="2.5" stroke-linecap="round"/>
        <!-- Зубы -->
        <rect x="74" y="68" width="12" height="19" rx="2" fill="#F6F5F3" stroke="#111111" stroke-width="2"/>
        <rect x="74" y="114" width="12" height="19" rx="2" fill="#F6F5F3" stroke="#111111" stroke-width="2"/>
        <path d="M 86 133 Q 160 154 270 150" fill="none" stroke="#111111" stroke-width="2"/>
        <!-- Язык: кончик круто загнут назад к твёрдому нёбу -->
        <path d="M 142 60 C 128 70, 122 92, 146 96 C 175 100, 210 96, 250 116 L 248 144 C 178 146, 126 138, 110 120 C 102 104, 112 72, 136 58 Z" fill="#F4D8D5" stroke="#9E2A2B" stroke-width="2.5" stroke-linejoin="round"/>
        <circle cx="139" cy="59" r="4.5" fill="#9E2A2B"/>
        <!-- Стрелка загиба -->
        <path d="M 104 102 Q 108 76 128 64" fill="none" stroke="#9E2A2B" stroke-width="2"/>
        <polygon points="132,61 122,62 126,70" fill="#9E2A2B"/>
        <!-- Стрелка воздуха -->
        <path d="M 150 76 L 44 96" fill="none" stroke="#2A5C45" stroke-width="2.5" stroke-dasharray="4 3"/>
        <polygon points="38,97 48,91 49,101" fill="#2A5C45"/>
        <!-- Подписи -->
        <text x="148" y="38" font-size="11" font-weight="700" fill="#9E2A2B">Точка касания на потолке рта</text>
        <line x1="152" y1="42" x2="142" y2="54" stroke="#9E2A2B" stroke-width="1.2"/>
        <text x="14" y="168" font-size="11" font-weight="700" fill="#111111">Кончик языка НЕ у зубов — он загнут вверх и назад</text>
        <text x="14" y="187" font-size="11" font-weight="600" fill="#2A5C45">Для «r» язык там же, просто включите голос без раската</text>
      </svg>
    `
  },
  {
    id: 'jqx',
    tab: 'j / q / x',
    title: 'Кончик языка спрятан вниз, середина вверх (j, q, x)',
    explain: 'Кончик языка опускается и упирается в нижние зубы! А вверх, к нёбу, поднимается средняя часть (спинка) языка.',
    howTo: 'Улыбнитесь уголками губ, уприте кончик языка в нижние зубы и мягко скажите «тьсь» (j), «тьсь с выдохом» (q) или мягкое «сь» (x).',
    samples: [
      { label: 'jī (мягк. цзи)', key: 'ji1' },
      { label: 'qī (мягк. ци)', key: 'qi1' },
      { label: 'xī (мягк. си)', key: 'xi1' }
    ],
    svg: `
      <svg class="articulation-svg" viewBox="0 0 340 205" role="img" aria-label="Схема положения языка для j, q, x">
        <rect x="0" y="0" width="340" height="205" rx="12" fill="#FFFFFF" stroke="#E6E4DF"/>
        <text x="14" y="22" font-size="11" font-weight="700" fill="#666666">Вид сбоку: лицо смотрит влево</text>
        <path d="M 86 68 C 102 68, 118 52, 145 48 C 190 42, 240 50, 275 74" fill="none" stroke="#111111" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M 62 66 Q 52 76 62 84" fill="none" stroke="#111111" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M 64 114 Q 52 124 64 134" fill="none" stroke="#111111" stroke-width="2.5" stroke-linecap="round"/>
        <rect x="74" y="68" width="12" height="19" rx="2" fill="#F6F5F3" stroke="#111111" stroke-width="2"/>
        <rect x="74" y="114" width="12" height="19" rx="2" fill="#F6F5F3" stroke="#111111" stroke-width="2"/>
        <path d="M 86 133 Q 160 154 270 150" fill="none" stroke="#111111" stroke-width="2"/>
        <!-- Язык: кончик внизу за нижними зубами, горб (спинка) вверху к нёбу -->
        <path d="M 90 122 C 102 82, 138 56, 178 62 C 210 68, 232 90, 250 112 L 248 144 C 180 144, 124 140, 90 130 Z" fill="#F4D8D5" stroke="#3B4D6B" stroke-width="2.5" stroke-linejoin="round"/>
        <circle cx="91" cy="123" r="4.5" fill="#3B4D6B"/>
        <!-- Стрелка спинки вверх -->
        <path d="M 155 102 L 155 72" fill="none" stroke="#3B4D6B" stroke-width="2"/>
        <polygon points="155,66 150,75 160,75" fill="#3B4D6B"/>
        <!-- Подписи -->
        <text x="150" y="38" font-size="11" font-weight="700" fill="#3B4D6B">Спинка языка поднята вверх</text>
        <line x1="176" y1="42" x2="168" y2="58" stroke="#3B4D6B" stroke-width="1.2"/>
        <text x="14" y="168" font-size="11" font-weight="700" fill="#3B4D6B">Кончик языка прижат ВНИЗ за нижние зубы</text>
        <line x1="88" y1="154" x2="91" y2="128" stroke="#3B4D6B" stroke-width="1.2"/>
        <text x="14" y="187" font-size="11" font-weight="600" fill="#666666">Губы чуть растянуты в улыбку, звук очень мягкий</text>
      </svg>
    `
  },
  {
    id: 'bp',
    tab: 'b / p (бумажка)',
    title: 'Главный тест: листок бумаги у губ (b/d/g против p/t/k)',
    explain: 'В китайском обе буквы глухие (связки не гудят). Вся разница — в силе воздушного удара изо рта.',
    howTo: 'Возьмите полоску тонкой бумаги и держите в 5 см перед ртом: на b, d, g листок не шелохнётся, а на p, t, k должен резко отлететь от ветра.',
    samples: [
      { label: 'bā (листок стоит)', key: 'ba1' },
      { label: 'pā (листок летит)', key: 'pa1' },
      { label: 'dà (листок стоит)', key: 'da4' },
      { label: 'tā (листок летит)', key: 'ta1' }
    ],
    svg: `
      <svg class="articulation-svg" viewBox="0 0 340 190" role="img" aria-label="Тест с листком бумаги для b/d/g и p/t/k">
        <rect x="0" y="0" width="340" height="190" rx="12" fill="#FFFFFF" stroke="#E6E4DF"/>
        <!-- Левая панель: b, d, g -->
        <rect x="10" y="10" width="155" height="170" rx="10" fill="#F6F5F3"/>
        <text x="87" y="30" text-anchor="middle" font-size="12" font-weight="700" fill="#111111">b / d / g (спокойно)</text>
        <!-- Профиль губ слева -->
        <path d="M 136 62 Q 112 72 118 82 Q 110 92 118 102 Q 112 112 136 122" fill="none" stroke="#111111" stroke-width="2.5" stroke-linecap="round"/>
        <!-- Палец и висящий ровно листок -->
        <line x1="76" y1="54" x2="76" y2="128" stroke="#111111" stroke-width="3"/>
        <rect x="72" y="50" width="8" height="7" rx="2" fill="#111111"/>
        <text x="87" y="150" text-anchor="middle" font-size="11" font-weight="600" fill="#2A5C45">Нет выдоха —</text>
        <text x="87" y="165" text-anchor="middle" font-size="11" font-weight="600" fill="#2A5C45">листок висит ровно</text>

        <!-- Правая панель: p, t, k -->
        <rect x="175" y="10" width="155" height="170" rx="10" fill="#F9ECEC"/>
        <text x="252" y="30" text-anchor="middle" font-size="12" font-weight="700" fill="#9E2A2B">p / t / k (резкий выдох)</text>
        <!-- Профиль губ справа -->
        <path d="M 304 62 Q 280 72 286 82 Q 278 92 286 102 Q 280 112 304 122" fill="none" stroke="#111111" stroke-width="2.5" stroke-linecap="round"/>
        <!-- Стрелки сильного ветра -->
        <path d="M 276 86 L 236 82" fill="none" stroke="#9E2A2B" stroke-width="2.5"/>
        <polygon points="230,81 240,76 239,87" fill="#9E2A2B"/>
        <path d="M 276 96 L 234 100" fill="none" stroke="#9E2A2B" stroke-width="2.5"/>
        <polygon points="228,101 238,95 239,105" fill="#9E2A2B"/>
        <!-- Отклонённый листок -->
        <path d="M 224 54 Q 214 92 194 124" fill="none" stroke="#9E2A2B" stroke-width="3" stroke-linecap="round"/>
        <rect x="220" y="50" width="8" height="7" rx="2" fill="#111111"/>
        <text x="252" y="150" text-anchor="middle" font-size="11" font-weight="700" fill="#9E2A2B">Толчок воздуха —</text>
        <text x="252" y="165" text-anchor="middle" font-size="11" font-weight="700" fill="#9E2A2B">листок отлетает</text>
      </svg>
    `
  },
  {
    id: 'umlaut',
    tab: 'Звук ü',
    title: 'Секрет звука «ü» (юь) и невидимых точек после j, q, x',
    explain: 'В русском такого звука нет, но поймать его очень легко в два шага: губы делают одно, а язык — другое.',
    howTo: 'Шаг 1: вытяните губы узкой трубочкой, как будто хотите сказать «У». Шаг 2: НЕ двигая губами, произнесите внутри рта букву «И». Получится точный китайский «ü»!',
    samples: [
      { label: 'lù (обычное у — дорога)', key: 'lu4' },
      { label: 'lǜ (губы у + язык и — зелёный)', key: 'lv4' },
      { label: 'yū (в начале слова)', key: 'yu1' }
    ],
    svg: `
      <svg class="articulation-svg" viewBox="0 0 340 180" role="img" aria-label="Как сложить губы и язык для звука ü">
        <rect x="0" y="0" width="340" height="180" rx="12" fill="#FFFFFF" stroke="#E6E4DF"/>
        <rect x="12" y="14" width="150" height="152" rx="10" fill="#F6F5F3"/>
        <text x="87" y="34" text-anchor="middle" font-size="12" font-weight="700" fill="#111111">1. Губы как «У»</text>
        <!-- Лицо/губы трубочкой -->
        <circle cx="87" cy="82" r="28" fill="#FFFFFF" stroke="#111111" stroke-width="2"/>
        <ellipse cx="87" cy="82" rx="8" ry="10" fill="#F4D8D5" stroke="#9E2A2B" stroke-width="2.5"/>
        <text x="87" y="132" text-anchor="middle" font-size="11" fill="#666666">Соберите губы</text>
        <text x="87" y="148" text-anchor="middle" font-size="11" fill="#666666">в узкий кружок</text>

        <rect x="178" y="14" width="150" height="152" rx="10" fill="#EEF1F6"/>
        <text x="253" y="34" text-anchor="middle" font-size="12" font-weight="700" fill="#3B4D6B">2. Внутри язык как «И»</text>
        <path d="M 205 64 Q 250 48 302 68" fill="none" stroke="#111111" stroke-width="2"/>
        <path d="M 212 104 C 225 74, 260 72, 294 104 Z" fill="#F4D8D5" stroke="#3B4D6B" stroke-width="2.5"/>
        <text x="253" y="132" text-anchor="middle" font-size="11" font-weight="600" fill="#3B4D6B">Не разжимая губ,</text>
        <text x="253" y="148" text-anchor="middle" font-size="11" font-weight="600" fill="#3B4D6B">произнесите «И»</text>
      </svg>
    `
  }
];

export function mountArticulationGuide(container, { getSpeed, showToast = null }) {
  let activeId = ARTICULATION_TABS[0].id;

  function render() {
    const item = ARTICULATION_TABS.find((t) => t.id === activeId) || ARTICULATION_TABS[0];
    container.innerHTML = `
      <div class="stack">
        <div class="row wrap" id="art-tabs">
          ${ARTICULATION_TABS.map((t) => `
            <button type="button" class="chip ${t.id === activeId ? 'active' : ''}" data-art-id="${t.id}">${t.tab}</button>
          `).join('')}
        </div>

        <div class="stack-sm">
          <strong>${item.title}</strong>
          <p class="small">${item.explain}</p>
        </div>

        ${item.svg}

        <div class="card-soft stack-sm">
          <strong class="small">Как повторить через русский:</strong>
          <p class="small muted">${item.howTo}</p>
        </div>

        <div class="row wrap">
          ${item.samples.map((s) => `
            <button type="button" class="btn btn-outline btn-sm" data-art-play="${s.key}">
              ${icon('volume', 14)} ${s.label}
            </button>
          `).join('')}
        </div>
      </div>
    `;

    container.querySelectorAll('[data-art-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeId = btn.dataset.artId;
        render();
      });
    });

    container.querySelectorAll('[data-art-play]').forEach((btn) => {
      btn.addEventListener('click', () => {
        triggerSpeakWithFeedback(btn, btn.dataset.artPlay, { speed: getSpeed(), isSyllable: true, showToast });
      });
    });
  }

  render();
}
