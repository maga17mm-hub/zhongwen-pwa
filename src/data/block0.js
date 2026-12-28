// БЛОК 0: Фонетика китайского языка — учимся читать Pinyin с нуля
// Основано на 汉语拼音方案 (1958), пятиуровневой шкале Чжао Юаньжэня и стандарте путунхуа.

export const BLOCK_0_META = {
  id: 'block-0',
  number: 0,
  title: 'Фонетика китайского языка: учимся читать с нуля',
  level: 'Обязательный старт · Чтение Pinyin',
  goal: 'Пошагово научиться самостоятельно читать любые слоги, слова и предложения на китайском Pinyin, ставить язык и различать все тоны.',
  sections: [
    { id: 'b0-s1', title: 'Раздел 1. Как устроен Pinyin и простые гласные', topicIds: ['b0-t1', 'b0-t2'] },
    { id: 'b0-s2', title: 'Раздел 2. Все 21 инициаль по шагам (отдельно каждый звук)', topicIds: ['b0-t3', 'b0-t4', 'b0-t5', 'b0-t6'] },
    { id: 'b0-s3', title: 'Раздел 3. Составные и носовые финали, правила сложения', topicIds: ['b0-t7', 'b0-t8', 'b0-t9'] },
    { id: 'b0-s4', title: 'Раздел 4. Тоны, их изменения и чтение фраз с нуля', topicIds: ['b0-t10', 'b0-t11', 'b0-t12'] }
  ]
};

// Карта допустимых сочетаний для интерактивного конструктора слогов (инициаль + финаль → базовый слог)
export const PINYIN_BUILDER_INITIALS = [
  { id: '', label: '∅ (без согл.)' },
  { id: 'b', label: 'b' }, { id: 'p', label: 'p' }, { id: 'm', label: 'm' }, { id: 'f', label: 'f' },
  { id: 'd', label: 'd' }, { id: 't', label: 't' }, { id: 'n', label: 'n' }, { id: 'l', label: 'l' },
  { id: 'g', label: 'g' }, { id: 'k', label: 'k' }, { id: 'h', label: 'h' },
  { id: 'j', label: 'j' }, { id: 'q', label: 'q' }, { id: 'x', label: 'x' },
  { id: 'zh', label: 'zh' }, { id: 'ch', label: 'ch' }, { id: 'sh', label: 'sh' }, { id: 'r', label: 'r' },
  { id: 'z', label: 'z' }, { id: 'c', label: 'c' }, { id: 's', label: 's' }
];

export const PINYIN_BUILDER_FINALS = [
  'a', 'o', 'e', 'i', 'u', 'ü',
  'ai', 'ei', 'ao', 'ou', 'ie', 'uo', 'üe',
  'an', 'en', 'in', 'ang', 'eng', 'ing', 'ong',
  'ia', 'iao', 'iu', 'ian', 'iang', 'iong',
  'ua', 'uai', 'ui', 'uan', 'uang', 'un', 'ün'
];

// Множество реально существующих в путунхуа сочетаний [инициаль|финаль] → орфографическая форма
export const VALID_COMBINATIONS = {
  // Без инициали (y / w правила)
  '|a': { py: 'a', rule: 'Чистая гласная a в начале слога пишется без y/w.', syll: 'a1' },
  '|o': { py: 'o', rule: 'Редкое междометие o.', syll: 'o1' },
  '|e': { py: 'e', rule: 'Гласная e пишется самостоятельно.', syll: 'e1' },
  '|i': { py: 'yi', rule: 'Без инициали перед i добавляется опорная буква y → yi.', syll: 'yi1' },
  '|u': { py: 'wu', rule: 'Без инициали перед u добавляется опорная буква w → wu.', syll: 'wu1' },
  '|ü': { py: 'yu', rule: 'Перед ü в начале слога ставится y, а две точки сверху убираются → yu.', syll: 'yu1' },
  '|ai': { py: 'ai', rule: 'Составная финаль ai без согласного.', syll: 'ai1' },
  '|ei': { py: 'ei', rule: 'Составная финаль ei без согласного.', syll: 'ei1' },
  '|ao': { py: 'ao', rule: 'Составная финаль ao без согласного.', syll: 'ao1' },
  '|ou': { py: 'ou', rule: 'Составная финаль ou без согласного.', syll: 'ou1' },
  '|ie': { py: 'ye', rule: 'Начальное i в ie заменяется на y → ye.', syll: 'ye1' },
  '|uo': { py: 'wo', rule: 'Начальное u в uo заменяется на w → wo.', syll: 'wo1' },
  '|üe': { py: 'yue', rule: 'Добавляется y спереди, точки у ü убираются → yue.', syll: 'yue4' },
  '|an': { py: 'an', rule: 'Передняя носовая финаль an без согласного.', syll: 'an1' },
  '|en': { py: 'en', rule: 'Передняя носовая финаль en без согласного.', syll: 'en1' },
  '|in': { py: 'yin', rule: 'Перед in добавляется опорное y → yin.', syll: 'yin1' },
  '|ang': { py: 'ang', rule: 'Задненосовая финаль ang без согласного.', syll: 'ang1' },
  '|eng': { py: 'eng', rule: 'Задненосовая финаль eng без согласного.', syll: 'eng1' },
  '|ing': { py: 'ying', rule: 'Перед ing добавляется опорное y → ying.', syll: 'ying1' },
  '|ia': { py: 'ya', rule: 'Начальное i в ia заменяется на y → ya.', syll: 'ya1' },
  '|iao': { py: 'yao', rule: 'Начальное i в iao заменяется на y → yao.', syll: 'ya1' },
  '|iu': { py: 'you', rule: 'Самостоятельный слог пишется через y и полное ou → you.', syll: 'ou1' },
  '|ian': { py: 'yan', rule: 'Начальное i в ian заменяется на y → yan.', syll: 'an1' },
  '|iang': { py: 'yang', rule: 'Начальное i в iang заменяется на y → yang.', syll: 'ang1' },
  '|iong': { py: 'yong', rule: 'Начальное i в iong заменяется на y → yong.', syll: 'yong4' },
  '|ua': { py: 'wa', rule: 'Начальное u в ua заменяется на w → wa.', syll: 'wa1' },
  '|wai': { py: 'wai', rule: 'Заменяется на w → wai.', syll: 'ai1' },
  '|uai': { py: 'wai', rule: 'Начальное u в uai меняется на w → wai.', syll: 'ai1' },
  '|ui': { py: 'wei', rule: 'Самостоятельный слог пишется полностью через w → wei.', syll: 'ei1' },
  '|uan': { py: 'wan', rule: 'Начальное u в uan меняется на w → wan.', syll: 'an1' },
  '|uang': { py: 'wang', rule: 'Начальное u в uang меняется на w → wang.', syll: 'wang4' },
  '|un': { py: 'wen', rule: 'Самостоятельный слог пишется через w → wen.', syll: 'en1' },
  '|ün': { py: 'yun', rule: 'Ставится y, точки над ü исчезают → yun.', syll: 'yu1' },

  // b, p, m, f (никогда не соединяются с ü!)
  'b|a': { py: 'ba', rule: 'Губное глухое b + a (八 bā).', syll: 'ba1' },
  'b|o': { py: 'bo', rule: 'После b/p/m/f гласная o читается как лёгкое «уо» (波 bō).', syll: 'bo1' },
  'b|i': { py: 'bi', rule: 'b + чистое i (比 bǐ).', syll: 'bi3' },
  'b|u': { py: 'bu', rule: 'b + u (不 bù).', syll: 'bu4' },
  'b|ai': { py: 'bai', rule: 'b + ai (白 bái).', syll: 'bai2' },
  'b|ei': { py: 'bei', rule: 'b + ei (杯 bēi).', syll: 'bei1' },
  'b|ao': { py: 'bao', rule: 'b + ao (报 bào).', syll: 'bao4' },
  'b|an': { py: 'ban', rule: 'b + переднее -n (班 bān).', syll: 'ban1' },
  'b|en': { py: 'ben', rule: 'b + en (本 běn).', syll: 'ben3' },
  'b|in': { py: 'bin', rule: 'b + in (宾 bīn).', syll: 'yin1' },
  'b|ang': { py: 'bang', rule: 'b + заднее -ng (帮 bāng).', syll: 'bang1' },
  'b|eng': { py: 'beng', rule: 'b + eng (崩 bēng).', syll: 'eng1' },
  'b|ing': { py: 'bing', rule: 'b + ing (冰 bīng).', syll: 'ying1' },
  'b|ie': { py: 'bie', rule: 'b + ie (别 bié).', syll: 'bie2' },
  'b|iao': { py: 'biao', rule: 'b + iao (表 biǎo).', syll: 'bi3' },
  'b|ian': { py: 'bian', rule: 'b + ian (变 biàn).', syll: 'bian4' },

  'p|a': { py: 'pa', rule: 'Сильный выдох p + a (趴 pā).', syll: 'pa1' },
  'p|o': { py: 'po', rule: 'Выдох p + o (坡 pō).', syll: 'po1' },
  'p|i': { py: 'pi', rule: 'p + i (皮 pí).', syll: 'pi2' },
  'p|u': { py: 'pu', rule: 'p + u (普 pǔ).', syll: 'pu3' },
  'p|ai': { py: 'pai', rule: 'p + ai (拍 pāi).', syll: 'pai1' },
  'p|ao': { py: 'pao', rule: 'p + ao (跑 pǎo).', syll: 'pao3' },
  'p|ou': { py: 'pou', rule: 'p + ou (剖 pōu).', syll: 'ou1' },
  'p|an': { py: 'pan', rule: 'p + an (盘 pán).', syll: 'an1' },
  'p|en': { py: 'pen', rule: 'p + en (盆 pén).', syll: 'en1' },
  'p|ang': { py: 'pang', rule: 'p + ang (旁 páng).', syll: 'ang1' },
  'p|eng': { py: 'peng', rule: 'p + eng (朋 péng).', syll: 'peng2' },
  'p|ing': { py: 'ping', rule: 'p + ing (苹 píng).', syll: 'ping2' },
  'p|iao': { py: 'piao', rule: 'p + iao (票 piào).', syll: 'piao4' },

  'm|a': { py: 'ma', rule: 'm + a (妈 mā).', syll: 'ma1' },
  'm|o': { py: 'mo', rule: 'm + o (摸 mō).', syll: 'mo1' },
  'm|e': { py: 'me', rule: 'Обычно в безударном слоге (什么 shénme).', syll: 'mo1' },
  'm|i': { py: 'mi', rule: 'm + i (米 mǐ).', syll: 'mi3' },
  'm|u': { py: 'mu', rule: 'm + u (木 mù).', syll: 'mu4' },
  'm|ai': { py: 'mai', rule: 'm + ai (买 mǎi).', syll: 'mai3' },
  'm|ei': { py: 'mei', rule: 'm + ei (没 méi).', syll: 'mei2' },
  'm|ao': { py: 'mao', rule: 'm + ao (猫 māo).', syll: 'mao1' },
  'm|an': { py: 'man', rule: 'm + an (慢 màn).', syll: 'man4' },
  'm|en': { py: 'men', rule: 'm + en (门 mén).', syll: 'men2' },
  'm|ang': { py: 'mang', rule: 'm + ang (忙 máng).', syll: 'mang2' },
  'm|eng': { py: 'meng', rule: 'm + eng (梦 mèng).', syll: 'eng1' },
  'm|ing': { py: 'ming', rule: 'm + ing (明 míng).', syll: 'ming2' },
  'm|ian': { py: 'mian', rule: 'm + ian (面 miàn).', syll: 'mian4' },

  'f|a': { py: 'fa', rule: 'f + a (发 fā).', syll: 'fa1' },
  'f|o': { py: 'fo', rule: 'f + o (佛 fó).', syll: 'fo1' },
  'f|u': { py: 'fu', rule: 'f + u (服 fú). Обратите внимание: f + i НЕ существует!', syll: 'fu2' },
  'f|ei': { py: 'fei', rule: 'f + ei (飞 fēi).', syll: 'fei1' },
  'f|ou': { py: 'fou', rule: 'f + ou (否 fǒu).', syll: 'ou1' },
  'f|an': { py: 'fan', rule: 'f + an (饭 fàn).', syll: 'fan4' },
  'f|en': { py: 'fen', rule: 'f + en (分 fēn).', syll: 'fen1' },
  'f|ang': { py: 'fang', rule: 'f + ang (方 fāng).', syll: 'fang1' },
  'f|eng': { py: 'feng', rule: 'f + eng (风 fēng).', syll: 'feng1' },

  // d, t, n, l
  'd|a': { py: 'da', rule: 'Глухое без выдоха d + a (大 dà).', syll: 'da4' },
  'd|e': { py: 'de', rule: 'Частица 的 de / 德 dé.', syll: 'de1' },
  'd|i': { py: 'di', rule: 'd + i (地 dì).', syll: 'di4' },
  'd|u': { py: 'du', rule: 'd + u (读 dú).', syll: 'du2' },
  'd|ai': { py: 'dai', rule: 'd + ai (带 dài).', syll: 'dai4' },
  'd|ao': { py: 'dao', rule: 'd + ao (到 dào).', syll: 'dao4' },
  'd|ou': { py: 'dou', rule: 'd + ou (都 dōu).', syll: 'dou1' },
  'd|uo': { py: 'duo', rule: 'd + uo (多 duō).', syll: 'duo1' },
  'd|ui': { py: 'dui', rule: 'Сокращённая запись для d + uei (对 duì).', syll: 'dui4' },
  'd|an': { py: 'dan', rule: 'd + an (但 dàn).', syll: 'dan4' },
  'd|ang': { py: 'dang', rule: 'd + ang (当 dāng).', syll: 'dang1' },
  'd|eng': { py: 'deng', rule: 'd + eng (等 děng).', syll: 'deng3' },
  'd|ong': { py: 'dong', rule: 'd + ong (东 dōng).', syll: 'dong1' },
  'd|ian': { py: 'dian', rule: 'd + ian (点 diǎn).', syll: 'dian3' },
  'd|ing': { py: 'ding', rule: 'd + ing (定 dìng).', syll: 'ding4' },

  't|a': { py: 'ta', rule: 'Придыхательное t + a (他 tā).', syll: 'ta1' },
  't|e': { py: 'te', rule: 't + e (特 tè).', syll: 'te1' },
  't|i': { py: 'ti', rule: 't + i (踢 tī).', syll: 'ti1' },
  't|u': { py: 'tu', rule: 't + u (图 tú).', syll: 'tu2' },
  't|ai': { py: 'tai', rule: 't + ai (太 tài).', syll: 'tai4' },
  't|ao': { py: 'tao', rule: 't + ao (套 tào).', syll: 'tao4' },
  't|ou': { py: 'tou', rule: 't + ou (头 tóu).', syll: 'tou2' },
  't|uo': { py: 'tuo', rule: 't + uo (脱 tuō).', syll: 'tuo1' },
  't|ian': { py: 'tian', rule: 't + ian (天 tiān).', syll: 'tian1' },
  't|ing': { py: 'ting', rule: 't + ing (听 tīng).', syll: 'ting1' },
  't|ong': { py: 'tong', rule: 't + ong (同 tóng).', syll: 'tong2' },

  'n|a': { py: 'na', rule: 'n + a (哪 nǎ).', syll: 'na3' },
  'n|e': { py: 'ne', rule: 'n + e (呢 ne).', syll: 'ne1' },
  'n|i': { py: 'ni', rule: 'n + i (你 nǐ).', syll: 'ni3' },
  'n|u': { py: 'nu', rule: 'n + твёрдое u (努 nǔ).', syll: 'nu3' },
  'n|ü': { py: 'nü', rule: 'ВАЖНО: после n точки над ü СОХРАНЯЮТСЯ (女 nǚ — женщина)!', syll: 'nv3' },
  'n|üe': { py: 'nüe', rule: 'Точки над ü сохраняются после n (虐 nüè).', syll: 'nv4' },
  'n|ai': { py: 'nai', rule: 'n + ai (奶 nǎi).', syll: 'nai3' },
  'n|an': { py: 'nan', rule: 'n + an (男 nán).', syll: 'nan2' },
  'n|eng': { py: 'neng', rule: 'n + eng (能 néng).', syll: 'neng2' },
  'n|ian': { py: 'nian', rule: 'n + ian (年 nián).', syll: 'nian2' },
  'n|iu': { py: 'niu', rule: 'Сокращение n + iou → niu (牛 niú).', syll: 'niu2' },

  'l|a': { py: 'la', rule: 'l + a (辣 là).', syll: 'la4' },
  'l|e': { py: 'le', rule: 'l + e (了 le).', syll: 'le1' },
  'l|i': { py: 'li', rule: 'l + i (里 lǐ).', syll: 'li3' },
  'l|u': { py: 'lu', rule: 'l + обычное u (路 lù — дорога).', syll: 'lu4' },
  'l|ü': { py: 'lü', rule: 'ВАЖНО: после l точки над ü ОБЯЗАТЕЛЬНЫ (绿 lǜ — зелёный)!', syll: 'lv4' },
  'l|üe': { py: 'lüe', rule: 'После l точки сохраняются (略 lüè).', syll: 'lv3' },
  'l|ai': { py: 'lai', rule: 'l + ai (来 lái).', syll: 'lai2' },
  'l|ao': { py: 'lao', rule: 'l + ao (老 lǎo).', syll: 'lao3' },
  'l|iu': { py: 'liu', rule: 'Сокращённое написание для l + iou (六 liù).', syll: 'liu4' },
  'l|eng': { py: 'leng', rule: 'l + eng (冷 lěng).', syll: 'leng3' },

  // g, k, h (никогда не сочетаются с i и ü!)
  'g|a': { py: 'ga', rule: 'g + a (gā).', syll: 'ga1' },
  'g|e': { py: 'ge', rule: 'g + e (哥 gē).', syll: 'ge1' },
  'g|u': { py: 'gu', rule: 'g + u (古 gǔ). Заметьте: g + i и g + ü НЕ существуют!', syll: 'gu3' },
  'g|ai': { py: 'gai', rule: 'g + ai (该 gāi).', syll: 'gai1' },
  'g|ao': { py: 'gao', rule: 'g + ao (高 gāo).', syll: 'gao1' },
  'g|uo': { py: 'guo', rule: 'g + uo (国 guó).', syll: 'guo2' },
  'g|ui': { py: 'gui', rule: 'g + uei → gui (贵 guì).', syll: 'gui4' },
  'g|ong': { py: 'gong', rule: 'g + ong (工 gōng).', syll: 'gong1' },

  'k|a': { py: 'ka', rule: 'Выдох k + a (咖 kā).', syll: 'ka1' },
  'k|e': { py: 'ke', rule: 'Выдох k + e (渴 kě).', syll: 'ke1' },
  'k|u': { py: 'ku', rule: 'Выдох k + u (哭 kū).', syll: 'ku1' },
  'k|ai': { py: 'kai', rule: 'k + ai (开 kāi).', syll: 'kai1' },
  'k|ou': { py: 'kou', rule: 'k + ou (口 kǒu).', syll: 'kou3' },
  'k|an': { py: 'kan', rule: 'k + an (看 kàn).', syll: 'kan4' },
  'k|uai': { py: 'kuai', rule: 'k + uai (快 kuài).', syll: 'kuai4' },
  'k|ong': { py: 'kong', rule: 'k + ong (空 kōng).', syll: 'kong1' },

  'h|a': { py: 'ha', rule: 'h + a (哈 hā).', syll: 'ha1' },
  'h|e': { py: 'he', rule: 'h + e (喝 hē).', syll: 'he1' },
  'h|u': { py: 'hu', rule: 'h + u (湖 hú).', syll: 'hu2' },
  'h|ao': { py: 'hao', rule: 'h + ao (好 hǎo).', syll: 'hao3' },
  'h|ua': { py: 'hua', rule: 'h + ua (花 huā).', syll: 'hua1' },
  'h|ui': { py: 'hui', rule: 'h + uei → hui (会 huì).', syll: 'hui4' },
  'h|an': { py: 'han', rule: 'h + an (汉 hàn).', syll: 'han4' },
  'h|ong': { py: 'hong', rule: 'h + ong (红 hóng).', syll: 'hong2' },

  // j, q, x (сочетаются ТОЛЬКО с i и ü-группой — точки над ü ВСЕГДА убираются!)
  'j|i': { py: 'ji', rule: 'Мягкое j + i (鸡 jī).', syll: 'ji1' },
  'j|ü': { py: 'ju', rule: 'ПРАВИЛО: j + ü записывается без точек как ju, но читается всё равно с губами «юь» (居 jū)!', syll: 'ju1' },
  'j|u': { py: 'ju', rule: 'После j любая u — это скрытое звук ü (居 jū)!', syll: 'ju1' },
  'j|ia': { py: 'jia', rule: 'j + ia (家 jiā).', syll: 'jia1' },
  'j|ie': { py: 'jie', rule: 'j + ie (姐 jiě).', syll: 'jie1' },
  'j|üe': { py: 'jue', rule: 'j + üe: точки у ü убираются → jue (觉 jué).', syll: 'jue2' },
  'j|iao': { py: 'jiao', rule: 'j + iao (叫 jiào).', syll: 'jiao4' },
  'j|iu': { py: 'jiu', rule: 'j + iou → jiu (九 jiǔ).', syll: 'jiu3' },
  'j|ian': { py: 'jian', rule: 'j + ian (见 jiàn).', syll: 'jian4' },
  'j|in': { py: 'jin', rule: 'j + in (今 jīn).', syll: 'jin1' },
  'j|ing': { py: 'jing', rule: 'j + ing (京 jīng).', syll: 'jing1' },
  'j|iong': { py: 'jiong', rule: 'j + iong (炯 jiǒng).', syll: 'yong4' },

  'q|i': { py: 'qi', rule: 'Мягкое q с выдохом + i (七 qī).', syll: 'qi1' },
  'q|ü': { py: 'qu', rule: 'ПРАВИЛО: q + ü пишется без точек как qu, читается с губами «юь» (去 qù)!', syll: 'qu4' },
  'q|u': { py: 'qu', rule: 'После q буква u всегда читается как ü (去 qù)!', syll: 'qu4' },
  'q|ian': { py: 'qian', rule: 'q + ian (钱 qián).', syll: 'qian2' },
  'q|ing': { py: 'qing', rule: 'q + ing (请 qǐng).', syll: 'qing3' },
  'q|üe': { py: 'que', rule: 'q + üe → que (确 què).', syll: 'que4' },
  'q|ün': { py: 'qun', rule: 'q + ün → qun (群 qún).', syll: 'qun2' },

  'x|i': { py: 'xi', rule: 'Мягкое улыбчивое x + i (西 xī).', syll: 'xi1' },
  'x|ü': { py: 'xu', rule: 'ПРАВИЛО: x + ü пишется без точек как xu (虚 xū)!', syll: 'xu1' },
  'x|u': { py: 'xu', rule: 'После x буква u всегда звучит как ü (需 xū)!', syll: 'xu1' },
  'x|ia': { py: 'xia', rule: 'x + ia (下 xià).', syll: 'xia4' },
  'x|ie': { py: 'xie', rule: 'x + ie (谢 xiè).', syll: 'xie4' },
  'x|ue': { py: 'xue', rule: 'x + üe → xue (学 xué).', syll: 'xue2' },
  'x|üe': { py: 'xue', rule: 'x + üe → xue (学 xué).', syll: 'xue2' },
  'x|iao': { py: 'xiao', rule: 'x + iao (小 xiǎo).', syll: 'xiao3' },
  'x|ian': { py: 'xian', rule: 'x + ian (先 xiān).', syll: 'xian1' },
  'x|iang': { py: 'xiang', rule: 'x + iang (想 xiǎng).', syll: 'xiang3' },
  'x|iong': { py: 'xiong', rule: 'x + iong (熊 xióng).', syll: 'xiong2' },

  // zh, ch, sh, r (язык вверх и назад; i звучит как твёрдое «ы»; нет сочетаний с ü!)
  'zh|a': { py: 'zha', rule: 'Твёрдое zh + a (炸 zhà).', syll: 'zha4' },
  'zh|e': { py: 'zhe', rule: 'zh + e (这 zhè).', syll: 'zhe1' },
  'zh|i': { py: 'zhi', rule: 'ОСОБЕННОСТЬ: после zh буква i звучит как твёрдая затянутая гласная «ы» (知 zhī)!', syll: 'zhi1' },
  'zh|u': { py: 'zhu', rule: 'zh + u (住 zhù).', syll: 'zhu4' },
  'zh|ao': { py: 'zhao', rule: 'zh + ao (找 zhǎo).', syll: 'zhao3' },
  'zh|uo': { py: 'zhuo', rule: 'zh + uo (桌 zhuō).', syll: 'zhuo1' },
  'zh|ong': { py: 'zhong', rule: 'zh + ong (中 zhōng).', syll: 'zhong1' },
  'zh|uan': { py: 'zhuan', rule: 'zh + uan (转 zhuǎn).', syll: 'zhuan3' },

  'ch|a': { py: 'cha', rule: 'Выдох ch + a (茶 chá).', syll: 'cha2' },
  'ch|e': { py: 'che', rule: 'ch + e (车 chē).', syll: 'che1' },
  'ch|i': { py: 'chi', rule: 'ОСОБЕННОСТЬ: после ch буква i звучит как твёрдое «чы» (吃 chī)!', syll: 'chi1' },
  'ch|u': { py: 'chu', rule: 'ch + u (出 chū).', syll: 'chu1' },
  'ch|ao': { py: 'chao', rule: 'ch + ao (吵 chǎo).', syll: 'chao3' },
  'ch|uan': { py: 'chuan', rule: 'ch + uan (穿 chuān).', syll: 'chuan1' },
  'ch|uang': { py: 'chuang', rule: 'ch + uang (床 chuáng).', syll: 'chuang2' },

  'sh|a': { py: 'sha', rule: 'sh + a (沙 shā).', syll: 'sha1' },
  'sh|e': { py: 'she', rule: 'sh + e (蛇 shé).', syll: 'she2' },
  'sh|i': { py: 'shi', rule: 'ОСОБЕННОСТЬ: после sh буква i звучит как твёрдое «шы» (师 shī)!', syll: 'shi1' },
  'sh|u': { py: 'shu', rule: 'sh + u (书 shū).', syll: 'shu1' },
  'sh|ui': { py: 'shui', rule: 'sh + uei → shui (水 shuǐ).', syll: 'shui3' },
  'sh|an': { py: 'shan', rule: 'sh + an (山 shān).', syll: 'shan1' },
  'sh|ang': { py: 'shang', rule: 'sh + ang (上 shàng).', syll: 'shang4' },
  'sh|uo': { py: 'shuo', rule: 'sh + uo (说 shuō).', syll: 'shuo1' },

  'r|e': { py: 're', rule: 'r + e (热 rè — горячий).', syll: 're4' },
  'r|i': { py: 'ri', rule: 'ОСОБЕННОСТЬ: звук r с загнутым языком + гласная «ы» (日 rì)!', syll: 'ri4' },
  'r|u': { py: 'ru', rule: 'r + u (入 rù).', syll: 'ru4' },
  'r|en': { py: 'ren', rule: 'r + en (人 rén — человек).', syll: 'ren2' },
  'r|ou': { py: 'rou', rule: 'r + ou (肉 ròu).', syll: 'rou4' },

  // z, c, s (зубные; i звучит как «ы»; нет сочетаний с ü!)
  'z|a': { py: 'za', rule: 'z + a (杂 zá).', syll: 'za2' },
  'z|e': { py: 'ze', rule: 'z + e (则 zé).', syll: 'ze2' },
  'z|i': { py: 'zi', rule: 'ОСОБЕННОСТЬ: после z буква i читается как короткое твёрдое «цзы» (字 zì)!', syll: 'zi4' },
  'z|u': { py: 'zu', rule: 'z + u (足 zú).', syll: 'zu2' },
  'z|ai': { py: 'zai', rule: 'z + ai (在 zài).', syll: 'zai4' },
  'z|ao': { py: 'zao', rule: 'z + ao (早 zǎo).', syll: 'zao3' },
  'z|uo': { py: 'zuo', rule: 'z + uo (坐 zuò).', syll: 'zuo4' },

  'c|a': { py: 'ca', rule: 'Резкое «ц» с выдохом c + a (擦 cā).', syll: 'ca1' },
  'c|e': { py: 'ce', rule: 'c + e (策 cè).', syll: 'ce4' },
  'c|i': { py: 'ci', rule: 'ОСОБЕННОСТЬ: после c буква i читается как твёрдое резкое «цы» (次 cì)!', syll: 'ci4' },
  'c|u': { py: 'cu', rule: 'c + u (醋 cù).', syll: 'cu4' },
  'c|ai': { py: 'cai', rule: 'c + ai (菜 cài).', syll: 'cai4' },
  'c|ao': { py: 'cao', rule: 'c + ao (草 cǎo).', syll: 'cao3' },
  'c|uo': { py: 'cuo', rule: 'c + uo (错 cuò).', syll: 'cuo4' },

  's|a': { py: 'sa', rule: 's + a (撒 sǎ).', syll: 'sa3' },
  's|e': { py: 'se', rule: 's + e (色 sè).', syll: 'se4' },
  's|i': { py: 'si', rule: 'ОСОБЕННОСТЬ: после s буква i звучит как твёрдое «сы» (四 sì)!', syll: 'si4' },
  's|u': { py: 'su', rule: 's + u (俗 sú).', syll: 'su2' },
  's|an': { py: 'san', rule: 's + an (三 sān).', syll: 'san1' },
  's|uo': { py: 'suo', rule: 's + uo (所 suǒ).', syll: 'suo3' }
};

export const RANDOM_SYLLABLE_BANK = [
  { py: 'mā', syll: 'ma1', hint: 'm (как русское «м») + ровный высокий 1-й тон [55]' },
  { py: 'pà', syll: 'pa4', hint: 'p с сильным выдохом воздуха + резкий 4-й тон вниз' },
  { py: 'bō', syll: 'bo1', hint: 'глухое b без звонкости и без выдоха + губы для o' },
  { py: 'dà', syll: 'da4', hint: 'глухое непридыхательное d + 4-й тон' },
  { py: 'tā', syll: 'ta1', hint: 'резкое придыхательное t + высокий ровный 1-й тон' },
  { py: 'kā', syll: 'ka1', hint: 'выдох из горла k + открытое а' },
  { py: 'gē', syll: 'ge1', hint: 'глухое мягкое g без выдоха + глубокое «э/ы»' },
  { py: 'qī', syll: 'qi1', hint: 'кончик языка у нижних зубов (мягкое «тьсь» с выдохом) + чистое и' },
  { py: 'jī', syll: 'ji1', hint: 'кончик языка за нижними зубами + мягкое слитное «тьсь» без выдоха' },
  { py: 'xī', syll: 'xi1', hint: 'мягкое улыбчивое «сь» + чистое и' },
  { py: 'qù', syll: 'qu4', hint: 'после q буква u всегда звучит как ü («юь»): губы трубочкой + «и»' },
  { py: 'lǜ', syll: 'lv4', hint: 'после l две точки означают ü (губы «у», язык «и») ≠ lù' },
  { py: 'nǚ', syll: 'nv3', hint: 'n + ü (губы трубочкой, низкий 3-й тон)' },
  { py: 'zhī', syll: 'zhi1', hint: 'язык загнут наверх к нёбу + твёрдое продолжение «ы»' },
  { py: 'chī', syll: 'chi1', hint: 'язык наверх с сильным выдохом «ч» + «ы»' },
  { py: 'shī', syll: 'shi1', hint: 'твёрдое глубокое «ш» с загнутым языком + «ы»' },
  { py: 'rì', syll: 'ri4', hint: 'НЕ раскатистое «р»! Язык наверх как для zh/sh, мягкий призвук «ж»' },
  { py: 'zì', syll: 'zi4', hint: 'плоский язык у передних зубов, глухое «цз» без выдоха + «ы»' },
  { py: 'cì', syll: 'ci4', hint: 'НЕ «к» и НЕ «с»! Резкое «ц» с выдохом + твёрдое «ы»' },
  { py: 'sì', syll: 'si4', hint: 'свистящее русское «с» + «ы»' },
  { py: 'ér', syll: 'er2', hint: 'гласная e переходит в загнутый назад кончик языка r, 2-й тон вверх' },
  { py: 'shuǐ', syll: 'shui3', hint: 'ui — сокращение от uei; знак тона ставится на второй букве i' },
  { py: 'liù', syll: 'liu4', hint: 'iu — сокращение от iou; тон стоит на последней букве u' },
  { py: 'péng', syll: 'peng2', hint: 'выдох p + глубокое задненосовое -eng (без «г» на конце)' },
  { py: 'zhōng', syll: 'zhong1', hint: 'загнутое zh + глубокое носовое -ong' },
  { py: 'xiè', syll: 'xie4', hint: 'мягкий x (язык внизу) + ie + резкий 4-й тон' },
  { py: 'cài', syll: 'cai4', hint: 'резкое «ц» с выдохом + составная гласная ai + 4-й тон' },
  { py: 'rén', syll: 'ren2', hint: 'мягкий загнутый r + переднее носовое -en + подъём 2-го тона' },
  { py: 'yú', syll: 'yu2', hint: 'в слоге yu скрыта гласная ü (yü) + 2-й тон вверх' },
  { py: 'wǒ', syll: 'wo3', hint: 'опорное w + округлённое uo + низкий 3-й тон' }
];

export const READING_PROGRESSIVE_DRILLS = [
  {
    level: 'Ступень 1 · Двусложные слова',
    items: [
      { py: 'nǐ hǎo (звучит: ní hǎo)', hanzi: '你好', ru: 'привет (сандхи 3+3 → 2+3)' },
      { py: 'Zhōngguó', hanzi: '中国', ru: 'Китай (1-й ровный + 2-й вверх)' },
      { py: 'kāfēi', hanzi: '咖啡', ru: 'кофе (выдох k + два 1-х тона)' },
      { py: 'péngyou', hanzi: '朋友', ru: 'друг (выдох p + носовой -eng + лёгкий тон)' },
      { py: 'lǎoshī', hanzi: '老师', ru: 'учитель (низкий 3-й + загнутый sh)' },
      { py: 'xièxie', hanzi: '谢谢', ru: 'спасибо (мягкий x + 4-й и лёгкий тон)' }
    ]
  },
  {
    level: 'Ступень 2 · Короткие предложения целиком',
    items: [
      { py: 'Wǒ hē chá.', hanzi: '我喝茶。', ru: 'Я пью чай.' },
      { py: 'Wǒ shì xuésheng.', hanzi: '我是学生。', ru: 'Я студент.' },
      { py: 'Nǐ jiào shénme?', hanzi: '你叫什么？', ru: 'Как тебя зовут?' },
      { py: 'Wǒmen yìqǐ qù.', hanzi: '我们一起去。', ru: 'Мы пойдём вместе (сандхи yì qǐ).' },
      { py: 'Zhè shì wǒ de kāfēi.', hanzi: '这是我的咖啡。', ru: 'Это мой кофе.' }
    ]
  }
];

function card({ symbol, role, soundTitle, pronounce, organs, watchOut, audioKey, examples, compare }) {
  return { symbol, role, soundTitle, pronounce, organs, watchOut, audioKey, examples, compare };
}

export const BLOCK_0_TOPICS = [
  // УРОК 0.1
  {
    id: 'b0-t1',
    blockId: 'block-0',
    sectionId: 'b0-s1',
    number: '0.1',
    title: 'Что такое Pinyin и чем он отличается от русского и английского',
    goal: 'Понять, зачем нужен Pinyin, как читать китайский слог без английских ошибок и из каких 3 частей он строится.',
    outcomes: [
      'Отличать латинские буквы Pinyin от английского и русского чтения',
      'Видеть 3 части любого слога: Инициаль + Финаль + Тон',
      'Знать главные ловушки новичков до начала изучения звуков'
    ],
    theory: [
      {
        heading: '1. Почему в китайском нет обычного алфавита и зачем нужен Pinyin',
        paragraphs: [
          'В русском языке буквы сразу говорят нам, как произнести слово. Китайские иероглифы (汉字) не похожи на буквы: по внешнему виду нового иероглифа невозможно угадать точное чтение и тон. Поэтому в 1958 году был создан официальный звуковой код — Hanyu Pinyin (汉语拼音).',
          'Все дети в Китае в первом классе сначала учатся читать именно Pinyin, и только потом осваивают иероглифы. Точно так же на Pinyin печатают китайские слова в мессенджерах на телефоне.'
        ]
      },
      {
        heading: '2. Главное отличие от русского и английского алфавитов',
        paragraphs: [
          'Самая частая ошибка русскоязычного ученика — пытаться читать буквы Pinyin как в английском языке! В Pinyin нет английских правил: буква c НИКОГДА не читается как «си» или «к» (это всегда резкое «ц»!), буква q НИКОГДА не читается как «кью» (это мягкое «тьсь» с выдохом!), а буквы b, d, g НЕ звонкие, как русские «б, д, г» — они глухие и мягкие.',
          'Хорошая новость: в русском языке правила орфографии меняются («молоко» говорим «малако»), а в китайском Pinyin КАЖДАЯ буква и КАЖДЫЙ тон всегда читаются строго одинаково — исключений почти нет.'
        ]
      },
      {
        heading: '3. Из чего состоит каждый китайский слог',
        paragraphs: [
          'Практически любой китайский слог строится по одной формуле: Начальный согласный (инициаль 声母) + Гласное окончание (финаль 韵母) + Тон (мелодия голоса). Всего в языке 21 инициаль, около 35 финалей и 4+1 тон — из этого конструктора складываются все слова китайского языка.'
        ]
      }
    ],
    tables: [
      {
        title: 'Почему Pinyin ≠ Английский ≠ Русский',
        headers: ['Буква Pinyin', 'Как читают по ошибке', 'Как правильно в китайском'],
        rows: [
          ['c (次 cì)', '«к» или «си» (как в англ.)', 'Резкое русское «ц» с сильным выдохом'],
          ['q (七 qī)', '«кью» или «к»', 'Мягкое слитное «тьсь» (язык у нижних зубов) с выдохом'],
          ['x (西 xī)', '«кс» или «икс»', 'Очень мягкое «сь», похожее на «щ» без округления губ'],
          ['b / d / g', 'звонкие русские «б, д, г»', 'Глухие мягкие «п, т, к» БЕЗ выдоха и без голоса'],
          ['zh / ch / sh', 'простые шипящие', 'Твёрдые шипящие: кончик языка загнут вверх к нёбу']
        ]
      }
    ],
    examples: [
      {
        hanzi: '汉字',
        py: 'Hànzì',
        ru: 'китайский иероглиф',
        highlight: 'Буква z = глухое «дз/ц», НЕ английское звонкое [z]',
        breakdown: [
          { hanzi: '汉', py: 'Hàn', ru: 'ханьский / китайский' },
          { hanzi: '字', py: 'zì', ru: 'знак' }
        ]
      },
      {
        hanzi: '七 / 次',
        py: 'qī / cì',
        ru: 'семь / раз',
        highlight: 'q ≠ англ. Q, c ≠ англ. C',
        breakdown: [
          { hanzi: '七', py: 'qī', ru: 'семь (мягкое ци)' },
          { hanzi: '次', py: 'cì', ru: 'раз (твёрдое цы)' }
        ]
      },
      {
        hanzi: '北京',
        py: 'Běijīng',
        ru: 'Пекин',
        highlight: 'Инициаль + Финаль + Тон в обоих слогах',
        breakdown: [
          { hanzi: '北', py: 'běi', ru: 'север (b + ei + 3-й тон)' },
          { hanzi: '京', py: 'jīng', ru: 'столица (j + ing + 1-й тон)' }
        ]
      }
    ],
    remember: [
      'Забудьте английские правила чтения: Pinyin — отдельный фонетический код.',
      'Каждый слог состоит из Инициали + Финали + Тона.',
      'Одна и та же запись Pinyin всегда произносится однозначно.'
    ],
    mistakes: [
      {
        wrong: 'Читать слова c, q, x, z через английские правила («сити», «кью», «икс»).',
        right: 'Запомнить точные значения: c = «ц», q = мягкое «ци», x = мягкое «си», z = твёрдое «цз».',
        why: 'Pinyin разрабатывался китайскими лингвистами на базе международной фонетики, а не английской орфографии.',
        tip: 'Встретили c, q, x, j, zh — переключите мозг в «режим Pinyin».'
      }
    ],
    exercises: [
      {
        type: 'choice',
        prompt: 'Из каких трёх элементов состоит китайский слог?',
        options: ['Инициаль + финаль + тон', 'Буква + корень + падеж', 'Приставка + суффикс', 'Только согласная и гласная без тона'],
        answer: 0,
        explain: 'Все китайские слоги строятся как Инициаль + Финаль + Тон.'
      },
      {
        type: 'choice',
        prompt: 'Как звучит буква «c» в слоге 次 (cì)?',
        audio: 'ci4',
        options: ['Резкое твёрдое «ц» с выдохом («цы»)', 'Английское «к»', 'Английское «си»', 'Мягкое «ч»'],
        answer: 0,
        explain: 'c в Pinyin всегда даёт резкий звук «ц».'
      }
    ],
    quiz: [
      {
        prompt: 'Зачем была создана система Hanyu Pinyin?',
        options: ['Для точной записи произношения слогов и тонов при обучении и наборе', 'Чтобы заменить все иероглифы навсегда', 'Для записи английских слов', 'Это древний вид иероглифов'],
        correctIndex: 0,
        explain: 'Pinyin фиксирует точное звучание и используется для обучения и ввода на клавиатуре.'
      },
      {
        prompt: 'Почему русскоязычному человеку нельзя читать китайские «b, d, g» как обычные русские «б, д, г»?',
        options: ['В китайском они глухие (связки не вибрируют), а от p, t, k отличаются отсутствием выдоха', 'Они вообще не произносятся', 'Они всегда звучат как «в, з, ж»', 'Они читаются в нос'],
        correctIndex: 0,
        explain: 'Пара строится не на звонкости/глухости, а на отсутствии/наличии придыхания.'
      },
      {
        prompt: 'Какая буква Pinyin читается как очень мягкое «сь» (язык прижат к нижним зубам)?',
        options: ['x', 'q', 'zh', 'c'],
        correctIndex: 0,
        explain: 'x — мягкий палатальный щелевой звук «сь».'
      },
      {
        prompt: 'Сколько тоновых и звуковых частей имеет классический слог «jīng»?',
        options: ['Инициаль j + финаль ing + 1-й тон', 'Три согласные буквы', 'Только гласную без тона', 'Пять согласных'],
        correctIndex: 0,
        explain: 'j (начальный согласный) + ing (финаль) + 1-й ровный тон.'
      },
      {
        prompt: 'Послушайте слог и выберите верную запись:',
        audio: 'qi1',
        options: ['qī (мягкое ци с выдохом)', 'kī', 'cì', 'shī'],
        correctIndex: 0,
        explain: 'Прозвучал мягкий придыхательный слог qī (七 — семь).'
      }
    ],
    summary: {
      learned: ['Устройство Pinyin и 3 составные части слога', 'Почему Pinyin не читается по-английски']
    }
  },

  // УРОК 0.2: Простые гласные финали (КАЖДЫЙ звук разобран отдельно!)
  {
    id: 'b0-t2',
    blockId: 'block-0',
    sectionId: 'b0-s1',
    number: '0.2',
    title: 'Простые гласные финали: a, o, e, i, u, ü (+ особое -i и er)',
    goal: 'Отдельно изучить каждую из 6 базовых гласных, а также «скрытое твёрдое i» после шипящих и ретрофлексную финаль er.',
    outcomes: [
      'Отдельно произносить чистые гласные a, o, e, i, u, ü',
      'Не путать русское «е» с глубоким китайским «e»',
      'Правильно произносить звук ü и твёрдое -i после zh/ch/sh/r/z/c/s'
    ],
    soundCards: [
      card({
        symbol: 'a',
        role: 'Простая финаль',
        soundTitle: 'Широкий открытый звук [a]',
        pronounce: 'Чистый, открытый, низкий «а», шире и спокойнее, чем русский ударный «а» в «мама».',
        organs: 'Рот широко открыт, челюсть опущена вниз, язык лежит совершенно плоско на дне рта.',
        watchOut: 'Не сужайте губы в «о» и не зажимайте горло — держите звук ровно.',
        audioKey: 'a1',
        examples: [{ py: 'mā', hanzi: '妈', ru: 'мама' }, { py: 'bā', hanzi: '八', ru: 'восемь' }, { py: 'dà', hanzi: '大', ru: 'большой' }],
        compare: { pair: 'a vs e', note: 'На «a» челюсть максимально открыта, на «e» язык уходит глубже назад.' }
      }),
      card({
        symbol: 'o',
        role: 'Простая финаль',
        soundTitle: 'Округлый скользящий звук [uo / o]',
        pronounce: 'Не просто русское «о», а лёгкий переход от округлого «у» к «о» («уо»).',
        organs: 'Губы собраны в чёткое маленькое кольцо, спинка языка слегка приподнята назад.',
        watchOut: 'После b, p, m, f (bo, po, mo, fo) отчётливо слышится мягкое «уо» («буо», «пуо», «муо», «фуо»), а не плоское «бо/мо».',
        audioKey: 'o1',
        examples: [{ py: 'bō', hanzi: '波', ru: 'волна' }, { py: 'mō', hanzi: '摸', ru: 'трогать' }, { py: 'wǒ', hanzi: '我', ru: 'я' }],
        compare: { pair: 'o vs e', note: 'Для «o» губы собраны кружочком, для «e» губы расслаблены в стороны.' }
      }),
      card({
        symbol: 'e',
        role: 'Простая финаль',
        soundTitle: 'Глубокий задний звук [ɤ] («ы + э»)',
        pronounce: 'Звук, которого нет в русском: находится ровно между глубоким «ы» и твёрдым «э» (никогда не «е» и не мягкое «и»!).',
        organs: 'Уголки губ слегка растянуты в нейтральной полуулыбке (не округляйте!), корень языка оттянут назад.',
        watchOut: 'После y/i (ye, ie) и мягкого -e читается светлее, ближе к «иэ», а в чистых de, te, ge, ke, he, zhe, che, she, e — только глубокий задний звук!',
        audioKey: 'e1',
        examples: [{ py: 'hē', hanzi: '喝', ru: 'пить' }, { py: 'gē', hanzi: '哥', ru: 'брат' }, { py: 'è', hanzi: '饿', ru: 'голодный' }],
        compare: { pair: 'hē vs yē', note: 'hē — глубокое заднее «хэ/хы», yē — светлое «иэ».' }
      }),
      card({
        symbol: 'i',
        role: 'Простая финаль',
        soundTitle: 'Чистый передний звук [i]',
        pronounce: 'Звонкий, высокий и напряжённый русский «и» (без смягчения последующей согласной в «ы»).',
        organs: 'Уголки губ растянуты в улыбке, передне-средняя спинка языка высоко поднята к нёбу.',
        watchOut: 'В самом начале слова без согласной записывается как yi (yī, yì). А после 7 согласных zh/ch/sh/r/z/c/s эта же буква обозначает совсем другой твёрдый звук!',
        audioKey: 'yi1',
        examples: [{ py: 'yī', hanzi: '一', ru: 'один' }, { py: 'nǐ', hanzi: '你', ru: 'ты' }, { py: 'qī', hanzi: '七', ru: 'семь' }],
        compare: { pair: 'qī vs chī', note: 'В qī звучит чистое «и», а в chī (после ch) буква i звучит как твёрдое «ы»!' }
      }),
      card({
        symbol: 'u',
        role: 'Простая финаль',
        soundTitle: 'Узкий округлый звук [u]',
        pronounce: 'Глубокое и чистое «у», более собранное и вытянутое вперёд, чем русское «у».',
        organs: 'Губы сильно вытянуты в узкую трубочку, язык оттянут максимально назад.',
        watchOut: 'В начале слога без согласной пишется как wu (wǔ — пять). После j, q, x, y буква u НИКОГДА не читается как «у» — там скрывается ü!',
        audioKey: 'wu1',
        examples: [{ py: 'wǔ', hanzi: '五', ru: 'пять' }, { py: 'lù', hanzi: '路', ru: 'дорога' }, { py: 'bù', hanzi: '不', ru: 'не' }],
        compare: { pair: 'lù vs lǜ', note: 'В lù звук «у» (губы и язык сзади), в lǜ — звук «ü» (губы «у», язык спереди «и»).' }
      }),
      card({
        symbol: 'ü',
        role: 'Простая финаль',
        soundTitle: 'Огублённый передний звук [y] («юь»)',
        pronounce: 'Звучит как «и» с губами, сложенными для «у». Это НЕ «йу» — внутри нет начального согласного [й]!',
        organs: '1) Вытяните губы плотной трубочкой как для «у». 2) Не разжимая и не расслабляя губ, скажите языком внутри рта чистое «и».',
        watchOut: 'После n и l две точки пишут обязательно (nǚ, lǜ). После j, q, x и y две точки ВСЕГДА убирают (ju, qu, xu, yu), но произношение остаётся только ü!',
        audioKey: 'yu1',
        examples: [{ py: 'yú', hanzi: '鱼', ru: 'рыба' }, { py: 'lǜ', hanzi: '绿', ru: 'зелёный' }, { py: 'nǚ', hanzi: '女', ru: 'женщина' }, { py: 'qù', hanzi: '去', ru: 'идти' }],
        compare: { pair: 'lù vs lǜ', note: 'Потренируйте минимальную пару: lù (дорога) — lǜ (зелёный).' }
      }),
      card({
        symbol: '-i (после zh/ch/sh/r и z/c/s)',
        role: 'Особая апикальная финаль',
        soundTitle: 'Твёрдое продолжение согласной (близко к «ы»)',
        pronounce: 'После z, c, s звучит как короткое твёрдое «ы»; после zh, ch, sh, r — как тянущийся призвук «ы/ж» при том же положении языка.',
        organs: 'После произнесения согласной (z/c/s или zh/ch/sh/r) НЕ двигайте язык вперёд к «и»! Оставьте кончик языка на месте и дайте голос.',
        watchOut: 'Это главный капкан при чтении базовых слогов zhi, chi, shi, ri, zi, ci, si: многие ошибочно читают «ши/си/чи» мягко, а нужно твёрдо!',
        audioKey: 'shi1',
        examples: [{ py: 'shī', hanzi: '师', ru: 'учитель' }, { py: 'chī', hanzi: '吃', ru: 'есть' }, { py: 'sì', hanzi: '四', ru: 'четыре' }, { py: 'rì', hanzi: '日', ru: 'день / солнце' }],
        compare: { pair: 'shī vs xī', note: 'shī (язык назад + твёрдое «ы») ≠ xī (язык вниз + мягкое «и»).' }
      }),
      card({
        symbol: 'er',
        role: 'Особая ретрофлексная финаль',
        soundTitle: 'Эризованная гласная [ɚ]',
        pronounce: 'Гласная «э/а» мгновенно переходит в плавный загиб языка назад, как в американском английском «her / car», без русского раската «р».',
        organs: 'Начните говорить мягкое «а/э», сразу плавно загните кончик языка вверх и назад, НЕ касаясь нёба.',
        watchOut: 'Самостоятельно используется в слогах èr (два), érzi (сын), а в конце других слов часто сокращается до суффикса 儿 (-r): nǎr (где).',
        audioKey: 'er2',
        examples: [{ py: 'ér', hanzi: '儿', ru: 'ребёнок / суффикс' }, { py: 'èr', hanzi: '二', ru: 'два' }],
        compare: { pair: 'e vs er', note: 'В чистом e язык лежит ровно сзади; в er кончик загибается вверх.' }
      })
    ],
    theory: [
      {
        heading: 'С чего начинается чтение любого слога',
        paragraphs: [
          'Гласная финаль — сердце слога, именно на ней держится голос и ставится тон. Выше разобрана каждая из базовых гласных отдельно. Обязательно прослушайте каждую карточку по 2–3 раза и обратите внимание на положение губ и языка.'
        ]
      }
    ],
    examples: [
      { hanzi: '八 / 波 / 喝', py: 'bā / bō / hē', ru: 'восемь / волна / пить', highlight: 'Разница между простыми гласными a, o, e', breakdown: [{ hanzi: '八', py: 'bā', ru: 'a' }, { hanzi: '波', py: 'bō', ru: 'o' }, { hanzi: '喝', py: 'hē', ru: 'e' }] },
      { hanzi: '路 / 绿', py: 'lù / lǜ', ru: 'дорога / зелёный', highlight: 'Звук u («у») против звук ü («юь»)', breakdown: [{ hanzi: '路', py: 'lù', ru: 'дорога' }, { hanzi: '绿', py: 'lǜ', ru: 'зелёный' }] },
      { hanzi: '四 / 吃 / 西', py: 'sì / chī / xī', ru: 'четыре / есть / запад', highlight: 'Твёрдое -i в sì/chī против чистого i в xī', breakdown: [{ hanzi: '四', py: 'sì', ru: 'четыре' }, { hanzi: '吃', py: 'chī', ru: 'есть' }, { hanzi: '西', py: 'xī', ru: 'запад' }] }
    ],
    remember: [
      'a, o, e, i, u, ü — 6 главных гласных; китайское e — глубокое, без смягчения.',
      'Для ü: губы трубочкой «у», язык внутри произносит «и».',
      'После z/c/s и zh/ch/sh/r буква i звучит твёрдо (ближе к «ы»), не «и»!'
    ],
    mistakes: [
      {
        wrong: 'Читать e в 喝 (hē) или 哥 (gē) как русское «хе / ге».',
        right: 'Произносить глубоко с оттянутым назад языком — ближе к «хыэ».',
        why: 'Китайское одиночное e никогда не смягчает предыдущую согласную.',
        tip: 'Разведите уголки губ чуть в стороны и скажите звук из середины между «ы» и «э».'
      }
    ],
    exercises: [
      {
        type: 'choice',
        prompt: 'Как произносится финаль ü (например, в слове lǜ — 绿)?',
        audio: 'lv4',
        options: ['Губы собраны трубочкой как для «у», язык говорит чистое «и»', 'Как обычное русское «у»', 'Как английское «йу» со звуком й', 'Как широкое «о»'],
        answer: 0,
        explain: 'Губы «у» + язык «и» без начального «й» дают чистый звук ü.'
      },
      {
        type: 'choice',
        prompt: 'Послушайте и выберите слог, в котором слышно чистое переднее «и»:',
        audio: 'xi1',
        options: ['xī (язык внизу, мягко)', 'shī (язык загнут, твёрдо «шы»)', 'sì (твёрдо «сы»)'],
        answer: 0,
        explain: 'После x звучит чистое переднее «и».'
      }
    ],
    quiz: [
      {
        prompt: 'Как звучит буква i в слогах shi, chi, zhi, zi, ci, si?',
        options: ['Как твёрдое продолжение согласной (ближе к «ы»)', 'Как мягкое русское «и»', 'Не читается совсем', 'Как «ю»'],
        correctIndex: 0,
        explain: 'Язык не двигается вперёд к обычному «и», остаётся твёрдым.'
      },
      {
        prompt: 'Как пишется одинокая гласная «u» в самом начале слога (без начального согласного)?',
        options: ['wu', 'yu', 'uu', 'bu'],
        correctIndex: 0,
        explain: 'Перед начальной u добавляется w → wu.'
      },
      {
        prompt: 'Какая пара слогов отличается ТОЛЬКО заменой гласного звука u на ü?',
        options: ['lù (дорога) / lǜ (зелёный)', 'bā / pā', 'zhī / jī', 'gē / hē'],
        correctIndex: 0,
        explain: 'lù содержит заднюю гласную u, а lǜ — переднюю огублённую ü.'
      },
      {
        prompt: 'В каком слове слышится характерная гласная e с языком глубоко сзади?',
        audio: 'he1',
        options: ['hē (пить)', 'hǎo (хорошо)', 'yī (один)', 'wǔ (пять)'],
        correctIndex: 0,
        explain: 'hē — чистый задний звук e.'
      },
      {
        prompt: 'Какая финаль образуется плавным загибом кончика языка вверх после гласной (без вибрации «р»)?',
        audio: 'er2',
        options: ['er', 'ü', 'uo', 'ang'],
        correctIndex: 0,
        explain: 'er — ретрофлексная гласная.'
      }
    ],
    summary: { learned: ['Произношение каждой из 6 простых гласных, твёрдого -i и er'] }
  },

  // УРОК 0.3: Губные (b, p, m, f) и альвеолярные (d, t, n, l) — КАЖДЫЙ отдельно!
  {
    id: 'b0-t3',
    blockId: 'block-0',
    sectionId: 'b0-s2',
    number: '0.3',
    title: 'Инициали 1–8: губные (b, p, m, f) и переднеязычные (d, t, n, l)',
    goal: 'Разобрать отдельно каждый из первых 8 согласных и освоить главный принцип китайской фонетики: придыхание вместо звонкости.',
    outcomes: [
      'Отчётливо отличать глухие непридыхательные b, d от взрывных p, t',
      'Правильно ставить органы речи для b, p, m, f, d, t, n, l'
    ],
    soundCards: [
      card({
        symbol: 'b',
        role: 'Губная инициаль · без придыхания',
        soundTitle: 'Спокойный глухой [p] (НЕ русское «б»!)',
        pronounce: 'Мягкое, спокойное, тихое «п» БЕЗ толчка воздуха и БЕЗ гудения голосовых связок.',
        organs: 'Губы плотно смыкаются и мягко размыкаются без ветра изо рта. Голосовые связки молчат.',
        watchOut: 'Русскому уху кажется похожим на «б», но приложите руку к горлу — вибрации связок быть не должно, а салфетка перед ртом висит неподвижно.',
        audioKey: 'bo1',
        examples: [{ py: 'bā', hanzi: '八', ru: 'восемь' }, { py: 'bàba', hanzi: '爸爸', ru: 'папа' }, { py: 'bēi', hanzi: '杯', ru: 'чашка' }],
        compare: { pair: 'b vs p', note: 'Оба глухие «п», но b — без воздуха, а p — с выстрелом воздуха.' }
      }),
      card({
        symbol: 'p',
        role: 'Губная инициаль · с придыханием',
        soundTitle: 'Взрывной глухой с придыханием [pʰ]',
        pronounce: 'Резкое «п» с мощным толчком воздуха («пх»). Сильнее русского обычного «п».',
        organs: 'Сначала накопите давление воздуха за плотно сжатыми губами, затем резко выпустите струю воздуха.',
        watchOut: 'Поднесите тонкую бумажку или ладонь ко рту: на «p» воздух ощутимо бьёт в ладонь.',
        audioKey: 'po1',
        examples: [{ py: 'pā', hanzi: '趴', ru: 'лежать на животе' }, { py: 'pà', hanzi: '怕', ru: 'бояться' }, { py: 'péngyou', hanzi: '朋友', ru: 'друг' }],
        compare: { pair: 'pā vs bā', note: 'Послушайте разницу взрыва воздуха в начале слога!' }
      }),
      card({
        symbol: 'm',
        role: 'Губная носовая инициаль',
        soundTitle: 'Носовой [m]',
        pronounce: 'Почти как обычное твёрдое русское «м».',
        organs: 'Губы сомкнуты полностью, воздух свободно выходит через нос.',
        watchOut: 'Перед гласными i/e не смягчайте «m» слишком сильно в русское мягкое «мь».',
        audioKey: 'mo1',
        examples: [{ py: 'mā', hanzi: '妈', ru: 'мама' }, { py: 'mǎ', hanzi: '马', ru: 'лошадь' }, { py: 'mén', hanzi: '门', ru: 'дверь' }],
        compare: { pair: 'm vs n', note: 'При «m» сомкнуты губы; при «n» работает кончик языка у верхних альвеол.' }
      }),
      card({
        symbol: 'f',
        role: 'Губно-зубная инициаль',
        soundTitle: 'Щелевой глухой [f]',
        pronounce: 'Чистый, чёткий русский звук «ф».',
        organs: 'Край верхних передних зубов мягко касается внутренней стороны нижней губы, пропуская струю воздуха.',
        watchOut: 'f никогда не соединяется с гласной i — не бывает финали fi в путунхуа.',
        audioKey: 'fo1',
        examples: [{ py: 'fā', hanzi: '发', ru: 'отправлять' }, { py: 'fàn', hanzi: '饭', ru: 'еда / рис' }, { py: 'fēi', hanzi: '飞', ru: 'летать' }],
        compare: { pair: 'f vs h', note: 'В «f» участвуют зубы и нижняя губа, в «h» — только задняя часть языка.' }
      }),
      card({
        symbol: 'd',
        role: 'Альвеолярная инициаль · без придыхания',
        soundTitle: 'Спокойный глухой [t] (НЕ русское «д»!)',
        pronounce: 'Мягкое глухое «т» без резкого выдоха и без голоса связок (чуть-чуть напоминает расслабленное «д»).',
        organs: 'Кончик языка упирается в бугорки прямо за верхними зубами (не в сами зубы, как в русском!) и мягко опускается.',
        watchOut: 'Держите лист бумаги у рта: он не должен дёрнуться на букве d.',
        audioKey: 'de1',
        examples: [{ py: 'dà', hanzi: '大', ru: 'большой' }, { py: 'dōu', hanzi: '都', ru: 'все' }, { py: 'duō', hanzi: '多', ru: 'много' }],
        compare: { pair: 'd vs t', note: 'Оба глухие: d — тихо без выдоха, t — мощный выдох.' }
      }),
      card({
        symbol: 't',
        role: 'Альвеолярная инициаль · с придыханием',
        soundTitle: 'Резкий глухой с придыханием [tʰ]',
        pronounce: 'Чёткое «т» с резким выстрелом воздуха («тх»).',
        organs: 'Кончик языка плотно прижат к бугоркам за верхними зубами; при размыкании выходит сильный поток воздуха.',
        watchOut: 'В слогах tiān, tīng не превращайте t в мягкое русское «ть» или «ч» — язык у альвеол!',
        audioKey: 'te1',
        examples: [{ py: 'tā', hanzi: '他', ru: 'он' }, { py: 'tài', hanzi: '太', ru: 'слишком' }, { py: 'tīng', hanzi: '听', ru: 'слушать' }],
        compare: { pair: 'tā vs dà', note: 'Вслушайтесь в резкий воздушный толчок в слоге tā.' }
      }),
      card({
        symbol: 'n',
        role: 'Альвеолярная носовая инициаль',
        soundTitle: 'Носовой передний [n]',
        pronounce: 'Чёткое русское «н», кончик языка слегка выше — на бугорках за зубами.',
        organs: 'Кончик языка прижат к бугоркам за верхними зубами, воздух идёт через нос.',
        watchOut: 'Только после n (и l) буква ü сохраняет две точки: nǚ (женщина) — не читайте это как «ну»!',
        audioKey: 'ne1',
        examples: [{ py: 'nǐ', hanzi: '你', ru: 'ты' }, { py: 'nǎ', hanzi: '哪', ru: 'который' }, { py: 'nǚ', hanzi: '女', ru: 'женщина' }],
        compare: { pair: 'n vs l', note: 'На n воздух идёт в нос (зажмите нос — звук оборвётся!), на l идёт мимо боков языка.' }
      }),
      card({
        symbol: 'l',
        role: 'Альвеолярная боковая инициаль',
        soundTitle: 'Чистый боковой [l]',
        pronounce: 'Среднее между русским твёрдым «л» и мягким «ль» — лёгкий, чистый европейский звук без тяжёлого русского призвука «ы».',
        organs: 'Кончик языка касается бугорков за верхними зубами, а бока языка опущены — воздух обходит по краям.',
        watchOut: 'Различайте сложные пары на конце или с гласной ü: lù (дорога) против lǜ (зелёный).',
        audioKey: 'le1',
        examples: [{ py: 'lái', hanzi: '来', ru: 'приходить' }, { py: 'lǎoshī', hanzi: '老师', ru: 'учитель' }, { py: 'lǜ', hanzi: '绿', ru: 'зелёный' }],
        compare: { pair: 'lái vs nǎi', note: 'При l рот не вибрирует в носу, при n — резонирует нос.' }
      })
    ],
    theory: [
      {
        heading: 'Придыхание — главный секрет первых согласных',
        paragraphs: [
          'В русском языке согласные различаются голосом («б» звонкий vs «п» глухой). В китайском голосовые связки на b/p и d/t НЕ участвуют вообще: оба звука глухие! Вся разница в выдохе: слоги b/d говорятся спокойно без выдоха, а p/t — с резкой воздушной струёй.'
        ]
      }
    ],
    examples: [
      { hanzi: '八 / 趴', py: 'bā / pā', ru: 'восемь / лежать', highlight: 'b (бумажка не шевелится) vs p (бумажка отлетает)', breakdown: [{ hanzi: '八', py: 'bā', ru: '8' }, { hanzi: '趴', py: 'pā', ru: 'лежать' }] },
      { hanzi: '大 / 他', py: 'dà / tā', ru: 'большой / он', highlight: 'd без выдоха vs t с резким выдохом', breakdown: [{ hanzi: '大', py: 'dà', ru: 'большой' }, { hanzi: '他', py: 'tā', ru: 'он' }] },
      { hanzi: '你 / 来', py: 'nǐ / lái', ru: 'ты / приходить', highlight: 'Носовой n vs боковой l', breakdown: [{ hanzi: '你', py: 'nǐ', ru: 'ты' }, { hanzi: '来', py: 'lái', ru: 'приходить' }] }
    ],
    remember: [
      'b и d — глухие без придыхания; p и t — с сильным толчком воздуха.',
      'После n и l пишется и читается ü с точками (nǚ, lǜ).',
      'l в китайском звучит светлее и легче, чем русское твёрдое «л».'
    ],
    mistakes: [
      {
        wrong: 'Включать звонкий голос на b/d как в русских «б»/«д».',
        right: 'Произносить глухо и расслабленно, почти как тихие «п/т» без ветра.',
        why: 'Звонкое гудение связок делает акцент тяжёлым и мешает различать пары.',
        tip: 'Положите палец на горло на слоге bā — вибрации быть не должно.'
      }
    ],
    exercises: [
      {
        type: 'choice',
        prompt: 'Послушайте два звука и определите, какой произнесён С СИЛЬНЫМ выдохом:',
        audio: 'pa1',
        options: ['pā (сильное придыхание)', 'bā (без придыхания)'],
        answer: 0,
        explain: 'В pā отчётливо слышен воздушный выброс.'
      },
      {
        type: 'choice',
        prompt: 'Какая согласная образует носовой звук, при котором воздух идёт через нос?',
        audio: 'ni3',
        options: ['n (как в nǐ)', 'd (как в dà)', 'l (как в lái)', 'f (как в fā)'],
        answer: 0,
        explain: 'm и n — носовые согласные.'
      }
    ],
    quiz: [
      {
        prompt: 'Чем китайский звук b отличается от звука p?',
        options: ['b — глухой без выдоха, p — с резким толчком воздуха', 'b — звонкий как русский «б»', 'Они звучат одинаково', 'p произносится через нос'],
        correctIndex: 0,
        explain: 'Придыхание — ключевой признак пары b/p и d/t.'
      },
      {
        prompt: 'Куда упирается кончик языка при d, t, n, l?',
        options: ['В альвеолярные бугорки за верхними зубами', 'Загибается к середине нёба', 'Прижат к нижним зубам', 'Упирается в нижнюю губу'],
        correctIndex: 0,
        explain: 'd, t, n, l — альвеолярные звуки.'
      },
      {
        prompt: 'Какой слог прозвучал на аудиозаписи?',
        audio: 'ta1',
        options: ['tā (с выдохом)', 'dà (без выдоха)', 'bā', 'mā'],
        correctIndex: 0,
        explain: 'tā начинается с яркого толчка воздуха.'
      },
      {
        prompt: 'После каких согласных из этой группы разрешается писать точки над ü?',
        options: ['n и l (nǚ, lǜ)', 'b и p', 'd и t', 'f и m'],
        correctIndex: 0,
        explain: 'Среди первых 8 инициалий с ü сочетаются только n и l.'
      },
      {
        prompt: 'С какой гласной НИКОГДА не сочетается инициаль f?',
        options: ['f + i не существует', 'f + u', 'f + a', 'f + ei'],
        correctIndex: 0,
        explain: 'В путунхуа нет слога fi.'
      }
    ],
    summary: { learned: ['8 первых согласных: b, p, m, f, d, t, n, l', 'Различение придыхательных и непридыхательных'] }
  },

  // УРОК 0.4: Велярные (g, k, h) и зубные свистящие (z, c, s)
  {
    id: 'b0-t4',
    blockId: 'block-0',
    sectionId: 'b0-s2',
    number: '0.4',
    title: 'Инициали 9–14: гортанные (g, k, h) и зубные свистящие (z, c, s)',
    goal: 'Разобрать по отдельности согласные g, k, h и первый свистящий ряд z, c, s с точной схемой положения языка.',
    outcomes: [
      'Отличать непридыхательное g от взрывного k и мягкого h',
      'Ставить плоский язык за зубами для точных z, c, s (и запомнить c = «ц»!)'
    ],
    interactiveWidget: 'articulation',
    soundCards: [
      card({
        symbol: 'g',
        role: 'Велярная инициаль · без придыхания',
        soundTitle: 'Глухое мягкое [k] (НЕ русское звонкое «г»!)',
        pronounce: 'Мягкое, тихое «к» без толчка воздуха и без голосового гудения (русскому уху похоже на мягкое глухое «г»).',
        organs: 'Задняя спинка языка поднимается и смыкается с мягким нёбом в глубине рта, затем спокойно отпускает воздух.',
        watchOut: 'Никогда не читается с гласными i или ü! Не бывает gi или gü.',
        audioKey: 'ge1',
        examples: [{ py: 'gē', hanzi: '哥', ru: 'старший брат' }, { py: 'guó', hanzi: '国', ru: 'страна' }, { py: 'gāo', hanzi: '高', ru: 'высокий' }],
        compare: { pair: 'g vs k', note: 'g — без выстрела воздуха; k — сильный выдох из глубины горла.' }
      }),
      card({
        symbol: 'k',
        role: 'Велярная инициаль · с придыханием',
        soundTitle: 'Сильный придыхательный [kʰ]',
        pronounce: 'Энергичное «к» с резким толчком воздуха из глубины гортани («кх»).',
        organs: 'Корень языка прижат к мягкому нёбу, воздух сдерживается и резко прорывается наружу.',
        watchOut: 'В слогах вроде kāfēi и kǒu придыхание отчётливо слышно перед гласной.',
        audioKey: 'ke1',
        examples: [{ py: 'kāfēi', hanzi: '咖啡', ru: 'кофе' }, { py: 'kǒu', hanzi: '口', ru: 'рот' }, { py: 'kàn', hanzi: '看', ru: 'смотреть' }],
        compare: { pair: 'kā vs gē', note: 'На k воздух бьёт в ладонь; на g ладонь остаётся сухой и спокойной.' }
      }),
      card({
        symbol: 'h',
        role: 'Велярная щелевая инициаль',
        soundTitle: 'Глубокое мягкое трение [x]',
        pronounce: 'Похоже на русское «х» в слове «хорошо», но звучит глубже, чище и мягче — без хриплого царапанья нёба.',
        organs: 'Корень языка приближается к мягкому нёбу, оставляя узкую щель для тёплого выдоха.',
        watchOut: 'Перед -o/-e не делайте слишком грубый звук; h не бывает перед i/ü.',
        audioKey: 'he1',
        examples: [{ py: 'hǎo', hanzi: '好', ru: 'хорошо' }, { py: 'hē', hanzi: '喝', ru: 'пить' }, { py: 'Hànyǔ', hanzi: '汉语', ru: 'китайский язык' }],
        compare: { pair: 'h vs k', note: 'Для «k» проход полностью закрывается, а затем рвётся; для «h» щель открыта плавно.' }
      }),
      card({
        symbol: 'z',
        role: 'Зубная свистящая · без придыхания',
        soundTitle: 'Глухое слитное [ts] (ближе к мягкому «цз» / твёрдое «дз»)',
        pronounce: 'Слитный, плоский звук без толчка воздуха — среднее между тихим «ц» и глухим «дз» (но связки молчат!).',
        organs: 'Кончик языка лежит плоско и упирается в заднюю стенку передних верхних или нижних зубов.',
        watchOut: 'НЕ читайте как русское звонкое «з»! В слоге zi гласная звучит как короткое «ы» — «цзы».',
        audioKey: 'zi1',
        examples: [{ py: 'zì', hanzi: '字', ru: 'иероглиф' }, { py: 'zài', hanzi: '在', ru: 'находиться' }, { py: 'zǎo', hanzi: '早', ru: 'утро' }],
        compare: { pair: 'z vs c', note: 'На «z» бумага перед ртом не двигается; на «c» — сдувается!' }
      }),
      card({
        symbol: 'c',
        role: 'Зубная свистящая · с придыханием',
        soundTitle: 'Резкий придыхательный [tsʰ] («ц»)',
        pronounce: 'Очень резкое, свистящее русское «ц» с мощным выдохом («цх»).',
        organs: 'Плоский кончик языка плотно касается передних зубов и резко выпускает узкую струю воздуха.',
        watchOut: 'Самая важная привычка: c в Pinyin — НИКОГДА не английская «к» или «с»! Cài = «цай», cì = «цы».',
        audioKey: 'ci1',
        examples: [{ py: 'cì', hanzi: '次', ru: 'раз' }, { py: 'cài', hanzi: '菜', ru: 'блюдо / овощи' }, { py: 'cuò', hanzi: '错', ru: 'ошибка' }],
        compare: { pair: 'zì vs cì vs sì', note: 'Тренируйте тройку на месте у зубов: без выдоха (zì) → выдох (cì) → свист (sì).' }
      }),
      card({
        symbol: 's',
        role: 'Зубная свистящая щелевая',
        soundTitle: 'Чистый свистящий [s]',
        pronounce: 'Ровный, твёрдый русский звук «с» (как в слове «сад», ни в коем случае не мягкое «сь»!).',
        organs: 'Плоский кончик языка подходит вплотную к краям передних зубов; воздух свистит ровно через щель.',
        watchOut: 'В слоге sì сохраняйте твёрдость: «сы», не «си».',
        audioKey: 'si1',
        examples: [{ py: 'sì', hanzi: '四', ru: 'четыре' }, { py: 'sān', hanzi: '三', ru: 'три' }, { py: 'suǒyǐ', hanzi: '所以', ru: 'поэтому' }],
        compare: { pair: 's vs x', note: 's — твёрдое зубное «с»; x — мягкое улыбчивое «сь» с языком внизу.' }
      })
    ],
    theory: [
      {
        heading: 'Почему важно проверить положение языка на z, c, s',
        paragraphs: [
          'На схеме ниже выберите первую вкладку «z / c / s»: язык лежит совершенно плоско у самых зубов, ничего не загибается вверх. Именно этим этот ряд отличается от следующих уроков (zh/ch/sh и j/q/x).'
        ]
      }
    ],
    examples: [
      { hanzi: '字 / 次 / 四', py: 'zì / cì / sì', ru: 'иероглиф / раз / четыре', highlight: 'Тройка z (нет выдоха) / c (выдох «ц») / s (свист «с»)', breakdown: [{ hanzi: '字', py: 'zì', ru: 'знак' }, { hanzi: '次', py: 'cì', ru: 'раз' }, { hanzi: '四', py: 'sì', ru: 'четыре' }] },
      { hanzi: '哥 / 喝 / 咖啡', py: 'gē / hē / kāfēi', ru: 'брат / пить / кофе', highlight: 'Велярные g (тихое к), h (мягкое х), k (выдох к)', breakdown: [{ hanzi: '哥', py: 'gē', ru: 'брат' }, { hanzi: '喝', py: 'hē', ru: 'пить' }, { hanzi: '咖啡', py: 'kāfēi', ru: 'кофе' }] }
    ],
    remember: [
      'g, k, h образуются у мягкого нёба и НИКОГДА не сочетаются с i и ü.',
      'c = всегда резкое «ц» с выдохом; z = без выдоха (не звонкое «з»!).',
      'Для z, c, s язык лежит плоско прямо за передними зубами.'
    ],
    mistakes: [
      {
        wrong: 'Читать 四 (sì) как «си», а 字 (zì) как звонкое «зи».',
        right: 'sì = твёрдое «сы», zì = глухое твёрдое «цзы».',
        why: 'Язык стоит плоско у зубов и не поднимает спинку к нёбу.',
        tip: 'После z, c, s буква i звучит как твёрдое «ы».'
      }
    ],
    exercises: [
      {
        type: 'choice',
        prompt: 'Как читается c в слоге cài (菜 — блюдо)?',
        audio: 'cai4',
        options: ['«цай» (резкое «ц» с выдохом)', '«кай»', '«сай»', '«чай»'],
        answer: 0,
        explain: 'Буква c в Pinyin всегда читается как «ц» с придыханием.'
      }
    ],
    quiz: [
      {
        prompt: 'Где располагается кончик языка при произнесении z, c, s?',
        options: ['Плоско у задней стенки передних зубов', 'Загнут вверх и назад к нёбу', 'Опущен глубоко вниз к корню', 'Зажат между губами'],
        correctIndex: 0,
        explain: 'z, c, s — переднеязычные зубные согласные.'
      },
      {
        prompt: 'Чем c отличается от z?',
        options: ['c произносится с сильным толчком воздуха («ц»), z — без придыхания', 'c звучит как «к»', 'z звучит как звонкое русское «з»', 'Нет разницы'],
        correctIndex: 0,
        explain: 'Оба глухие у зубов; разница — в резком выдохе на c.'
      },
      {
        prompt: 'Какие гласные НИКОГДА не идут после g, k, h?',
        options: ['i и ü', 'a и o', 'u и uo', 'ao и ou'],
        correctIndex: 0,
        explain: 'Велярные g, k, h не сочетаются с i и ü.'
      },
      {
        prompt: 'Послушайте и узнайте слог с придыханием:',
        audio: 'ci4',
        options: ['cì (резкое «цы»)', 'sì («сы»)', 'zì (без выдоха)', 'gē'],
        correctIndex: 0,
        explain: 'Прозвучал слог cì с резким выдохом.'
      },
      {
        prompt: 'Что означает слог kǒu (口)?',
        audio: 'kou3',
        options: ['Рот', 'Брат', 'Четыре', 'Пить'],
        correctIndex: 0,
        explain: '口 kǒu — рот.'
      }
    ],
    summary: { learned: ['Велярные g, k, h и зубные свистящие z, c, s по отдельности'] }
  },

  // УРОК 0.5: Ретрофлексные (zh, ch, sh, r)
  {
    id: 'b0-t5',
    blockId: 'block-0',
    sectionId: 'b0-s2',
    number: '0.5',
    title: 'Инициали 15–18: загнутые ретрофлексные (zh, ch, sh, r)',
    goal: 'Разобрать отдельно каждый из 4 «свёрнутых» звуков и научиться правильно загибать кончик языка к нёбу.',
    outcomes: [
      'Ставить кончик языка на бугорок за альвеолами',
      'Произносить нераскатистое китайское r (НЕ русское «р»)',
      'Отличать zh/ch/sh от плоских z/c/s'
    ],
    interactiveWidget: 'articulation',
    soundCards: [
      card({
        symbol: 'zh',
        role: 'Ретрофлексная инициаль · без придыхания',
        soundTitle: 'Твёрдый свёрнутый [ʈʂ] (глухое твёрдое «дж»)',
        pronounce: 'Твёрдый слитный звук без выдоха — средний между твёрдым «ч» и глухим «дж» (связки молчат, воздуха нет).',
        organs: 'Поднимите кончик языка и загните его чуть назад к твёрдому нёбу за бугорками верхних зубов.',
        watchOut: 'В слоге zhī звучит твёрдое «ы», НЕ русское «жи» или мягкое «чи»!',
        audioKey: 'zhi1',
        examples: [{ py: 'zhī', hanzi: '知', ru: 'знать' }, { py: 'Zhōngguó', hanzi: '中国', ru: 'Китай' }, { py: 'zhè', hanzi: '这', ru: 'это' }],
        compare: { pair: 'zh vs ch', note: 'Положение языка одинаковое наверху; на zh выдоха нет, на ch — мощный выдох.' }
      }),
      card({
        symbol: 'ch',
        role: 'Ретрофлексная инициаль · с придыханием',
        soundTitle: 'Твёрдый свёрнутый с выдохом [ʈʂʰ] (твёрдое «ч»)',
        pronounce: 'Глубокое, твёрдое «ч» (как будто смешивается «ч» и «тш») с сильным выстрелом воздуха.',
        organs: 'Язык загнут точно так же вверх-назад, как на zh, но воздух выталкивается резко.',
        watchOut: 'Русское «ч» всегда мягкое! В китайском ch — ТВЁРДОЕ! Слог chī звучит ближе к «чхы», чем к «чи».',
        audioKey: 'chi1',
        examples: [{ py: 'chī', hanzi: '吃', ru: 'есть' }, { py: 'chá', hanzi: '茶', ru: 'чай' }, { py: 'chē', hanzi: '车', ru: 'машина' }],
        compare: { pair: 'chī vs qī', note: 'chī — кончик наверх твёрдо («чхы»), qī — кончик вниз мягко («ци» с выдохом).' }
      }),
      card({
        symbol: 'sh',
        role: 'Ретрофлексная щелевая инициаль',
        soundTitle: 'Глубокий твёрдый [ʂ] (твёрдое «ш»)',
        pronounce: 'Густое, твёрдое, глубокое «ш» — чуть дальше и глубже, чем русское «ш».',
        organs: 'Загнутый вверх-назад кончик языка образует узкую щель у твёрдого нёба; губы слегка округлены вперёд.',
        watchOut: 'Не путайте с мягким x (xī = сь-и, shī = твёрдое ш-ы).',
        audioKey: 'shi1',
        examples: [{ py: 'shī', hanzi: '师', ru: 'мастер / учитель' }, { py: 'shū', hanzi: '书', ru: 'книга' }, { py: 'shuǐ', hanzi: '水', ru: 'вода' }],
        compare: { pair: 'shān vs xiān', note: 'shān (гора) с загнутым языком против мягкого xiān (сначала).' }
      }),
      card({
        symbol: 'r',
        role: 'Ретрофлексный сонант',
        soundTitle: 'Звонкий нераскатистый [ʐ] (НЕ русское «р»!)',
        pronounce: 'Без вибрации! Напоминает английское r, но язык ближе к небу — получается мягкое жужжащее «ж + r».',
        organs: 'Язык загнут ТОЧНО в той же верхней позиции, что и для sh, только включаются голосовые связки без вибрации кончика.',
        watchOut: 'Если кончик языка дрожит как «р-р-р» — это главная ошибка русского акцента. В китайском кончик неподвижен!',
        audioKey: 'ri4',
        examples: [{ py: 'rì', hanzi: '日', ru: 'день / солнце' }, { py: 'rén', hanzi: '人', ru: 'человек' }, { py: 'rè', hanzi: '热', ru: 'горячий' }],
        compare: { pair: 'rì vs sì', note: 'На схеме вверху посмотрите вкладку zh/ch/sh/r — r делается на потолке рта, а не у зубов.' }
      })
    ],
    theory: [
      {
        heading: 'Главный секрет: одно положение языка для всех четырёх звуков',
        paragraphs: [
          'Звуки zh, ch, sh, r объединены в один ряд, потому что кончик языка во всех четырёх случаях загнут вверх и назад (по-научному «ретрофлексные»). На схеме ниже переключитесь на вторую вкладку «zh / ch / sh / r».'
        ]
      }
    ],
    examples: [
      { hanzi: '知 / 吃 / 师 / 日', py: 'zhī / chī / shī / rì', ru: 'знать / есть / учитель / день', highlight: 'Все 4 звука с загнутым кончиком языка', breakdown: [{ hanzi: '知', py: 'zhī', ru: 'знать' }, { hanzi: '吃', py: 'chī', ru: 'есть' }, { hanzi: '师', py: 'shī', ru: 'мастер' }, { hanzi: '日', py: 'rì', ru: 'день' }] },
      { hanzi: '热茶 / 热水', py: 'rè chá / rè shuǐ', ru: 'горячий чай / горячая вода', highlight: 'Связки ретрофлексных r, ch, sh', breakdown: [{ hanzi: '热', py: 'rè', ru: 'горячий' }, { hanzi: '茶', py: 'chá', ru: 'чай' }, { hanzi: '水', py: 'shuǐ', ru: 'вода' }] }
    ],
    remember: [
      'zh, ch, sh, r — язык загнут вверх-назад к твёрдому нёбу.',
      'В русском языке «ч» мягкое, а китайское ch — ТВЁРДОЕ.',
      'Китайское r никогда не вибрирует как русское раскатистое «р»!'
    ],
    mistakes: [
      {
        wrong: 'Произносить 人 (rén) с вибрирующим русским «рэн» и 吃 (chī) как мягкое «чи».',
        right: 'Загнуть кончик языка наверх без дрожания: «ж-рэн» (человек) и твёрдое «чхы» (есть).',
        why: 'Русская артикуляция «ч» мягкая и передняя, а «р» — дрожащая; обе неверны для китайских ретрофлексов.',
        tip: 'Почувствуйте один бугорок на нёбе и скажите из одной точки zh — ch — sh — r подряд.'
      }
    ],
    exercises: [
      {
        type: 'choice',
        prompt: 'Как нужно произносить китайское r (например, в 人 rén — человек)?',
        audio: 'ren2',
        options: ['Кончик языка загнут наверх без дрожания (среднее между англ. r и «ж»)', 'Раскатистым русским «р-р-р»', 'Как английское l', 'Через нос'],
        answer: 0,
        explain: 'В китайском r нет дрожания кончика языка.'
      }
    ],
    quiz: [
      {
        prompt: 'Где находится кончик языка при звуках zh, ch, sh, r?',
        options: ['Загнут вверх и назад к твёрдому нёбу', 'Упирается вниз за нижние зубы', 'Лежит плоско у передних зубов', 'Зажат губами'],
        correctIndex: 0,
        explain: 'Ретрофлексные согласные произносятся загнутым назад кончиком языка.'
      },
      {
        prompt: 'Какой слог звучит с резким придыханием (выдохом)?',
        audio: 'chi1',
        options: ['chī (есть)', 'zhī (знать)', 'rì (день)', 'sì (четыре)'],
        correctIndex: 0,
        explain: 'ch — придыхательный звук в паре с zh.'
      },
      {
        prompt: 'Почему русское мягкое «ч» не подходит для китайского слога chī?',
        options: ['Китайское ch — твёрдое с языком наверху, и i после него звучит ближе к «ы»', 'Потому что ch читается как «ш»', 'В ch нет голоса', 'После ch ставится пауза'],
        correctIndex: 0,
        explain: 'ch — твёрдая аффриката с апикальной гласной.'
      },
      {
        prompt: 'Что произойдёт, если на китайском r вы расслабите кончик и уберёте раскат, оставив голос вверху?',
        options: ['Получится правильный звук r (как в 日 rì и 热 rè)', 'Получится слог s', 'Получится носовой n', 'Звук исчезнет'],
        correctIndex: 0,
        explain: 'Именно отсутствие вибрации делает r естественным.'
      },
      {
        prompt: 'Какая комбинация в путунхуа НЕ существует?',
        options: ['zh + ü / ch + ü / sh + ü', 'zh + u / sh + u', 'zh + a / ch + a', 'r + en / r + e'],
        correctIndex: 0,
        explain: 'Ретрофлексы не соединяются с огублённой ü.'
      }
    ],
    summary: { learned: ['Отдельно все 4 ретрофлексных звука zh, ch, sh, r'] }
  },

  // УРОК 0.6: Палатальные j, q, x и сравнение 3 рядов
  {
    id: 'b0-t6',
    blockId: 'block-0',
    sectionId: 'b0-s2',
    number: '0.6',
    title: 'Инициали 19–21: мягкие палатальные (j, q, x) и три ряда шипящих',
    goal: 'Отдельно освоить мягкие согласные j, q, x, правила отсутствия точек над ü после них и научиться уверенно различать z/c/s, zh/ch/sh и j/q/x.',
    outcomes: [
      'Свободно произносить j, q, x с опущенным за нижние зубы кончиком языка',
      'Всегда читать u как ü после j, q, x',
      'Сравнивать на слух и в речи все три ряда шипящих'
    ],
    interactiveWidget: 'articulation',
    soundCards: [
      card({
        symbol: 'j',
        role: 'Палатальная инициаль · без придыхания',
        soundTitle: 'Мягкий улыбчивый [tɕ] («тьсь / мягкое цз»)',
        pronounce: 'Очень мягкий слитный звук между «ть» и «сь» без выдоха (близко к мягкому «цзи», но без звонкости).',
        organs: 'ВАЖНО: кончик языка прижат ВНИЗ к задней стенке нижних зубов! Вверх к нёбу поднимается только середина языка. Губы растянуты в лёгкой улыбке.',
        watchOut: 'НЕ читайте как русское звонкое «дж» и не опускайте язык как в английском «j»! Слоги: ji, ju (читается как jü!).',
        audioKey: 'ji1',
        examples: [{ py: 'jī', hanzi: '鸡', ru: 'курица' }, { py: 'jiā', hanzi: '家', ru: 'дом / семья' }, { py: 'jiǔ', hanzi: '九', ru: 'девять' }, { py: 'jū', hanzi: '居', ru: 'жить' }],
        compare: { pair: 'j vs q', note: 'Кончик языка у обоих внизу за зубами, но на j выдоха нет, а на q — резкий выдох.' }
      }),
      card({
        symbol: 'q',
        role: 'Палатальная инициаль · с придыханием',
        soundTitle: 'Мягкий улыбчивый с выдохом [tɕʰ] («тьсь» с ветром)',
        pronounce: 'Тот же мягкий звук с языком внизу, но с сильным придыханием — похоже на очень мягкое «ц»/«тьсь» с выдохом.',
        organs: 'Кончик языка крепко упирается в нижние зубы; средняя часть языка смыкается с твёрдым нёбом и резко выпускает воздух.',
        watchOut: 'Никогда не читайте «кью» или «к»! И после q буква u ВСЕГДА звучит как ü: 去 qù читается мягко «тюь»!',
        audioKey: 'qi1',
        examples: [{ py: 'qī', hanzi: '七', ru: 'семь' }, { py: 'qù', hanzi: '去', ru: 'идти' }, { py: 'qǐng', hanzi: '请', ru: 'пожалуйста' }],
        compare: { pair: 'qī vs chī', note: 'qī — кончик языка внизу, губы в улыбке; chī — кончик наверху, твёрдо.' }
      }),
      card({
        symbol: 'x',
        role: 'Палатальная щелевая инициаль',
        soundTitle: 'Мягкий щелевой [ɕ] (мягкое «сь»)',
        pronounce: 'Нежный мягкий звук — чище, чем русское «сь» в «синий», и легче, чем русское «щ» (губы вперёд вытягивать НЕ нужно).',
        organs: 'Кончик языка опущен к нижним зубам, спинка языка высоко поднята, оставляя узкую плоскую щель.',
        watchOut: 'Никогда не читайте «кс»! В сочетаниях x + u буква u читается как ü (xué — учиться).',
        audioKey: 'xi1',
        examples: [{ py: 'xī', hanzi: '西', ru: 'запад' }, { py: 'xièxie', hanzi: '谢谢', ru: 'спасибо' }, { py: 'xiǎo', hanzi: '小', ru: 'маленький' }],
        compare: { pair: 'xī vs shī vs sì', note: 'Сравните 3 свистящих: мягкое xī (вниз) / твёрдое shī (наверх) / зубное sì (у зубов).' }
      })
    ],
    theory: [
      {
        heading: 'Секрет трёх рядов согласных за 10 секунд',
        paragraphs: [
          '1) z / c / s — кончик языка ПЛОСКО У ЗУБОВ.\n2) zh / ch / sh / r — кончик языка ЗАГНУТ ВВЕРХ к нёбу.\n3) j / q / x — кончик языка СПРЯТАН ВНИЗ за нижние зубы, спинка вверх, губы чуть улыбаются.',
          'Проверьте третью вкладку «j / q / x» на схеме ниже и запомните орфографическое правило: j, q, x сочетаются ТОЛЬКО с финалями на i или на ü (причём две точки над ü всегда убираются!).'
        ]
      }
    ],
    examples: [
      { hanzi: '鸡 / 七 / 西', py: 'jī / qī / xī', ru: 'курица / семь / запад', highlight: 'j (нет выдоха), q (выдох), x (мягкое «сь»)', breakdown: [{ hanzi: '鸡', py: 'jī', ru: 'курица' }, { hanzi: '七', py: 'qī', ru: 'семь' }, { hanzi: '西', py: 'xī', ru: 'запад' }] },
      { hanzi: '去 / 居 / 需', py: 'qù / jū / xū', ru: 'идти / жить / требоваться', highlight: 'u после j/q/x всегда звучит как ü', breakdown: [{ hanzi: '去', py: 'qù', ru: 'идти' }, { hanzi: '居', py: 'jū', ru: 'жить' }, { hanzi: '需', py: 'xū', ru: 'нуждаться' }] },
      { hanzi: '四 / 师 / 西', py: 'sì / shī / xī', ru: 'четыре / учитель / запад', highlight: 'Сравнение 3 рядов: s (у зубов) / sh (вверх) / x (вниз)', breakdown: [{ hanzi: '四', py: 'sì', ru: '4' }, { hanzi: '师', py: 'shī', ru: 'учитель' }, { hanzi: '西', py: 'xī', ru: 'запад' }] }
    ],
    remember: [
      'При j, q, x кончик языка ВСЕГДА лежит внизу за нижними зубами.',
      'Слоги ju, qu, xu пишутся с u, но произносятся только со звуком ü (jü, qü, xü).',
      'Никогда не читайте j, q, x как английские «дж, кью, кс».'
    ],
    mistakes: [
      {
        wrong: 'Читать 去 (qù) как «ку» или 谢谢 (xièxie) как «ксе-ксе».',
        right: 'qù = мягкое выдохнутое «тюь», xièxie = «сье-сье».',
        why: 'q — мягкая придыхательная согласная, x — мягкое «сь», а после обеих спрятано ü/i.',
        tip: 'Улыбнитесь уголками губ и спрячьте кончик языка вниз!'
      }
    ],
    exercises: [
      {
        type: 'choice',
        prompt: 'Как звучит буква u в слоге 去 (qù)?',
        audio: 'qu4',
        options: ['Как ü (губы трубочкой + язык «и»)', 'Как русское «у»', 'Как «о»', 'Не читается'],
        answer: 0,
        explain: 'После j, q, x, y любая u — это скрытая ü.'
      },
      {
        type: 'choice',
        prompt: 'Сравните два звука на слух: выберите МЯГКИЙ палатальный (кончик языка внизу):',
        audio: 'qi1',
        options: ['qī (семь — язык за нижними зубами)', 'chī (есть — язык загнут наверх)'],
        answer: 0,
        explain: 'qī — мягкий палатальный, chī — твёрдый ретрофлекс.'
      }
    ],
    quiz: [
      {
        prompt: 'Куда спрятан кончик языка при звуках j, q, x?',
        options: ['Вниз за нижние зубы', 'Загнут вверх к нёбу', 'Между губами', 'Вибрирует'],
        correctIndex: 0,
        explain: 'При палатализации кончик языка прижат к нижним зубам, поднимается спинка языка.'
      },
      {
        prompt: 'Какая комбинация возможна с j, q, x?',
        options: ['Только с i и ü (ju, qu, xu, ji, qi, xi)', 'С твёрдым a и e (ja, qe)', 'Только с о', 'С любой гласной'],
        correctIndex: 0,
        explain: 'j, q, x сочетаются исключительно с рядом i и ü.'
      },
      {
        prompt: 'Как правильно прочитать слово 谢谢 (xièxie)?',
        audio: '谢谢',
        options: ['мягко «сье-сье»', '«ксе-ксе»', '«ше-ше»', '«це-це»'],
        correctIndex: 0,
        explain: 'x даёт мягкий щелевой «сь» без твёрдого «ш» или «к».'
      },
      {
        prompt: 'Выберите слог из зубного ряда (плоский язык у зубов):',
        options: ['sì', 'xī', 'qī', 'zhī'],
        correctIndex: 0,
        explain: 'sì относится к зубному ряду z/c/s.'
      },
      {
        prompt: 'Послушайте и определите звук:',
        audio: 'ji1',
        options: ['jī (мягкое без выдоха)', 'qī (мягкое с выдохом)', 'chī (твёрдое с выдохом)', 'zì'],
        correctIndex: 0,
        explain: 'jī произносится мягко без толчка воздуха.'
      }
    ],
    summary: { learned: ['Все 21 инициали путунхуа полностью изучены!', 'Разница между 3 рядами: z/c/s, zh/ch/sh/r, j/q/x'] }
  },

  // УРОК 0.7: Составные финали (ai, ei, ao, ou, ia, ie, ua, uo, üe, iao, iu, uai, ui)
  {
    id: 'b0-t7',
    blockId: 'block-0',
    sectionId: 'b0-s3',
    number: '0.7',
    title: 'Составные финали (复韵母): дифтонги, трифтонги и сокращения -iu, -ui',
    goal: 'Освоить все составные гласные окончания: нисходящие, восходящие, тройные и их главные орфографические сокращения.',
    outcomes: [
      'Плавно произносить ai, ei, ao, ou, ia, ie, ua, uo, üe, iao, uai',
      'Правильно расшифровывать и читать сокращения iu (iou) и ui (uei)'
    ],
    soundCards: [
      card({
        symbol: 'ai / ei',
        role: 'Нисходящие дифтонги',
        soundTitle: 'Плавный скользящий переход [ai] и [ei]',
        pronounce: 'Первая гласная чёткая и долгая, вторая — лёгкое плавное скольжение к [i] (НЕ резкое русское «й» в словах «май/пей»!).',
        organs: 'Начните широко на a / средне на e, плавно поднимите спинку языка вверх к i без напряжения.',
        watchOut: 'Если в конце слышится твёрдый согласный «й» как в русском «дай!», смягчите конец в гласную и.',
        audioKey: 'ai1',
        examples: [{ py: 'ài', hanzi: '爱', ru: 'любить' }, { py: 'lái', hanzi: '来', ru: 'приходить' }, { py: 'bēi', hanzi: '杯', ru: 'чашка' }, { py: 'měi', hanzi: '美', ru: 'красивый' }],
        compare: { pair: 'ai vs ei', note: 'ai начинается широко («ааи»), ei начинается со среднего «ээи».' }
      }),
      card({
        symbol: 'ao / ou',
        role: 'Нисходящие округлые дифтонги',
        soundTitle: 'Открытый переход [ɑʊ] и округлый [oʊ]',
        pronounce: 'ao — плавное «ао/ау» (в конце губы округляются к u/o); ou — глубокое «оу».',
        organs: 'Для ao рот сначала открыт широко на a, затем губы плавно сводятся в кружок; для ou губы уже округлены с начала.',
        watchOut: 'Не распадайте ao на два отдельных слога (hǎo — один слитный тон!).',
        audioKey: 'hao3',
        examples: [{ py: 'hǎo', hanzi: '好', ru: 'хорошо' }, { py: 'lǎo', hanzi: '老', ru: 'старый' }, { py: 'kǒu', hanzi: '口', ru: 'рот' }, { py: 'dōu', hanzi: '都', ru: 'все' }],
        compare: { pair: 'hǎo vs kǒu', note: 'В hǎo начало — чистое открытое а; в kǒu начало сразу округлённое о.' }
      }),
      card({
        symbol: 'ia / ie / ua / uo / üe',
        role: 'Восходящие дифтонги',
        soundTitle: 'Короткий скользящий старт + яркий конец',
        pronounce: 'Первая гласная (i, u, ü) звучит кратко как лёгкий мостик, основное ударение и тон ложатся на вторую гласную (a, o, e)!',
        organs: 'Для uo губы вытянуты в трубочку и быстро раскрываются к o; для üe губы «у», язык «и», затем раскрывается к чистому светлому «э».',
        watchOut: 'После мягких j/q/x/y в слоге üe точки убираются (jue, que, xue, yue), но старт всё равно только через звук ü! Без инициали i → y, u → w (ya, ye, wa, wo, yue).',
        audioKey: 'wo1',
        examples: [{ py: 'jiā', hanzi: '家', ru: 'дом' }, { py: 'xiè', hanzi: '谢', ru: 'спасибо' }, { py: 'huā', hanzi: '花', ru: 'цветок' }, { py: 'guó', hanzi: '国', ru: 'страна' }, { py: 'yuè', hanzi: '月', ru: 'месяц' }],
        compare: { pair: 'ie vs üe', note: 'В ie (xiè) губы растянуты ровно; в üe (yuè, xué) губы на старте собраны трубочкой!' }
      }),
      card({
        symbol: 'iao / uai',
        role: 'Тройные финали (трифтонги)',
        soundTitle: 'Единое движение из 3 гласных',
        pronounce: 'Короткий вход (i или u) → сильная яркая середина (a) → мягкий выход (o или i). Всё пропевается как один слитный слог.',
        organs: 'Рот быстро меняется: узкий старт → широкое а → узкий финиш.',
        watchOut: 'Везде внутри iao и uai ударение и знак тона ставится на открытую a (xiǎo, kuài).',
        audioKey: 'xiao3',
        examples: [{ py: 'xiǎo', hanzi: '小', ru: 'маленький' }, { py: 'jiào', hanzi: '叫', ru: 'звать' }, { py: 'kuài', hanzi: '快', ru: 'быстрый' }],
        compare: { pair: 'xiǎo vs hǎo', note: 'В xiǎo перед ǎo добавляется мягкий короткий мостик i.' }
      }),
      card({
        symbol: 'iu (iou) / ui (uei)',
        role: 'Сокращённые трифтонги',
        soundTitle: 'Скрытая середина «о / е» после согласных',
        pronounce: 'Когда перед iou и uei стоит начальная согласная, букву посередине в Pinyin НЕ пишут (пишут -iu и -ui), но лёгкий призвук «o / e» внутри всё равно слышен — особенно в 3-м и 4-м тоне (liù ≈ лиоу, shuǐ ≈ шуэй)!',
        organs: 'Для iu (l + iou): начните с i, проскользите чуть через округление o и закончите u. Для ui (sh + uei): трубочка u → лёгкое e → мягкое i.',
        watchOut: 'ГЛАВНОЕ ПРАВИЛО ТОНА: в парах -iu и -ui знак тона ВСЕГДА ставится над ПОСЛЕДНЕЙ буквой (liù, jiǔ, shuǐ, duì)!',
        audioKey: 'shui3',
        examples: [{ py: 'liù', hanzi: '六', ru: 'шесть' }, { py: 'jiǔ', hanzi: '九', ru: 'девять' }, { py: 'shuǐ', hanzi: '水', ru: 'вода' }, { py: 'duì', hanzi: '对', ru: 'верно' }],
        compare: { pair: 'you vs liu / wei vs shui', note: 'Без согласной пишется полностью: you, wei. С согласной сокращается: liu, shui!' }
      })
    ],
    theory: [
      {
        heading: 'Как читать несколько гласных подряд без сломов',
        paragraphs: [
          'В русском языке две гласные рядом часто распадаются на два слога («по-э-ма»). В китайском составные финали звучат как один плавный перелив от одной позы губ к другой внутри ОДНОГО тона.'
        ]
      }
    ],
    examples: [
      { hanzi: '六 / 九 / 水', py: 'liù / jiǔ / shuǐ', ru: 'шесть / девять / вода', highlight: 'Сокращения -iu и -ui с тоном на последней букве', breakdown: [{ hanzi: '六', py: 'liù', ru: '6' }, { hanzi: '九', py: 'jiǔ', ru: '9' }, { hanzi: '水', py: 'shuǐ', ru: 'вода' }] },
      { hanzi: '月 / 学', py: 'yuè / xué', ru: 'месяц / учиться', highlight: 'Финаль üe без точек после y и x', breakdown: [{ hanzi: '月', py: 'yuè', ru: 'луна/месяц' }, { hanzi: '学', py: 'xué', ru: 'учиться' }] }
    ],
    remember: [
      'Без согласной в начале пишется you и wei; с согласной сокращается до -iu и -ui.',
      'В -iu и -ui знак тона всегда ставится над последней буквой (liù, shuǐ).',
      'Тройные и составные финали всегда звучат как один слитный слог.'
    ],
    mistakes: [
      {
        wrong: 'Читать 六 (liù) как простое русское «лю».',
        right: 'Слышать лёгкий оттенок «о/у» внутри — мягкое «ли-оу».',
        why: 'Запись -iu — это лишь сокращение полной финали iou.',
        tip: 'Помните: без согласной тот же финал пишется you (есть 有 yǒu).'
      }
    ],
    exercises: [
      {
        type: 'choice',
        prompt: 'От какой полной финали образовано сокращение -ui (например, в 水 shuǐ)?',
        audio: 'shui3',
        options: ['uei', 'uai', 'iu', 'ie'],
        answer: 0,
        explain: 'uei после согласного пишется как -ui (sh + uei → shui).'
      }
    ],
    quiz: [
      {
        prompt: 'Над какой буквой правильно ставится знак тона в слогах jiǔ (9) и duì (верно)?',
        options: ['Всегда над второй (последней): u в iu и i в ui', 'Над первой буквой (jǐu)', 'Над согласной', 'Без знака тона'],
        correctIndex: 0,
        explain: 'Специальное правило Pinyin для -iu и -ui: знак тона ставится на последней букве.'
      },
      {
        prompt: 'Как записывается финаль ie без начального согласного?',
        options: ['ye', 'ie', 'we', 'yue'],
        correctIndex: 0,
        explain: 'Начальное i в составе ie заменяется на y → ye.'
      },
      {
        prompt: 'Какая гласная скрыта в слоге xué (学 — учиться)?',
        audio: 'xue2',
        options: ['üe (губы «у», затем светлое «э»)', 'обычное u + e', 'ai', 'ou'],
        correctIndex: 0,
        explain: 'После x пишется u без точек, но произносится финаль üe.'
      },
      {
        prompt: 'Послушайте и выберите слово с финалью -iu:',
        audio: 'liu4',
        options: ['liù (шесть)', 'lǎo (старый)', 'kǒu (рот)', 'kuài (быстро)'],
        correctIndex: 0,
        explain: 'Прозвучал слог liù (6).'
      },
      {
        prompt: 'Почему в слоге huā (花 — цветок) ударение падает на гласную a, а не на u?',
        options: ['В группе u + a/o главным громким центром является конечная гласная, а u — короткий вход', 'u вообще не произносится', 'a — это тон', 'Так принято только в песнях'],
        correctIndex: 0,
        explain: 'В восходящих дифтонгах i/u выступают коротким переходом.'
      }
    ],
    summary: { learned: ['Все 13+ составных финалей, трифтонги и правило -iu / -ui'] }
  },

  // УРОК 0.8: Носовые финали (-n vs -ng)
  {
    id: 'b0-t8',
    blockId: 'block-0',
    sectionId: 'b0-s3',
    number: '0.8',
    title: 'Носовые финали (鼻韵母): переднее -n против глубокого -ng',
    goal: 'Разобрать все переднеязычные и заднеязычные носовые окончания (an/ang, en/eng, in/ing, ong/iong, ian/iang, uan/uang, un/ün) и услышать их разницу.',
    outcomes: [
      'Отличать переднее -n (кончик языка вверху) от заднего -ng (резонанс у мягкого нёба)',
      'НЕ произносить чёткое русское «г» в конце слов на -ng',
      'Правильно читать ian (близко к «янь/иэнь») и ong («унг»)'
    ],
    soundCards: [
      card({
        symbol: 'an / ang',
        role: 'Носовая пара · -n против -ng',
        soundTitle: 'Светлое переднее [an] vs глубокое [ɑŋ]',
        pronounce: 'an — открытый русский «а» + чёткое переднее «н». ang — гласная звучит глубже, назад (чуть темнее «о/а»), и уходит в глубокий носовой резонанс БЕЗ чёткого «г»!',
        organs: 'Для an: кончик языка поднимается к альвеолам за верхними зубами. Для ang: кончик языка лежит НЕПОДВИЖНО ВНИЗУ, а корень языка сзади перекрывает поток.',
        watchOut: 'Самая грубая ошибка — произносить взрывное русское «г» в слове bāng («банг»). Буква g здесь только знак того, что нос резонирует глубоко сзади!',
        audioKey: 'an1',
        examples: [{ py: 'sān', hanzi: '三', ru: 'три' }, { py: 'hàn', hanzi: '汉', ru: 'хань' }, { py: 'bāng', hanzi: '帮', ru: 'помогать' }, { py: 'shàng', hanzi: '上', ru: 'верх' }],
        compare: { pair: 'sān vs bāng', note: 'Подержите кончик языка внизу: на sān он сам рвётся наверх, на bāng — лежит на дне!' }
      }),
      card({
        symbol: 'en / eng',
        role: 'Носовая пара · -n против -ng',
        soundTitle: 'Переднее [ən] vs глубокое носовое [əŋ]',
        pronounce: 'en — похоже на короткое «эн». eng — глубокое «э» резонирует в носу далеко сзади, призвук между «эн» и «ын» в нос.',
        organs: 'На en кончик языка касается альвеол; на eng кончик языка отдыхает внизу, задняя спинка поднята к нёбу.',
        watchOut: 'Встречается в самых частых словах: rén (человек), mén (дверь), péngyou (друг).',
        audioKey: 'en1',
        examples: [{ py: 'rén', hanzi: '人', ru: 'человек' }, { py: 'mén', hanzi: '门', ru: 'дверь' }, { py: 'péngyou', hanzi: '朋友', ru: 'друг' }, { py: 'lěng', hanzi: '冷', ru: 'холодный' }],
        compare: { pair: 'rén vs péng', note: 'Вслушайтесь в глубокий задний резонанс в péng (朋友).' }
      }),
      card({
        symbol: 'in / ing',
        role: 'Носовая пара · -n против -ng',
        soundTitle: 'Узкое переднее [in] vs резонансное [iŋ]',
        pronounce: 'in — чистое короткое «ин». ing — чуть глубже и протяжнее, в нос («иин»), без твёрдого «г».',
        organs: 'Для in кончик языка поднимается вперёд; для ing задняя часть языка смыкается с мягким нёбом.',
        watchOut: 'Разница решает смысл: jīn (золото/сегодня) ≠ jīng (столица Пекин Běijīng), xìn (письмо) ≠ xìng (фамилия).',
        audioKey: 'yin1',
        examples: [{ py: 'jīn', hanzi: '今', ru: 'сегодня' }, { py: 'tīng', hanzi: '听', ru: 'слушать' }, { py: 'qǐng', hanzi: '请', ru: 'пожалуйста' }],
        compare: { pair: 'yin vs ying', note: 'Послушайте два близких слова: tīng (слушать — ing) против xīn (сердце — in).' }
      }),
      card({
        symbol: 'ong / iong',
        role: 'Задненосовая финаль',
        soundTitle: 'Округлое глубокое [uŋ / yŋ] («ун»)',
        pronounce: 'Звучит ближе к глубокому носовому «ун» (не «онг»!), а iong — мягкое носовое «юн».',
        organs: 'Губы округлены как на u, корень языка сзади смыкается с мягким нёбом.',
        watchOut: 'Не читайте слово 中国 Zhōngguó как «Чжонг» с твёрдой «г» — мягко уводите в нос «Чжуун»!',
        audioKey: 'zhong1',
        examples: [{ py: 'zhōng', hanzi: '中', ru: 'середина' }, { py: 'dōng', hanzi: '东', ru: 'восток' }, { py: 'yòng', hanzi: '用', ru: 'использовать' }],
        compare: { pair: 'ong vs eng', note: 'В ong губы округлены в кружок «у»; в eng губы расслаблены.' }
      }),
      card({
        symbol: 'ian / iang & uan / uang',
        role: 'Составные носовые',
        soundTitle: 'Важный секрет звука ian («иэнь») и трио с i/u',
        pronounce: 'В финале ian буква a звучит светло и узко — примерно как «иэнь / янь» (Например, tiān ≈ «тиэнь», jiàn ≈ «цзиэнь»)! А в iang буква a остаётся глубокой широкой («янг»)! То же самое: uan («уань») против глубокого uang («уанг»)!',
        organs: 'Переключайтесь между широким открытым «а» перед -ng и более узким перед -n.',
        watchOut: 'Начинающие часто читают 天 tiān с широким «тянь» вместо более узкого китайского [tʰjɛn] — ориентируйтесь на аудио!',
        audioKey: 'tian1',
        examples: [{ py: 'tiān', hanzi: '天', ru: 'день / небо' }, { py: 'xiǎng', hanzi: '想', ru: 'хотеть / думать' }, { py: 'huān', hanzi: '欢', ru: 'радостный' }, { py: 'chuáng', hanzi: '床', ru: 'кровать' }],
        compare: { pair: 'tian1 vs xiang3', note: 'tian — светлое узкое окончание -n; xiang — глубокое широкое -ng!' }
      }),
      card({
        symbol: 'un (uen) / ün',
        role: 'Передние носовые с u/ü',
        soundTitle: 'Сокращение -un и огублённый -ün',
        pronounce: 'С согласной uen сокращается до -un (как «уэнь/унь»: chūn, wèn). ün звучит через губы «у» + язык «и» + «н» (и после j/q/x/y точки пропадают: yún, jūn, qún)!',
        organs: 'Кончик языка заканчивает звук на бугорках за верхними зубами (переднее n).',
        watchOut: 'Знак тона в -un и -ün ставится над u: wèn (спрашивать), jūn, yún.',
        audioKey: 'yun2',
        examples: [{ py: 'wèn', hanzi: '问', ru: 'спрашивать' }, { py: 'chūn', hanzi: '春', ru: 'весна' }, { py: 'yún', hanzi: '云', ru: 'облако' }],
        compare: { pair: 'wen vs yun', note: 'wèn начинается с обычного «у», yún — через огублённую «юь» (y + ün).' }
      })
    ],
    theory: [
      {
        heading: 'Две группы носовых окончаний: «кончик вверх» против «корень назад»',
        paragraphs: [
          'Все 16 носовых финалей делятся на -n (кончик языка поднимается вперёд) и -ng (кончик языка остаётся внизу, резонирует корень языка сзади). Запомните раз и навсегда: букву «g» в -ng как отдельный звук «гэ» произносить НЕЛЬЗЯ.'
        ]
      }
    ],
    examples: [
      { hanzi: '三 / 帮', py: 'sān / bāng', ru: 'три / помогать', highlight: 'Переднее -n против глубокого -ng', breakdown: [{ hanzi: '三', py: 'sān', ru: 'три (-n)' }, { hanzi: '帮', py: 'bāng', ru: 'помогать (-ng)' }] },
      { hanzi: '人 / 朋友', py: 'rén / péngyou', ru: 'человек / друг', highlight: 'Переднее -en и глубокое -eng', breakdown: [{ hanzi: '人', py: 'rén', ru: 'человек' }, { hanzi: '朋友', py: 'péngyou', ru: 'друг' }] },
      { hanzi: '中国 / 今天', py: 'Zhōngguó / jīntiān', ru: 'Китай / сегодня', highlight: 'Носовые -ong, -in и -ian', breakdown: [{ hanzi: '中国', py: 'Zhōngguó', ru: 'Китай' }, { hanzi: '今天', py: 'jīntiān', ru: 'сегодня' }] }
    ],
    remember: [
      'В -n (an, en, in) кончик языка касается бугорков за верхними зубами.',
      'В -ng (ang, eng, ing, ong) кончик языка лежит внизу; чёткое русское «г» НЕ произносится!',
      'ian звучит ближе к «иэнь» (tiān, jiàn), а не с широким русским «я».'
    ],
    mistakes: [
      {
        wrong: 'Произносить 朋友 (péngyou) как «пэнг-йоу» с грубым взрывным «г».',
        right: 'Мягкое носовое «пэн(г)-йоу», где поток воздуха идёт в нос, не взрывая «г».',
        why: 'Сочетание ng обозначает единый заднеязычный носовой согласный [ŋ].',
        tip: 'Попробуйте зажать кончик языка за нижними зубами — «г» сразу исчезнет.'
      }
    ],
    exercises: [
      {
        type: 'choice',
        prompt: 'Как нужно закончить слог на -ng (например, 中 zhōng, 帮 bāng)?',
        audio: 'zhong1',
        options: ['Глубоким носовым звуком без произнесения чёткого русского «г»', 'Резким взрывным «г!»', 'Поднятием кончика языка к зубам', 'Как гласную о'],
        answer: 0,
        explain: 'ng — это единый носовой резонанс, отдельной буквы «г» на конце нет.'
      }
    ],
    quiz: [
      {
        prompt: 'Куда движется кончик языка при окончании на -n (an, en, in)?',
        options: ['Поднимается вперёд к бугоркам за верхними зубами', 'Опускается в корень горла', 'Вытягивается между губами', 'Загибается к середине нёба'],
        correctIndex: 0,
        explain: '-n — переднеязычный носовой согласный.'
      },
      {
        prompt: 'Какая комбинация в современном слове передаёт глухой заднеязычный носовой [ŋ] без «г»?',
        options: ['-ng (как в ang, eng, ing, ong)', '-n (как в an, en, in)', '-r (как в er)', '-u (как в ou)'],
        correctIndex: 0,
        explain: '-ng в конце слога означает задненосовое звучание.'
      },
      {
        prompt: 'Как на слух звучит гласная в финале -ong (например, 中国 Zhōngguó)?',
        audio: 'zhong1',
        options: ['Ближе к глубокому «у» в нос («чжуун»)', 'Широкое открытое «о» + чёткое «г»', 'Как «а»', 'Как «и»'],
        correctIndex: 0,
        explain: 'ong фонетически ближе к огублённому [uŋ].'
      },
      {
        prompt: 'Какая пара слогов отличается ТОЛЬКО передним -n против глубокого -ng?',
        options: ['jīn (сегодня) / jīng (Пекин)', 'bā / pā', 'lù / lǜ', 'shī / xī'],
        correctIndex: 0,
        explain: 'В jīn финал -in спереди, в jīng финал -ing в глубине носа.'
      },
      {
        prompt: 'Послушайте и выберите слог с глубоким -eng / -ang:',
        audio: 'peng2',
        options: ['péng (друг — носовое -eng)', 'rén (человек — переднее -en)', 'tiān (день — -ian)', 'nǐ (ты)'],
        correctIndex: 0,
        explain: 'Прозвучал слог péng.'
      }
    ],
    summary: { learned: ['Все передние (-n) и задние (-ng) носовые финали путунхуа'] }
  },

  // УРОК 0.9: Правила соединения инициалей и финалей + y, w, ü и апостроф
  {
    id: 'b0-t9',
    blockId: 'block-0',
    sectionId: 'b0-s3',
    number: '0.9',
    title: 'Правила соединения слогов, y / w / ü и разделительный апостроф',
    goal: 'Понять совместимость инициалей с финалями, освоить правила записи с y, w, ü и научиться самому конструировать слоги.',
    outcomes: [
      'Знать, какие сочетания инициалей и финалей невозможны в языке',
      'Безошибочно читать слоги с y/w и разделять слоги с апострофом (xī’ān ≠ xiān)'
    ],
    interactiveWidget: 'syllable-builder',
    theory: [
      {
        heading: '1. Не каждая инициаль дружит с каждой финалью',
        paragraphs: [
          'В китайском языке всего ~405 базовых слогов именно потому, что звуки сочетаются по строгим законам:\n• g, k, h и zh, ch, sh, r, z, c, s НИКОГДА не сочетаются с мягким рядом i (и, ia, ie, iao) и ü (ü, üe, ün).\n• Напротив, j, q, x сочетаются ТОЛЬКО с рядом i и ü — с обычными a, o, e, u они не дружат!\n• Губные b, p, m, f не дружат с огублённой ü.'
        ]
      },
      {
        heading: '2. Зачем нужны y, w и апостроф разделения (’)',
        paragraphs: [
          'Буквы y и w не входят в список 21 согласной инициали — они просто визуально отмечают начало нового слога без согласной (например, i → yi, u → wu, ü → yu, uo → wo, ie → ye).',
          'Если второй слог внутри слова начинается сразу с гласной a, o или e (без y/w!), на границе слогов ставят апостроф (’), чтобы две половинки не слились: 西安 Xī’ān (Сиань — два слога xī + ān) ≠ 先 xiān (сначала — один слог!), 天安门 Tiān’ānmén (Тяньаньмэнь).'
        ]
      }
    ],
    tables: [
      {
        title: 'Сводная таблица правил записи и ограничений',
        headers: ['Правило', 'Исходно', 'Запись в Pinyin', 'Пример'],
        rows: [
          ['Одинокая i / in / ing', '∅ + i / in / ing', 'yi / yin / ying', '一 (yī), 银 (yín)'],
          ['Одинокая u / ua / uo', '∅ + u / ua / uo', 'wu / wa / wo', '五 (wǔ), 我 (wǒ)'],
          ['Одинокая ü / üe / ün', '∅ + ü / üe / ün', 'yu / yue / yun (без точек)', '鱼 (yú), 月 (yuè)'],
          ['j, q, x + ü', 'j/q/x + ü / üe', 'ju / qu / xu (без точек)', '去 (qù), 学 (xué)'],
          ['n, l + ü', 'n/l + ü / üe', 'nü / lü (ТОЧКИ ОСТАЮТСЯ)', '女 (nǚ), 绿 (lǜ)'],
          ['Граница с a/o/e', 'слог + ān/é/ōu', 'ставится апостроф ’', '西安 (Xī’ān)']
        ]
      }
    ],
    examples: [
      { hanzi: '西安 / 先', py: 'Xī’ān / xiān', ru: 'город Сиань / сначала', highlight: 'Апостроф делит слово на 2 слога вместо 1', breakdown: [{ hanzi: '西安', py: 'Xī’ān', ru: 'Си-ань (2 слога)' }, { hanzi: '先', py: 'xiān', ru: 'сначала (1 слог)' }] },
      { hanzi: '鱼 / 我 / 一', py: 'yú / wǒ / yī', ru: 'рыба / я / один', highlight: 'Опорные y и w в начале слогов', breakdown: [{ hanzi: '鱼', py: 'yú', ru: 'рыба' }, { hanzi: '我', py: 'wǒ', ru: 'я' }, { hanzi: '一', py: 'yī', ru: 'один' }] }
    ],
    remember: [
      'Проверьте конструктор слогов ниже: попробуйте соединить любую инициаль и финаль — сразу увидите, существует ли слог и как он записывается.',
      'Апостроф ’ читается как лёгкая граница слогов: 西安 (Xī’ān = си-ань), а без него будет xiān.'
    ],
    mistakes: [
      {
        wrong: 'Искать в Pinyin слово «jū» со значением «джу» или путать yū с обычным русским «ю».',
        right: 'Запомнить, что y перед u означает гласную ü («юь» без начального «й»).',
        why: 'y и w в начале слогов с u/i выполняют роль визуального разделителя.',
        tip: 'После j, q, x, y звука «у» нет вообще — читайте только «юь».'
      }
    ],
    exercises: [
      {
        type: 'choice',
        prompt: 'Как правильно записать слово для китайского города Сиань (слог xī + ān), чтобы его не спутали со слогом xiān?',
        options: ['Xī’ān (через апостроф)', 'Xīan', 'Xīyān', 'Xīwān'],
        answer: 0,
        explain: 'Апостроф ’ отделяет слоги на границе гласной a/o/e.'
      }
    ],
    quiz: [
      {
        prompt: 'Как запишется соединение инициали «q» и финали «ü»?',
        options: ['qu (точки убираются, но звук ü остаётся)', 'qü', 'qi', 'qwu'],
        correctIndex: 0,
        explain: 'После j, q, x, y точки над ü не пишутся.'
      },
      {
        prompt: 'Какая из этих комбинаций НЕ существует в китайском языке?',
        options: ['g + ü (gü) и j + a (ja)', 'g + u (gu) и j + ia (jia)', 'n + ü (nü) и l + ü (lü)', 'zh + u (zhu) и ch + a (cha)'],
        correctIndex: 0,
        explain: 'Велярные g/k/h не сочетаются с i/ü, а j/q/x не идут с простым a.'
      },
      {
        prompt: 'Зачем нужен апостроф в записи «Xī’ān» (西安)?',
        options: ['Чтобы отделить слог xī от слога ān и не прочитать их как единый слог xiān', 'Чтобы показать 4-й тон', 'Для смягчения согласной', 'Это знак вопроса'],
        correctIndex: 0,
        explain: 'Апостроф ставится перед слогами на a, o, e внутри слова.'
      },
      {
        prompt: 'Во что превращается финаль «uo» без начального согласного?',
        audio: 'wo3',
        options: ['wo (например, 我 wǒ — я)', 'uo', 'yo', 'wuo'],
        correctIndex: 0,
        explain: 'В начале слога u в uo заменяется на w → wo.'
      },
      {
        prompt: 'Как запишется «l» + «ü» (зелёный 绿)?',
        audio: 'lv4',
        options: ['lǜ (две точки сохраняются!)', 'lù', 'lyu', 'lwi'],
        correctIndex: 0,
        explain: 'Только после n и l сохраняются две точки над ü.'
      }
    ],
    summary: { learned: ['Совместимость инициалей и финалей', 'Правила орфографии y/w/ü и апострофа'] }
  },

  // УРОК 0.10: 4 тона, нейтральный тон, постановка знаков тона и микрофон
  {
    id: 'b0-t10',
    blockId: 'block-0',
    sectionId: 'b0-s4',
    number: '0.10',
    title: 'Четыре тона, нейтральный тон, правила тоновых знаков и микрофон',
    goal: 'Детально изучить каждый тон отдельно, понять порядок постановки знака тона (a > o > e > i/u/ü) и проверить голос в микрофоне.',
    outcomes: [
      'Отдельно произносить и распознавать 1, 2, 3, 4 и нейтральный тоны',
      'Безошибочно определять, над какой буквой стоит знак тона в любом слоге',
      'Сравнить кривую собственного голоса с эталоном Чжао'
    ],
    interactiveWidget: 'pitch-lab',
    extraWidget: 'quartets',
    soundCards: [
      card({
        symbol: '1-й тон (ˉ) · [55]',
        role: 'Высокий ровный тон',
        soundTitle: 'Ровная высокая нота [5→5]',
        pronounce: 'Высокий и идеально ровный звук от начала до самого конца слога — без спада вниз!',
        organs: 'Расслабьте челюсть, держите связки в лёгком высоком тонусе, словно тянете ровный телефонный гудок «а-а-а».',
        watchOut: 'Самая частая ошибка: русское ударение в конце обрывается вниз. Тогда носитель слышит вместо 1-го тона 4-й!',
        audioKey: 'ma1',
        examples: [{ py: 'mā', hanzi: '妈', ru: 'мама' }, { py: 'bā', hanzi: '八', ru: 'восемь' }, { py: 'shī', hanzi: '师', ru: 'учитель' }],
        compare: { pair: 'mā [55] vs mà [51]', note: 'Оба начинаются высоко (на 5), но 1-й остаётся наверху, а 4-й резко падает вниз.' }
      }),
      card({
        symbol: '2-й тон (ˊ) · [35]',
        role: 'Восходящий тон',
        soundTitle: 'Бодрый подъём снизу вверх [3→5]',
        pronounce: 'Голос стремительно поднимается от середины вверх — точная копия удивлённого русского переспрашивания «А?!» или «Что?!».',
        organs: 'Начните с нейтральной средней ноты (НЕ слишком высоко!) и уверенно тяните высоту вверх до предела конца слога.',
        watchOut: 'Если начать слишком высоко, поднимать голос будет некуда — звучит как нечёткий 1-й тон.',
        audioKey: 'ma2',
        examples: [{ py: 'má', hanzi: '麻', ru: 'конопля' }, { py: 'chá', hanzi: '茶', ru: 'чай' }, { py: 'rén', hanzi: '人', ru: 'человек' }],
        compare: { pair: 'má [35] vs mǎ [214]', note: 'В 2-м тоне подъём идёт сразу от середины вверх; в 3-м голос сначала ныряет в самое дно.' }
      }),
      card({
        symbol: '3-й тон (ˇ) · [214 / 21]',
        role: 'Низкий (полутретий) тон',
        soundTitle: 'Самый низкий тон диапазона [2→1→(4)]',
        pronounce: 'Глубокое падение голоса в самый низ вашего диапазона. ВАЖНЫЙ СЕКРЕТ: учебники рисуют галочку вниз-вверх [214], но в 90% живой речи перед другими слогами звучит только низкий провал [21] без подъёма!',
        organs: 'Расслабьте горло и опустите высоту голоса максимально вниз — почти в лёгкий задумчивый «скрип» («хм-м...»).',
        watchOut: 'Не тяните искусственно вверх на каждом третьем тоне в фразе — это звучит неестественно.',
        audioKey: 'ma3',
        examples: [{ py: 'mǎ', hanzi: '马', ru: 'лошадь' }, { py: 'nǐ', hanzi: '你', ru: 'ты' }, { py: 'wǒ', hanzi: '我', ru: 'я' }],
        compare: { pair: 'mǎ [214] vs mà [51]', note: '4-й тон — короткий резкий удар сверху вниз; 3-й — долгий низкий звук на самом дне.' }
      }),
      card({
        symbol: '4-й тон (ˋ) · [51]',
        role: 'Резкий нисходящий тон',
        soundTitle: 'Быстрый удар сверху вниз [5→1]',
        pronounce: 'Короткое, энергичное, отрывистое падение от самого верха вниз — как твёрдый приказ «Нет!» или «Стой!».',
        organs: 'Возьмите ноту как можно выше (уровень 5) и резко обрушьте вниз за долю секунды.',
        watchOut: 'Главная ошибка — начинать со среднего уровня 3: тогда тон звучит вяло и смазывается с 3-м или нейтральным.',
        audioKey: 'ma4',
        examples: [{ py: 'mà', hanzi: '骂', ru: 'ругать' }, { py: 'shì', hanzi: '是', ru: 'быть' }, { py: 'xiè', hanzi: '谢', ru: 'благодарить' }],
        compare: { pair: 'mà vs mā', note: 'Старт одинаково высокий (5), но mà обрывается вниз мгновенно.' }
      }),
      card({
        symbol: 'Нейтральный тон (без знака)',
        role: 'Лёгкий безударный слог',
        soundTitle: 'Короткий и тихий «хвостик»',
        pronounce: 'Произносится вдвое короче, легче и тише обычных тонов — без собственного ударения.',
        organs: 'Мышцы гортани полностью расслаблены, высота подстраивается под предшествующий тон (высоко после 3-го, низко после 4-го).',
        watchOut: 'Встречается в суффиксах и вторых слогах: 吗 ma, 的 de, 谢谢 xièxie, 妈妈 māma.',
        audioKey: 'ma5',
        examples: [{ py: 'ma', hanzi: '吗', ru: 'ли? (вопрос)' }, { py: 'māma', hanzi: '妈妈', ru: 'мама' }, { py: 'xièxie', hanzi: '谢谢', ru: 'спасибо' }],
        compare: { pair: 'mā vs ma', note: 'Почувствуйте разницу длины и силы: протяжный 1-й mā против короткого ma.' }
      })
    ],
    theory: [
      {
        heading: 'Куда ставить знак тона: простое правило «Королевы-гласной»',
        paragraphs: [
          'В слоге с несколькими гласными знак тона всегда ставится по строгой иерархии — кто шире открывает рот, тот и получает корону: a → o → e → i / u / ü. Если есть a — всегда ставится над a (hǎo, tiān). Нет a — ищем o или e (guó, xiè).',
          'Единственное исключение: когда i и u стоят вместе (-iu или -ui), знак тона ВСЕГДА ставится над второй (последней) буквой (liù, shuǐ), и точка над буквой i при этом исчезает (nǐ, lǐ).'
        ]
      }
    ],
    examples: [
      { hanzi: '妈妈骂马吗？', py: 'Māma mà mǎ ma?', ru: 'Мама ругает лошадь?', highlight: 'Все тоны в одной фразе + знак над главной a', breakdown: [{ hanzi: '妈妈', py: 'māma', ru: 'мама (1+0)' }, { hanzi: '骂', py: 'mà', ru: 'ругать (4)' }, { hanzi: '马', py: 'mǎ', ru: 'лошадь (3)' }, { hanzi: '吗', py: 'ma', ru: 'ли? (0)' }] },
      { hanzi: '好 / 国 / 谢谢 / 水', py: 'hǎo / guó / xièxie / shuǐ', ru: 'хорошо / страна / спасибо / вода', highlight: 'Правило знака тона: a > o > e и -ui на конце', breakdown: [{ hanzi: '好', py: 'hǎo', ru: 'тон на a' }, { hanzi: '国', py: 'guó', ru: 'тон на o' }, { hanzi: '水', py: 'shuǐ', ru: 'тон на i (-ui)' }] }
    ],
    remember: [
      'Порядок знака тона: a → o → e → i/u/ü (а в -iu и -ui — всегда на последней!).',
      'Потренируйтесь в тренажёре микрофона ниже: нажмите «Записать голос», скажите «ма» и сравните свою линию высоты с образцом Чжао.'
    ],
    mistakes: [
      {
        wrong: 'Ставить знак тона над буквой u в слоге shuǐ («shǔi») или над i в lǐu.',
        right: 'shuǐ (на второй букве i) и liù (на второй букве u).',
        why: 'Правило орфографии Pinyin: при встрече i и u корона достаётся последней букве.',
        tip: 'Запомните стишок: «Есть a — не пропускай; нет a — ищи o/e; i и u вдвоём сидят — знак на последней ставь!»'
      }
    ],
    exercises: [
      {
        type: 'choice',
        prompt: 'Над какой буквой должен стоять знак тона в слогах duō (много) и shuǐ (вода)?',
        options: ['В duō — над o (o старше u); в shuǐ — над i (правило ui)', 'Над первой буквой в обоих', 'Над d и sh', 'Над согласной'],
        answer: 0,
        explain: 'o приоритетнее u; в паре ui знак стоит на второй букве.'
      }
    ],
    quiz: [
      {
        prompt: 'Какой тон соответствует контуру [35] (быстрый подъём голоса снизу вверх)?',
        audio: 'ma2',
        options: ['2-й тон (вопросительный)', '1-й тон (ровный высокий)', '3-й тон (низкий)', '4-й тон (вниз)'],
        correctIndex: 0,
        explain: '2-й тон [35] поднимается вверх.'
      },
      {
        prompt: 'В каком слове знак тона поставлен ПРАВИЛЬНО по орфографии Pinyin?',
        options: ['liù / shuǐ', 'lìu / shǔi', 'lǐao / háo', 'gúo / nǐ'],
        correctIndex: 0,
        explain: 'В -iu и -ui знак тона стоит на последней букве.'
      },
      {
        prompt: 'Как 3-й тон обычно звучит в связной речи перед слогами 1, 2 и 4 тонов?',
        options: ['Низко на дне голоса [21] без финального подъёма вверх', 'Высоким ровным 1-м тоном', 'Взлетает как 2-й', 'Становится длиннее вдвое'],
        correctIndex: 0,
        explain: 'В речи перед другими тонами используется полутретий низкий тон [21].'
      },
      {
        prompt: 'Определите на слух тон слога:',
        audio: 'ma4',
        options: ['4-й тон (mà — ругать)', '1-й тон (mā — мама)', '2-й тон (má)', '3-й тон (mǎ)'],
        correctIndex: 0,
        explain: 'Резкое падение сверху вниз — 4-й тон.'
      },
      {
        prompt: 'Чем характеризуется нейтральный тон?',
        audio: 'ma5',
        options: ['Он короткий, лёгкий и его высота зависит от предыдущего слога', 'Он самый долгий и громкий', 'Имеет знак галочки', 'Бывает только в начале слова'],
        correctIndex: 0,
        explain: 'Нейтральный тон короче и легче ударного слога.'
      }
    ],
    summary: { learned: ['Все 5 тоновых рисунков', 'Правила расстановки знаков тона и работу в микрофоне Чжао'] }
  },

  // УРОК 0.11: Изменения тонов (сандхи) и сочетания
  {
    id: 'b0-t11',
    blockId: 'block-0',
    sectionId: 'b0-s4',
    number: '0.11',
    title: 'Правила изменения тонов (сандхи 变调) и чтение пар тонов',
    goal: 'Научиться читать живые сочетания тонов без спотыкания и автоматически применять правила для 3+3, 不 и 一.',
    outcomes: [
      'Превращать 3+3 в 2+3 при чтении вслух (你好 ní hǎo, 水果 shuíguǒ)',
      'Правильно менять тон слов 不 (bù) и 一 (yī)',
      'Плавно связывать пары слогов в 20 эталонных комбинациях'
    ],
    interactiveWidget: 'tone-matrix',
    theory: [
      {
        heading: 'Почему в учебнике написано nǐ hǎo, а говорят ní hǎo',
        paragraphs: [
          'В словарях и текстах обычно пишут базовый тон каждого слога, но при быстром произнесении язык облегчает трудные стыки (сандхи 变调):',
          '1) Два 3-х тона подряд (3 + 3 → 2 + 3): сказать два глубоких провала подряд тяжело, поэтому первый 3-й тон превращается во 2-й! 你好 (nǐ hǎo) звучит ní hǎo; 水果 (shuǐguǒ) звучит shuíguǒ. Если идут три 3-х тона (我很好 wǒ hěn hǎo), звучит как 2+2+3 (wó hén hǎo) или 3+2+3!\n2) Слово 不 (bù): перед 1, 2, 3 тонами оно остаётся 4-м (bù hē, bù lái, bù hǎo). Но перед другим 4-м тоном взлетает во 2-й тон: 不是 bú shì, 不去 bú qù!\n3) Число 一 (yī): при счёте звучит 1-м (yī, èr, sān). Перед 4-м тоном становится 2-м (一个 yí gè, 一定 yídìng), а перед 1/2/3 тоном — падает в 4-й (一天 yì tiān, 一起 yì qǐ).'
        ]
      }
    ],
    tables: [
      {
        title: 'Все 3 правила сандхи наглядно',
        headers: ['Ситуация', 'Пишется', 'Читается вслух', 'Пример'],
        rows: [
          ['3 + 3', 'nǐ hǎo / shuǐguǒ', 'ní hǎo / shuíguǒ (2+3)', '你好 — Привет!'],
          ['不 + 4-й тон', 'bù shì / bù qù', 'bú shì / bú qù (2+4)', '不是 — не являться'],
          ['不 + 1/2/3 тон', 'bù hē / bù hǎo', 'bù hē / bù hǎo (4+1/3)', '不好 — плохо'],
          ['一 + 4-й тон', 'yī gè / yī cì', 'yí gè / yí cì (2+4)', '一个 — один (шт.)'],
          ['一 + 1/2/3 тон', 'yī tiān / yī qǐ', 'yì tiān / yì qǐ (4+1/3)', '一起 — вместе']
        ]
      }
    ],
    examples: [
      { hanzi: '你好', py: 'nǐ hǎo → ní hǎo', ru: 'Привет', highlight: '3 + 3 → 2 + 3', breakdown: [{ hanzi: '你', py: 'ní', ru: 'ты (стал 2-м)' }, { hanzi: '好', py: 'hǎo', ru: 'хорошо (3-й)' }] },
      { hanzi: '不是', py: 'bù shì → bú shì', ru: 'не является', highlight: '不 + 4-й тон → bú', breakdown: [{ hanzi: '不是', py: 'bú shì', ru: 'не быть' }] },
      { hanzi: '一起', py: 'yī qǐ → yì qǐ', ru: 'вместе', highlight: '一 + 3-й тон → yì', breakdown: [{ hanzi: '一起', py: 'yì qǐ', ru: 'вместе' }] }
    ],
    remember: [
      'В словарях пишут исходные тоны (nǐ hǎo, bù shì), но читаются они по правилам сандхи.',
      'Тренируйте переходы тонов по матрице 4×5 ниже — большинство слов состоит из двух слогов.'
    ],
    mistakes: [
      {
        wrong: 'Читать слова с 一 (один) всегда 1-м тоном («и гэ», «и ци»).',
        right: 'При счёте — yī; перед 4-м — yí (一个 yí gè); перед 1/2/3 — yì (一天 yì tiān).',
        why: '一 меняет тон всегда, когда стоит не в числе/порядке, а в связке со словом.',
        tip: 'Запомните два маяка: yí gè (вверх) и yì qǐ (вниз).'
      }
    ],
    exercises: [
      {
        type: 'choice',
        prompt: 'Как на слух произносится фраза 不是 («не являюсь»)?',
        audio: '不是',
        options: ['bú shì (2+4)', 'bù shì (4+4)', 'bū shì (1+4)', 'bǔ shì (3+4)'],
        answer: 0,
        explain: 'Перед 4-м тоном 不 меняется с 4-го на 2-й тон.'
      }
    ],
    quiz: [
      {
        prompt: 'Как вслух произносится слово 水果 (в словаре shuǐ + guǒ)?',
        audio: '水果',
        options: ['shuíguǒ (2 + 3)', 'shuǐguǒ (3 + 3)', 'shuìguǒ (4 + 3)', 'shuīguǒ (1 + 3)'],
        correctIndex: 0,
        explain: 'Два 3-х тона подряд превращаются в 2+3.'
      },
      {
        prompt: 'Каким тоном читается 不 в слове 不好 (bù + hǎo)?',
        options: ['Остаётся 4-м тоном (bù hǎo), так как дальше 3-й тон', 'Меняется на 2-й (bú hǎo)', 'Меняется на 1-й', 'Теряет тон'],
        correctIndex: 0,
        explain: '不 меняется на 2-й только перед 4-м тоном.'
      },
      {
        prompt: 'Как читается 一 в словосочетании 一个 (yī + gè, где gè — 4-й тон)?',
        audio: '一个',
        options: ['yí gè (2-й тон)', 'yī gè (1-й тон)', 'yì gè (4-й тон)', 'yǐ gè (3-й тон)'],
        correctIndex: 0,
        explain: '一 перед 4-м тоном становится 2-м (yí).'
      },
      {
        prompt: 'Какая комбинация тонов звучит в слове 明天 (míngtiān)?',
        audio: '明天',
        options: ['2 + 1', '1 + 2', '3 + 4', '4 + 1'],
        correctIndex: 0,
        explain: 'míng (2-й вверх) + tiān (1-й ровно высоко).'
      },
      {
        prompt: 'Как произносится 一 при обычном счёте (1, 2, 3 — 一, 二, 三)?',
        audio: '一',
        options: ['Ровным 1-м тоном (yī)', '4-м тоном (yì)', '2-м тоном (yí)', 'Нейтральным'],
        correctIndex: 0,
        explain: 'Изолированно и при счёте 一 читается своим 1-м тоном yī.'
      }
    ],
    summary: { learned: ['3 главных правила сандхи и 20 базовых двусложных переходов'] }
  },

  // УРОК 0.12: Итоговая практика чтения с нуля (от слога к фразе + ошибки русскоговорящих)
  {
    id: 'b0-t12',
    blockId: 'block-0',
    sectionId: 'b0-s4',
    number: '0.12',
    title: 'Чтение с нуля: слоги → слова → предложения и главные ошибки русскоговорящих',
    goal: 'Перейти от чтения отдельных случайных слогов к словам и коротким предложениям целиком и закрепить анти-ошибки.',
    outcomes: [
      'Свободно читать незнакомые случайные слоги Pinyin с правильным тоном',
      'Читать связные китайские фразы целиком',
      'Отслеживать и исправлять 5 типичных ошибок русскоговорящих'
    ],
    interactiveWidget: 'random-syllables',
    extraWidget: 'reading-drills',
    theory: [
      {
        heading: 'Чек-лист перед финальным экзаменом Блока 0',
        paragraphs: [
          'Вы прошли все буквы, гласные, правила сочетания, тоны и сандхи! Теперь нужно соединить теорию в единый навык: увидеть неизвестный слог → понять положение языка → определить тон → прочитать вслух → проверить себя аудио.',
          'Проверьте себя по 5 частым ловушкам для русскоговорящих: 1) звонкость вместо придыхания b/p, d/t, g/k; 2) английское чтение c, q, x; 3) раскатистое русское «р» вместо плавного r; 4) твёрдое «г» в -ng; 5) опускание конца 1-го тона. Ниже — живой генератор случайных слогов и ступенчатое чтение фраз!'
        ]
      }
    ],
    tables: [
      {
        title: '5 главных ошибок русскоговорящих и как их убрать',
        headers: ['Типичная ошибка', 'Почему возникает', 'Как говорить правильно'],
        rows: [
          ['Озвончать b, d, g', 'Привычка русских «б, д, г»', 'Говорите глухо и мягко, не напрягая связки'],
          ['Рычать на r (人 rén)', 'Русское раскатистое «р»', 'Загните язык вверх без вибрации, как лёгкое «ж+r»'],
          ['Добавить «г» в -ng', 'Орфографическая буква g на конце', 'В носу резонирует чистая гласная, без взрывного «г»'],
          ['Читать zh/ch/sh/z/c/s с «и»', 'Привычка к букве i', 'После них i звучит твёрдо (ближе к «ы»)'],
          ['Смягчать ch, sh', 'В русском «ч» мягкое', 'Китайское ch — твёрдое, кончик языка на нёбе']
        ]
      }
    ],
    examples: [
      { hanzi: '我喜欢喝茶。', py: 'Wǒ xǐhuan hē chá.', ru: 'Я люблю пить чай.', highlight: 'Чтение целой фразы с разными тонами и полутретьим wǒ', breakdown: [{ hanzi: '我', py: 'wǒ', ru: 'я' }, { hanzi: '喜欢', py: 'xǐhuan', ru: 'нравиться' }, { hanzi: '喝茶', py: 'hē chá', ru: 'пить чай' }] },
      { hanzi: '我们一起学习汉语。', py: 'Wǒmen yìqǐ xuéxí Hànyǔ.', ru: 'Мы вместе изучаем китайский язык.', highlight: 'Сандхи yìqǐ, звук ü в xué/yǔ и слог hànyǔ', breakdown: [{ hanzi: '我们', py: 'wǒmen', ru: 'мы' }, { hanzi: '一起', py: 'yìqǐ', ru: 'вместе' }, { hanzi: '学习', py: 'xuéxí', ru: 'учиться' }, { hanzi: '汉语', py: 'Hànyǔ', ru: 'китайский язык' }] }
    ],
    remember: [
      'Сначала ставьте точное положение языка и ровный тон, и лишь потом ускоряйте речь.',
      'После тренировки нажмите «Итоговый тест Блока 0» ниже — блок считается завершённым только после сдачи проверки!'
    ],
    mistakes: [
      {
        wrong: 'Переходить к запоминанию иероглифов, путая слоги вроде qu/chu или -n/-ng.',
        right: 'Сдать итоговую проверку Блока 0 и уверенно читать любую запись Pinyin.',
        why: 'Ошибка в базовом чтении потом надолго закрепляется в десятках слов.',
        tip: 'Почитайте 10–15 случайных слогов из генератора ниже, проверяя себя аудио!'
      }
    ],
    exercises: [
      {
        type: 'choice',
        prompt: 'Как правильно читается короткое предложение «Wǒ xǐhuan hē chá»?',
        audio: '我喜欢喝茶',
        options: ['«уо (низко) сихуань хэ (глубоко) ча (вверх)»', '«во ксихуан хе чха»', '«о чихуань хэ са»'],
        answer: 0,
        explain: 'Мягкое улыбчивое xǐ, глубокое заднее hē, твёрдое придыхательное chá.'
      }
    ],
    quiz: [
      {
        prompt: 'Прочитайте и определите значение фразы по звучанию:',
        audio: '我们一起学习',
        options: ['Мы вместе учимся (Wǒmen yìqǐ xuéxí)', 'Я пью кофе', 'Сколько стоит?', 'Доброе утро'],
        correctIndex: 0,
        explain: '我们 (мы) + 一起 (вместе, сандхи yìqǐ) + 学习 (учиться).'
      },
      {
        prompt: 'В каком слове буква u читается НЕ как обычное «у», а как мягкое «юь» (ü)?',
        options: ['xuéxí (учиться) и yǔ (язык)', 'zhōngguó (Китай)', 'shuǐ (вода)', 'bù (не)'],
        correctIndex: 0,
        explain: 'После x и y (в составе xué и yǔ) скрывается гласная ü.'
      },
      {
        prompt: 'Послушайте незнакомый слог и найдите верную запись:',
        audio: 'chuang2',
        options: ['chuáng (кровать — свёрнутый ch + -uang)', 'qiáng', 'zuó', 'rè'],
        correctIndex: 0,
        explain: 'Прозвучал слог chuáng (2-й тон вверх).'
      },
      {
        prompt: 'Какая буква в записи «péngyou» НЕ произносится как отдельный звук «гэ»?',
        options: ['Конечная g (в составе носовой финали -eng)', 'Начальная p', 'Буква e', 'Буква o'],
        correctIndex: 0,
        explain: 'g в конце -ng не взрывается, а обозначает задненосовой резонанс.'
      },
      {
        prompt: 'Укажите верное чтение приветствия 你好 (в словаре nǐ hǎo):',
        audio: '你好',
        options: ['ní hǎo (2-й + 3-й тон)', 'nǐ hǎo (два полных провала)', 'nī hào', 'nì háo'],
        correctIndex: 0,
        explain: 'Правило сандхи 3+3 → 2+3.'
      }
    ],
    summary: { learned: ['Чтение от слогов к коротким предложениям', 'Проработка типичных русских акцентов — всё готово к итоговому тесту Блока 0!'] }
  }
];

// Обязательный итоговый тест завершения Блока 0 (10 вопросов по всем 5 критериям!)
export const BLOCK_0_FINAL_TEST = {
  blockId: 'block-0',
  title: 'Итоговый экзамен Блока 0: Фонетика Pinyin',
  subtitle: 'Обязательная проверка знаний перед переходом к дальнейшим блокам: 1) инициали и финали, 2) образование слогов, 3) тоны, 4) чтение сочетаний, 5) аудирование похожих звуков.',
  passScorePct: 70,
  isMandatoryBlock0: true,
  questions: [
    // 1–2. Знание инициалей и финалей
    {
      topicNumber: '0.4',
      prompt: '[Инициали] Какая пара согласных отличается сильным выдохом на втором звуке (оба глухие)?',
      options: ['z и c (字 zì — без выдоха, 次 cì — резкое «ц» с выдохом)', 'm и n', 'l и r', 's и sh'],
      correctIndex: 0,
      explain: 'Пары b/p, d/t, g/k, z/c, zh/ch, j/q строятся на отсутствии и наличии придыхания.'
    },
    {
      topicNumber: '0.8',
      prompt: '[Финали] Чем отличается носовая финаль -n (например, jīn) от -ng (jīng)?',
      options: ['На -n кончик языка идёт к бугоркам за зубами; на -ng он остаётся внизу, резонирует в нос без твёрдого «г»', 'На -ng всегда ставится твёрдое русское «г»', 'Нет никакой разницы', 'На -n губы вытягиваются трубочкой'],
      correctIndex: 0,
      explain: 'Разница — передняя позиция кончика языка (-n) против задненосового резонанса (-ng).'
    },
    // 3–4. Понимание правил образования слогов
    {
      topicNumber: '0.9',
      prompt: '[Слогообразование] Как правильно записываются соединения «j + ü» и «∅ + üe»?',
      options: ['ju и yue (точки над ü убираются, но читается всё равно «юь»!)', 'jü и üe', 'jiu и wue', 'gu и wuo'],
      correctIndex: 0,
      explain: 'После j, q, x и y две точки над ü опускаются, а в начале слога перед ü добавляется y.'
    },
    {
      topicNumber: '0.10',
      prompt: '[Правила тоновых знаков] В каком варианте знаки тонов поставлены абсолютно ВЕРНО?',
      options: ['liù, shuǐ, guó, hǎo', 'lìu, shǔi, gúo, haǒ', 'líu, shuí, guo, hāo', 'liú, shúi, gùo, hǎo'],
      correctIndex: 0,
      explain: 'Приоритет гласных a > o > e; для сочетаний -iu и -ui знак всегда ставится на последней букве.'
    },
    // 5–6. Распознавание тонов
    {
      topicNumber: '0.10',
      prompt: '[Распознавание тонов] Послушайте слог и определите его тон:',
      audio: 'ma2',
      options: ['2-й тон [35] — восходящий вверх («А?!»)', '1-й тон [55] — ровный высокий', '3-й тон [214] — глубокий низ', '4-й тон [51] — резкий вниз'],
      correctIndex: 0,
      explain: 'Прозвучал слог má (2-й восходящий тон).'
    },
    {
      topicNumber: '0.11',
      prompt: '[Сандхи и тоны] Как правильно прочитать словосочетание 水果 (в словаре shuǐ + guǒ) и 不是 (bù + shì)?',
      audio: '不是',
      options: ['shuíguǒ (2+3) и bú shì (2+4)', 'shuǐguǒ (3+3) и bù shì (4+4)', 'shuīguǒ и bū shì', 'shuìguǒ и bǔ shì'],
      correctIndex: 0,
      explain: 'Два 3-х тона переходят в 2+3; перед 4-м тоном 不 меняется на 2-й тон (bú).'
    },
    // 7–8. Чтение незнакомых комбинаций Pinyin
    {
      topicNumber: '0.12',
      prompt: '[Чтение незнакомых слогов] Как читается комбинация «xún» (напр. 寻)?',
      options: ['Мягкое «сь» (язык у нижних зубов) + звук ü («юь») + переднее «н»', '«ксюн» с английским x', '«шунь» твёрдо', '«хун» через русское х'],
      correctIndex: 0,
      explain: 'После x звук u означает ü; переднее -n замыкает слог: мягкое «сьюнь».'
    },
    {
      topicNumber: '0.12',
      prompt: '[Чтение незнакомых слогов] В слоге «zhì» (например, 治) кончик языка находится...',
      options: ['Загнут вверх и назад к нёбу, а i звучит как твёрдая «ы» («джы»)', 'Прижат к нижним зубам, звучит «джи»', 'Зажат губами', 'Вибрирует как «жр»'],
      correctIndex: 0,
      explain: 'zh — ретрофлексная согласная с твёрдым апикальным призвуком -i.'
    },
    // 9–10. Аудирование и различение похожих звуков
    {
      topicNumber: '0.6',
      prompt: '[Аудирование] Послушайте слог и отличите похожие согласные:',
      audio: 'xi1',
      options: ['xī (мягкий язык внизу — как нежное «сьи»)', 'shī (загнутый язык наверх — твёрдое «шы»)', 'sì (плоский язык у зубов)', 'qī (мягкое с выдохом)'],
      correctIndex: 0,
      explain: 'На записи звучит мягкий щелевой палатальный xī (西).'
    },
    {
      topicNumber: '0.3',
      prompt: '[Аудирование] Послушайте пару на слух и выберите слог с резким выдохом (придыханием):',
      audio: 'pa1',
      options: ['pā (резкий выдох воздуха)', 'bā (без выдоха)', 'mā (носовой м)', 'dà (без выдоха)'],
      correctIndex: 0,
      explain: 'pā произносится с сильным толчком воздуха.'
    }
  ]
};
