// Основано на открытых методиках:
// 1. 汉语拼音方案 (Hanyu Pinyin Scheme, 1958)
// 2. Пятиуровневая шкала тонов Чжао Юаньжэня (五度标记法)
// 3. Hacking Chinese 20-Tone-Pairs Matrix (Olle Linge)
// 4. 永字八法 (8 базовых черт) и 笔顺规则 (6 правил порядка черт)
// 5. Стандарт HSK 1–6 / GF 0025-2021 (HSK 3.0)

import { BLOCK_0_META, BLOCK_0_TOPICS, BLOCK_0_FINAL_TEST, PINYIN_BUILDER_INITIALS, PINYIN_BUILDER_FINALS, VALID_COMBINATIONS, RANDOM_SYLLABLE_BANK, READING_PROGRESSIVE_DRILLS } from './block0.js';
import { BLOCK_1_META, BLOCK_2_META, BLOCK_1_TOPICS, BLOCK_2_TOPICS } from './blocks1to2.js';
import { BLOCK_3_META, BLOCK_4_META, BLOCK_3_TOPICS, BLOCK_4_TOPICS } from './blocks3to4.js';
import { BLOCK_5_META, BLOCK_6_META, BLOCK_5_TOPICS, BLOCK_6_TOPICS } from './blocks5to6.js';
import { BLOCK_7_META, BLOCK_8_META, BLOCK_7_TOPICS, BLOCK_8_TOPICS } from './blocks7to8.js';

export const LESSONS = [
  {
    id: 'lesson-1',
    step: 1,
    level: 'Уровень 0',
    title: 'Пиньинь: звуковой код (汉语拼音方案)',
    subtitle: '21 инициаль, финали и 3 ловушки для русскоговорящих',
    xp: 30,
    skill: 'phonetics',
    duration: '6 мин'
  },
  {
    id: 'lesson-2',
    step: 2,
    level: 'Уровень 0',
    title: '4 тона по шкале Чжао и микрофон',
    subtitle: 'Высота голоса [55, 35, 214, 51] + живой график вашего голоса',
    xp: 35,
    skill: 'phonetics',
    duration: '7 мин'
  },
  {
    id: 'lesson-3',
    step: 3,
    level: 'Уровень 0',
    title: 'Матрица 20 пар тонов и сандхи',
    subtitle: 'Методика Hacking Chinese + правила живой речи (你好, 不, 一)',
    xp: 35,
    skill: 'phonetics',
    duration: '7 мин'
  },
  {
    id: 'lesson-4',
    step: 4,
    level: 'Уровень 0 → 1',
    title: 'Черты, порядок письма и ключи (部首)',
    subtitle: '8 базовых черт, 6 правил и прописи на сетке 田字格',
    xp: 40,
    skill: 'hanzi',
    duration: '8 мин'
  },
  {
    id: 'lesson-5',
    step: 5,
    level: 'Уровень 1 (HSK 1)',
    title: 'База HSK 1: первые 30 слов и грамматика',
    subtitle: 'Порядок слов SVO, 是 / 有 / 吗 и режим снятия пиньиня',
    xp: 45,
    skill: 'context',
    duration: '8 мин'
  },
  {
    id: 'lesson-6',
    step: 6,
    level: 'Уровень 1 (HSK 1)',
    title: 'Мини-диалоги в контексте (80/20)',
    subtitle: 'Знакомство, кафе и семья с разбором каждого слова',
    xp: 50,
    skill: 'context',
    duration: '8 мин'
  }
];

export const PINYIN_INITIAL_GROUPS = [
  {
    id: 'labials',
    name: 'Губные (b, p, m, f)',
    place: 'Смычка губ',
    tip: 'В китайском b и p оба глухие! Разница не в звонкости (как б/п), а в сильном выдохе на p.',
    items: [
      { py: 'b', callKey: 'bo1', callLabel: 'bo', sample: 'bā', sampleKey: 'ba1', hanzi: '八', meaning: 'восемь', tone: 1, guide: 'Без придыхания: мягкое «п», голосовые связки не дрожат (лист бумаги перед ртом не двигается).' },
      { py: 'p', callKey: 'po1', callLabel: 'po', sample: 'pà', sampleKey: 'pa4', hanzi: '怕', meaning: 'бояться', tone: 4, guide: 'С сильным выдохом: произнесите «п» так резко, чтобы бумажка перед губами колыхнулась.' },
      { py: 'm', callKey: 'mo1', callLabel: 'mo', sample: 'mā', sampleKey: 'ma1', hanzi: '妈', meaning: 'мама', tone: 1, guide: 'Как русское «м», губы сомкнуты, звук идёт через нос.' },
      { py: 'f', callKey: 'fo1', callLabel: 'fo', sample: 'fā', sampleKey: 'fa1', hanzi: '发', meaning: 'отправлять', tone: 1, guide: 'Верхние зубы слегка касаются нижней губы, как русское «ф».' }
    ]
  },
  {
    id: 'alveolars',
    name: 'Альвеолярные (d, t, n, l)',
    place: 'Кончик языка у бугорков за верхними зубами',
    tip: 'd — глухое без выдоха (не звонкое «д»), t — с мощным толчком воздуха.',
    items: [
      { py: 'd', callKey: 'de1', callLabel: 'de', sample: 'dà', sampleKey: 'da4', hanzi: '大', meaning: 'большой', tone: 4, guide: 'Чистое непридыхательное «т» (мягче, чем русское «д», без гудения связок).' },
      { py: 't', callKey: 'te1', callLabel: 'te', sample: 'tā', sampleKey: 'ta1', hanzi: '他', meaning: 'он', tone: 1, guide: 'Очень резкое «т» с придыханием (бумажка должна дрогнуть).' },
      { py: 'n', callKey: 'ne1', callLabel: 'ne', sample: 'nǐ', sampleKey: 'ni3', hanzi: '你', meaning: 'ты', tone: 3, guide: 'Как русское «н», кончик языка у верхних альвеол.' },
      { py: 'l', callKey: 'le1', callLabel: 'le', sample: 'lái', sampleKey: 'lai2', hanzi: '来', meaning: 'приходить', tone: 2, guide: 'Чистое «л» ближе к европейскому, без глубокого русского «ы»-призвука.' }
    ]
  },
  {
    id: 'velars',
    name: 'Велярные (g, k, h)',
    place: 'Задняя часть языка у мягкого нёба',
    tip: 'Та же пара: g без выдоха, k с резким выдохом; h — глубокий придыхательный «х».',
    items: [
      { py: 'g', callKey: 'ge1', callLabel: 'ge', sample: 'gē', sampleKey: 'ge1', hanzi: '哥', meaning: 'старший брат', tone: 1, guide: 'Глухое «к» без выдоха (среднее между «к» и «г», но связки молчат).' },
      { py: 'k', callKey: 'ke1', callLabel: 'ke', sample: 'kā', sampleKey: 'ka1', hanzi: '咖', meaning: 'кофе (слог)', tone: 1, guide: 'Резкое «к» с сильным толчком воздуха из горла.' },
      { py: 'h', callKey: 'he1', callLabel: 'he', sample: 'hē', sampleKey: 'he1', hanzi: '喝', meaning: 'пить', tone: 1, guide: 'Более мягкое, глубокое трение воздуха, чем русское твёрдое «х».' }
    ]
  },
  {
    id: 'palatals',
    name: 'Палатальные (j, q, x)',
    place: 'Спинка языка к твёрдому нёбу, кончик у нижних зубов',
    tip: 'Никогда не читайте по-английски! Всегда очень мягкие, губы чуть растянуты как в улыбке.',
    items: [
      { py: 'j', callKey: 'ji1', callLabel: 'ji', sample: 'jī', sampleKey: 'ji1', hanzi: '鸡', meaning: 'курица', tone: 1, guide: 'Мягкое слитное «тьсь» без выдоха (кончик языка опущен за нижние зубы).' },
      { py: 'q', callKey: 'qi1', callLabel: 'qi', sample: 'qī', sampleKey: 'qi1', hanzi: '七', meaning: 'семь', tone: 1, guide: 'Мягкое «тьсь» с сильным придыханием (не «кью»!).' },
      { py: 'x', callKey: 'xi1', callLabel: 'xi', sample: 'xī', sampleKey: 'xi1', hanzi: '西', meaning: 'запад', tone: 1, guide: 'Очень мягкое «сь», похожее на мягкое «щ» без округления губ.' }
    ]
  },
  {
    id: 'retroflex',
    name: 'Ретрофлексные (zh, ch, sh, r)',
    place: 'Кончик языка загнут назад к твёрдому нёбу',
    tip: 'Твёрдые «свёрнутые» звуки: кончик языка приподнят и загнут чуть назад.',
    items: [
      { py: 'zh', callKey: 'zhi1', callLabel: 'zhi', sample: 'zhī', sampleKey: 'zhi1', hanzi: '知', meaning: 'знать', tone: 1, guide: 'Твёрдое слитное «дж» без придыхания и почти без звонкости, язык загнут назад.' },
      { py: 'ch', callKey: 'chi1', callLabel: 'chi', sample: 'chī', sampleKey: 'chi1', hanzi: '吃', meaning: 'есть', tone: 1, guide: 'Твёрдое «ч» с сильным выдохом и загнутым кончиком языка.' },
      { py: 'sh', callKey: 'shi1', callLabel: 'shi', sample: 'shī', sampleKey: 'shi1', hanzi: '师', meaning: 'учитель', tone: 1, guide: 'Твёрдое «ш», но язык дальше назад, чем в русском «ш».' },
      { py: 'r', callKey: 'ri4', callLabel: 'ri', sample: 'rì', sampleKey: 'ri4', hanzi: '日', meaning: 'солнце / день', tone: 4, guide: 'НЕ раскатистое русское «р»! Язык как для «ж», но губы расслаблены — похоже на английское r + лёгкое ж.' }
    ]
  },
  {
    id: 'sibilants',
    name: 'Зубные свистящие (z, c, s)',
    place: 'Плоский язык упирается в верхние/нижние зубы',
    tip: 'Обратите внимание: c — это всегда «ц» с придыханием, а z — «дз/ц» без выдоха!',
    items: [
      { py: 'z', callKey: 'zi1', callLabel: 'zi', sample: 'zì', sampleKey: 'zi4', hanzi: '字', meaning: 'иероглиф', tone: 4, guide: 'Слитное «дз» / мягкое «ц» без толчка воздуха.' },
      { py: 'c', callKey: 'ci1', callLabel: 'ci', sample: 'cì', sampleKey: 'ci4', hanzi: '次', meaning: 'раз', tone: 4, guide: 'Резкое «ц» с сильным придыханием (не читайте как «к» или «с»!).' },
      { py: 's', callKey: 'si1', callLabel: 'si', sample: 'sì', sampleKey: 'si4', hanzi: '四', meaning: 'четыре', tone: 4, guide: 'Чёткое свистящее русское «с».' }
    ]
  }
];

export const PINYIN_FINALS = [
  { group: 'Простые гласные (单韵母)', items: [
    { py: 'a', sample: 'ā', key: 'a1', desc: 'Широко открытый рот «а»' },
    { py: 'o', sample: 'ō', key: 'o1', desc: 'Округлые губы «уо»' },
    { py: 'e', sample: 'ē', key: 'e1', desc: 'Нечто среднее между «э» и «ы» (язык назад)' },
    { py: 'i', sample: 'yī', key: 'yi1', desc: 'Чистое «и» (после z/c/s и zh/ch/sh/r звучит как твёрдое «ы»!)' },
    { py: 'u', sample: 'wū', key: 'wu1', desc: 'Губы узкой трубочкой «у»' },
    { py: 'ü', sample: 'yū', key: 'yu1', desc: 'Губы как «у», язык как «и» (после j, q, x, y точки не пишутся!)' }
  ]},
  { group: 'Составные (复韵母)', items: [
    { py: 'ai', sample: 'ài', key: 'ai1', desc: 'ай (любовь 爱 ài)' },
    { py: 'ei', sample: 'ēi', key: 'ei1', desc: 'эй' },
    { py: 'ao', sample: 'hǎo', key: 'ao1', desc: 'ао (хорошо 好 hǎo)' },
    { py: 'ou', sample: 'kǒu', key: 'ou1', desc: 'оу (рот 口 kǒu)' },
    { py: 'ie', sample: 'xiè', key: 'ye1', desc: 'иэ (спасибо 谢 xiè)' },
    { py: 'uo', sample: 'guó', key: 'wo1', desc: 'уо (страна 国 guó)' }
  ]},
  { group: 'Носовые -n / -ng (鼻韵母)', items: [
    { py: 'an', sample: 'sān', key: 'an1', desc: 'Переднее -н (кончик языка к альвеолам)' },
    { py: 'ang', sample: 'bāng', key: 'ang1', desc: 'Заднее -нг (корень языка назад, без чёткого «г»)' },
    { py: 'en', sample: 'rén', key: 'en1', desc: 'Переднее «эн» (человек 人)' },
    { py: 'eng', sample: 'péng', key: 'eng1', desc: 'Глубокое носовое «энг» (друг 朋友)' },
    { py: 'in / ing', sample: 'tīng', key: 'yin1', desc: 'Переднее «ин» (yin) vs глубокое носовое «инг» (ying)' },
    { py: 'ong', sample: 'zhōng', key: 'zhong1', desc: 'Глубокое «унг» (в слоге zhōng — Китай 中国)' }
  ]}
];

export const RUSSIAN_PHONETIC_TRAPS = [
  {
    id: 'aspiration',
    title: 'Ловушка 1: Придыхание вместо звонкости (b/p, d/t, g/k)',
    summary: 'В русском пара «б/п» отличается голосом (связки дрожат vs не дрожат). В китайском ОБА звука глухие, но p, t, k произносятся с мощным выдохом.',
    drill: 'Возьмите полоску бумаги к губам: на bā / dà / gē листок стоит на месте, на pā / tā / kē — резко отклоняется.',
    pairA: { py: 'bā', hanzi: '八 (восемь)', tone: 1 },
    pairB: { py: 'pā', hanzi: '趴 (лежать ничком)', tone: 1 }
  },
  {
    id: 'sibilants',
    title: 'Ловушка 2: Тройка шипящих (z/c/s vs zh/ch/sh vs j/q/x)',
    summary: 'Твёрдые зубные (z, c, s), загнутые назад ретрофлексные (zh, ch, sh) и очень мягкие палатальные (j, q, x) меняют смысл слова целиком.',
    drill: 'Для x/q/j прижмите кончик языка к нижним зубам и растяните губы. Для sh/ch/zh — загните кончик языка к нёбу.',
    pairA: { py: 'shān', hanzi: '山 (гора)', tone: 1 },
    pairB: { py: 'xiān', hanzi: '先 (сначала)', tone: 1 }
  },
  {
    id: 'umlaut-u',
    title: 'Ловушка 3: Звук ü и правило точек после j, q, x',
    summary: 'После j, q, x, y буква u на самом деле читается как ü! Например, 去 (qù — идти) читается с округлёнными губами как «тюь», а не «ту».',
    drill: 'Сложите губы трубочкой для «у», не двигая губами произнесите внутри рта «и». Получится точный китайский ü.',
    pairA: { py: 'lù', hanzi: '路 (дорога)', tone: 4 },
    pairB: { py: 'lǜ', hanzi: '绿 (зелёный)', tone: 4 }
  }
];

export const CHAO_TONES = [
  {
    tone: 1,
    name: '1-й тон (阴平)',
    chao: '55',
    contour: [5, 5],
    color: '#C93B2B',
    mark: 'ā',
    desc: 'Высокий и идеально ровный, держите голос на верхней ноте и не опускайте к концу.',
    russianCue: 'Как ровный гудок или протяжное уверенное «А-а-а» на высокой ноте.'
  },
  {
    tone: 2,
    name: '2-й тон (阳平)',
    chao: '35',
    contour: [3, 5],
    color: '#D97706',
    mark: 'á',
    desc: 'Быстрый подъём голоса от середины вверх.',
    russianCue: 'Точно как русское удивлённое переспрашивание: «А?!» или «Правда?!».'
  },
  {
    tone: 3,
    name: '3-й тон (上声)',
    chao: '214 / 21',
    contour: [2, 1, 4],
    color: '#1F7A5C',
    mark: 'ǎ',
    desc: 'Опускается в самый низ диапазона (в живой речи перед другими слогами звучит просто как низкий [21] без подъёма!).',
    russianCue: 'Низкий задумчивый скрип на дне голоса: «Хм-м…» и лёгкий подъём в одиночном слове.'
  },
  {
    tone: 4,
    name: '4-й тон (去声)',
    chao: '51',
    contour: [5, 1],
    color: '#2E5A88',
    mark: 'à',
    desc: 'Короткое, резкое падение с самого верха вниз.',
    russianCue: 'Как твёрдая короткая команда: «Нет!» или «Стой!».'
  },
  {
    tone: 0,
    name: 'Нейтральный (轻声)',
    chao: '0',
    contour: [3, 2],
    color: '#6B655E',
    mark: 'a',
    desc: 'Очень короткий и безударный слог. Его высота зависит от предыдущего тона.',
    russianCue: 'Лёгкий безударный «хвостик» слова, например второе «xie» в 谢谢 (xièxie).'
  }
];

export const TONE_QUARTETS = [
  {
    base: 'ma',
    items: [
      { tone: 1, py: 'mā', hanzi: '妈', meaning: 'мама' },
      { tone: 2, py: 'má', hanzi: '麻', meaning: 'конопля / онеметь' },
      { tone: 3, py: 'mǎ', hanzi: '马', meaning: 'лошадь' },
      { tone: 4, py: 'mà', hanzi: '骂', meaning: 'ругать' }
    ]
  },
  {
    base: 'ba',
    items: [
      { tone: 1, py: 'bā', hanzi: '八', meaning: 'восемь' },
      { tone: 2, py: 'bá', hanzi: '拔', meaning: 'вытягивать' },
      { tone: 3, py: 'bǎ', hanzi: '把', meaning: 'держать / счётн. сл.' },
      { tone: 4, py: 'bà', hanzi: '爸', meaning: 'папа' }
    ]
  },
  {
    base: 'shi',
    items: [
      { tone: 1, py: 'shī', hanzi: '师', meaning: 'учитель / мастер' },
      { tone: 2, py: 'shí', hanzi: '十', meaning: 'десять' },
      { tone: 3, py: 'shǐ', hanzi: '史', meaning: 'история' },
      { tone: 4, py: 'shì', hanzi: '是', meaning: 'быть (являться)' }
    ]
  }
];

// Полная матрица 20 пар тонов (4 x 5) по методике Hacking Chinese
export const TONE_PAIRS_MATRIX = [
  { t1: 1, t2: 1, hanzi: '今天', py: 'jīntiān', meaning: 'сегодня', note: 'Оба слога ровно высоко' },
  { t1: 1, t2: 2, hanzi: '中国', py: 'zhōngguó', meaning: 'Китай', note: 'Ровно высоко → подъём вверх' },
  { t1: 1, t2: 3, hanzi: '开水', py: 'kāishuǐ', meaning: 'кипяток', note: 'Высоко ровно → вниз на дно' },
  { t1: 1, t2: 4, hanzi: '工作', py: 'gōngzuò', meaning: 'работа', note: 'Высоко ровно → резкий удар вниз' },
  { t1: 1, t2: 0, hanzi: '桌子', py: 'zhuōzi', meaning: 'стол', note: 'Высокий 1-й + лёгкий средний хвостик' },

  { t1: 2, t2: 1, hanzi: '明天', py: 'míngtiān', meaning: 'завтра', note: 'Подъём вверх и удержание наверху' },
  { t1: 2, t2: 2, hanzi: '银行', py: 'yínháng', meaning: 'банк', note: 'Два вопроса подряд: вверх, сброс, вверх' },
  { t1: 2, t2: 3, hanzi: '牛奶', py: 'niúnǎi', meaning: 'молоко', note: 'Вверх → глубоко вниз' },
  { t1: 2, t2: 4, hanzi: '学校', py: 'xuéxiào', meaning: 'школа', note: 'Разгон вверх и резкое падение вниз' },
  { t1: 2, t2: 0, hanzi: '孩子', py: 'háizi', meaning: 'ребёнок', note: 'Подъём вверх + лёгкий слог наверху' },

  { t1: 3, t2: 1, hanzi: '老师', py: 'lǎoshī', meaning: 'учитель', note: 'Низкий полу-третий [21] → высоко [55]' },
  { t1: 3, t2: 2, hanzi: '美国', py: 'měiguó', meaning: 'США', note: 'Низко [21] → вверх [35]' },
  { t1: 3, t2: 3, hanzi: '水果', py: 'shuǐguǒ', meaning: 'фрукты', note: 'Сандхи 3+3 → звучит как 2+3 (shuíguǒ)!' },
  { t1: 3, t2: 4, hanzi: '比赛', py: 'bǐsài', meaning: 'соревнование', note: 'Низко [21] → резкий удар сверху вниз [51]' },
  { t1: 3, t2: 0, hanzi: '椅子', py: 'yǐzi', meaning: 'стул', note: 'Низкий слог + лёгкий чуть выше' },

  { t1: 4, t2: 1, hanzi: '上班', py: 'shàngbān', meaning: 'идти на работу', note: 'Резко вниз → прыжок на высокий ровный' },
  { t1: 4, t2: 2, hanzi: '问题', py: 'wèntí', meaning: 'вопрос', note: 'Качели: вниз [51] → вверх [35]' },
  { t1: 4, t2: 3, hanzi: '报纸', py: 'bàozhǐ', meaning: 'газета', note: 'Падение вниз + низкий призвук' },
  { t1: 4, t2: 4, hanzi: '但是', py: 'dànshì', meaning: 'но / однако', note: 'Два резких удара сверху вниз' },
  { t1: 4, t2: 0, hanzi: '谢谢', py: 'xièxie', meaning: 'спасибо', note: 'Удар вниз + лёгкое затухание внизу' }
];

export const TONE_SANDHI_RULES = [
  {
    title: '1. Два 3-х тона подряд: 3 + 3 → 2 + 3',
    example: '你好',
    written: 'nǐ hǎo',
    spoken: 'ní hǎo',
    explain: 'Первый 3-й тон в потоке речи превращается во 2-й. Пишем nǐ hǎo, говорим ní hǎo.'
  },
  {
    title: '2. Частица отрицания 不 (bù): перед 4-м тоном → bú',
    example: '不是',
    written: 'bù shì',
    spoken: 'bú shì',
    explain: 'Сама по себе 不 — 4-й тон (bù), но перед другим 4-м тоном меняется на 2-й (bú).'
  },
  {
    title: '3. Единица 一 (yī): меняется по тону соседа',
    example: '一个 / 一起',
    written: 'yī gè / yī qǐ',
    spoken: 'yí gè / yì qǐ',
    explain: 'При счёте 一 читается 1-м тоном (yī). Перед 4-м тоном становится yí, перед 1/2/3 — yì.'
  }
];

export const BASIC_STROKES = [
  { char: '一', name: '横 (héng)', ru: 'Горизонтальная', dir: 'Строго слева направо' },
  { char: '丨', name: '竖 (shù)', ru: 'Вертикальная', dir: 'Сверху вниз' },
  { char: '丿', name: '撇 (piě)', ru: 'Откидная влево', dir: 'Сверху-справа плавно вниз-влево' },
  { char: '㇏', name: '捺 (nà)', ru: 'Откидная вправо', dir: 'Сверху-слева вниз-вправо с нажимом' },
  { char: '丶', name: '点 (diǎn)', ru: 'Точка', dir: 'Короткий штрих сверху вниз' },
  { char: '㇀', name: '提 (tí)', ru: 'Восходящая', dir: 'Рывок снизу-слева вверх-вправо' },
  { char: '┐', name: '折 (zhé)', ru: 'Ломаная / сгиб', dir: 'Поворот угла без отрыва руки' },
  { char: '亅', name: '钩 (gōu)', ru: 'Крюк', dir: 'Короткий резкий крючок на конце черты' }
];

export const STROKE_ORDER_RULES = [
  { rule: 'Сначала сверху, потом снизу', ex: '三', py: 'sān (три)' },
  { rule: 'Сначала слева, потом справа', ex: '你', py: 'nǐ (ты)' },
  { rule: 'Горизонталь раньше вертикали', ex: '十', py: 'shí (десять)' },
  { rule: 'Откидная влево раньше откидной вправо', ex: '人', py: 'rén (человек)' },
  { rule: 'Сначала внешнее, потом начинка, и закрыть снизу', ex: '日', py: 'rì (солнце)' },
  { rule: 'Сначала середина, потом симметричные бока', ex: '小', py: 'xiǎo (маленький)' }
];

export const KEY_RADICALS = [
  { rad: '亻', py: 'rén', name: 'Человек (боковой)', meaning: 'люди, действия людей', examples: '你 (ты), 他 (он), 们 (мн. ч.)' },
  { rad: '女', py: 'nǚ', name: 'Женщина', meaning: 'женщины, семья', examples: '妈 (мама), 她 (она), 好 (хорошо)' },
  { rad: '口', py: 'kǒu', name: 'Рот', meaning: 'речь, еда, вопросы', examples: '吃 (есть), 喝 (пить), 吗 (вопрос)' },
  { rad: '氵', py: 'shuǐ', name: 'Три капли воды', meaning: 'жидкости, вода, водоёмы', examples: '汉 (китайский), 没 (нет), 洗 (мыть)' },
  { rad: '木', py: 'mù', name: 'Дерево', meaning: 'деревья, мебель, бумага', examples: '桌 (стол), 椅 (стул), 本 (книга)' },
  { rad: '心 / 忄', py: 'xīn', name: 'Сердце', meaning: 'мысли, чувства, эмоции', examples: '想 (хотеть/думать), 您 (Вы), 忙 (занят)' },
  { rad: '讠', py: 'yán', name: 'Речь', meaning: 'слова, язык, общение', examples: '语 (язык), 谢 (благодарить), 说 (говорить)' },
  { rad: '日', py: 'rì', name: 'Солнце / День', meaning: 'время, свет, календарь', examples: '明 (ясный), 时 (время), 早 (утро)' },
  { rad: '月', py: 'yuè', name: 'Луна / Тело', meaning: 'месяцы, части тела', examples: '明 (завтра), 朋 (друг), 胖 (полный)' },
  { rad: '山', py: 'shān', name: 'Гора', meaning: 'горы, рельеф', examples: '山 (гора), 岁 (год возраста)' },
  { rad: '门', py: 'mén', name: 'Дверь', meaning: 'вход, проём, помещение', examples: '问 (спрашивать), 间 (комната), 们 (мн. ч.)' },
  { rad: '火 / 灬', py: 'huǒ', name: 'Огонь', meaning: 'огонь, тепло, готовка', examples: '热 (горячий), 点 (зажигать/точка), 煮 (варить)' },
  { rad: '扌', py: 'shǒu', name: 'Рука (боковой)', meaning: 'действия руками', examples: '打 (бить/звонить), 找 (искать), 把 (брать)' },
  { rad: '⻊', py: 'zú', name: 'Нога / Стопа', meaning: 'ходьба, бег, движение', examples: '跑 (бежать), 路 (дорога), 踢 (пинать)' },
  { rad: '艹', py: 'cǎo', name: 'Трава (верхний)', meaning: 'растения, цветы, чай, овощи', examples: '茶 (чай), 菜 (блюдо/овощ), 花 (цветок)' },
  { rad: '土', py: 'tǔ', name: 'Земля', meaning: 'почва, место, здания', examples: '在 (находиться), 地 (земля), 城 (город)' },
  { rad: '王', py: 'wáng', name: 'Нефрит / Царь', meaning: 'драгоценности, камни', examples: '现 (сейчас), 玩 (играть), 班 (класс)' },
  { rad: '石', py: 'shí', name: 'Камень', meaning: 'камни, твёрдые предметы', examples: '破 (ломать), 码 (код/вес)' },
  { rad: '目', py: 'mù', name: 'Глаз', meaning: 'зрение, взгляд, сон', examples: '看 (смотреть), 眼 (глаз), 睡 (спать)' },
  { rad: '耳', py: 'ěr', name: 'Ухо', meaning: 'слух, звуки', examples: '听 (слушать — в полн.), 聊 (болтать)' },
  { rad: '钅', py: 'jīn', name: 'Металл / Золото', meaning: 'металлы, деньги, инструменты', examples: '钱 (деньги), 银 (серебро/банк), 铁 (железо)' },
  { rad: '饣', py: 'shí', name: 'Еда / Пища', meaning: 'продукты, питание, голод', examples: '饭 (рис/еда), 饿 (голодный), 饮 (напиток)' },
  { rad: '衤', py: 'yī', name: 'Одежда', meaning: 'одежда, ткани, пошив', examples: '衬 (рубашка), 裤 (брюки), 被 (покрывало/быть)' },
  { rad: '宀', py: 'mián', name: 'Крыша дома', meaning: 'жилище, уют, безопасность', examples: '家 (дом), 安 (мир), 室 (комната)' },
  { rad: '广', py: 'guǎng', name: 'Навес / Широкий', meaning: 'помещения, залы, магазины', examples: '店 (магазин), 床 (кровать), 座 (сч. сл.)' },
  { rad: '辶', py: 'chuò', name: 'Идти (дорога)', meaning: 'путь, движение, расстояние', examples: '这 (это), 远 (далеко), 近 (близко), 送 (дарить)' },
  { rad: '贝', py: 'bèi', name: 'Ракушка (деньги)', meaning: 'цены, покупки, торговля', examples: '贵 (дорогой), 买 (покупать), 费 (трата)' },
  { rad: '车', py: 'chē', name: 'Повозка / Машина', meaning: 'транспорт, колёса', examples: '车 (машина), 辆 (сч. сл. авто), 轻 (лёгкий)' },
  { rad: '马', py: 'mǎ', name: 'Лошадь', meaning: 'животные, верховая езда, фонетик ma', examples: '马 (лошадь), 骑 (ехать верхом), 验 (опыт)' },
  { rad: '鸟', py: 'niǎo', name: 'Птица', meaning: 'птицы', examples: '鸡 (курица), 鸭 (утка)' },
  { rad: '雨', py: 'yǔ', name: 'Дождь', meaning: 'погода, осадки, небо', examples: '雪 (снег), 零 (ноль), 需 (нуждаться)' },
  { rad: '疒', py: 'nì', name: 'Болезнь', meaning: 'недуги, лечение, самочувствие', examples: '病 (болезнь), 疼 (болеть), 瘦 (худой)' }
];

export const HANZI_PRACTICE_LIST = [
  { char: '一', py: 'yī', meaning: 'один', strokes: 1, rule: 'Одна горизонтальная слева направо', radical: '一 (единица)' },
  { char: '三', py: 'sān', meaning: 'три', strokes: 3, rule: 'Сверху вниз: короткая, средняя, длинная', radical: '一 (горизонталь)' },
  { char: '十', py: 'shí', meaning: 'десять', strokes: 2, rule: 'Сначала горизонталь, затем вертикаль', radical: '十 (десять)' },
  { char: '人', py: 'rén', meaning: 'человек', strokes: 2, rule: 'Сначала откидная влево (丿), потом вправо (㇏)', radical: '人 (человек)' },
  { char: '大', py: 'dà', meaning: 'большой', strokes: 3, rule: 'Горизонталь → откидная влево → откидная вправо', radical: '大 (большой)' },
  { char: '小', py: 'xiǎo', meaning: 'маленький', strokes: 3, rule: 'Сначала центр с крючком, затем левая и правая точки', radical: '小 (маленький)' },
  { char: '口', py: 'kǒu', meaning: 'рот', strokes: 3, rule: 'Левая стенка → верх+право одним изломом → закрыть снизу', radical: '口 (рот)' },
  { char: '日', py: 'rì', meaning: 'солнце / день', strokes: 4, rule: 'Рамка, внутренняя черта, затем закрыть снизу', radical: '日 (солнце)' },
  { char: '木', py: 'mù', meaning: 'дерево', strokes: 4, rule: 'Горизонталь → вертикаль → влево → вправо', radical: '木 (дерево)' },
  { char: '水', py: 'shuǐ', meaning: 'вода', strokes: 4, rule: 'Центр с крючком → левая часть → правая пара черт', radical: '水 (вода)' },
  { char: '女', py: 'nǚ', meaning: 'женщина', strokes: 3, rule: 'Угловая ломаная → откидная влево → длинная горизонталь', radical: '女 (женщина)' },
  { char: '心', py: 'xīn', meaning: 'сердце', strokes: 4, rule: 'Левая точка → дуга с крючком → две верхние точки', radical: '心 (сердце)' },
  { char: '你', py: 'nǐ', meaning: 'ты', strokes: 7, rule: 'Слева направо: ключ 亻, затем правая часть 尔', radical: '亻 (человек)' },
  { char: '好', py: 'hǎo', meaning: 'хорошо', strokes: 6, rule: 'Слева направо: женщина 女 + ребёнок 子', radical: '女 (женщина)' },
  { char: '我', py: 'wǒ', meaning: 'я', strokes: 7, rule: 'Левая часть, затем длинная диагональ с крючком, точка в конце', radical: '戈 (копьё)' }
];

export const HSK1_VOCAB = [
  { id: 'w-ni', char: '你', py: 'nǐ', tone: 3, ru: 'ты', pos: 'местоимение', breakdown: '亻(человек) + 尔', level: 1 },
  { id: 'w-wo', char: '我', py: 'wǒ', tone: 3, ru: 'я', pos: 'местоимение', breakdown: 'рука + копьё', level: 1 },
  { id: 'w-ta', char: '他', py: 'tā', tone: 1, ru: 'он', pos: 'местоимение', breakdown: '亻(человек) + 也', level: 1 },
  { id: 'w-she', char: '她', py: 'tā', tone: 1, ru: 'она', pos: 'местоимение', breakdown: '女(женщина) + 也', level: 1 },
  { id: 'w-men', char: '们', py: 'men', tone: 0, ru: 'суффикс мн. числа (мы/вы)', pos: 'суффикс', breakdown: '亻(человек) + 门(дверь)', level: 1 },
  { id: 'w-nihao', char: '你好', py: 'nǐ hǎo', tone: 3, ru: 'привет (звучит: ní hǎo)', pos: 'приветствие', breakdown: 'ты + хороший', level: 1 },
  { id: 'w-xiexie', char: '谢谢', py: 'xièxie', tone: 4, ru: 'спасибо', pos: 'глагол', breakdown: '讠(речь) — благодарность', level: 1 },
  { id: 'w-zaijian', char: '再见', py: 'zàijiàn', tone: 4, ru: 'до свидания', pos: 'фраза', breakdown: 'снова + видеть', level: 1 },
  { id: 'w-shi', char: '是', py: 'shì', tone: 4, ru: 'быть / являться', pos: 'глагол-связка', breakdown: '日(солнце) + 正(прямой)', level: 1 },
  { id: 'w-bu', char: '不', py: 'bù', tone: 4, ru: 'не (отрицание)', pos: 'наречие', breakdown: 'отрицание действия/состояния', level: 1 },
  { id: 'w-you', char: '有', py: 'yǒu', tone: 3, ru: 'иметь / есть', pos: 'глагол', breakdown: 'рука держит мясо 月', level: 1 },
  { id: 'w-mei', char: '没有', py: 'méiyǒu', tone: 2, ru: 'нет / не иметь', pos: 'глагол', breakdown: 'отрицание обладания и прошлого', level: 1 },
  { id: 'w-jiao', char: '叫', py: 'jiào', tone: 4, ru: 'звать / называться', pos: 'глагол', breakdown: '口(рот) + 丩', level: 1 },
  { id: 'w-shenme', char: '什么', py: 'shénme', tone: 2, ru: 'что / какой', pos: 'вопрос', breakdown: 'вопросительное слово', level: 1 },
  { id: 'w-shei', char: '谁', py: 'shéi', tone: 2, ru: 'кто', pos: 'вопрос', breakdown: '讠(речь) + 隹', level: 1 },
  { id: 'w-nar', char: '哪儿', py: 'nǎr', tone: 3, ru: 'где / куда', pos: 'вопрос', breakdown: '口(рот) + 那 + 儿', level: 1 },
  { id: 'w-ma', char: '吗', py: 'ma', tone: 0, ru: 'ли? (вопрос в конце)', pos: 'частица', breakdown: '口(рот) + 马(звук ma)', level: 1 },
  { id: 'w-de', char: '的', py: 'de', tone: 0, ru: 'притяжательная частица (мой)', pos: 'частица', breakdown: 'связывает определение с главным словом', level: 1 },
  { id: 'w-ge', char: '个', py: 'gè', tone: 4, ru: 'универсальное счётное слово', pos: 'классификатор', breakdown: 'ставится между числом и словом', level: 1 },
  { id: 'w-he', char: '喝', py: 'hē', tone: 1, ru: 'пить', pos: 'глагол', breakdown: '口(рот) + 曷', level: 1 },
  { id: 'w-chi', char: '吃', py: 'chī', tone: 1, ru: 'есть / кушать', pos: 'глагол', breakdown: '口(рот) + 乞', level: 1 },
  { id: 'w-xiang', char: '想', py: 'xiǎng', tone: 3, ru: 'хотеть / думать', pos: 'глагол', breakdown: '相 + 心(сердце)', level: 1 },
  { id: 'w-qu', char: '去', py: 'qù', tone: 4, ru: 'идти / ехать туда', pos: 'глагол', breakdown: 'звучит с ü без точек', level: 1 },
  { id: 'w-lai', char: '来', py: 'lái', tone: 2, ru: 'приходить сюда', pos: 'глагол', breakdown: 'движение к говорящему', level: 1 },
  { id: 'w-cha', char: '茶', py: 'chá', tone: 2, ru: 'чай', pos: 'существительное', breakdown: '艹(трава) + 人 + 木', level: 1 },
  { id: 'w-shui', char: '水', py: 'shuǐ', tone: 3, ru: 'вода', pos: 'существительное', breakdown: 'рисунок потока воды', level: 1 },
  { id: 'w-kafei', char: '咖啡', py: 'kāfēi', tone: 1, ru: 'кофе', pos: 'существительное', breakdown: '口(рот) — фонетич. заимствование', level: 1 },
  { id: 'w-zhongguo', char: '中国', py: 'Zhōngguó', tone: 1, ru: 'Китай', pos: 'существительное', breakdown: 'середина + государство', level: 1 },
  { id: 'w-ren', char: '人', py: 'rén', tone: 2, ru: 'человек', pos: 'существительное', breakdown: 'силуэт шагающего человека', level: 1 },
  { id: 'w-pengyou', char: '朋友', py: 'péngyou', tone: 2, ru: 'друг', pos: 'существительное', breakdown: '月+月 (два рядом) + 友', level: 1 },
  { id: 'w-laoshi', char: '老师', py: 'lǎoshī', tone: 3, ru: 'учитель', pos: 'существительное', breakdown: 'почтенный наставник', level: 1 },
  { id: 'w-xuesheng', char: '学生', py: 'xuéshēng', tone: 2, ru: 'ученик / студент', pos: 'существительное', breakdown: 'учиться + рождать/жизнь', level: 1 }
];

export const HSK1_GRAMMAR = [
  {
    title: '1. Базовый порядок слов: Подлежащее + Глагол + Дополнение (SVO)',
    formula: 'Кто + Что делает + Что',
    example: '我喝茶。',
    py: 'Wǒ hē chá.',
    ru: 'Я пью чай.',
    note: 'Порядок как в русском, но глагол не спрягается (я пить чай, он пить чай).'
  },
  {
    title: '2. Связка 是 (shì — «быть/являться»)',
    formula: 'Кто + 是 + Кто/Что',
    example: '我是学生。',
    py: 'Wǒ shì xuésheng.',
    ru: 'Я — студент.',
    note: 'Отрицание: 不是 (bú shì — сандхи 4+4→2+4). Не используйте 是 с прилагательными вроде «красивый»!'
  },
  {
    title: '3. Простые вопросы «Да/Нет» с частицей 吗 (ma)',
    formula: 'Утверждение + 吗？',
    example: '你是老师吗？',
    py: 'Nǐ shì lǎoshī ma?',
    ru: 'Ты учитель?',
    note: 'Порядок слов не меняется! Просто добавьте 吗 в конец предложения.'
  },
  {
    title: '4. Специальные вопросы (什么, 谁, 哪儿) остаются на месте ответа',
    formula: 'Кто + Глагол + 什么？',
    example: '你叫什么？',
    py: 'Nǐ jiào shénme?',
    ru: 'Как тебя зовут? (букв. Ты называешься что?)',
    note: 'В отличие от русского, вопросительное слово не выносится в начало, а стоит там, где будет ответ.'
  }
];

export const HSK1_DIALOGUES = [
  {
    id: 'dlg-1',
    title: 'Диалог 1: Первое знакомство',
    level: 'HSK 1 · База',
    lines: [
      {
        speaker: 'Аня (安娜)',
        fullText: '你好！你叫什么？',
        fullPy: 'Nǐ hǎo! Nǐ jiào shénme?',
        ru: 'Привет! Как тебя зовут?',
        sandhi: 'Сандхи: 你好 пишется nǐ hǎo, но произносится ní hǎo (2+3).',
        tokens: [
          { char: '你好', py: 'nǐ hǎo', ru: 'привет' },
          { char: '你', py: 'nǐ', ru: 'ты' },
          { char: '叫', py: 'jiào', ru: 'зваться' },
          { char: '什么', py: 'shénme', ru: 'что / как' }
        ]
      },
      {
        speaker: 'Ли Мин (李明)',
        fullText: '你好！我叫李明。你是老师吗？',
        fullPy: 'Nǐ hǎo! Wǒ jiào Lǐ Míng. Nǐ shì lǎoshī ma?',
        ru: 'Привет! Меня зовут Ли Мин. Ты учитель?',
        sandhi: 'Обратите внимание на ма (吗) в конце — это вопрос без смены порядка слов.',
        tokens: [
          { char: '你好', py: 'nǐ hǎo', ru: 'привет' },
          { char: '我', py: 'wǒ', ru: 'я' },
          { char: '叫', py: 'jiào', ru: 'зваться' },
          { char: '李明', py: 'Lǐ Míng', ru: 'Ли Мин (имя)' },
          { char: '你', py: 'nǐ', ru: 'ты' },
          { char: '是', py: 'shì', ru: 'быть' },
          { char: '老师', py: 'lǎoshī', ru: 'учитель' },
          { char: '吗', py: 'ma', ru: 'ли?' }
        ]
      },
      {
        speaker: 'Аня (安娜)',
        fullText: '我不是老师，我是学生。',
        fullPy: 'Wǒ bú shì lǎoshī, wǒ shì xuésheng.',
        ru: 'Я не учитель, я студентка.',
        sandhi: 'Сандхи: 不是 произносится bú shì (2+4), а не bù shì.',
        tokens: [
          { char: '我', py: 'wǒ', ru: 'я' },
          { char: '不是', py: 'bú shì', ru: 'не являюсь' },
          { char: '老师', py: 'lǎoshī', ru: 'учитель' },
          { char: '我', py: 'wǒ', ru: 'я' },
          { char: '是', py: 'shì', ru: 'быть' },
          { char: '学生', py: 'xuésheng', ru: 'студент' }
        ]
      }
    ]
  },
  {
    id: 'dlg-2',
    title: 'Диалог 2: Чай или вода',
    level: 'HSK 1 · Еда и напитки',
    lines: [
      {
        speaker: 'Друг',
        fullText: '你想喝什么？喝茶吗？',
        fullPy: 'Nǐ xiǎng hē shénme? Hē chá ma?',
        ru: 'Что ты хочешь попить? Попьёшь чаю?',
        sandhi: '想 (xiǎng — хотеть) перед другим глаголом работает как «хочу + действие».',
        tokens: [
          { char: '你', py: 'nǐ', ru: 'ты' },
          { char: '想', py: 'xiǎng', ru: 'хотеть' },
          { char: '喝', py: 'hē', ru: 'пить' },
          { char: '什么', py: 'shénme', ru: 'что' },
          { char: '喝', py: 'hē', ru: 'пить' },
          { char: '茶', py: 'chá', ru: 'чай' },
          { char: '吗', py: 'ma', ru: 'ли?' }
        ]
      },
      {
        speaker: 'Вы',
        fullText: '我不喝茶，我想喝水。谢谢！',
        fullPy: 'Wǒ bù hē chá, wǒ xiǎng hē shuǐ. Xièxie!',
        ru: 'Я не пью чай, я хочу попить воды. Спасибо!',
        sandhi: 'Здесь 不 стоит перед 1-м тоном (hē), поэтому остаётся в 4-м тоне: bù hē.',
        tokens: [
          { char: '我', py: 'wǒ', ru: 'я' },
          { char: '不', py: 'bù', ru: 'не' },
          { char: '喝', py: 'hē', ru: 'пить' },
          { char: '茶', py: 'chá', ru: 'чай' },
          { char: '我', py: 'wǒ', ru: 'я' },
          { char: '想', py: 'xiǎng', ru: 'хотеть' },
          { char: '喝', py: 'hē', ru: 'пить' },
          { char: '水', py: 'shuǐ', ru: 'вода' },
          { char: '谢谢', py: 'xièxie', ru: 'спасибо' }
        ]
      }
    ]
  },
  {
    id: 'dlg-3',
    title: 'Диалог 3: Друзья и Китай',
    level: 'HSK 1 · Отношения',
    lines: [
      {
        speaker: 'Ли Мин',
        fullText: '他是我朋友，他是中国人。',
        fullPy: 'Tā shì wǒ péngyou, tā shì Zhōngguórén.',
        ru: 'Он мой друг, он китаец.',
        sandhi: '中国人 = 中国 (Китай) + 人 (человек).',
        tokens: [
          { char: '他', py: 'tā', ru: 'он' },
          { char: '是', py: 'shì', ru: 'быть' },
          { char: '我', py: 'wǒ', ru: 'мой' },
          { char: '朋友', py: 'péngyou', ru: 'друг' },
          { char: '他', py: 'tā', ru: 'он' },
          { char: '是', py: 'shì', ru: 'быть' },
          { char: '中国人', py: 'Zhōngguórén', ru: 'китаец' }
        ]
      },
      {
        speaker: 'Вы',
        fullText: '我有三个中国朋友！',
        fullPy: 'Wǒ yǒu sān gè Zhōngguó péngyou!',
        ru: 'У меня есть три китайских друга!',
        sandhi: 'Счётное слово 个 (gè) обязательно между числом 三 и словом 朋友.',
        tokens: [
          { char: '我', py: 'wǒ', ru: 'я' },
          { char: '有', py: 'yǒu', ru: 'иметь' },
          { char: '三', py: 'sān', ru: 'три' },
          { char: '个', py: 'gè', ru: 'счётн. слово' },
          { char: '中国', py: 'Zhōngguó', ru: 'Китай' },
          { char: '朋友', py: 'péngyou', ru: 'друг' }
        ]
      }
    ]
  }
];

export const MINIMAL_PAIR_CHALLENGES = [
  {
    prompt: 'Какой слог произносится с сильным придыханием (как толчок воздуха)?',
    target: { py: 'pā', hanzi: '趴', tone: 1 },
    options: [
      { py: 'pā', hanzi: '趴', label: 'pā (сильный выдох)' },
      { py: 'bā', hanzi: '八', label: 'bā (без выдоха)' }
    ],
    explanation: 'p — придыхательная глухая согласная (листок перед ртом колышется). b — глухая без придыхания.'
  },
  {
    prompt: 'Какой слог произносится мягким языком у нижних зубов (не загнутым)?',
    target: { py: 'xiān', hanzi: '先', tone: 1 },
    options: [
      { py: 'xiān', hanzi: '先', label: 'xiān (мягкий палатал x)' },
      { py: 'shān', hanzi: '山', label: 'shān (загнутый назад sh)' }
    ],
    explanation: 'При звуке x кончик языка опущен к нижним зубам, а спинка приподнята. При sh кончик загнут назад к нёбу.'
  },
  {
    prompt: 'Услышьте звук «ü» (губы трубочкой как У, язык как И):',
    target: { py: 'lǜ', hanzi: '绿', tone: 4 },
    options: [
      { py: 'lǜ', hanzi: '绿', label: 'lǜ (зелёный)' },
      { py: 'lù', hanzi: '路', label: 'lù (дорога)' }
    ],
    explanation: 'В паре lù / lǜ меняется только гласная: чистая u против огубленной передней ü.'
  },
  {
    prompt: 'Где звучит резкое зубное «ц» с придыханием (буква c)?',
    target: { py: 'cì', hanzi: '次', tone: 4 },
    options: [
      { py: 'cì', hanzi: '次', label: 'cì (раз)' },
      { py: 'sì', hanzi: '四', label: 'sì (четыре)' }
    ],
    explanation: 'В пиньине буква c — это всегда «ц» с сильным выдохом, а s — обычное свистящее «с».'
  },
  {
    prompt: 'Отличите загнутое ретрофлексное ch от мягкого q:',
    target: { py: 'chī', hanzi: '吃', tone: 1 },
    options: [
      { py: 'chī', hanzi: '吃', label: 'chī (есть)' },
      { py: 'qī', hanzi: '七', label: 'qī (семь)' }
    ],
    explanation: 'ch — твёрдый звук с загнутым назад кончиком языка; q — очень мягкий звук с языком у нижних зубов.'
  },
  {
    prompt: 'Выберите глухой непридыхательный звук d (без резкого выдоха):',
    target: { py: 'dà', hanzi: '大', tone: 4 },
    options: [
      { py: 'dà', hanzi: '大', label: 'dà (большой)' },
      { py: 'tā', hanzi: '他', label: 'tā (он — сильный выдох)' }
    ],
    explanation: 'Китайское d — глухое без придыхания, а t выстреливает воздухом.'
  }
];

export const SENTENCE_BUILDERS = [
  {
    ru: 'Я пью чай.',
    py: 'Wǒ hē chá.',
    answer: ['我', '喝', '茶'],
    tiles: [
      { char: '我', py: 'wǒ' },
      { char: '喝', py: 'hē' },
      { char: '茶', py: 'chá' },
      { char: '吃', py: 'chī' },
      { char: '你', py: 'nǐ' }
    ]
  },
  {
    ru: 'Ты учитель?',
    py: 'Nǐ shì lǎoshī ma?',
    answer: ['你', '是', '老师', '吗'],
    tiles: [
      { char: '你', py: 'nǐ' },
      { char: '是', py: 'shì' },
      { char: '老师', py: 'lǎoshī' },
      { char: '吗', py: 'ma' },
      { char: '不', py: 'bù' }
    ]
  },
  {
    ru: 'Я не студент.',
    py: 'Wǒ bú shì xuésheng.',
    answer: ['我', '不', '是', '学生'],
    tiles: [
      { char: '我', py: 'wǒ' },
      { char: '不', py: 'bù' },
      { char: '是', py: 'shì' },
      { char: '学生', py: 'xuésheng' },
      { char: '吗', py: 'ma' }
    ]
  },
  {
    ru: 'Он мой друг.',
    py: 'Tā shì wǒ de péngyou.',
    answer: ['他', '是', '我', '的', '朋友'],
    tiles: [
      { char: '他', py: 'tā' },
      { char: '是', py: 'shì' },
      { char: '我', py: 'wǒ' },
      { char: '的', py: 'de' },
      { char: '朋友', py: 'péngyou' },
      { char: '她', py: 'tā' }
    ]
  },
  {
    ru: 'Я хочу попить воды.',
    py: 'Wǒ xiǎng hē shuǐ.',
    answer: ['我', '想', '喝', '水'],
    tiles: [
      { char: '我', py: 'wǒ' },
      { char: '想', py: 'xiǎng' },
      { char: '喝', py: 'hē' },
      { char: '水', py: 'shuǐ' },
      { char: '茶', py: 'chá' }
    ]
  }
];

export { PINYIN_BUILDER_INITIALS, PINYIN_BUILDER_FINALS, VALID_COMBINATIONS, RANDOM_SYLLABLE_BANK, READING_PROGRESSIVE_DRILLS };

export const BLOCKS = [
  BLOCK_0_META,
  BLOCK_1_META,
  BLOCK_2_META,
  BLOCK_3_META,
  BLOCK_4_META,
  BLOCK_5_META,
  BLOCK_6_META,
  BLOCK_7_META,
  BLOCK_8_META
];

export const TOPICS = [
  ...BLOCK_0_TOPICS,
  ...BLOCK_1_TOPICS,
  ...BLOCK_2_TOPICS,
  ...BLOCK_3_TOPICS,
  ...BLOCK_4_TOPICS,
  ...BLOCK_5_TOPICS,
  ...BLOCK_6_TOPICS,
  ...BLOCK_7_TOPICS,
  ...BLOCK_8_TOPICS
];

export const TOPICS_BY_ID = Object.fromEntries(TOPICS.map((t) => [t.id, t]));
export const BLOCKS_BY_ID = Object.fromEntries(BLOCKS.map((b) => [b.id, b]));

export function getBlockById(blockId) {
  return BLOCKS_BY_ID[blockId] || null;
}

export function getTopicById(topicId) {
  return TOPICS_BY_ID[topicId] || null;
}

export function getTopicsForBlock(blockId) {
  return TOPICS.filter((t) => t.blockId === blockId);
}

export function getNextTopic(topicId) {
  const idx = TOPICS.findIndex((t) => t.id === topicId);
  if (idx < 0 || idx + 1 >= TOPICS.length) return null;
  return TOPICS[idx + 1];
}

function buildBlockFinalTest(blockMeta) {
  const blockTopics = getTopicsForBlock(blockMeta.id);
  const questions = [];
  const perTopic = blockTopics.length <= 5 ? 2 : 1;
  blockTopics.forEach((topic) => {
    const qs = (topic.quiz || []).slice(0, perTopic);
    qs.forEach((q) => {
      questions.push({
        ...q,
        topicId: topic.id,
        topicNumber: topic.number,
        topicTitle: topic.title
      });
    });
  });
  return {
    blockId: blockMeta.id,
    title: `Итоговая проверка знаний · Блок ${blockMeta.number}`,
    subtitle: blockMeta.title,
    passScorePct: 60,
    questions: questions.slice(0, 10)
  };
}

export const BLOCK_FINAL_TESTS = {
  'block-0': BLOCK_0_FINAL_TEST,
  ...Object.fromEntries(BLOCKS.filter((b) => b.id !== 'block-0').map((b) => [b.id, buildBlockFinalTest(b)]))
};
