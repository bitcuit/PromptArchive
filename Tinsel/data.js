// Prompt Archive : Tinsel — Advent Calendar
// 크리스마스 차림 한 벌. 산타 · 공방 도우미 · 순록 같은 정석 분장, 어글리 스웨터 · 크리스마스 원피스 같은 요즘 옷,
// 성가대 · 캐롤러 같은 공연 차림, 원형에 서브컬처 의상 결을 입힌 조합 분장.
// 한국어 이름은 항목(`k`)과 분장(`labelKo`)에 붙어 있고 app.js 가 시작할 때 모은다.
//
// 구조: 컬렉션 → periods(분장) → slots → 항목 { id, t, k, p, g, f, fx, x, cat, … } + 분장별 레시피.
// 분장 하나를 짧은 표기로 적고 costume() 이 엔진이 읽는 모양으로 펼친다.
//
// 슬롯 11개의 개념:
//   garment 의상 · structure 허리 · foundation 다리(스타킹 · 양말) · neckwear 목 · outer 겉옷
//   footwear 신발 · headwear 머리 · accessories 장신구 · weapon 손에 든 것 · device 얼굴 분장 · effect 배경
//
// 척도 f / fx — 1 Party(파티 코스튬) · 2 Editorial(화보) · 3 Miracle(크리스마스의 기적)
//   f 는 아래쪽 끝, fx 는 위쪽 끝. 'f2' 는 화보부터(기적에도 나옴), 'f1 F1' 은 파티 코스튬에만.
// 노출 x — 0 단정 · 1 기본 · 2 과감. 'x12' 는 기본과 과감에서만. 없으면 모든 단계.
//
// 짧은 표기
//   항목  [key, 영어 이름, 한국어 이름, 프롬프트, '옵션']
//   옵션  f1~f3 · F1~F3(fx) · x012 · gf / gm · c:mask(필터 칩) · sec(둘째 장신구로만)
//         n:low|high|own(의상의 목선) · an:low+own(그 목선의 의상엔 안 붙음) · nb(부츠 안 신김)
//         skip:footwear+foundation(이 의상이면 그 칸을 비움)
//         v:이름(같은 옷의 노출 단계별 재단) · s:이름(조합 분장의 의상 결)
//         role:이름(성탄극 배역) · role:이름+이름(여러 배역이 함께 쓰는 소품)
//   분장  tag / tagReal(기적) — 남성 차림이 다른 분장이면 tagM / tagRealM
//         need: { 슬롯: '키 키' | '' } — 그 분장을 알아보게 하는 칸. 랜덤으로 뽑을 때 비우지 않는다
//   레시피 [key, '옵션 w가중치 max장신구수', { 슬롯: 'key key', '-슬롯': '뺄 key' }]
//
// 이 에디션의 선: 몸은 바꾸지 않는다. 순록 뿔과 천사 날개도 사람이 착용하는 소품이다.
// 노출 단계도 옷의 형태(미니 · 오프숄더 · 코르셋 · 트임)까지만 쓴다.
// 망사 · 체인 · 그물(fishnet · mesh · chain · net)은 쓰지 않는다.

/* 색 이름 — 드롭다운 한글 표기. 프롬프트에는 영어가 들어간다. */
const COLOR_KO = {
  'red': '빨강', 'cherry red': '체리 레드', 'crimson': '크림슨', 'scarlet': '스칼렛', 'burgundy': '버건디', 'wine': '와인', 'cranberry': '크랜베리',
  'forest green': '포레스트 그린', 'pine green': '소나무 초록', 'emerald': '에메랄드', 'bottle green': '보틀 그린', 'sage green': '세이지 그린', 'mint': '민트', 'olive': '올리브',
  'white': '흰색', 'snow white': '눈 흰색', 'ivory': '아이보리', 'cream': '크림', 'off-white': '오프화이트', 'pearl white': '펄 화이트',
  'gold': '금색', 'antique gold': '앤티크 골드', 'champagne': '샴페인', 'silver': '은색', 'rose gold': '로즈 골드', 'copper': '구리색',
  'black': '검정', 'charcoal': '차콜', 'grey': '회색', 'heather grey': '멜란지 회색', 'navy': '네이비', 'midnight blue': '미드나이트 블루',
  'ice blue': '아이스 블루', 'powder blue': '파우더 블루', 'frost blue': '서리 파랑', 'periwinkle': '페리윙클', 'lavender': '라벤더', 'plum': '자두색',
  'pink': '분홍', 'pastel pink': '파스텔 핑크', 'blush pink': '블러시 핑크', 'dusty rose': '더스티 로즈', 'hot pink': '핫핑크',
  'brown': '갈색', 'chocolate brown': '초콜릿 브라운', 'gingerbread brown': '진저브레드 갈색', 'caramel': '캐러멜', 'camel': '카멜', 'tan': '탠', 'beige': '베이지', 'oatmeal': '오트밀',
  'mustard': '머스터드', 'butter yellow': '버터 옐로', 'tartan red': '빨간 타탄', 'red and green plaid': '빨강 초록 체크', 'red and white stripe': '빨강 흰 줄무늬',
};

/* 색 계열 안에서 밝기와 채도를 넓힌다. */
const TN_COLOR_VARIANTS = {
  red: ['cherry red', 'scarlet'], burgundy: ['wine', 'cranberry'], 'forest green': ['pine green', 'bottle green'],
  white: ['snow white', 'off-white'], ivory: ['cream'], gold: ['antique gold', 'champagne'], silver: ['pearl white'],
  'ice blue': ['powder blue', 'frost blue'], pink: ['blush pink', 'dusty rose'], brown: ['chocolate brown', 'caramel'], grey: ['heather grey', 'charcoal'],
};
const tnExpandColors = colors => [...new Set((colors || []).flatMap(c => [c, ...(TN_COLOR_VARIANTS[c] || [])]))];

/* 선택 규칙 — 슬롯 채택 확률과 장식 상한. */
const TN_RULES = {
  recipeFirst: true, primarySlot: 'garment',
  slotChance: { foundation: .6, structure: .5, neckwear: .45, outer: .5, footwear: .95, headwear: .85, accessories: .8, weapon: .75, device: .35, effect: .85 },
  maxDecorativeSlots: 3,
  maxFantasyGarnish: { 0: 1, 1: 1, 2: 2, 3: 2 },
  suppressDuplicateFeatures: true,
};

const TN_SLOT_LABELS = {
  ko: { foundation: '스타킹 · 양말', structure: '허리 장식', garment: '의상', neckwear: '목 장식', outer: '겉옷', footwear: '신발', headwear: '머리 장식', accessories: '장신구', weapon: '손 소품', device: '얼굴 장식', effect: '배경' },
  en: { foundation: 'LEGWEAR', structure: 'WAIST', garment: 'OUTFIT', neckwear: 'NECKWEAR', outer: 'OUTERWEAR', footwear: 'FOOTWEAR', headwear: 'HEADWEAR', accessories: 'ACCESSORIES', weapon: 'HAND PROPS', device: 'FACE DETAIL', effect: 'BACKGROUND' },
};

const TN_COLLECTION_NAMES = {
  classic: { ko: '크리스마스 분장', en: 'Christmas Costumes' },
  holiday: { ko: '연말 옷', en: 'Holiday Wear' },
  stage: { ko: '공연 · 성가대', en: 'Stage & Choir' },
  cross: { ko: '분장 섞기', en: 'Costume Mix' },
};

const TN_SCHEMA = ['foundation', 'structure', 'garment', 'neckwear', 'outer', 'footwear', 'headwear', 'accessories', 'weapon', 'device', 'effect'];

/* 화면 연출 — 척도마다 찍는 방식이 다르다. */
const TN_SHOTS = {
  plain: ['candid photo', 'flash photography', 'snapshot', 'phone camera photo', 'party photo'],
  romantic: ['warm fairy light bokeh', 'film grain', 'soft focus', 'polaroid photo', 'depth of field'],
  fantasy: ['fashion editorial', 'studio lighting', 'soft rim light', 'magazine cover shoot', 'shallow depth of field', 'warm and cool contrast lighting'],
  otherworldly: ['magical atmosphere', 'floating golden sparkles', 'snowflakes suspended in the air', 'soft starlight glow', 'drifting light particles'],
};

/* 모든 분장에 들어가는 배경 — 배경 체크를 켰을 때만 쓴다. */
const TN_PLACES = [
  ['_tree', 'In front of the tree', '트리 앞 거실', 'cozy living room, decorated christmas tree with fairy lights, wrapped presents under the tree', 'in'],
  ['_fire', 'Gift stockings by the fireplace', '선물 양말 걸린 벽난로', 'beside a fireplace, red christmas gift stockings filled with small wrapped presents hanging from the mantel, warm firelight', 'in'],
  ['_street', 'Snowy street at night', '눈 오는 밤거리', 'snowy street at night, shop windows glowing, light snowfall', 'out'],
  ['_market', 'Christmas market', '크리스마스 마켓', 'christmas market stalls, string lights overhead, wooden huts', 'out'],
  ['_party', 'House party', '연말 홈파티', 'christmas house party, garland on the walls, table of cookies and cocoa mugs', 'in'],
  ['_window', 'Frosted window', '성에 낀 창가', 'by a frosted window, snow falling outside, warm room light', 'in'],
  ['_kitchen', 'Baking in the kitchen', '쿠키 굽는 부엌', 'home kitchen, trays of gingerbread cookies, flour on the counter', 'in'],
  ['_square', 'Giant tree in the square', '광장의 큰 트리', 'city square with a giant christmas tree, crowds, evening lights', 'f1 out'],
  ['_studio', 'Studio backdrop', '스튜디오 배경', 'studio backdrop, red and green set with fake snow', 'f2'],
  ['_forest', 'Snowy pine forest', '눈 덮인 전나무 숲', 'snowy pine forest, soft blue dusk', 'f2 out'],
  ['_gift', 'Pile of presents', '선물 더미 사이', 'surrounded by a pile of wrapped presents with big bows', 'f2'],
  ['_mistletoe', 'Under the mistletoe', '겨우살이 아래', 'standing beneath a sprig of mistletoe tied with a red ribbon above an indoor doorway, christmas garland along the doorframe', 'in'],
  ['_wreathdoor', 'By the Christmas wreath', '크리스마스 리스 앞', 'beside a front door hung with an evergreen christmas wreath, holly berries and a red ribbon bow, warm porch lights', 'out'],
  ['_giftbox', 'Inside an open gift box', '열린 선물 상자 안', 'sitting inside a large open christmas gift box, red ribbon bow on the front, folded tissue paper around the person, matching box lid resting beside it', 'in'],
  ['_rooftop', 'Snowy rooftops', '눈 쌓인 지붕 위', 'snowy rooftops at night, chimneys, a full moon', 'f3 out'],
  ['_aurora', 'Aurora over the snow', '눈밭 위 오로라', 'aurora over a snowfield, starry sky', 'f3 out'],
  ['_sleighsky', 'Sleigh across the moon', '달을 가로지르는 썰매', 'night sky, a reindeer sleigh flying across the moon', 'f3 out'],
];

/* 모든 분장이 손에 들 수 있는 것 — 크리스마스 물건. */
const TN_HELD = [
  ['_gift', 'Wrapped present', '포장한 선물', 'holding a wrapped present with a big ribbon bow'],
  ['_cane', 'Candy cane', '사탕지팡이', 'holding a large candy cane'],
  ['_cocoa', 'Mug of cocoa', '핫초코 머그', 'holding a mug of hot cocoa with marshmallows'],
  ['_cookie', 'Gingerbread cookie', '진저브레드 쿠키', 'holding a gingerbread man cookie'],
  ['_bell', 'Jingle bell', '방울', 'holding a small golden jingle bell'],
  ['_mistletoe', 'Mistletoe sprig', '겨우살이 가지', 'holding a sprig of mistletoe overhead'],
  ['_stocking', 'Gift-filled Christmas stocking', '선물 든 크리스마스 양말', 'holding a red christmas gift stocking filled with small wrapped presents, white cuff and ribbon loop'],
  ['_wreath', 'Christmas wreath', '크리스마스 리스', 'holding a small evergreen christmas wreath with red berries and a ribbon bow'],
  ['_sparkler', 'Sparkler', '불꽃 막대', 'holding a lit sparkler', 'f2'],
  ['_m-cane', 'Candy cane in the mouth', '입에 문 사탕지팡이', 'small candy cane in mouth, mouth hold', 'c:mouth'],
];

/* 옵션 문자열을 항목 필드로 */
function tnOpts(s) {
  const o = {};
  for (const tok of String(s || '').split(/\s+/).filter(Boolean)) {
    let m;
    if ((m = tok.match(/^f(\d)$/))) o.f = +m[1];
    else if ((m = tok.match(/^F(\d)$/))) o.fx = +m[1];
    else if ((m = tok.match(/^x([0-2]+)$/))) o.x = [...m[1]].map(Number);
    else if (tok === 'gf') o.g = 'f';
    else if (tok === 'gm') o.g = 'm';
    else if ((m = tok.match(/^c:(\w+)$/))) o.cat = m[1];
    else if (tok === 'sec') o.secondary = true;
    else if (tok === 'manual') o.manualOnly = true;
    else if (tok === 'nb') o.noBoots = true;
    else if (tok === 'out') o.outdoor = true;
    else if (tok === 'in') o.indoorOnly = true;
    else if ((m = tok.match(/^v:([\w-]+)$/))) o.fam = m[1];
    else if ((m = tok.match(/^s:([\w-]+)$/))) {
      /* 결 하나면 style, 여럿이면 styles(목록 안의 결에서만 후보) */
      if (o.styles) o.styles.push(m[1]);
      else if (o.style) { o.styles = [o.style, m[1]]; delete o.style; }
      else o.style = m[1];
    }
    else if ((m = tok.match(/^role:([\w+]+)$/))) o.roles = m[1].split('+');
    else if ((m = tok.match(/^n:(\w+)$/))) o.neckline = m[1];
    else if ((m = tok.match(/^an:([\w+]+)$/))) o.avoidNeck = m[1].split('+');
    else if ((m = tok.match(/^skip:([\w+]+)$/))) o.skip = m[1].split('+');
    else if ((m = tok.match(/^w(\d+)$/))) o.weight = +m[1];
    else if ((m = tok.match(/^max(\d)$/))) o.maxAccessories = +m[1];
    else console.warn('[tinsel] 모르는 옵션', tok);
  }
  return o;
}

/* 분장 하나를 엔진이 읽는 period 로 펼친다. */
function costume(id, label, labelKo, callNo, spec) {
  const slots = {};
  const keyed = {};
  const AB = { garment: 'g', structure: 'ws', foundation: 'lg', neckwear: 'nk', outer: 'ot', footwear: 'ft', headwear: 'hd', accessories: 'ac', weapon: 'hn', device: 'fc', effect: 'pl' };
  for (const slot of TN_SCHEMA) {
    const rows = (spec.items[slot] || []).slice();
    /* 실내 분장(파자마 · 홈파티 …)에는 바깥 배경을, 바깥 분장(눈길 코트 · 거리 악단 …)에는 거실 · 부엌 배경을 붙이지 않는다 */
    if (slot === 'effect' && !spec.plain) rows.unshift(...(spec.indoor ? TN_PLACES.filter(r => !String(r[4] || '').split(' ').includes('out')) : spec.outdoor ? TN_PLACES.filter(r => !String(r[4] || '').split(' ').includes('in')) : TN_PLACES));
    if (slot === 'weapon' && !spec.plain && !spec.noHeld) rows.push(...TN_HELD);
    const list = [];
    if (slot !== 'garment' && slot !== 'accessories') list.push({ id: `${id}-none-${slot}`, t: 'None', k: '없음', p: '' });
    keyed[slot] = {};
    for (const [key, t, k, p, opt] of rows) {
      const it = { id: `${id}-${AB[slot]}-${key}`, t, k, p, ...tnOpts(opt) };
      if (slot === 'garment' && it.roles) { it.role = it.roles[0]; delete it.roles; }
      list.push(it);
      keyed[slot][key] = it;
    }
    slots[slot] = list;
  }
  const ref = (slot, key) => {
    if (key === 'none') return `${id}-none-${slot}`;
    if (!keyed[slot][key]) console.warn(`[tinsel] ${id}: ${slot} 에 '${key}' 없음`);
    return `${id}-${AB[slot]}-${key}`;
  };
  const looks = spec.looks && spec.looks.length ? spec.looks : [['any', '', {}]];
  const recipes = looks.map(([key, opt, sl]) => {
    const r = { id: `${id}-${key}`, weight: 1, maxAccessories: 2, ...tnOpts(opt) };
    for (const [name, val] of Object.entries(sl || {})) {
      const keys = String(val).split(/\s+/).filter(Boolean);
      if (name.startsWith('-')) {
        const slot = name.slice(1);
        const drop = new Set(keys.map(k => ref(slot, k)));
        r[slot] = slots[slot].filter(it => !drop.has(it.id)).map(it => it.id);
      } else {
        r[name] = keys.map(k => ref(name, k));
      }
    }
    return r;
  });
  const need = spec.need ? Object.fromEntries(Object.entries(spec.need).map(([sl, v]) => [sl, String(v).trim() ? String(v).trim().split(/\s+/).map(k => ref(sl, k)) : []])) : undefined;
  const p = { id, label, labelKo, years: '', callNo, need, plain: !!spec.plain, tag: spec.tag, tagReal: spec.tagReal, tagM: spec.tagM, tagRealM: spec.tagRealM, colors: tnExpandColors(spec.colors), recipes, slots };
  if (spec.labelM) { p.labelM = spec.labelM[0]; p.labelKoM = spec.labelM[1]; }
  if (spec.labelF) { p.labelF = spec.labelF[0]; p.labelKoF = spec.labelF[1]; }
  if (spec.east) p.east = true;
  if (spec.indoor) p.indoor = true;
  if (spec.slotLabels) p.slotLabels = spec.slotLabels;
  return p;
}

function collection(id, label, volume, range, colors, periods, groups) {
  if (groups) for (const p of periods) { const g = groups(p); if (g) { p.groupKo = g[0]; p.groupEn = g[1]; } }
  const all = new Set(tnExpandColors(colors));
  for (const p of periods) (p.colors || []).forEach(c => all.add(c));
  return {
    id, label, volume, range,
    selectionRules: TN_RULES,
    slotLabels: TN_SLOT_LABELS,
    schemas: { feminine: TN_SCHEMA, masculine: TN_SCHEMA, neutral: TN_SCHEMA },
    pools: { colors: [...all], ...TN_SHOTS },
    periods,
  };
}

/* 여러 분장이 같이 쓰는 줄 — 짧게 끼워 넣는다. */
const TN_LEGS = {
  redwhite: ['stripe', 'Red and white striped stockings', '빨강 흰 줄무늬 스타킹', 'red and white striped stockings', 'gf'],
  tights: ['tights', 'Opaque tights', '불투명 타이츠', 'opaque tights', 'gf'],
  thigh: ['thigh', 'Thighhighs with fur cuffs', '퍼 밴드 사이하이', 'thighhighs with white fur cuffs', 'x12 gf'],
  knit: ['knit', 'Cable knit knee socks', '꽈배기 니삭스', 'cable knit knee socks', 'gf'],
  sheer: ['sheer', 'Sheer tights', '비치는 타이츠', 'sheer tights', 'x12 gf'],
};
