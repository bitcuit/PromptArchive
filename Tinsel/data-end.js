/* 분장 안에서 옷과 장식을 함께 고른다. 이전 항목 ID는 저장한 설정을 이어 쓰는 데 쓴다. */
const TN_PERIOD_ALIASES = {
  'skilodge': 'snowcoat',
  'mx-santa': 'santa',
  'mx-elf': 'elf',
  'mx-reindeer': 'reindeer',
  'mx-angel': 'xmasangel',
  'mx-snowman': 'snowman',
  'mx-ginger': 'gingerbread',
};
const TN_ITEM_ALIASES = { 'choir-ac-lyre': 'choir-ac-star' };

function tnCanonicalItemId(id) {
  const seen = new Set();
  while (TN_ITEM_ALIASES[id] && !seen.has(id)) {
    seen.add(id);
    id = TN_ITEM_ALIASES[id];
  }
  return id;
}

function tnStableValue(value) {
  if (Array.isArray(value)) return value.map(tnStableValue);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, tnStableValue(value[key])]));
  }
  return value;
}

function tnItemSignature(row) {
  const { id, t, k, blend, ...behavior } = row;
  if (typeof behavior.p === 'string') behavior.p = behavior.p.trim().replace(/\s+/g, ' ').toLowerCase();
  return JSON.stringify(tnStableValue(behavior));
}

function tnWithoutAxes(row) {
  const { f, fx, style, styles, ...item } = row;
  return item;
}

function tnNormalizePeriod(period) {
  for (const slot of Object.keys(period.slots || {})) {
    period.slots[slot] = period.slots[slot].filter(row => (row.f || 0) < 3).map(tnWithoutAxes);
  }
  period.recipes = (period.recipes || []).filter(row => (row.f || 0) < 3).map(tnWithoutAxes);
  delete period.mixStyles;
  delete period.styleColors;
  delete period.tagReal;
  delete period.tagRealM;
  delete period.tagRealF;
  delete period.anchorStyle;
  return period;
}

const tnBasePeriods = [...TN_CLASSIC, ...TN_HOLIDAY, ...TN_STAGE];
for (const period of [...tnBasePeriods, ...TN_MIX_PERIODS]) tnNormalizePeriod(period);

for (const source of TN_MIX_PERIODS) {
  const targetId = TN_PERIOD_ALIASES[source.id];
  const target = TN_CLASSIC.find(period => period.id === targetId);
  if (!target) throw new Error('[tinsel] 합칠 분장 없음: ' + source.id);
  for (const slot of TN_SCHEMA) target.slots[slot].push(...(source.slots[slot] || []));
  target.recipes.push(...source.recipes);
  target.colors = [...new Set([...(target.colors || []), ...(source.colors || [])])];
  target.mixMotifs = [...new Set([...(target.mixMotifs || []), ...(source.mixMotifs || [])])];
  target.blendable = true;
  target.need = target.need || {};
  for (const [slot, required] of Object.entries(source.need || {})) {
    if (!Object.prototype.hasOwnProperty.call(target.need, slot)) target.need[slot] = required.slice();
    else if (!target.need[slot].length || !required.length) target.need[slot] = [];
    else target.need[slot] = [...new Set([...target.need[slot], ...required])];
  }
}

for (const period of tnBasePeriods) {
  for (const [slot, rows] of Object.entries(period.slots || {})) {
    const kept = [], bySignature = new Map(), byName = new Map();
    for (const row of rows) {
      const signature = tnItemSignature(row);
      /* 소품 · 장신구는 이름과 노출 단계가 같으면 문구가 조금 달라도 한 항목. 한쪽이 남녀 공용이면 합친 항목도 공용 */
      const name = slot === 'garment' || !row.k ? '' : row.k + '|' + JSON.stringify(row.x ?? '');
      let previous = bySignature.get(signature);
      const named = name && byName.get(name);
      if (!previous && named && (named.g === row.g || !named.g || !row.g)) {
        previous = named;
        if (!row.g) delete previous.g;
      }
      if (previous) {
        if (row.blend) previous.blend = true;
        TN_ITEM_ALIASES[row.id] = previous.id;
      }
      else {
        bySignature.set(signature, row);
        if (name && !byName.has(name)) byName.set(name, row);
        kept.push(row);
      }
    }
    period.slots[slot] = kept;
  }
  const idsBySlot = Object.fromEntries(Object.entries(period.slots).map(([slot, rows]) => [slot, new Set(rows.map(row => row.id))]));
  const remap = (slot, ids) => [...new Set(ids.map(tnCanonicalItemId).filter(id => idsBySlot[slot]?.has(id)))];
  const recipes = [], seenRecipes = new Set();
  for (const original of period.recipes) {
    const recipe = { ...original };
    let usable = true;
    for (const slot of TN_SCHEMA) if (Array.isArray(recipe[slot])) {
      recipe[slot] = remap(slot, recipe[slot]);
      if (slot === 'garment' && !recipe[slot].length) usable = false;
    }
    if (!usable) continue;
    const { id, ...behavior } = recipe;
    const signature = JSON.stringify(tnStableValue(behavior));
    if (!seenRecipes.has(signature)) { seenRecipes.add(signature); recipes.push(recipe); }
  }
  period.recipes = recipes.length ? recipes : [{ id: period.id + '-any', weight: 1, maxAccessories: 2 }];
  for (const [slot, required] of Object.entries(period.need || {})) {
    const mapped = remap(slot, required);
    if (required.length && !mapped.length) throw new Error('[tinsel] 필수 항목이 비었음: ' + period.id + '/' + slot);
    period.need[slot] = mapped;
  }
}

const tnAngel = TN_CLASSIC.find(period => period.id === 'xmasangel');
if (tnAngel) {
  const wings = tnAngel.slots.accessories.filter(row => /\bwings?\b/i.test(row.p || ''));
  tnAngel.need = { ...tnAngel.need, accessories: wings.map(row => row.id) };
}

/* 보이는 갈래는 크리스마스 분장 · 요즘 연말 옷 · 공연복 세 개다. */
const classic = collection('classic', 'CLASSIC COSTUMES', 'PA·TSL·I', 'santa, workshop helpers and friends', ['red', 'forest green', 'white', 'gold'], TN_CLASSIC,
  () => ['크리스마스 분장', 'Christmas Costumes']);
const holiday = collection('holiday', 'HOLIDAY WEAR', 'PA·TSL·III', 'real clothes, christmas touch', ['red', 'forest green', 'cream', 'burgundy', 'camel'], TN_HOLIDAY,
  period => ['ugly', 'xmasdress', 'gala', 'marketdate'].includes(period.id) ? ['연말 외출', 'Going Out'] : ['집과 일상', 'Home & Daily']);
const stage = collection('stage', 'STAGE & CHOIR', 'PA·TSL·IV', 'singing and stage', ['burgundy', 'red', 'navy', 'white', 'gold'], TN_STAGE,
  period => ['choir', 'caroler', 'handbell'].includes(period.id) ? ['노래', 'Singing'] : ['무대', 'Stage']);

const TN_FAMILY_OF = {
  santa: ['Santa', 1],
  elf: ['Santa Workshop Helper', 1],
  reindeer: ['Reindeer', 1],
  snowman: ['Snowman', 1],
  gingerbread: ['Gingerbread', 1],
  xmasangel: ['Angel', 1],
};
