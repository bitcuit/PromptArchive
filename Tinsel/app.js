// Prompt Archive : Tinsel — advent calendar
// Generator engine, Korean/English UI labels, locks, the calendar doors and the note, and interactions.
// Data lives in data.js. Korean item names live on the items themselves (`k`), costume names on `labelKo`.

const $=s=>document.querySelector(s);
const pick=a=>a[Math.floor(Math.random()*a.length)];
const locks={};
let selectLang="ko";

const selectI18n={
  labels:{
    ko:{
      collection:"분장 유형",
      period:"분장",
      style:"의상 스타일",
      motif:"장식 문양",
      gender:"성별",
      fidelity:"완성도",
      outputMode:"구성",
      exposure:"노출 정도",
      ...TN_SLOT_LABELS.ko,
      detail:"묘사 수준",
      color:"기본 색",
      accent:"포인트 색",
      other:"추가 태그",
      preset:"프리셋"
    },
    en:{
      collection:"COSTUME TYPE",
      period:"COSTUME",
      style:"OUTFIT STYLE",
      motif:"DECORATIVE MOTIF",
      gender:"GENDER",
      fidelity:"FINISH",
      outputMode:"OUTPUT",
      exposure:"COVERAGE",
      ...TN_SLOT_LABELS.en,
      detail:"DETAIL",
      color:"BASE COLOR",
      accent:"ACCENT COLOR",
      other:"EXTRA TAGS",
      preset:"PRESET"
    }
  },
  staticOptions:{
    collection:{
      ko:Object.fromEntries(Object.entries(TN_COLLECTION_NAMES).map(([id,n])=>[id,n.ko])),
      en:Object.fromEntries(Object.entries(TN_COLLECTION_NAMES).map(([id,n])=>[id,n.en]))
    },
    outputMode:{ko:{outfit:'의상만',scene:'풍경과 함께'},en:{outfit:'Outfit only',scene:'With scenery'}},
    gender:{
      ko:{Feminine:"여성",Masculine:"남성",Neutral:"중성"},
      en:{Feminine:"Feminine",Masculine:"Masculine",Neutral:"Neutral"}
    },
    fidelity:{
      ko:{Party:"파티 코스튬",Editorial:"화보",RealNight:"크리스마스의 기적"},
      en:{Party:"Party",Editorial:"Editorial",RealNight:"Christmas Miracle"}
    },
    exposure:{
      ko:{Covered:"단정",Classic:"기본",Daring:"과감"},
      en:{Covered:"Modest",Classic:"Standard",Daring:"Bold"}
    },
    detail:{
      ko:{Simple:"간결",Medium:"기본",Max:"상세",Random:"랜덤"},
      en:{Simple:"Concise",Medium:"Standard",Max:"Detailed",Random:"Random"}
    }
  }
};

/* 색 이름 — 드롭다운 표기용. 프롬프트에는 영어가 들어간다. */
const colorKo=(typeof COLOR_KO!=='undefined')?COLOR_KO:{};
/* 항목·분장의 한국어 이름은 data.js 의 `k` / `labelKo` 에서 시작 시 모은다 (buildKoMaps). */
const ID_KO={}, PERIOD_KO={}, PERIOD_EN={};
const KO={"Cross Mix":"고른 분장","None":"없음"};
const optionKo={};
function buildKoMaps(editions){
  for(const ed of editions){
    for(const per of ed.periods||[]){
      if(per.labelKo) PERIOD_KO[per.id]=per.labelKo;
      if(per.labelEn) PERIOD_EN[per.id]=per.labelEn;
      for(const items of Object.values(per.slots||{})) for(const it of items) if(it.k) ID_KO[it.id]=it.k;
    }
  }
}

/* Prompt Archive — engine
 * 에디션에 의존하지 않는 생성/필터 로직.
 * UI 는 셀렉트를 채우고(slotOptions) 고른 값으로 조합한다(composeFrom).
 */

/* 프롬프트 순서 — 의상이 먼저, 그 위에 걸친 것, 다리와 신발, 머리. 분장의 정체가 맨 앞에 와야 모델이 알아본다. */
const SLOT_ORDER = ['garment','structure','neckwear','outer','foundation','footwear','headwear','weapon','device'];
/* 프롬프트에서 액세서리 뒤에 오는 슬롯 — 손에 든 것 · 얼굴 분장은 옷 다음에 읽힌다. 장소(effect)는 쓰지 않는다 — 의상 프롬프트만 낸다 */
const TAIL_SLOTS = ['weapon','device'];
const GENDERS = ['feminine','masculine','neutral'];
const GENDER_CODE = { feminine:'f', masculine:'m', neutral:'u' };
const FIDELITY = { Party:1, Editorial:2, RealNight:3 };
/* 노출 — 척도와 따로 도는 축. 항목 · 레시피의 x 는 허용 단계 목록(없으면 전부). */
const EXPOSURE = { Covered:0, Classic:1, Daring:2 };
const exposureOk=(it,xv)=>xv===undefined||!it.x||it.x.includes(xv);

const rand = a => a[Math.floor(Math.random()*a.length)];
function sample(arr,n){
  const p=arr.slice(), out=[];
  while(out.length<n && p.length) out.push(p.splice(Math.floor(Math.random()*p.length),1)[0]);
  return out;
}

function genderOk(it,g){
  const t=it.g||'u';
  if(t==='u'||g==='neutral') return true;
  return g==='feminine' ? t==='f' : t==='m';
}
/* f 는 등급의 아래쪽 끝, fx 는 위쪽 끝. */
const fantasyOk=(it,lv)=>(it.f||0)<=lv && (it.fx===undefined || lv<=it.fx);

/* 분장에 그 노출 단계가 없으면 가까운 단계로 내려간다. 없으면 올라간다.
 * 레시피가 있고, 그 레시피가 허용하는 의상이 그 단계 · 성별 · 척도에 하나라도 있어야 '있다'고 본다. */
function exposureAvailable(period,xv,gender,lv){
  const gc=GENDER_CODE[gender]||'u';
  const garments=period.slots?.garment||[];
  return (period.recipes||[]).some(r=>
    (!r.g||r.g==='u'||gc==='u'||r.g===gc) && (r.f??0)<=lv && (r.fx===undefined||lv<=r.fx) && (!r.x||r.x.includes(xv)) &&
    (r.garment?garments.filter(i=>r.garment.includes(i.id)):garments).some(it=>genderOk(it,gender)&&fantasyOk(it,lv)&&exposureOk(it,xv)));
}
function clampExposure(period,xv,gender,lv){
  if(!period||period.mix) return xv;
  for(let x=xv;x>=0;x--) if(exposureAvailable(period,x,gender,lv)) return x;
  for(let x=xv+1;x<=2;x++) if(exposureAvailable(period,x,gender,lv)) return x;
  return xv;
}
function mixExposure(edition,period,xv,gender,lv,mainId=''){
  const main=edition.periods.find(p=>p.id===mainId);
  if(main)return clampExposure(main,xv,gender,lv);
  if(!period.mix)return clampExposure(period,xv,gender,lv);
  const candidates=allowedPeriods(edition,period.id,lv).filter(p=>!p.mix);
  for(let x=xv;x>=0;x--)if(candidates.some(p=>exposureAvailable(p,x,gender,lv)))return x;
  for(let x=xv+1;x<=2;x++)if(candidates.some(p=>exposureAvailable(p,x,gender,lv)))return x;
  return xv;
}

function outfitFacts(it){
  const p=it?.p||'',slot=it?.slot;
  const clothing=['garment','outer','headwear'].includes(slot);
  const neckTie=(slot==='garment'||slot==='neckwear')&&/\b(?:necktie|tie|neck ribbon|bow at the collar|bow collar)\b/i.test(p);
  const extraCollar=slot==='neckwear'&&/\bcollar\b/i.test(p)&&!/at the collar/i.test(p);
  let hands=0;
  if(slot==='weapon'){
    if(/each hand|a pair of|holding an open|tearing|pulling|playing|drumsticks|\btray\b|plate of cookies and a glass/i.test(p))hands=2;
    else if(it.cat!=='mouth'&&/holding|carrying|ringing|resting on the shoulder|waving|handbag/i.test(p))hands=1;
  }else if(slot==='accessories'){
    if(/\bhand muff\b/i.test(p))hands=2;
    else if(/holding|carrying|\bclutch\b|\bhandbag\b|shopping bag|tote bag|under one arm/i.test(p))hands=1;
  }
  return {
    hood:clothing&&/\bhood(?:ie|ed)?\b/i.test(p),
    hat:slot==='headwear'&&/\b(?:hat|bonnet|beanie|cap|nightcap|beret|shako)\b/i.test(p),
    puffer:slot==='outer'&&/\bpuffer\b/i.test(p),
    coatDress:slot==='garment'&&/\bcoat dress\b/i.test(p),
    cape:clothing&&/\b(?:cape(?:let)?|cloak)\b/i.test(p),
    coat:clothing&&/\b(?:coat|overcoat|greatcoat)\b(?! dress)|\bpuffer (?:jacket|dress)\b|\bparka\b/i.test(p),
    blazer:clothing&&/\b(?:blazer|tuxedo|jacket|suit(?! trousers))\b/i.test(p),
    waist:['garment','structure'].includes(slot)&&/\b(?:belt(?:ed)?|waistband|waist bow|bow at the waist|ribbon (?:sash|tied at the waist)|garland around the waist)\b/i.test(p),
    apron:/\bapron\b/i.test(p),
    neckTie,
    choker:slot==='neckwear'&&/\bchoker\b/i.test(p),
    bareNeckline:slot==='garment'&&/off[- ]shoulder|strapless|tube top|thin straps|slip dress|cami(?:sole)?|one[- ]shoulder/i.test(p),
    rollNeck:slot==='garment'&&/\bturtleneck\b/i.test(p),
    shirtNeckwear:slot==='neckwear'&&(neckTie||extraCollar||/at the collar/i.test(p)),
    ownCollar:slot==='garment'&&/\b(?:collar|high neckline|turtleneck)\b/i.test(p),
    extraCollar,
    fullLegs:slot==='garment'&&/\b(?:trousers|pants|jeans|chinos|joggers|leggings|tights|stockings)\b/i.test(p),
    highLegwear:slot==='foundation'&&/tights|stockings|thighhigh|leggings|leg warmers|knee socks/i.test(p),
    antlers:clothing&&/\bantlers\b/i.test(p)&&!/\b(?:print|patch|pattern|motif|embroidery)\b/i.test(p),
    candleGuard:slot==='accessories'&&/paper drip guard.*candle/i.test(p),
    sweaterDetail:it?.id?.startsWith('ugly-ws-')||it?.id==='ugly-ac-rosette',
    knitTop:slot==='garment'&&/\b(?:sweater|cardigan|knit (?:hoodie|vest|top))\b/i.test(p),
    socks:/\bsocks\b/i.test(p),
    microphone:/\bmicrophone\b/i.test(p),
    windInstrument:slot==='weapon'&&/playing a (?:trumpet|tuba)/i.test(p),
    singing:slot==='device'&&/\bsinging\b/i.test(p),
    brooch:slot!=='headwear'&&/\bbrooch\b|\b(?:lapel|wreath|holly) pin\b|pinned on the (?:blazer lapel|chest)/i.test(p),
    coveredFace:slot==='headwear'&&/\bfull\b[^,]*\bmask\b|full-face mask/i.test(p),
    face:slot==='device'&&!!p,
    mouth:it?.cat==='mouth',
    casual:slot==='garment'&&/hoodie|puffer|track (?:jacket|suit)|sweater|cardigan|onesie|pajama/i.test(p),
    sneakers:slot==='footwear'&&/\bsneakers\b/i.test(p),
    homeShoes:slot==='footwear'&&/slippers|sandals|no shoes/i.test(p),
    mittens:slot==='accessories'&&/\bmitt(?:en)?s?\b/i.test(p),
    precision:slot==='weapon'&&/playing|handbell|chime bars|drumsticks/i.test(p),
    stocking:/\b(?:christmas gift stocking|gift stocking|christmas stocking)\b/i.test(p),
    hands,
  };
}
function indoorScene(background){
  return !!(background?.indoorOnly||/\b(?:indoor|living room|fireplace|kitchen|hall|stage|counter|office|lodge|bedroom)\b|by a frosted window/i.test(background?.p||''));
}
function sceneAllows(background,it){
  const p=background?.p||'',item=it?.p||'',f=outfitFacts(it);
  const indoor=indoorScene(background);
  const outdoor=!indoor&&(background?.outdoor||/\b(?:snowy|street|market|square|forest|porch|front yard|slope)\b|front door/i.test(p));
  if(outdoor&&f.homeShoes)return false;
  if(/\bin the snow\b/i.test(item)&&!outdoor)return false;
  if(/sitting inside.*gift box/i.test(p)&&it?.slot==='weapon'&&/playing|pulling|skis|reins|umbrella|drum|lit sparkler|lit (?:taper )?candle/i.test(item))return false;
  return true;
}
function pickedItems(edition,state,picked){
  return Object.fromEntries(TN_SCHEMA.filter(slot=>slot!=='effect').map(slot=>{
    const pool=slotOptions(edition,slot,state),items=[].concat(picked[slot]||[]).map(id=>pool.find(it=>it.id===id)).filter(it=>it?.p);
    return [slot,slot==='accessories'?items:items[0]];
  }));
}
function compatible(it,chosen){
  const f=outfitFacts(it),others=Object.values(chosen).flat().filter(other=>other?.p&&other.id!==it.id&&other.slot!=='effect');
  if(chosen.$background&&!sceneAllows(chosen.$background,it))return false;
  if(f.candleGuard&&!/\bcandle\b/i.test(chosen.weapon?.p||''))return false;
  if(f.hands+others.reduce((n,other)=>n+outfitFacts(other).hands,0)>2)return false;
  for(const other of others){
    const o=outfitFacts(other);
    if(it.slot==='garment'&&other.avoidNeck?.includes(it.neckline))return false;
    if(it.slot==='garment'&&it.noBoots&&/\bboots?\b/i.test(other.p||''))return false;
    if(other.needs?.[it.slot]&&!other.needs[it.slot].includes(it.id)||other.avoid?.[it.slot]?.includes(it.id))return false;
    if(f.hood&&o.hood||f.cape&&o.cape||f.coat&&o.coat||f.neckTie&&o.neckTie||f.brooch&&o.brooch||f.stocking&&o.stocking)return false;
    if(f.waist&&o.waist||f.apron&&o.apron||f.socks&&o.socks||f.microphone&&o.microphone)return false;
    if(f.blazer&&o.blazer&&/\bblazer\b/i.test(it.slot==='outer'?it.p:other.p)&&[it.slot,other.slot].includes('outer'))return false;
    if(f.sweaterDetail&&other.slot==='garment'&&!o.knitTop||o.sweaterDetail&&it.slot==='garment'&&!f.knitTop)return false;
    if(f.windInstrument&&(o.coveredFace||o.singing)||o.windInstrument&&(f.coveredFace||f.singing))return false;
    if(f.antlers&&o.antlers)return false;
    /* 후드가 달린 옷 · 망토에는 모자를 겹치지 않는다. 패딩은 캐주얼한 옷에만, 코트 원피스에는 코트를 겹치지 않는다. */
    if(f.hood&&o.hat||f.hat&&o.hood)return false;
    if(f.puffer&&other.slot==='garment'&&!o.casual||o.puffer&&it.slot==='garment'&&!f.casual)return false;
    if(f.coatDress&&o.coat||f.coat&&o.coatDress)return false;
    if(f.shirtNeckwear&&(o.bareNeckline||o.rollNeck)||o.shirtNeckwear&&(f.bareNeckline||f.rollNeck))return false;
    if(f.extraCollar&&o.ownCollar||o.extraCollar&&f.ownCollar)return false;
    if(f.choker&&(o.neckTie||o.rollNeck)||o.choker&&(f.neckTie||f.rollNeck))return false;
    if(f.highLegwear&&o.fullLegs||o.highLegwear&&f.fullLegs)return false;
    if(o.candleGuard&&it.slot==='weapon'&&!/\bcandle\b/i.test(it.p||''))return false;
    if(f.coveredFace&&(o.face||o.mouth)||o.coveredFace&&(f.face||f.mouth))return false;
    if(f.mittens&&o.precision||o.mittens&&f.precision)return false;
    if(f.sneakers&&other.slot==='garment'&&!o.casual||o.sneakers&&it.slot==='garment'&&!f.casual)return false;
  }
  if(it.roles&&chosen.garment&&!it.roles.includes(chosen.garment.role))return false;
  if(it.slot==='garment'&&others.some(other=>other.roles&&!other.roles.includes(it.role)))return false;
  const propKind=x=>/\bwings?\b/i.test(x?.p||'')?'wings':/\btail\b/i.test(x?.p||'')?'tail':/\bgloves?\b|\bmitt(?:en)?s?\b|\bgauntlets?\b/i.test(x?.p||'')?'hands':/\bearrings?\b/i.test(x?.p||'')?'ear':'';
  const kind=propKind(it);
  if(kind&&(chosen.accessories||[]).some(other=>propKind(other)===kind))return false;
  /* 주 의복–넥웨어 궁합. 가먼트의 neckline ('low' 오프숄더·데콜테 / 'high' 자체 하이칼라 / 'own' 자체 네크라인)
   * 과 넥웨어의 avoidNeck 이 겹치면 셔플에서 매칭하지 않는다. 드롭다운 수동 선택은 막지 않는다. */
  if(it.avoidNeck && chosen.garment?.neckline && it.avoidNeck.includes(chosen.garment.neckline)) return false;
  /* 가면(secondary) 은 베일 머리장식과 겹치지 않는다 — 얼굴에 둘. */
  if(it.secondary && chosen.headwear && /\b(veil|mantilla|helmet|full-face)\b/i.test(chosen.headwear.p||'')) return false;
  if(it.cat==='mask' && /\b(eyes?|eyelids?|eyelashes|eye-corner|tear makeup)\b/i.test(chosen.device?.p||'')) return false;
  if(it.cat==='mask' && (chosen.accessories||[]).some(a=>a.cat==='mask')) return false;
  /* 입에 문 사탕 — 입을 가리거나 입 모양을 정하는 것(가면 · 웃는 표정)과 같이 두지 않는다. */
  const mouthBusy=x=>/\b(mouth|lips?|fangs?|smile|grin|beak|gas mask|muzzle|full-face)\b|:3/i.test(x?.p||'');
  if(it.cat==='mouth' && [chosen.headwear,chosen.device,...(chosen.accessories||[])].some(mouthBusy)) return false;
  if(chosen.weapon?.cat==='mouth' && it!==chosen.weapon && mouthBusy(it)) return false;
  if(/\bdetached\b.*\bsleeves?\b/i.test(it.p||'') && /\b(long|full-length|puff|sheer) sleeves?\b/i.test(chosen.garment?.p||'')) return false;
  /* 무기가 둘(양손 무기 + 다른 무기)이 되지 않게 — 액세서리 중 무기 cat 은 weapon 슬롯이 비어 있을 때만 */
  if(it.cat==='weapon' && chosen.weapon && chosen.weapon.p) return false;
  /* 주 의복–신발 궁합. 이브닝·볼·궁정 가운(noBoots)에는 부츠를 신기지 않는다. 슬리퍼·펌프스·샌들만. */
  if(chosen.garment?.noBoots && /\bboots?\b/i.test(it.p||'')) return false;
  if(it.needs) for(const [s,ids] of Object.entries(it.needs)){
    if(!chosen[s]||!ids.includes(chosen[s].id)) return false;
  }
  if(it.avoid) for(const [s,ids] of Object.entries(it.avoid)){
    if(chosen[s]&&ids.includes(chosen[s].id)) return false;
  }
  return true;
}

/* 조합형은 직접 고른 항목도 의상부터 검사한다. 충돌한 뒤쪽 항목만 비운다. */
function guardedMixPicks(edition,state,picked){
  const period=edition.periods.find(p=>p.id===state.periodId);
  const main=slotOptions(edition,'garment',state).find(it=>it.id===picked.garment);
  const source=edition.periods.find(p=>p.id===main?.periodId);

  const scene=edition.periods.find(p=>p.id===state.mainPeriodId)||source||period;
  const background=state.backgroundEnabled&&scene?.slots?.effect?.find(it=>it.id===state.backgroundChoice);
  const safe={...picked},chosen=background?{$background:{...background,slot:'effect'}}:{};
  const find=(slot,id)=>slotOptions(edition,slot,state).find(it=>it.id===id);
  for(const slot of SLOT_ORDER){
    if(!picked[slot]) continue;
    const it=find(slot,picked[slot]);
    if(it && compatible(it,chosen)) chosen[slot]=it;
    else safe[slot]='';
  }
  chosen.accessories=[];
  safe.accessories=[];
  for(const id of [].concat(picked.accessories||[])){
    const it=find('accessories',id);
    if(it && compatible(it,chosen)){
      safe.accessories.push(id);
      chosen.accessories.push(it);
    }
  }
  return safe;
}

/* 후보를 모을 분장의 범위. 보통은 지금 분장 하나뿐이고,
 * period.mix 가 있으면 그 목록을 그대로 쓴다 (분장 섞기).
 */
function allowedPeriods(edition, periodId, level){
  const ps = edition.periods;
  const i = Math.max(0, ps.findIndex(p=>p.id===periodId));
  const cur = ps[i];
  if(cur && cur.mix){
    return cur.mix==='*' ? ps.filter(p=>(!p.east||eastRandom)&&!blockedPeriod(p)) : ps.filter(p=>cur.mix.includes(p.id)&&!blockedPeriod(p));
  }
  /* 척도가 올라가도 다른 분장과 섞지 않는다 — 천사에 순록 뿔이 붙으면 안 된다. */
  return [cur];
}

/* 셀렉트에 넣을 후보 목록 */
function slotOptions(edition, slot, state){
  const lv = FIDELITY[state.fidelity] ?? 0;
  const periods = allowedPeriods(edition, state.periodId, lv);
  /* 지금 분장을 먼저 — 분장을 섞을 때 지금 분장의 항목이 위에 오고,
   * 다른 분장의 '같은 프롬프트' 항목(산타 모자·벙어리장갑 등)은 중복으로 걸러진다.
   * 지금 분장의 항목은 레시피가 id 로 참조하므로 절대 거르지 않는다. */
  const cur = periods.find(p=>p.id===state.periodId);
  const first=cur||periods.find(p=>p.id===state.mainPeriodId);
  const ordered = first ? [first, ...periods.filter(p=>p!==first)] : periods;
  const seen = new Set(), seenPrompt = new Set(), out = [];
  for(const p of ordered){
    if(slot==='garment'&&state.mainPeriodId&&p.id!==state.mainPeriodId)continue;
    const foreign = p!==cur;
    for(const it of (p.slots?.[slot]||[])){
      if(!genderOk(it,state.gender)) continue;
      if(!fantasyOk(it,lv)) continue;
      if(!exposureOk(it,state.exposure)) continue;
      if(it.style && state.style && it.style!==state.style) continue;
      if(it.styles && state.style && !it.styles.includes(state.style)) continue;
      /* strict 항목은 분장 섞기에 나오지 않는다. */
      if(it.strict && edition.id === 'cross') continue;
      if(it.cat && typeof catsOff!=='undefined' && catsOff.has(it.cat)) continue;
      if(paintGone(it.p)) continue;
      if(seen.has(it.id)) continue;
      if(foreign && (!it.p || seenPrompt.has(it.p))) continue;
      seen.add(it.id); if(it.p) seenPrompt.add(it.p);
      out.push({ ...it, periodId:p.id, slot });
    }
  }
  return out;
}

function schemaFor(edition,gender){
  return edition.schemas[gender] || edition.schemas.feminine;
}

function detailTags(d){
  if(d==='Medium') return ['detailed clothing'];
  if(d==='Max') return ['highly detailed clothing'];
  return [];
}
/* 피부색 · 페이스페인팅 — 항목에 cat 이 없고 문구로 가른다. 한 항목에 둘이 섞이면(초록 얼굴 + 꿰맨 자국) 절 단위로 뺀다. 옷에 그린 그림은 해당 없음 */
function skinClause(c){return /\b(pale|white|grey|gray|green|greenish|bluish|ashen)\b[^,]*\b(face paint|face makeup|skin makeup|skin|makeup)\b/i.test(c)||/\b(pale|blue|ghostly)\b[^,]*\bglow on the (face|skin)\b/i.test(c);}
function faceClause(c){return !skinClause(c)&&!/^(dark|smudged) eye makeup$/i.test(c)&&(/\bface paint\b|cheek paint|\bmakeup\b|beauty mark|\bdrawn-on\b|\bdrawn (under|on the cheek)|\bshapes? over the eyes\b/i.test(c)||/\bpainted?\b[^,]*\b(cheeks?|face|forehead|eyes?|nose|temple|cheekbones?|lashes|freckles|whiskers|stitches|smile|grin|dots|circles)\b/i.test(c)||/\b(smile|grin)\b[^,]*\bpainted\b/i.test(c));}
function paintOff(c){return (catsOff.has('skintone')&&skinClause(c))||(catsOff.has('facepaint')&&faceClause(c));}
function paintGone(p){const cs=String(p||'').split(',').map(x=>x.trim()).filter(Boolean);return cs.length>0&&cs.every(paintOff);}
function blockedPeriod(p){return false;}

/* 원형의 의상에만 붙는 작은 겨울 장식. 옷 위에 얹는 것만 쓴다. */
const EERIE_BY_KIND={
  santa:[['snow','어깨에 내린 눈','light snow dusted on the shoulders'],['bells','밑단의 작은 방울','tiny gold bells sewn along the hem']],
  elf:[['glitter','소매의 금실 자수','fine gold embroidery on the cuffs'],['ribbon','소매에 묶은 리본','small satin ribbon bows at the cuffs']],
  reindeer:[['snow','털에 앉은 눈송이','snowflakes caught in the fluffy trim'],['bells','고삐 방울 장식','small sleigh bells pinned on']],
  snow:[['frost','서리 낀 밑단','frost-like embroidery along the hem'],['crystal','얼음 구슬 장식','crystal beads on the trim']],
  sweets:[['sprinkle','설탕 가루 장식','sugar sprinkle beading on the outfit'],['icing','아이싱 방울 장식','white icing-like dots on the trim']],
  angel:[['feather','흩날리는 깃털','a few loose white feathers on the outfit'],['gold','금실 별 자수','gold thread star embroidery on the hem']],
  choir:[['bellbow','가슴의 방울 리본','small red ribbon with a gold jingle bell pinned on the chest'],['holly','가슴의 호랑가시 가지','a sprig of holly pinned on the chest']],
  general:[['tinsel','어깨의 반짝이 줄','strand of tinsel draped over one shoulder'],['snow','어깨에 내린 눈','light snow dusted on the shoulders'],['holly','호랑가시 브로치','holly brooch pinned on']],
};
function eerieKind(scene){
  const id=scene.id||'';
  if(/santa|mrsclaus|present|tree|idol/.test(id)) return 'santa';
  if(/elf|nutcracker/.test(id)) return 'elf';
  if(/reindeer/.test(id)) return 'reindeer';
  if(/snow/.test(id)) return 'snow';
  if(/ginger|candycane|ballet/.test(id)) return 'sweets';
  if(/angel/.test(id)) return 'angel';
  if(/choir|caroler|handbell|band/.test(id)) return 'choir';
  return 'general';
}
/* 실내 분장에는 눈 장식을 붙이지 않는다 — 파자마 어깨에 눈이 내리지 않게 */
function eerieOptions(scene,male=false){
  if(scene.plain)return [];
  const base=EERIE_BY_KIND[eerieKind(scene,male)]||EERIE_BY_KIND.general;
  const motifIds=[...new Set([...(scene.mixMotifs||[]),'stocking','mistletoe','wreath'])];
  const motifs=motifIds.filter(id=>id!=='none'&&TN_MOTIFS[id]?.p).map(id=>['motif:'+id,TN_MOTIFS[id].ko,TN_MOTIFS[id].p]);
  const rows=[...base,...motifs];return scene.indoor?rows.filter(r=>!/snow/.test(r[2])):rows;
}

/* 고른 아이템 id 로 프롬프트를 만든다.
 * picked : { slot: itemId }  |  accessories 는 배열 허용
 */
function composeFrom(edition, state, picked){
  const lv = FIDELITY[state.fidelity] ?? 0;
  const period = edition.periods.find(p=>p.id===state.periodId) || edition.periods[0];
  if(period.mix){
    const source=edition.periods.find(p=>p.id===state.mainPeriodId)||edition.periods.find(p=>p.slots?.garment?.some(it=>it.id===picked.garment));
    state={...state,exposure:source?clampExposure(source,state.exposure,state.gender,lv):mixExposure(edition,period,state.exposure,state.gender,lv)};
  }
  picked=guardedMixPicks(edition,state,picked);
  const schema = schemaFor(edition, state.gender);

  const lookup=(slot,id)=>slotOptions(edition,slot,state).find(o=>o.id===id);

  /* 의상이 칸을 비우게 하는 경우 (항목의 skip) */
  const gItem = lookup('garment', picked.garment);
  const skipped = new Set(gItem?.skip||[]);
  const body=[], tail=[];
  for(const slot of SLOT_ORDER){
    if(!schema.includes(slot) || skipped.has(slot)) continue;
    const it = lookup(slot, picked[slot]);
    if(it && it.p) (TAIL_SLOTS.includes(slot)?tail:body).push(it.p);
  }

  const accIds = skipped.has('accessories') ? [] : [].concat(picked.accessories||[]);
  const accs = accIds.map(id=>lookup('accessories',id)).filter(Boolean).map(a=>a.p);
  accs.push(...tail);

  /* 화면 연출 태그는 몰래 붙이지 않는다 — 추가 태그 칸에 보이는 것만 (state.extraTags). */
  const overlay=[];

  /* 분장 태그 — Costume Mix 에서는 의상이 속한 분장의 태그를 쓴다. 의상이 비면 마지막으로 뽑은 앵커 분장. */
  let scene=period;
  if(period.mix){
    const src=gItem&&gItem.p?gItem:TAIL_SLOTS.map(s=>lookup(s,picked[s])).find(it=>it&&it.p);
    scene=edition.periods.find(p=>p.id===state.mainPeriodId)||(src&&edition.periods.find(p=>p.id===src.periodId))||edition.periods.find(p=>p.id===period.anchor)||period;
  }

  /* 색 — 분장이 색을 정한다. colors 가 빈 배열이면 색을 쓰지 않는다.
   * 랜덤이면 그 분장의 색에서 뽑는다. 직접 고른 색은 그대로 쓴다. */
  let color='';
  const stick=(k,fn)=>{ k=k+'|'+scene.id; if(!(k in rollMemo)) rollMemo[k]=fn(); return rollMemo[k]; };
   const style=gItem?.style||state.style||period.anchorStyle;
   const pal=(scene.styleColors&&scene.styleColors[style])||scene.colors||edition.pools.colors||[];
  if(!(scene.colors && !scene.colors.length)){
    const base=state.colorChoice||(pal.length?stick('color',()=>rand(pal)):'');
    let acc=state.accentChoice||'none';
    if(acc==='random'){
      const family=c=>Object.keys(TN_COLOR_VARIANTS).find(k=>TN_COLOR_VARIANTS[k].includes(c))||c;
      const accents=pal.filter(c=>family(c)!==family(base));
      acc=stick('accent|'+base,()=>Math.random()<0.5?'':(rand(accents)||''));
    }
    if(acc==='none'||acc===base) acc='';
    color=base?(acc?`${base} with ${acc} accents`:base):'';
  }
  /* 남성 차림이면 짝이 되는 분장 태그(미세스 클로스 → 파더 크리스마스). */
  const male=gItem?.g==='m' || (gItem?.g!=='f' && state.gender==='masculine');
  const tag=(male&&scene.tagM)||scene.tag;
  const outfit=pickedItems(edition,state,picked);
  const outfitKey=JSON.stringify(Object.values(picked));
  const backgrounds=(scene.slots?.effect||[]).filter(it=>it.p&&fantasyOk(it,lv)&&Object.values(outfit).flat().filter(Boolean).every(item=>sceneAllows(it,item)));
  const selectedBackground=state.backgroundEnabled
    ?backgrounds.find(it=>it.id===state.backgroundChoice)||stick('bg|'+outfitKey,()=>rand(backgrounds)):null;
  const background=selectedBackground?.p||'';
  const eeriePool=eerieOptions(scene,male);
  const allowedDetails=eeriePool.filter(row=>compatible({id:'outfit-detail:'+row[0],slot:'ornament',p:row[2]},outfit)&&!(indoorScene(selectedBackground)&&/snow dusted|snowflakes caught/i.test(row[2])));
  const eerie=state.eerie==='none'?'':state.eerie==='random'
    ?stick('eerie|'+male+'|'+outfitKey+'|'+(selectedBackground?.id||''),()=>Math.random()<0.35?rand(allowedDetails)?.[2]:'')
    :allowedDetails.find(row=>row[0]===state.eerie)?.[2];
  /* 의상 첫 절이 태그의 마지막 절과 같은 말이면 뺀다 — 'santa costume' 은 태그에 이미 있다.
   * 태그보다 구체적인 말은 남긴다. */
  if(gItem && gItem.p && body.length){
    const words=s=>new Set(s.toLowerCase().split(/\s+/).filter(Boolean));
    const tagLast=words(String(tag).split(',').pop().trim());
    const i=body.indexOf(gItem.p), cl=gItem.p.split(',');
    if(i>=0 && cl.length>1 && / costume$/i.test(cl[0].trim()) && [...words(cl[0])].every(w=>tagLast.has(w)))
      body[i]=cl.slice(1).join(',').trim();
  }

  const tokens=[
    'human wearing a christmas outfit',
    color ? `outfit color: ${color}` : '',
    scene.mix ? '' : tag,
    ...body,

    ...accs,
    ...overlay,
    eerie,
    background,
    ...(state.extraTags||[]),
    ...detailTags(state.detail),
  ].filter(Boolean);
  /* 같은 토큰이 두 번 들어가지 않게.
   * 항목 하나가 'a, b' 처럼 여러 절을 담기도 하므로 쉼표로 쪼갠 뒤 절 단위로 거른다.
   * 서로 다른 두 항목이 'long sleeves' 같은 짧은 절을 공유해도 한 번만 남는다. */
  const seenTok=new Set();
  const dedup=[];
  for(const t of tokens){
    for(const clause of String(t).split(',')){
      const c=clause.trim();
      if(!c) continue;
      if(paintOff(c)) continue;
      const k=c.toLowerCase();
      if(seenTok.has(k)) continue;
      seenTok.add(k); dedup.push(c);
    }
  }
  tokens.length=0;tokens.push(...dedup);

  return {
    callNo:`${edition.volume} · ${scene.callNo}`,
    period,
    scene,
    picks:picked,
    exposure: state.exposure,
    prompt: tokens.join(', '),
  };
}

/* 잠기지 않은 슬롯만 무작위로 다시 고른다.
 * Recipe가 있는 분장은 MAIN GARMENT를 골격으로 삼고, 호환되는 슬롯만 뽑는다.
 * Recipe가 없는 데이터는 기존 호환 필터를 fallback으로 사용한다.
 */
function weightedPick(items){
  if(!items?.length) return null;
  const total=items.reduce((sum,item)=>sum+(item.weight??1),0);
  let n=Math.random()*total;
  for(const item of items){
    n-=(item.weight??1);
    if(n<=0) return item;
  }
  return items[items.length-1];
}

function featureSet(item){
  return new Set([...(item?.tags||[]),...(item?.adds||[])]);
}

function overlapsFeature(item,active){
  return (item?.adds||[]).some(tag=>active.has(tag));
}

function recipeCandidates(period,state){
  const genderCode=GENDER_CODE[state.gender]||'u';
  const lv=FIDELITY[state.fidelity]??0;
  const off=typeof catsOff!=='undefined'?catsOff:new Set();
  const gcat=id=>(period.slots?.garment||[]).find(i=>i.id===id)?.cat;
  return (period.recipes||[]).filter(r=>
    (!r.g || r.g==='u' || genderCode==='u' || r.g===genderCode) &&
    (r.f??0)<=lv && (r.fx===undefined || lv<=r.fx) &&
    (state.exposure===undefined || !r.x || r.x.includes(state.exposure)) &&
    /* 레시피가 의상을 적었으면 그중 하나라도 지금 성별 · 척도 · 노출에 맞아야 한다 — 비면 의상만 엉뚱한 데서 온다 */
    (!r.garment || (period.slots?.garment||[]).some(it=>r.garment.includes(it.id)&&genderOk(it,state.gender)&&fantasyOk(it,lv)&&exposureOk(it,state.exposure))) &&
    !(off.size && r.garment && r.garment.length && r.garment.every(id=>off.has(gcat(id)||'')))
  );
}

function constrainedPool(edition,slot,state,recipe,chosen,activeFeatures){
  let pool=slotOptionsRoll(edition,slot,state).filter(it=>compatible(it,chosen));
  if(recipe && Object.prototype.hasOwnProperty.call(recipe,slot)){
    const allow=recipe[slot]||[];
    if(!allow.length) return [];
    const ids=new Set(allow);
    /* Costume Mix 는 같은 문구의 항목을 하나로 합쳐 보여 준다(장소 · 손 소품을 분장끼리 공유하므로).
     * 합쳐진 항목은 다른 분장의 id 를 달고 있으니, 앵커 분장의 화이트리스트는 문구로도 맞춰 본다. */
    const ps=recipe._scene?new Set((recipe._scene.slots?.[slot]||[]).filter(i=>ids.has(i.id)).map(i=>i.p)):null;
    pool=pool.filter(it=>ids.has(it.id)||(ps&&it.p&&ps.has(it.p)));
  }
  /* Costume Mix 에서 앵커 분장의 레시피가 이 칸을 적지 않았으면, 그 분장의 항목(같은 문구 포함)으로만 좁힌다 */
  if(recipe && recipe._scene && !Object.prototype.hasOwnProperty.call(recipe,slot)){
    const ps=new Set((recipe._scene.slots?.[slot]||[]).map(i=>i.p).filter(Boolean));
    pool=pool.filter(it=>it.periodId===recipe._scene.id||(it.p&&ps.has(it.p)));
  }
  if(edition.selectionRules?.suppressDuplicateFeatures){
    const clean=pool.filter(it=>!overlapsFeature(it,activeFeatures));
    if(clean.length) pool=clean;
  }
  return pool;
}

function rollPicks(edition, state, locks={}, previous={}){
  const period=edition.periods.find(p=>p.id===state.periodId)||edition.periods[0];
  /* 중성은 한 벌 안에서 성별을 하나로 정한다 — 레시피를 고르기 전에, 지금 노출 단계의 의상이 있는 성별 중에서 */
  const pickGender=sc=>{
    if(state.gender!=='neutral') return;
    const lv=FIDELITY[state.fidelity]??0;
    const ok=['feminine','masculine'].filter(g=>exposureAvailable(sc,state.exposure,g,lv));
    for(const slot of ['garment',...SLOT_ORDER.slice(1),'accessories']){
      if(!locks[slot]||!previous[slot])continue;
      const ids=[].concat(previous[slot]);
      const fixed=slotOptions(edition,slot,state).find(it=>ids.includes(it.id)&&it.g&&it.g!=='u');
      const gender=fixed&&ok.find(g=>GENDER_CODE[g]===fixed.g);
      if(gender){state={...state,gender};return;}
    }
    state={...state, gender: rand(ok.length?ok:['feminine','masculine'])};
  };
  if(!period.mix) pickGender(period);
  let recipe=weightedPick(recipeCandidates(period,state));
  /* Costume Mix도 매번 원형 하나를 정한다. 메인을 지정하면 그 분장의 의상과 필수 소품을 유지한다. */
  if(!recipe && period.mix){
    const lv=FIDELITY[state.fidelity]??0;
    const reals=allowedPeriods(edition,period.id,lv).filter(p=>!p.mix&&(p.recipes||[]).length);
    /* 잠긴 칸이 있으면(한 줄만 다시 뽑을 때 · 잠그고 24번 문) 그 항목의 분장을 앵커로 이어 쓴다.
     * 의상을 먼저 본다 — 순록 옷을 잠갔는데 나머지 칸이 성가대에서 오면 안 된다. */
    let anchor=reals.find(p=>p.id===state.mainPeriodId)||null;
    if(!anchor) for(const s of ['garment',...SLOT_ORDER.filter(s=>s!=='garment'),'accessories']){
      if(!locks[s]) continue;
      const ids=[].concat(previous[s]||[]).filter(id=>id&&typeof id==='string'&&!/-none-/.test(id));
      for(const id of ids){ anchor=reals.find(p=>(p.slots?.[s]||[]).some(i=>i.id===id)); if(anchor) break; }
      if(anchor) break;
    }
    if(!anchor){
      const fit=reals.filter(p=>exposureAvailable(p,state.exposure,state.gender,lv));
      anchor=rand(fit.length?fit:reals);
    }
    if(anchor){ state={...state, exposure:clampExposure(anchor,state.exposure,state.gender,lv)}; pickGender(anchor); }
    period.anchorStyle='';
    const base=anchor&&weightedPick(recipeCandidates(anchor,state));
    if(base){ recipe={...base,_scene:anchor}; period.anchor=anchor.id; }
    else if(anchor){ recipe={id:'x-free',_scene:anchor}; period.anchor=anchor.id; }   // 맞는 레시피가 없어도 그 분장 안에서만
  }
  /* 중성은 남녀 항목을 전부 허용하므로 그대로 두면 남자 정장과 드레스가 한 벌에 섞인다.
   * 레시피가 성별을 가지면 그 성별로 한 벌을 맞춘다 — '무작위 성별, 일관된 한 벌'. */
  if(state.gender==='neutral' && recipe && (recipe.g==='f'||recipe.g==='m')){
    state={...state, gender: recipe.g==='f'?'feminine':'masculine'};
  }else if(state.gender==='neutral'){
    /* 남녀 공용 레시피라도 한 벌 안에서는 성별을 하나로. 고른 노출 단계가 있는 성별 중에서 고른다. */
    const lv=FIDELITY[state.fidelity]??0, sc=recipe?._scene||period;
    const ok=['feminine','masculine'].filter(g=>exposureAvailable(sc,state.exposure,g,lv));
    state={...state, gender: rand(ok.length?ok:['feminine','masculine'])};
  }
  const schema=schemaFor(edition,state.gender);
  const chosen={}, picks={};
  const sceneForBackground=recipe?._scene||period;
  const fixedBackground=state.backgroundEnabled&&sceneForBackground.slots?.effect?.find(it=>it.id===state.backgroundChoice);
  if(fixedBackground)chosen.$background={...fixedBackground,slot:'effect'};
  const activeFeatures=new Set();

  const commit=(slot,it)=>{
    if(!it) return;
    picks[slot]=it.id;
    chosen[slot]=it;
    featureSet(it).forEach(tag=>activeFeatures.add(tag));
  };

  // Locks always win when they are still valid. None 으로 잠근 슬롯은 비워 둔다.
  const heldEmpty=new Set();
  for(const slot of SLOT_ORDER){
    if(!schema.includes(slot) || !locks[slot]) continue;
    if(previous[slot]==='' && slot!=='garment'){ heldEmpty.add(slot); continue; }
    if(Array.isArray(previous[slot])) continue;
    if(!previous[slot]) continue;
    const prevId=Array.isArray(previous[slot])?previous[slot][0]:previous[slot];
    const pool=slotOptions(edition,slot,state);
    const it=pool.find(o=>o.id===prevId);
    if(it) commit(slot,it);
  }

  if(locks.accessories&&Array.isArray(previous.accessories)){
    const pool=slotOptions(edition,'accessories',state);
    chosen.accessories=previous.accessories.map(id=>pool.find(it=>it.id===id)).filter(Boolean);
    chosen.accessories.forEach(it=>featureSet(it).forEach(tag=>activeFeatures.add(tag)));
  }

  // Main garment anchors the outfit.
  if(schema.includes('garment') && !picks.garment){
    let pool=constrainedPool(edition,'garment',state,recipe,chosen,activeFeatures);
    if(!pool.length && !recipe?._scene) pool=slotOptionsRoll(edition,'garment',state).filter(it=>compatible(it,chosen));
    if(!pool.length && !recipe?._scene) pool=slotOptions(edition,'garment',state).filter(it=>compatible(it,chosen));
    if(!pool.length)pool=slotOptionsRoll(edition,'garment',state).filter(it=>it.p&&(!recipe?._scene||it.periodId===recipe._scene.id));
    commit('garment',rand(pool));
  }

  /* 의상이 비우는 칸은 뽑지 않는다 */
  const gSkip=new Set(chosen.garment?.skip||[]);
  gSkip.forEach(s=>heldEmpty.add(s));
  const rules=edition.selectionRules||{};
  /* 분장을 알아보게 하는 칸(need) — 랜덤으로 뽑을 때 비우지 않는다. 지정 항목이 있으면 그중에서 고른다. */
  const scene=recipe?._scene||period;
  const needOf=slot=>scene.need&&Object.prototype.hasOwnProperty.call(scene.need,slot)?scene.need[slot]:null;
  const narrow=(slot,pool)=>{const n=needOf(slot);if(!n)return pool;const real=pool.filter(it=>it.p);const f=n.length?real.filter(it=>n.includes(it.id)):real;return f.length?f:(real.length?real:pool);};
  const core=['foundation','structure','neckwear','footwear'];
  for(const slot of core){
    if(!schema.includes(slot) || picks[slot] || heldEmpty.has(slot)) continue;
    const chance=needOf(slot)?1:(rules.slotChance?.[slot]??1);
    if(Math.random()>chance) continue;
    let pool=constrainedPool(edition,slot,state,recipe,chosen,activeFeatures);
    if(!pool.length && !(recipe && (recipe._scene || Object.prototype.hasOwnProperty.call(recipe,slot)))){
      pool=slotOptionsRoll(edition,slot,state).filter(it=>compatible(it,chosen));
    }
    commit(slot,rand(narrow(slot,pool)));
  }

  const decorative=['outer','headwear'];
  let decorativeCount=0;
  const maxDecorative=recipe?.maxDecorativeSlots??rules.maxDecorativeSlots??3;
  for(const slot of decorative){
    if(!schema.includes(slot) || picks[slot] || heldEmpty.has(slot)) continue;
    if(decorativeCount>=maxDecorative && !needOf(slot)) continue;
    const chance=needOf(slot)?1:(rules.slotChance?.[slot]??1);
    if(Math.random()>chance) continue;
    let pool=constrainedPool(edition,slot,state,recipe,chosen,activeFeatures);
    if(!pool.length && !(recipe && (recipe._scene || Object.prototype.hasOwnProperty.call(recipe,slot)))){
      pool=slotOptionsRoll(edition,slot,state).filter(it=>compatible(it,chosen));
    }
    const it=rand(narrow(slot,pool));
    if(it){ commit(slot,it); decorativeCount++; }
  }

  /* 분장의 나머지 절반 — 손에 든 것 / 얼굴 분장 / 장소. 레시피가 슬롯을 선언하면 그 목록만, 아니면 분장 풀에서.
   * 확률은 selectionRules.slotChance. 셋 다 비어도 된다 (None). */
  for(const slot of TAIL_SLOTS){
    if(!schema.includes(slot) || picks[slot] || heldEmpty.has(slot)) continue;
    const chance=needOf(slot)?1:(rules.slotChance?.[slot]??0.5);
    if(Math.random()>chance) continue;
    let pool=constrainedPool(edition,slot,state,recipe,chosen,activeFeatures);
    if(!pool.length && !(recipe && (recipe._scene || Object.prototype.hasOwnProperty.call(recipe,slot)))){
      pool=slotOptionsRoll(edition,slot,state).filter(it=>compatible(it,chosen));
    }
    /* 얼굴 장식이 꼭 나와야 하는 분장에는 입에 문 사탕을 뽑지 않는다. */
    if(slot==='weapon' && needOf('device') && !skips.device) pool=pool.filter(it=>it.cat!=='mouth');
    commit(slot,rand(narrow(slot,pool)));
  }

  /* 액세서리 — 배열. 첫 개는 가면류(secondary) 제외, 디테일 보통/최대면 둘째를 더 뽑는다.
   * 둘째로만 나오는 항목(sec)은 20% 로 누른다. */
  if(schema.includes('accessories') && !gSkip.has('accessories')){
    if(locks.accessories && Array.isArray(previous.accessories)){
      picks.accessories=[...previous.accessories];
    }else{
      picks.accessories=[];
      const chance=needOf('accessories')?1:(rules.slotChance?.accessories??0.9);
      const maxAccessories=recipe?.maxAccessories??1;
      const basePool=()=>{
        let pool=constrainedPool(edition,'accessories',state,recipe,chosen,activeFeatures);
        if(!pool.length && !(recipe && (recipe._scene || Object.prototype.hasOwnProperty.call(recipe,'accessories')))){
          pool=slotOptionsRoll(edition,'accessories',state).filter(it=>compatible(it,chosen));
        }
        return pool;
      };
      if(maxAccessories>0 && Math.random()<=chance && (decorativeCount<maxDecorative || needOf('accessories'))){
        const it=rand(narrow('accessories',basePool().filter(it=>!it.secondary)));
        if(it) picks.accessories.push(it.id);
        if(it) chosen.accessories=[it];
      }
      const wantExtra=state.detail==='Medium'||state.detail==='Max';
      if(wantExtra&&picks.accessories.length<maxAccessories){
        const taken=new Set(picks.accessories);
        /* 같은 부위·같은 손을 쓰는 액세서리는 둘째로 뽑지 않는다 — 장갑+미트, 부채+부채, 지팡이+파라솔, 시계+시계, 파이프+시가 */
        const region=it=>{const t=(it.t+" "+it.p).toLowerCase();
          if(/glove|mitt|gauntlet/.test(t))return "hands";if(/sock|stocking|leg warmer|gaiter/.test(t))return "legs";if(/fan\b/.test(t))return "fan";if(/cane|stick|umbrella|parasol|staff|crop|scepter|sceptre|orb\b/.test(t))return "held";
          if(/watch/.test(t))return "watch";if(/pipe|cigar|cigarette/.test(t))return "smoke";if(/mask/.test(t))return "mask";if(/muff/.test(t))return "hands";
          if(/necklace|pendant|choker|chain at the throat|brooch at the throat|collar/.test(t))return "neck";if(/bag|purse|reticule|pouch|case\b|holster/.test(t))return "bag";
          if(/tail\b/.test(t))return "tail";if(/wings?\b/.test(t))return "wings";if(/earring|earpiece|ear cuff/.test(t))return "ear";if(/belt\b|harness/.test(t))return "belt";return null;};
        const firstRegions=new Set(picks.accessories.map(id=>{const it=slotOptions(edition,'accessories',state).find(x=>x.id===id);return it?region(it):null;}).filter(Boolean));
        let pool=basePool().filter(it=>!taken.has(it.id)&&!(region(it)&&firstRegions.has(region(it))));
        const sec=pool.filter(it=>it.secondary), reg=pool.filter(it=>!it.secondary);
        const it=(sec.length && (!reg.length || Math.random()<0.2)) ? rand(sec) : rand(reg.length?reg:pool);
        if(it) picks.accessories.push(it.id);
      }
    }
    if(picks.accessories?.length)
      picks.accessories=guardedMixPicks(edition,state,picks).accessories;
  }

  /* 서브 분장은 몸통·머리·필수 손 소품을 바꾸지 않고, 선별한 장신구만 하나씩 보탠다. */
  if(period.mix && !locks.accessories && !gSkip.has('accessories') && (state.mainPeriodId || !coherentMix) && crossMax>1 && recipe?._scene){
    const source=recipe._scene;
    const subs=allowedPeriods(edition,period.id).filter(p=>p.id!==source.id && p.blendable);
    const all=slotOptionsRoll(edition,'accessories',state);
    const current=pickedItems(edition,state,picks);
    const required=new Set((source.slots.accessories||[]).filter(it=>source.need?.accessories?.includes(it.id)).map(it=>it.p));
    const accents=[];
    const fixed=current.accessories.filter(it=>required.has(it.p));
    for(const sub of sample(subs,subs.length)){
      if(accents.length>=crossMax-1)break;
      const pool=all.filter(it=>it.periodId===sub.id&&it.blend&&compatible(it,{...current,accessories:[...fixed,...accents]}));
      const accent=rand(pool);
      if(accent)accents.push(accent);
    }
    if(accents.length){
      const optional=fixed.length?null:current.accessories.find(it=>compatible(it,{...current,accessories:accents}));
      picks.accessories=[...fixed,...(optional?[optional]:[]),...accents].map(it=>it.id);
    }
  }
  return guardedMixPicks(edition,state,picks);
}

/* 여성복/남성복 한 쌍을 같은 분장·색으로 */
function rollPair(edition, state){
  return {
    feminine: rollPicks(edition,{...state,gender:'feminine'}),
    masculine: rollPicks(edition,{...state,gender:'masculine'}),
  };
}

/* Costume Mix — 네 유형을 하나로 합치고 분장을 고르는 가짜 분장(x-custom)을 얹는다 */
function buildCrossEdition(editions, combos){
  const periods = editions.flatMap(e=>e.periods.map(p=>({...p, _from:e.id})));
  const pools = {
    colors:[...new Set(editions.flatMap(e=>e.pools.colors))],
    plain:[...new Set(editions.flatMap(e=>e.pools.plain||[]))],
    romantic:[...new Set(editions.flatMap(e=>e.pools.romantic))],
    fantasy:[...new Set(editions.flatMap(e=>e.pools.fantasy))],
    otherworldly:[...new Set(editions.flatMap(e=>e.pools.otherworldly))],
  };
  return {
    id:'cross', label:'COSTUME MIX', volume:'PA·TFY·X', range:'every costume',
    selectionRules:editions[0].selectionRules,
    slotLabels:editions[0].slotLabels,
    schemas:editions[0].schemas,
    pools,
    periods: combos.map(c=>({
      id:c.id, label:c.label, years:c.years, callNo:c.callNo, tag:c.tag, mix:c.mix,
      slots:{},
    })).concat(periods),
  };
}

/* ---------------- 아카이브 데이터 바인딩 ---------------- */
const ALL_SLOTS=['foundation','structure','garment','neckwear','outer','footwear','headwear','accessories','weapon','device'];
const NONE_OPT={value:"",label:"None",id:""};
/* 랜덤에서 뺀 항목(⊘). 드롭다운에서는 여전히 고를 수 있다. localStorage 에 유지. */
const bans=new Set();
try{ (JSON.parse(localStorage.getItem("tinsel.bans")||"[]")).forEach(id=>bans.add(id)); }catch(e){}
function saveBans(){ try{localStorage.setItem("tinsel.bans",JSON.stringify([...bans]));}catch(e){} }
/* 카테고리 — 항목의 cat. 끄면 드롭다운·랜덤에서 모두 사라지고, 그 카테고리 가먼트뿐인 레시피도 빠진다. */
/* 무기·부유 장치·이펙트는 자기 슬롯이 있고 − 버튼으로 통째로 뺄 수 있으므로 필터 칩에 두지 않는다.
 * 그 슬롯 항목의 cat 값(weapon/device/effect)은 데이터 표기용으로만 남는다. */
const CATS=[
  {id:'mask',ko:'얼굴 가림',en:'Face Coverings'},{id:'bodysuit',ko:'통짜 옷 · 잠옷',en:'Onesies & Suits'},
];
const CAT_ORDER=['','mask','bodysuit'];
const FILTER_CAT=id=>CATS.some(c=>c.id===id)?id:'';
const catsOff=new Set();
try{ (JSON.parse(localStorage.getItem("tinsel.catsOff")||"[]")).forEach(c=>catsOff.add(c)); }catch(e){}
/* 끈 카테고리를 이 브라우저에 저장한다 */
function saveCats(){ try{localStorage.setItem("tinsel.catsOff",JSON.stringify([...catsOff]));}catch(e){} }
const eastRandom=true;
/* 셔플 전용 풀 — ⊘ 항목 제외 */
function slotOptionsRoll(edition,slot,state){ return slotOptions(edition,slot,state).filter(it=>!it.manualOnly&&!bans.has(it.id)); }
const inputs={};ALL_SLOTS.forEach(s=>inputs[s]="#"+s);

/* 레시피가 존재하지 않는 아이템 id 를 참조하면 그 슬롯이 조용히 비어 버린다.
 * 시작 시점에 전부 검사한다. */
function validateRecipes(edition){
  let bad=0;
  for(const p of edition.periods||[])
    for(const r of (p.recipes||[]))
      for(const slot of Object.keys(r)){
        if(!ALL_SLOTS.includes(slot) || !Array.isArray(r[slot])) continue;
        const ids=new Set((p.slots?.[slot]||[]).map(i=>i.id));
        for(const id of r[slot])
          if(!ids.has(id)){ console.warn(`[recipe] ${edition.id}/${p.id}/${r.id}/${slot}: '${id}' 없음`); bad++; }
      }
  return bad;
}

const COLLECTIONS=[classic,holiday,stage];
const EDITIONS={classic,holiday,stage};
const OLD_COLLECTION={remix:'classic'};
buildKoMaps(COLLECTIONS);
/* Costume Mix — 분장을 직접 체크한다. pseudo-period 하나(x-custom)의 mix 를 체크 상태로 갱신. */
EDITIONS.cross=buildCrossEdition(COLLECTIONS,[
  {id:'x-custom',label:'Cross Mix',years:'—',callNo:'X-00',tag:'',mix:'*'},
]);
/* 칩 — '모든 분장'(체크 전부 해제)과 컬렉션 하나씩. */
const FANTASY_PRESETS=[
  {ko:'모든 분장',en:'All costumes',ids:[]},
  ...COLLECTIONS.map(c=>({ko:selectI18n.staticOptions.collection.ko[c.id].split(' · ')[0],en:selectI18n.staticOptions.collection.en[c.id],ids:c.periods.map(p=>p.id)})),
];
function fantasyChecked(){ return [...$("#periodMulti").selectedOptions].map(o=>o.value); }
function applyFantasyMix(){
  const x=EDITIONS.cross.periods.find(p=>p.id==='x-custom');
  if(mainCostume){for(const o of $('#periodMulti').options){const p=EDITIONS.cross.periods.find(p=>p.id===o.value);if(o.value!==mainCostume&&!p?.blendable)o.selected=false;}}
  const ids=fantasyChecked();
  if(mainCostume&&!ids.includes(mainCostume)) mainCostume='';
  x.mix=ids.length?ids:'*';
  x.tag='';
  renderMulti('period');
}
/* 성별을 따라가는 분장 이름 — data.js 의 labelM · labelF. 중성이면 기본 이름 */
function genderName(p){
  const base={en:p?.labelEn||p?.label,ko:p?.labelKo};
  if(!p||$("#collection").value==='__none__') return base;
  const g=$("#gender").value;
  if(g==='Masculine'&&p.labelM) return {en:p.labelM,ko:p.labelKoM||p.labelKo};
  if(g==='Feminine'&&p.labelF) return {en:p.labelF,ko:p.labelKoF||p.labelKo};
  return base;
}
function renamePeriodOptions(){
  const ed=currentPack(); if(!ed||ed.id==='cross') return;
  [...$("#period").options].forEach(o=>{const p=ed.periods.find(x=>x.label===o.value);if(!p)return;const n=genderName(p);o.textContent=selectLang==='ko'?(n.ko||n.en):n.en;});
}
function periodDisplay(){
  if($("#collection").value!=='cross') return $("#period").value||"ARCHIVE";
  const ids=fantasyChecked();
  if(!ids.length) return selectLang==='ko'?'모든 분장':'ALL COSTUMES';
  const ed=EDITIONS.cross;
  if(mainCostume){const p=ed.periods.find(p=>p.id===mainCostume);const n=p?label(p.label,{editionId:p._from,periodId:p.id}):mainCostume;const subs=ids.length-1;return (selectLang==='ko'?'메인 ':'Main ')+n+(subs?' + '+(selectLang==='ko'?'서브 ':'Subs ')+subs:'');}
  if(ids.length>3) return (selectLang==='ko'?'선택한 분장 ':'Selected costumes ')+ids.length;
  return ids.map(id=>{const p=ed.periods.find(p=>p.id===id);return label(p.label,{editionId:p._from,periodId:p.id});}).join(' + ');
}
function periodDisplayEnglish(){
  const enName=p=>p?.labelEn||p?.label;
  if($("#collection").value!=='cross') return enName(currentPeriod())||"ARCHIVE";
  const ids=fantasyChecked();
  if(!ids.length) return "ALL COSTUMES";
  if(mainCostume) return 'Main '+(enName(EDITIONS.cross.periods.find(p=>p.id===mainCostume))||mainCostume)+(ids.length>1?' + '+(ids.length-1)+' subs':'');
  if(ids.length>3) return ids.length+' costumes';
  return ids.map(id=>enName(EDITIONS.cross.periods.find(p=>p.id===id))||id).join(' + ');
}

function currentPack(){return EDITIONS[$("#collection").value]}
function periodList(ed){return (ed.id==='cross'?ed.periods.filter(p=>p.mix):ed.periods).filter(p=>!blockedPeriod(p))}
function currentPeriod(){
  const ed=currentPack(),v=$("#period").value;
  return periodList(ed).find(p=>p.label===v)||periodList(ed)[0];
}
function fillMixFields(){
  $('#style').value='';$('#motif').value='none';document.body.classList.remove('has-mix');
}
function outputModeText(lang=selectLang){return selectI18n.staticOptions.outputMode[lang][$('#outputMode').value]||'';}
function syncOutputMode(mode=$('#outputMode').value){
  const scene=mode==='scene';$('#outputMode').value=scene?'scene':'outfit';
  $('#backgroundEnabled').checked=scene;$('#backgroundField').hidden=!scene;
  document.body.classList.toggle('with-scene',scene);
}
function fillAtmosphereFields(){
  const p=currentPeriod(),cross=currentPack().id==='cross',male=$('#gender').value==='Masculine';
  const pool=cross?[]:eerieOptions(p,male);
  fill('#eerie',[{value:'random',text:selectLang==='ko'?'가끔 랜덤으로':'Occasional random'},{value:'none',text:selectLang==='ko'?'넣지 않기':'None'},...pool.map(row=>({value:row[0],text:selectLang==='ko'?row[1]:row[2]}))]);
  const effects=cross?[]:(p.slots?.effect||[]).filter(it=>it.p);
  fill('#background',[{value:'random',text:selectLang==='ko'?'어울리는 풍경 랜덤':'Random fitting scenery'},...effects.map(it=>({value:it.id,text:selectLang==='ko'?it.k:it.t}))]);
  $('#background').disabled=cross;syncOutputMode();
  $('#labelEerie').textContent=selectLang==='ko'?'옷 장식':'OUTFIT DETAIL';
  $('#labelBackground').textContent=selectLang==='ko'?'풍경':'SCENERY';
}
function mixSelectionText(){return '';}

function readState(){
  const ed=currentPack(),p=currentPeriod();
  const gender=$('#gender').value.toLowerCase(),fidelity='Editorial';
  const want=EXPOSURE[$("#exposure").value]??1;
  /* 그 분장에 이 노출 단계가 없으면 가까운 단계로. 중성이면 어느 한 성별에라도 있으면 그대로 */
  const exposure=mixExposure(ed,p,want,gender,FIDELITY[fidelity]??1,ed.id==='cross'?mainCostume:'');
  return{edition:ed,periodId:p.id,gender,fidelity,exposure,exposureWanted:want,detail:effectiveDetail(),
    mainPeriodId:ed.id==='cross'?mainCostume:'',
    style:'',motif:'none',
    eerie:$('#eerie').value||'none',backgroundEnabled:$('#outputMode').value==='scene',backgroundChoice:$('#background').value};
}
function label(en,{editionId=null,itemId=null,periodId=null}={}){
  if(selectLang!=="ko")return (periodId&&PERIOD_EN[periodId])||en;

  if(itemId && ID_KO[itemId]) return ID_KO[itemId];
  if(periodId && PERIOD_KO[periodId]) return PERIOD_KO[periodId];
  return KO[en]||optionKo[en]||en;
}
function fill(sel,items,context={}){
  const el=$(sel),cur=el.value;
  const curSet=el.multiple?new Set([...el.selectedOptions].map(o=>o.value)):null;
  el.innerHTML="";
  let groupEl=null,groupKey=null;
  items.forEach(it=>{
    const g=it.group||'';
    if(g!==groupKey){
      groupKey=g;
      if(g){groupEl=document.createElement("optgroup");groupEl.label="— "+catName(g)+" —";el.appendChild(groupEl);}
      else groupEl=null;
    }
    const o=document.createElement("option");
    o.value=it.value;
    if(it.id) o.dataset.itemId=it.id;
    if(it.periodId) o.dataset.periodId=it.periodId;
    o.textContent=it.text||label(it.label,{
      editionId:context.editionId||null,
      itemId:it.id||null,
      periodId:it.periodId||null
    });
    if(curSet&&curSet.has(it.value)) o.selected=true;
    (groupEl||el).appendChild(o);
  });
  if(!el.multiple && items.some(i=>i.value===cur))el.value=cur;
}
function catName(id){const c=CATS.find(c=>c.id===id);return c?(selectLang==='ko'?c.ko:c.en):id;}
function relabelStaticSelect(id,map){
  [...$("#"+id).options].forEach(o=>{if(map[o.value]!==undefined)o.textContent=map[o.value]});
}
function fieldOf(slot){return $("#"+slot).closest(".field")}

/* 슬롯 제외 — 잠금이 '값을 고정'이라면 제외는 '이 슬롯을 아예 쓰지 않음'이다.
 * 셔플에서 뽑지 않고 프롬프트에도 넣지 않는다. */
const skips={};
/* 항목 검색어 */
let slotQuery="";

/* 분장 조합의 칸 목록 범위 — 'fit' 은 의상이 속한 분장의 항목(같은 문구 포함)만, 'all' 은 모든 분장.
 * 드롭다운과 칸 🎲 가 같은 범위를 쓴다. 24번 문 · One more 는 이 설정과 상관없이 늘 어울리는 것만 뽑는다.
 * 의상(범위를 정하는 칸)과 장신구(서브 분장의 장신구가 섞이는 칸)는 좁히지 않는다. */
let mixScope='fit';
try{ if(localStorage.getItem("tinsel.mixScope")==="all") mixScope='all'; }catch(e){}
function fitOptions(ed,slot,st,list){
  if(ed.id!=='cross'||mixScope==='all'||slot==='garment'||slot==='accessories') return list;
  const g=slotOptions(ed,'garment',st).find(o=>o.id===$("#garment").value);
  const home=ed.periods.find(p=>p.id===g?.periodId);
  if(!home) return list;
  const homeP=new Set((home.slots?.[slot]||[]).map(i=>i.p).filter(Boolean));
  const cur=$("#"+slot).value;
  /* 지금 골라 둔 항목은 범위 밖이어도 남긴다 — 목록을 줄였다고 값이 몰래 바뀌지 않게 */
  return list.filter(it=>!it.p||it.periodId===home.id||homeP.has(it.p)||it.id===cur);
}
function renderMixScope(){
  const box=$("#mixScope");
  box.hidden=$("#collection").value!=='cross';
  box.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.scope===mixScope)));
}
/* 의상이 바뀌면 '어울리는 것만' 목록도 그 분장으로 다시 채운다 */
function refreshFit(){ if($("#collection").value==='cross'&&mixScope==='fit') populateSlots(); }
function populateSlots(){
  renderMixScope();
  const st=readState(),ed=st.edition;
  const schema=schemaFor(ed,st.gender);
  /* 분장이 칸 이름을 바꾸기도 한다(어글리 스웨터: 허리 장식 → 스웨터 무늬) */
  const pl=currentPeriod()?.slotLabels?.[selectLang];
  const over=ed.slotLabels||pl?{...(ed.slotLabels?.[selectLang]||{}),...(pl||{})}:null;
  const base=selectI18n.labels[selectLang];
  ALL_SLOTS.forEach(slot=>{
    const f=fieldOf(slot),active=slot==='accessories'||schema.includes(slot);
    f.style.display=active?"":"none";
    if(!active){$("#"+slot).innerHTML="";return}
    let list=fitOptions(ed,slot,st,slotOptions(ed,slot,st));
    /* 데이터의 'None' 항목은 UI 공통 None 으로 대체한다. */
    list=list.filter(it=>it.t!=='None');
    /* 같은 라벨이 여럿이면 분장 이름을 붙여 구분한다. */
    const ctx={editionId:ed.id};
    const shown=list.map(o=>label(o.t,{...ctx,itemId:o.id}));
    const dupes=new Set(shown.filter((l,i)=>shown.indexOf(l)!==i));
    const pname=id=>{const pl=(ed.periods.find(p=>p.id===id)||{}).label||'';return label(pl,{editionId:ed.id,periodId:id});};
    let opts=list.map((o,i)=>({value:o.id,label:o.t,id:o.id,secondary:!!o.secondary,group:FILTER_CAT(o.cat||''),
      text:(bans.has(o.id)?'⊘ ':'')+(dupes.has(shown[i])?shown[i]+' · '+pname(o.periodId):label(o.t,{...ctx,itemId:o.id}))}));
    /* 카테고리별로 묶는다 — 일반 항목 먼저, 그 다음 종교·흡연·무기·군복·갑옷·가면 순. 같은 카테고리 안은 원래 순서. */
    opts.sort((a,b)=>CAT_ORDER.indexOf(a.group)-CAT_ORDER.indexOf(b.group));
    /* 모든 선택 슬롯에 None 을 둔다. 롤이 비면(slotChance) 드롭다운을 None 으로 맞춰야
     * 이전 값이 남지 않는다 — '액세서리가 안 바뀐다'의 원인. garment 만 항상 채운다. 액세서리는 다중 선택(빈 집합 = None). */
    if(slot!=='garment'&&slot!=='accessories') opts=[...opts,NONE_OPT];
    fill("#"+slot,opts.length?opts:[{value:"",label:"—"}],{editionId:ed.id});
    if(slot==='accessories') renderMulti('accessories');
    const lab=f.querySelector("label");
    lab.textContent=(over&&over[slot])||base[slot]||slot.toUpperCase();
    if(skips[slot]){f.classList.add("slot-off");$("#"+slot).disabled=true}
  });
}
function applySelectLanguage(){
  const l=selectI18n.labels[selectLang];
  $("#collectionPill").textContent=selectI18n.staticOptions.collection[selectLang][currentPack().id];
  $("#labelCollection").textContent=l.collection;
  $("#shelfBtnText").textContent=selectLang==='ko'?'진열장':'Showcase';
  $("#labelPeriod").textContent=l.period;
  $("#labelStyle").textContent=l.style;
  $("#labelMotif").textContent=l.motif;
  $("#labelGender").textContent=l.gender;
  $("#labelFidelity").textContent=l.fidelity;
  $("#labelOutputMode").textContent=l.outputMode;
  $("#labelExposure").textContent=l.exposure;
  $("#labelDetail").textContent=l.detail;
  $("#labelColor").textContent=l.color;
  $("#labelAccent").textContent=l.accent;
  $("#labelOther").textContent=l.other;
  $("#other").placeholder=selectLang==='ko'?"추가 태그, 쉼표로 구분":"extra tags, comma separated";
  document.querySelector('.multi-mode[data-mode="combine"]').textContent=selectLang==='ko'?"＋ 함께 사용":"＋ Use together";
  { const b=document.querySelector('.multi-mode[data-mode="random"]'); const svg=b.querySelector("svg"); b.textContent=" "+(selectLang==='ko'?"랜덤 1개":"Random one"); if(svg) b.prepend(svg); }
  document.querySelector('.multi-none').textContent=selectLang==='ko'?"없음":"None";
  ["collection","gender","outputMode","exposure","detail"].forEach(id=>
    relabelStaticSelect(id,selectI18n.staticOptions[id][selectLang]));
  if($("#collection").value==='cross') renderMulti('period');
  renderBanList();
  renderCatBar();
  renderPresetList();
  const ed=currentPack();
  fill("#period",periodList(ed).map(p=>({value:p.label,label:p.label,periodId:p.id,group:(selectLang==='ko'?p.groupKo:p.groupEn)||''})),{editionId:ed.id});
  fillMixFields();fillColors();fillAtmosphereFields();
  populateSlots();
  renderMulti('accessories');
  /* 언어를 바꾸면 열려 있는 검색 결과·체크리스트도 다시 그린다 — 안 그리면 이전 언어로 남는다 (라벨 갱신 뒤에 호출) */
  if(slotQuery && !$("#searchPanel").hidden) renderSearchPanel(slotQuery);
  if(banSlot && !$("#banMenu").hidden) openBanMenu(banSlot);
}
function updatePack(){
  const ed=currentPack();
  $("#collectionPill").textContent=selectI18n.staticOptions.collection[selectLang][ed.id];
  /* 성별이 없는 유형이면 성별 칸을 쉬게 둔다. */
  const idle=ed.id==='__none__';
  $("#gender").disabled=idle;
  $("#gender").closest(".field").classList.toggle("field-idle",idle);
  $("#gender").title="";
  fill("#period",periodList(ed).map(p=>({value:p.label,label:p.label,periodId:p.id,group:(selectLang==='ko'?p.groupKo:p.groupEn)||''})),{editionId:ed.id});
  const isF=ed.id==='cross';
  $("#period").hidden=isF;
  document.querySelector('[data-multi="period"]').hidden=!isF;
  if(isF){
    if(!$("#periodMulti").options.length){
      const reals=ed.periods.filter(p=>!p.mix);
      $("#periodMulti").innerHTML=reals.map(p=>`<option value="${p.id}">${p.label}</option>`).join("");
    }
    for(const option of $('#periodMulti').options){
      option.disabled=blockedPeriod({id:option.value});
      if(option.disabled) option.selected=false;
    }
    applyFantasyMix();
  }
  fillMixFields();fillColors();fillAtmosphereFields();
  populateSlots();updatePreview();
}
/* 색 — 분장이 가진 색. Costume Mix 는 컬렉션 전체의 색. 'Random' 은 생성 때 그 분장의 색에서 뽑는다.
 * 색이 정해진 분장(colors: [])은 색 칸을 하나로 둔다. */
function colorPool(){
  const ed=currentPack();
  if(ed.id==='cross') return (mainCostume&&ed.periods.find(p=>p.id===mainCostume)?.colors)||ed.pools.colors;
  const p=currentPeriod();
  return p?.styleColors?.[$("#style").value]||p?.colors||ed.pools.colors;
}
function fixedColors(){
  const ed=currentPack();
  if(ed.id==='cross') return false;
  const p=currentPeriod();
  return !!(p&&p.colors&&!p.colors.length);
}
function fillColors(){
  const ko=selectLang==='ko';
  if(fixedColors()){
    fill("#color",[{value:"",label:"Character colors",text:ko?"캐릭터 색 그대로":"Character colors"}]);
    fill("#accent",[{value:"none",label:"None",text:ko?"없음":"None"}]);
    return;
  }
  const cols=colorPool().map(c=>({value:c,label:c,text:ko?(colorKo[c]||c):c}));
  fill("#color",[{value:"",label:"Random",text:ko?"랜덤":"Random"},...cols]);
  fill("#accent",[{value:"none",label:"None",text:ko?"없음":"None"},{value:"random",label:"Random",text:ko?"랜덤":"Random"},...cols]);
}
/* OTHER — 등급별 화면 연출 풀(렌즈 · 필름 · 구도)에서 채운다. 보이는 칸이라 지우거나 고쳐 쓸 수 있다. */
function garnishFor(){return [];}
function otherTags(){ return $("#other").value.split(",").map(t=>t.trim()).filter(Boolean); }
/* 디테일 'Random' 은 셔플·생성 때 한 번 정한다 */
let detailRoll="Medium";
function effectiveDetail(){ const v=$("#detail").value; return v==="Random"?detailRoll:v; }
function exposureName(x){ const k=Object.keys(EXPOSURE).find(k=>EXPOSURE[k]===x)||'Classic'; return selectI18n.staticOptions.exposure[selectLang][k]; }
/* 값이 바뀐 문만 문짝이 한 번 열렸다 닫힌다 — transform 만 써서 자리 · 크기는 그대로 */
const doorSeen={};
function flapChanged(){
  const calm=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.querySelectorAll(".doors .cell").forEach(c=>{
    const v=[...c.querySelectorAll("select")].map(e=>e.multiple?[...e.selectedOptions].map(o=>o.value).join("+"):e.value).join("|");
    const no=c.dataset.no;
    if(!calm&&no in doorSeen&&doorSeen[no]!==v&&!c.classList.contains("closed")){c.classList.remove("flap");void c.offsetWidth;c.classList.add("flap");}
    doorSeen[no]=v;
  });
}
function updatePreview(){
  flapChanged();
  const ko=selectLang==='ko';
  const p=currentPeriod(),st=readState();
  renamePeriodOptions();
  const gn=genderName(p);
  const mixed=$("#collection").value==='cross';
  const title=mixed?periodDisplay():(ko?(gn.ko||gn.en):(gn.en||periodDisplay()));
  const heading=$("#previewEra");heading.replaceChildren();heading.setAttribute('aria-label',title);
  document.querySelector('.peek').classList.toggle('is-mix',mixed);
  title.split(' + ').forEach((name,i)=>{
    const part=document.createElement('span');part.className='peek-part';
    if(i){const join=document.createElement('span');join.className='peek-join';join.textContent=' + ';join.setAttribute('aria-hidden','true');part.append(join);}
    const value=document.createElement('bdi');value.textContent=name;part.append(value);heading.append(part);
  });
  const fid=outputModeText();
  const gen=$("#collection").value==='__none__'?(ko?'성별 무관':'Any gender'):(selectI18n.staticOptions.gender[selectLang][$("#gender").value]||$("#gender").value);
  /* 노출이 가까운 단계로 내려갔으면 그렇게 적는다 */
  const xs=st.exposure!==st.exposureWanted?`${exposureName(st.exposure)} (${ko?'최대':'max'})`:exposureName(st.exposureWanted);
  const mixText=mixSelectionText(p,ko);
  $("#previewMode").textContent=`${fid} · ${xs} · ${gen}${mixText?' · '+mixText:''}`;
  /* 채광창 캡션 — 손에 든 것 · 얼굴 분장 · 장소를 고른 그대로 한 줄로 적는다. */
  const lines=$("#plateLines");
  if(lines){lines.textContent=TAIL_SLOTS.map(s=>{
    const el=$("#"+s),o=el&&el.selectedOptions[0];
    return (o&&el.value&&!el.disabled)?o.textContent.replace(/^⊘ /,''):'';
  }).filter(Boolean).join(' · ');lines.title=lines.textContent;}
}
const INDEX_FIELDS=["collection","period","gender","exposure","detail","color","accent","other"];
function randomIndexField(id){
  if(id==="collection"){const el=$("#collection");el.selectedIndex=Math.floor(Math.random()*el.options.length);updatePack();return;}
  if(id==="period"){
    if($("#collection").value==='cross'){
      if(mainCostume) return;
      const opts=[...$("#periodMulti").options].filter(o=>!o.disabled&&(eastRandom||!EDITIONS.cross.periods.find(p=>p.id===o.value)?.east));const r=Math.random();
      const n=r<0.15?0:r<0.7?2:3;
      const chosen=new Set(sample(opts.map(o=>o.value),n));
      [...$("#periodMulti").options].forEach(o=>o.selected=chosen.has(o.value));
      applyFantasyMix();
    }else{const el=$("#period"),ed=currentPack();const opts=[...el.options].filter(o=>eastRandom||!ed.periods.find(p=>p.id===o.dataset.periodId)?.east);
      if(opts.length)el.value=rand(opts).value;}
    return;
  }
  if(id==="style"||id==="motif"){
    const el=$("#"+id);if(el.options.length)el.selectedIndex=Math.floor(Math.random()*el.options.length);return;
  }
  if(id==="color"){$("#color").value=(fixedColors()||$("#collection").value==='cross')?"":(Math.random()<0.5?"":rand(colorPool()));return;}
  if(id==="accent"){$("#accent").value=(fixedColors()||Math.random()<0.6)?"none":"random";return;}
  if(id==="exposure"){$("#exposure").value=rand(["Covered","Classic","Classic","Daring"]);return;}
  if(id==="fidelity"){$("#fidelity").value="Editorial";return;}
  if(id==="other") return;                 // 추가 태그는 사람이 적는 칸 — 사진 · 분위기 태그를 저절로 채우지 않는다
  if(id==="detail"){$("#detail").value=rand(["Simple","Medium","Medium","Max"]);return;}
  const el=$("#"+id);el.selectedIndex=Math.floor(Math.random()*el.options.length);
}
function applyPicks(picks,only=null){
  /* 의상을 먼저 넣고 '어울리는 것만' 목록을 새 분장으로 바꾼 뒤 나머지 칸을 넣는다 — 옛 목록에 없어 비는 일이 없게 */
  if(!only&&picks.garment&&!skips.garment&&!locks.garment&&$("#garment").value!==picks.garment){$("#garment").value=picks.garment;refreshFit();}
  ALL_SLOTS.forEach(s=>{
    if(only&&s!==only)return;
    if(skips[s])return;
    if(locks[s]&&!only){
      const empty=s==='accessories'?Array.isArray(picks[s])&&!picks[s].length:picks[s]==='';
      const current=s==='accessories'?getMulti(s):$("#"+s).value;
      if(!empty||!(Array.isArray(current)?current.length:current))return;
      setLock(s,false);
    }
    const el=$("#"+s);
    if(s==='accessories'){setMulti('accessories',picks.accessories||[]);return;}
    const v=picks[s];
    const has=val=>[...el.options].some(o=>o.value===val);
    if(v&&has(v)){el.value=v;return;}
    /* 롤이 비었거나(slotChance) 드롭다운에 없는 값이면 None. 이전 값을 남기지 않는다. */
    if(s!=='garment'&&has(''))el.value='';
  });
  refreshFit();
}
function currentPrev(){const prev={};ALL_SLOTS.forEach(s=>prev[s]=s==='accessories'?getMulti('accessories'):$("#"+s).value);return prev;}
function reconcilePicks(before=currentPrev(),after=guardedMixPicks(currentPack(),readState(),before)){
  if(JSON.stringify(before)===JSON.stringify(after))return false;
  for(const slot of ALL_SLOTS)if(locks[slot]&&JSON.stringify(before[slot])!==JSON.stringify(after[slot]))setLock(slot,false);
  applyPicks(after);updatePreview();
  $("#status").textContent="INCOMPATIBLE PART REMOVED";
  return true;
}
/* 드롭다운의 '랜덤'(색 · 포인트 색 · 옷 장식 · 배경)을 한 번 뽑은 값. 다시 뽑기 전까지 그대로 써서
 * 24번 문을 그대로 열면 같은 쪽지가 나온다. randomize()가 비운다. */
let rollMemo={};
/* 갈래로 묶인 분장을 잠그면 그 갈래 전체에서 뽑는다. 갈래 안의 한 분장을 잠그면 그것만.
 * null 은 '다시 계산' — 잠금을 누르거나 분장 · 유형을 손으로 바꾸면 비운다. */
let lockFamily=null;
function famOf(p){const o=TN_FAMILY_OF[p.id];return o?o[0]:p.label.split(' · ')[0];}
function famRoot(p){const o=TN_FAMILY_OF[p.id];return o?!!o[1]:!p.label.includes(' · ');}
function familyMembers(key){const out=[];for(const k of ['classic','holiday','stage'])for(const p of periodList(EDITIONS[k]))if(famOf(p)===key&&(eastRandom||!p.east))out.push({k,p});return out;}
function familyOfLock(){const p=currentPeriod();if($("#collection").value==='cross'||!p||!famRoot(p))return '';return familyMembers(famOf(p)).length>1?famOf(p):'';}
function randomize(){
  rollMemo={};
  detailRoll=rand(["Simple","Medium","Medium","Max"]);
  /* 슬롯·의상 결·모티프·색이 잠겼으면 그 후보를 바꾸는 상위 선택은 유지한다. */
  const holdIndex=ALL_SLOTS.some(s=>locks[s])||locks.style||locks.motif||locks.color||locks.accent;
  const mainPinned=!!mainCostume&&$("#collection").value==='cross';
  const collectionChanged=!locks.collection&&!locks.period&&!mainPinned&&!holdIndex;
  if(collectionChanged) randomIndexField("collection");
  if(locks.period&&!holdIndex&&!mainPinned){
    if(lockFamily===null)lockFamily=familyOfLock();
    /* 분장 유형도 잠겨 있으면 그 유형 안의 갈래만 */
    const m=lockFamily&&rand(familyMembers(lockFamily).filter(x=>!locks.collection||x.k===$("#collection").value));
    if(m){if($("#collection").value!==m.k){$("#collection").value=m.k;updatePack();}$("#period").value=m.p.label;}
  }
  ["period","gender","exposure"].forEach(id=>{ if(locks[id]||holdIndex||(id==='period'&&mainPinned))return; randomIndexField(id); });
  fillMixFields();fillAtmosphereFields();
  if(!locks.style&&!holdIndex) randomIndexField("style");
  if(!locks.motif) randomIndexField("motif");
  if(!locks.detail) randomIndexField("detail");
  fillColors();
  if(!locks.color) randomIndexField("color");
  if(!locks.accent) randomIndexField("accent");
  if(!locks.other) randomIndexField("other");
  populateSlots();
  const st=readState();
  const picks=rollPicks(st.edition,st,locks,currentPrev());
  applyPicks(picks);
  updatePreview();
  $("#status").textContent="DRAWN AGAIN";
}
/* 분장·성별·유형이 바뀌면 이전 항목은 목록에 없으므로 슬롯만 새로 뽑는다 (잠금 존중). 시작 시에도 한 번. */
function rollSlotsOnly(){
  const st=readState();
  const picks=rollPicks(st.edition,st,locks,currentPrev());
  applyPicks(picks);
  updatePreview();
}
/* 🎲 — 그 줄만 다시 뽑는다. 의상 슬롯은 나머지를 전부 잠근 채 롤을 돌려 그 슬롯만 취한다. */
function rerollField(id){
  if(INDEX_FIELDS.includes(id)){
    if(id==="collection"||id==="period")lockFamily=null;
    if(id==="detail") detailRoll=rand(["Simple","Medium","Medium","Max"]);
    if(id==="exposure"){randomIndexField(id);recut();return;}
    randomIndexField(id);
    if(["collection","period"].includes(id))fillMixFields();
    if(["collection","period","gender","fidelity"].includes(id))fillAtmosphereFields();
    if(["collection","period","style","gender","fidelity","exposure"].includes(id)){fillColors();populateSlots();if(slotQuery)renderSearchPanel(slotQuery);}
    if(["collection","period","style","gender","fidelity","exposure"].includes(id)) rollSlotsOnly();
    updatePreview();return;
  }
  if(!ALL_SLOTS.includes(id)||skips[id])return;
  const st=readState();
  /* 칸 하나만 다시 뽑을 때는 드롭다운과 같은 범위(분장 조합의 '어울리는 것만 / 전체')에서 지금과 다른 하나.
   * 없음은 뽑지 않는다. 의상 · 장신구는 원래 방식. */
  if(id!=='garment'&&id!=='accessories'){
    const chosen={};
    ALL_SLOTS.forEach(s=>{if(s===id||s==='accessories'||skips[s])return;const it=slotOptions(st.edition,s,st).find(o=>o.id===$("#"+s).value);if(it)chosen[s]=it;});
    chosen.accessories=slotOptions(st.edition,'accessories',st).filter(o=>getMulti('accessories').includes(o.id));
    const cur=$("#"+id).value;
    const pool=fitOptions(st.edition,id,st,slotOptionsRoll(st.edition,id,st)).filter(it=>it.p&&it.id!==cur&&compatible(it,chosen));
    if(pool.length) $("#"+id).value=rand(pool).id;
    updatePreview();
    $("#status").textContent=pool.length?"REROLLED · "+slotDisplayName(id).toUpperCase():"NO OTHER ITEM";
    return;
  }
  const lk={};ALL_SLOTS.forEach(s=>lk[s]=s!==id);
  const picks=rollPicks(st.edition,st,lk,currentPrev());
  applyPicks(picks,id);
  updatePreview();
  $("#status").textContent="REROLLED · "+slotDisplayName(id).toUpperCase();
}
document.querySelectorAll(".reroll").forEach(b=>b.addEventListener("click",()=>rerollField(b.dataset.reroll)));
function compose(){
  const st=readState();
  const picked={};ALL_SLOTS.forEach(s=>{if(!skips[s])picked[s]=s==='accessories'?getMulti('accessories'):$("#"+s).value});
  if(!skips.accessories && multiMode.accessories==='random' && picked.accessories.length>1){
    const main=st.edition.id==='cross'&&mainCostume?st.edition.periods.find(p=>p.id===mainCostume):null;
    const required=new Set(main?.need?.accessories||[]);
    const core=picked.accessories.filter(id=>required.has(id));
    picked.accessories=core.length?core:[rand(picked.accessories)];
  }
  st.colorChoice=$("#color").value;
  st.accentChoice=$("#accent").value;
  st.extraTags=otherTags();
  const made=composeFrom(st.edition,st,picked);
  reconcilePicks(picked,made.picks);
  lastScene=made.scene; lastExposure=made.exposure??1;
  return made.prompt;
}
["period","gender","fidelity","style"].forEach(id=>
  $("#"+id).addEventListener("change",()=>{if(id==='period')fillMixFields();fillAtmosphereFields();fillColors();populateSlots();rollSlotsOnly();}));
$("#motif").addEventListener("change",updatePreview);
$("#exposure").addEventListener("change",recut);
/* 노출만 바꿀 때 — 지금 의상에 같은 옷의 다른 재단(v:)이 있으면 그 재단으로 갈아입히고,
 * 나머지 칸은 새 노출에서도 고를 수 있고 새 목선과 부딪히지 않는 한 그대로 둔다. 없으면 예전처럼 새로 뽑는다. */
function recut(){
  const before=currentPrev(),ed=currentPack();
  const findItem=id=>{for(const p of ed.periods){const it=(p.slots?.garment||[]).find(i=>i.id===id);if(it)return it;}return null;};
  const old=findItem(before.garment);
  fillColors();populateSlots();
  const st=readState();
  const sib=old&&old.fam?slotOptions(st.edition,'garment',st).find(it=>it.fam===old.fam):null;
  if(!sib){rollSlotsOnly();return;}
  const prev={...before,garment:sib.id},lk={garment:true,accessories:false};
  ALL_SLOTS.forEach(s=>{
    if(s==='garment'||s==='accessories')return;
    if(before[s]===''){lk[s]=true;return;}
    const it=slotOptions(st.edition,s,st).find(o=>o.id===before[s]);
    lk[s]=!!it&&!(it.avoidNeck&&sib.neckline&&it.avoidNeck.includes(sib.neckline));
  });
  const picks=rollPicks(st.edition,st,lk,prev);
  $("#garment").value=sib.id;refreshFit();
  ALL_SLOTS.forEach(s=>{
    if(s==='garment'||skips[s])return;
    if(s==='accessories'){
      const offered=new Set(slotOptions(st.edition,'accessories',st).map(o=>o.id));
      const keep=(before.accessories||[]).filter(id=>offered.has(id));
      setMulti('accessories',keep.length===(before.accessories||[]).length?keep:(picks.accessories||keep));
      return;
    }
    const el=$("#"+s),v=picks[s],has=val=>[...el.options].some(o=>o.value===val);
    if(v&&has(v))el.value=v;else if(has(''))el.value='';
  });
  reconcilePicks();
  updatePreview();
  $("#status").textContent="RECUT · SAME COSTUME";
}
$("#periodMulti").addEventListener("change",()=>{applyFantasyMix();populateSlots();updatePreview();});

let serial=1;
/* 마지막으로 뽑힌 분장 — Costume Mix 에서는 드롭다운이 아니라 실제로 뽑힌 분장을 포장지에 적는다. */
let lastScene=null, lastExposure=1;

/* ---------------- 24번 문과 종이 쪽지 ----------------
 * 문을 열면 선택한 프롬프트를 종이에 표시한다. */
let doorTimers=[],noteCloseTimer=null,noteReturnFocus=null,noteActive=false,noteOverflow='',notePadding='';
let hudFull='';
function hudComplete(){const el=$('#prompt');if(hudFull&&el.textContent!==hudFull)el.textContent=hudFull;}
function ringDoor(text){
  doorTimers.forEach(clearTimeout);doorTimers=[];clearTimeout(noteCloseTimer);hudFull=text;
  const front=document.querySelector('.calendar'),zone=$('#resultZone');
  const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  zone.classList.remove('closing');if(!noteActive)zone.classList.remove('open');
  $('#prompt').textContent=text;$('#prompt').scrollTop=0;front.classList.add('door-open');
  const reveal=()=>{
    if(!noteActive){
      noteReturnFocus=document.activeElement;noteOverflow=document.body.style.overflow;notePadding=document.body.style.paddingRight;
      const gap=Math.max(0,innerWidth-document.documentElement.clientWidth);document.body.style.paddingRight=gap+'px';document.body.style.overflow='hidden';front.inert=true;noteActive=true;
    }
    zone.classList.add('open');$('#copyBtn').focus({preventScroll:true});
  };
  if(noteActive)reveal();else doorTimers.push(setTimeout(reveal,calm?0:280));
  doorTimers.push(setTimeout(()=>front.classList.remove('door-open'),calm?0:380));
}
function dismissHud(){
  const zone=$('#resultZone');if(!zone.classList.contains('open')||zone.classList.contains('closing'))return;
  doorTimers.forEach(clearTimeout);document.querySelector('.calendar').classList.remove('door-open');zone.classList.add('closing');$('#status').textContent='NOTE CLOSED';
  noteCloseTimer=setTimeout(()=>{
    zone.classList.remove('open','closing');
    document.querySelector('.calendar').inert=false;document.body.style.overflow=noteOverflow;document.body.style.paddingRight=notePadding;noteActive=false;
    (noteReturnFocus?.isConnected?noteReturnFocus:$('#transcribeBtn')).focus({preventScroll:true});
  },matchMedia('(prefers-reduced-motion: reduce)').matches?0:160);
}

function transcribe(){
  if($("#detail").value==="Random") detailRoll=rand(["Simple","Medium","Medium","Max"]);
  const p=compose();

  const ed=currentPack(),sc=lastScene||currentPeriod(),no=serial++;
  const gn=genderName(sc);
  $("#sheetTitle").textContent=sc.mix?periodDisplayEnglish():gn.en;
  const mixText=mixSelectionText(sc,true);
  $("#sheetSub").textContent=sc.mix?'':[(gn.ko||''),mixText].filter(Boolean).join(' · ');
  const fid=outputModeText("en");
  const xk=Object.keys(EXPOSURE).find(k=>EXPOSURE[k]===lastExposure)||'Classic';
  $("#sheetOccasion").textContent=`${fid} · ${xk}`.toUpperCase();
  $("#sheetMeta").textContent=`${ed.id==='__none__'?'ANY GENDER':$("#gender").value.toUpperCase()} · DETAIL ${effectiveDetail().toUpperCase()}`;
  $("#sheetCode").textContent=`${ed.id==='cross'?(EDITIONS[sc._from]||ed).volume:ed.volume} · ${sc.mix?'X-00':sc.callNo} · No. ${String(no).padStart(4,"0")}`;
  $("#status").textContent="DOOR OPENED";
  keepTreat(p);
  ringDoor(p);
}
/* 받은 쪽지 — 창을 연 동안만 최근 20개, 같은 프롬프트는 한 번만. 누르면 다시 뽑지 않고 그 쪽지를 그대로 다시 연다. */
const treats=[];
let treatNo=0;
const SHEET_FIELDS=["sheetTitle","sheetSub","sheetOccasion","sheetMeta","sheetCode"];
function keepTreat(prompt){
  /* 목록에 이미 있는 프롬프트(그대로 다시 받기 · 다시 열기)는 또 쌓지 않는다 */
  if(treats.some(t=>t.prompt===prompt)) return;
  const t={prompt,at:new Date(),no:++treatNo};SHEET_FIELDS.forEach(id=>t[id]=$("#"+id).textContent);
  const d=t.at,p2=n=>String(n).padStart(2,"0");t.atStr=`${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())} ${p2(d.getHours())}:${p2(d.getMinutes())}`;
  treats.unshift(t);if(treats.length>20)treats.length=20;renderTreats();
}
function renderTreats(){
  const ol=$("#treatsList");ol.innerHTML="";
  $("#treatsEmpty").hidden=treats.length>0;
  ["treatsTxt","treatsMd","treatsNote"].forEach(id=>$("#"+id).disabled=!treats.length);
  treats.forEach((t,i)=>{
    const li=document.createElement("li");
    const open=document.createElement("button");open.type="button";open.className="treat-open";open.title="다시 열기";
    const hm=t.at.toTimeString().slice(0,5);
    const name=document.createElement("span");name.className="treat-name";name.textContent=t.sheetTitle;
    if(t.sheetSub){const ko=document.createElement("span");ko.className="treat-ko";ko.textContent=t.sheetSub;name.append(ko);}
    const time=document.createElement("span");time.className="treat-time";time.textContent=hm;
    const no=document.createElement("span");no.className="treat-no";no.textContent=t.no;
    const sub=document.createElement("span");sub.className="treat-sub";sub.textContent=t.sheetOccasion;
    open.append(no,name,time,sub);open.addEventListener("click",()=>reopenTreat(i));
    const cp=document.createElement("button");cp.type="button";cp.className="treat-copy";cp.textContent="COPY";cp.title="프롬프트 복사";
    cp.addEventListener("click",async()=>{try{await navigator.clipboard.writeText(t.prompt);$("#status").textContent="COPIED";}catch(e){$("#status").textContent="COPY FAILED";}});
    li.append(open,cp);ol.append(li);
  });
}
/* TXT · MD · 노트 — 형식은 note.js(에디션 공통). 항목에 에디션 이름을 달아 노트에서 탭으로 나뉘게 한다. */
const treatEntries=()=>treats.map(t=>({edition:"Tinsel",title:t.sheetTitle,sub:t.sheetSub,meta:[t.sheetOccasion,t.sheetMeta].filter(Boolean).join(" · "),code:t.sheetCode,at:t.atStr,prompt:t.prompt}));
const treatStamp=()=>{const d=new Date(),p2=n=>String(n).padStart(2,"0");return `${d.getFullYear()}${p2(d.getMonth()+1)}${p2(d.getDate())}-${p2(d.getHours())}${p2(d.getMinutes())}`;};
$("#treatsTxt").addEventListener("click",()=>PANote.download(`tinsel-${treatStamp()}.txt`,PANote.toTxt(treatEntries()),"text/plain;charset=utf-8"));
$("#treatsMd").addEventListener("click",()=>PANote.download(`tinsel-${treatStamp()}.md`,PANote.toMd(treatEntries()),"text/markdown;charset=utf-8"));
$("#treatsNote").addEventListener("click",()=>PANote.download(`prompt-archive-note-${treatStamp()}.html`,PANote.toHtml(treatEntries()),"text/html;charset=utf-8"));
renderTreats();
function reopenTreat(i){
  const t=treats[i];if(!t)return;
  SHEET_FIELDS.forEach(id=>$("#"+id).textContent=t[id]);
  $("#status").textContent="NOTE AGAIN";
  ringDoor(t.prompt);
}
async function copyText(){
  hudComplete();
  const text=$("#prompt").textContent;
  try{await navigator.clipboard.writeText(text)}catch(e){
    const ta=document.createElement("textarea");ta.value=text;document.body.appendChild(ta);ta.select();document.execCommand("copy");ta.remove();
  }
  const b=$("#copyBtn"),old=b.textContent;b.textContent="Copied";setTimeout(()=>b.textContent=old,850);
}
function saveText(){
  hudComplete();
  const blob=new Blob([$("#prompt").textContent],{type:"text/plain"});
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="prompt_archive_tinsel.txt";a.click();URL.revokeObjectURL(a.href);
}
const skipBtn=slot=>document.querySelector('.skip[data-skip="'+slot+'"]');
const lockBtn=slot=>document.querySelector('.lock[data-lock="'+slot+'"]');
function paintSkip(slot){
  const on=!!skips[slot],b=skipBtn(slot);
  if(!b)return;
  b.classList.toggle("skipped",on);
  b.textContent=on?"+":"−";
  b.title=on?"이 슬롯 다시 쓰기":"이 슬롯 빼기";
  const f=fieldOf(slot);
  f.classList.toggle("slot-off",on);
  $("#"+slot).disabled=on;
  const mt=f.querySelector(".multi-toggle");if(mt)mt.disabled=on;
}
/* 잠금 개수 — 잠금 단추의 모양이 바뀔 때마다(어디서 바꾸든) 다시 센다 */
function paintLockCount(){
  const n=Object.keys(locks).filter(k=>locks[k]).length;
  $("#lockCount").textContent=n;$("#unlockAll").disabled=!n;
}
new MutationObserver(paintLockCount).observe(document.body,{subtree:true,attributes:true,attributeFilter:['class']});
function setLock(id,on){
  locks[id]=on;if(id==='period'||id==='collection')lockFamily=null;
  const b=lockBtn(id);if(b){b.classList.toggle("locked",on);b.textContent=on?"◆":"◇";}
  paintLockCount();
}
$("#unlockAll").addEventListener("click",()=>{Object.keys(locks).forEach(k=>{if(locks[k])setLock(k,false);});});
document.querySelectorAll(".lock").forEach(b=>{
  const id=b.dataset.lock;
  locks[id]=false;
  b.addEventListener("click",()=>{
    if(skips[id])return;                     // 제외된 슬롯은 잠글 수 없다
    locks[id]=!locks[id];
    if(id==='period')lockFamily=null;
    b.classList.toggle("locked",locks[id]);
    b.textContent=locks[id]?"◆":"◇";
  });
});
let savedSkips=[];
try{savedSkips=JSON.parse(localStorage.getItem("tinsel.skips")||"[]");}catch(e){}
document.querySelectorAll(".skip").forEach(b=>{
  const id=b.dataset.skip;
  /* 뺀 칸(얼굴 분장 등)은 다음에 열어도 빠진 채로 둔다. */
  skips[id]=savedSkips.includes(id);
  paintSkip(id);
  b.addEventListener("click",()=>{
    skips[id]=!skips[id];
    try{localStorage.setItem("tinsel.skips",JSON.stringify(Object.keys(skips).filter(k=>skips[k])));}catch(e){}
    if(skips[id]&&locks[id]){                // 제외하면 잠금은 푼다
      locks[id]=false;
      const l=lockBtn(id);
      if(l){l.classList.remove("locked");l.textContent="◇"}
    }
    paintSkip(id);
    updatePreview();
  });
});

/* ---------------- 다중 선택 위젯 ----------------
 * 상태는 숨은 <select multiple> 이 가진다. 위젯은 그 옵션을 체크박스로 그린다.
 * accessories: '＋ 함께 사용' 이면 체크한 전부, '🎲 랜덤 1개' 면 생성마다 하나.
 * period(분장 섞기): 체크한 분장끼리 섞는다. 프리셋 칩 + '어울리는 것끼리' 토글. */
const multiMode={accessories:'combine'};
let coherentMix=true;
try{ const v=localStorage.getItem("tinsel.coherent"); if(v!==null) coherentMix=v==="1"; }catch(e){}
let mainCostume='';
let crossMax=2;
try{const n=Number(localStorage.getItem('tinsel.crossMax'));if([1,2,3].includes(n))crossMax=n;}catch(e){}
const multiSelectId={accessories:'accessories',period:'periodMulti'};
function getMulti(key){ return [...$("#"+multiSelectId[key]).selectedOptions].map(o=>o.value); }
function setMulti(key,ids){
  const set=new Set(ids);
  [...$("#"+multiSelectId[key]).options].forEach(o=>o.selected=set.has(o.value));
  if(key==='period'&&!set.has(mainCostume))mainCostume='';
  if(key==='period') applyFantasyMix(); else renderMulti(key);
}
function renderMulti(key){
  const root=document.querySelector(`[data-multi="${key}"]`);if(!root)return;
  const sel=$("#"+multiSelectId[key]);
  const list=root.querySelector(".multi-list");
  const summary=root.querySelector(".multi-summary");
  const ko=selectLang==='ko';
  const ed=currentPack();
  list.innerHTML="";
  const opts=[...sel.options];
  let lastGroup=null;
  for(const o of opts){
    if(key==='period'&&mainCostume&&o.value!==mainCostume&&!ed.periods.find(p=>p.id===o.value)?.blendable)continue;
    const period=key==='period'?ed.periods.find(p=>p.id===o.value):null;
    const g=period?[selectI18n.staticOptions.collection[selectLang][period._from],ko?period.groupKo:period.groupEn].filter(Boolean).join(' · '):(o.parentElement.tagName==='OPTGROUP'?o.parentElement.label:'');
    if(g!==lastGroup){lastGroup=g;if(g){const hd=document.createElement("div");hd.className="multi-group";hd.textContent=g;list.appendChild(hd);}}
    const lab=document.createElement("label");lab.className="check-option"+(o.selected?" on":"")+(bans.has(o.value)?" banned":"");
    const cb=document.createElement("input");cb.type="checkbox";cb.value=o.value;cb.checked=o.selected;
    const span=document.createElement("span");
    let text=o.textContent;
    if(key==='period'){const p=ed.periods.find(p=>p.id===o.value);text=p?label(p.label,{editionId:p._from,periodId:p.id}):o.textContent;}
    span.textContent=text;
    cb.addEventListener("change",()=>{o.selected=cb.checked;if(key==='period')applyFantasyMix();else renderMulti(key);sel.dispatchEvent(new Event("change",{bubbles:true}));if(key==='period'){populateSlots();updatePreview();}});
    lab.append(cb,span);
    if(key==='period'){
      const row=document.createElement('div');row.className='check-row';
      const main=document.createElement('button');main.type='button';main.className='main-pick'+(mainCostume===o.value?' on':'');
      main.textContent=mainCostume===o.value?'★':'☆';main.title=ko?'메인 분장으로 고정':'Pin as main costume';
      main.setAttribute('aria-label',main.title+' · '+text);
      main.addEventListener('click',()=>{mainCostume=mainCostume===o.value?'':o.value;if(mainCostume)o.selected=true;applyFantasyMix();fillColors();populateSlots();rollSlotsOnly();});
      row.append(lab,main);list.appendChild(row);
    }else list.appendChild(lab);
  }
  const chosen=opts.filter(o=>o.selected);
  if(key==='period'){
    summary.textContent=chosen.length?periodDisplay():(ko?'모든 분장':'All costumes');
    const pr=root.querySelector("#periodPresets");pr.innerHTML="";
    if(mainCostume){const note=document.createElement('div');note.className='multi-coherent';note.textContent=ko?'★ 메인 의상·필수 소품 유지. 서브는 원형 장신구만':'★ Main outfit and required props stay. Subs add base accessories';pr.appendChild(note);}
    else{const coh=document.createElement("label");coh.className="multi-coherent";
      const cb=document.createElement("input");cb.type="checkbox";cb.checked=coherentMix;
      cb.addEventListener("change",()=>{coherentMix=cb.checked;try{localStorage.setItem("tinsel.coherent",coherentMix?"1":"0");}catch(e){}});
      const sp=document.createElement("span");sp.textContent=ko?"🧩 한 분장으로 맞추기":"🧩 Keep each note to one costume";
      coh.append(cb,sp);pr.appendChild(coh);}
    const limit=document.createElement('label');limit.className='multi-limit';
    const name=document.createElement('span');name.textContent=ko?'한 결과의 최대 분장 수':'Max costumes per result';
    const count=document.createElement('select');for(const n of [1,2,3]){const option=document.createElement('option');option.value=String(n);option.textContent=String(n);count.appendChild(option);}count.value=String(crossMax);
    count.addEventListener('change',()=>{crossMax=Number(count.value);try{localStorage.setItem('tinsel.crossMax',String(crossMax));}catch(e){}rollSlotsOnly();});
    limit.append(name,count);pr.appendChild(limit);
    if(!mainCostume)for(const p of FANTASY_PRESETS){const b=document.createElement("button");b.type="button";b.className="multi-preset";b.textContent=ko?p.ko:p.en;
      b.addEventListener("click",()=>{setMulti('period',p.ids);populateSlots();updatePreview();});pr.appendChild(b);}
  }else{
    summary.textContent=chosen.length?chosen.map(o=>o.textContent.replace(/^⊘ /,'')).join(" · "):(ko?'없음':'None');
    root.querySelectorAll(".multi-mode").forEach(b=>b.classList.toggle("on",b.dataset.mode===multiMode[key]));
  }
}
document.querySelectorAll(".multi-select").forEach(root=>{
  const key=root.dataset.multi;
  const toggle=root.querySelector(".multi-toggle"),menu=root.querySelector(".multi-menu");
  toggle.addEventListener("click",e=>{e.stopPropagation();const open=menu.hidden;closeMenus();menu.hidden=!open;toggle.setAttribute("aria-expanded",String(open));if(open){renderMulti(key);placeMenu(menu,toggle);}});
  menu.addEventListener("click",e=>e.stopPropagation());
  root.querySelectorAll(".multi-mode").forEach(b=>b.addEventListener("click",()=>{multiMode[key]=b.dataset.mode;renderMulti(key);updatePreview();}));
  const none=root.querySelector(".multi-none");
  if(none) none.addEventListener("click",()=>{setMulti(key,[]);$("#"+multiSelectId[key]).dispatchEvent(new Event("change",{bubbles:true}));});
});
/* 아래 자리가 모자라면 위로 펼치고, 어느 쪽이든 화면 안에서 스크롤되게 높이를 줄인다 */
function placeMenu(menu,anchor){
  menu.style.marginTop="";menu.style.maxHeight="";
  const r=menu.getBoundingClientRect(),a=anchor.getBoundingClientRect(),below=innerHeight-12-r.top,above=a.top-16;
  if(r.height<=below)return;
  const up=above>below,h=Math.min(r.height,Math.max(up?above:below,120));
  menu.style.maxHeight=h+"px";
  if(up)menu.style.marginTop=(a.top-4-h-r.top)+"px";
}
function closeMenus(){$("#searchPanel").hidden=true;document.querySelectorAll(".multi-menu").forEach(m=>{m.hidden=true;});const pm=$("#presetMenu");if(pm)pm.hidden=true;const bm=$("#banMenu");if(bm)bm.hidden=true;document.querySelectorAll(".multi-toggle").forEach(t=>t.setAttribute("aria-expanded","false"));}
document.addEventListener("click",closeMenus);
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeMenus();});

/* ---------------- ⊘ 항목 제외 ---------------- */
/* ⊘ — 그 슬롯의 목록을 체크리스트로 띄운다. 체크 = 랜덤에 나옴, 해제 = 랜덤에서 뺌. 프리셋에 저장된다. */
let banSlot=null;
function openBanMenu(slot){
  closeMenus();banSlot=slot;
  const menu=$("#banMenu"),list=$("#banMenuList"),ko=selectLang==='ko';
  const f=fieldOf(slot),fr=f.getBoundingClientRect(),cr=menu.parentElement.getBoundingClientRect();
  menu.style.top=(fr.bottom-cr.top+3)+"px";
  menu.hidden=false;
  $("#banMenuTitle").textContent=(ko?"랜덤에 나올 항목 — ":"Included in shuffle — ")+slotDisplayName(slot);
  list.innerHTML="";
  const st=readState(),ed=st.edition;
  const items=slotOptions(ed,slot,st).filter(it=>it.t!=='None');
  items.sort((x,y)=>CAT_ORDER.indexOf(FILTER_CAT(x.cat||''))-CAT_ORDER.indexOf(FILTER_CAT(y.cat||'')));
  const allOn=items.every(it=>!bans.has(it.id));
  $("#banMenuAll").textContent=allOn?(ko?"전부 빼기":"Exclude all"):(ko?"전부 넣기":"Include all");
  $("#banMenuAll").onclick=()=>{items.forEach(it=>allOn?bans.add(it.id):bans.delete(it.id));saveBans();populateSlots();renderBanList();openBanMenu(slot);};
  let lastCat=null;
  for(const it of items){
    const g=FILTER_CAT(it.cat||'');
    if(g!==lastCat){lastCat=g;if(g){const hd=document.createElement("div");hd.className="multi-group";hd.textContent="— "+catName(g)+" —";list.appendChild(hd);}}
    const lab=document.createElement("label");lab.className="check-option"+(bans.has(it.id)?" banned":" on");
    const cb=document.createElement("input");cb.type="checkbox";cb.checked=!bans.has(it.id);
    const sp=document.createElement("span");sp.textContent=label(it.t,{editionId:ed.id,itemId:it.id});
    cb.addEventListener("change",()=>{if(cb.checked)bans.delete(it.id);else bans.add(it.id);lab.classList.toggle("banned",!cb.checked);lab.classList.toggle("on",cb.checked);saveBans();populateSlots();renderBanList();});
    lab.append(cb,sp);list.appendChild(lab);
  }
  placeMenu(menu,f);
}
function itemName(id){
  for(const ed of Object.values(EDITIONS)){for(const p of ed.periods)for(const sl of Object.values(p.slots||{}))for(const it of sl)if(it.id===id)return label(it.t,{editionId:ed.id,itemId:id});}
  return id;
}
function renderBanList(){
  const el=$("#banList");if(!el)return;
  if(!bans.size){el.hidden=true;el.innerHTML="";return;}
  el.hidden=false;el.innerHTML="";
  const head=document.createElement("span");head.className="ban-head";head.textContent=selectLang==='ko'?"랜덤에서 뺀 항목:":"Excluded from shuffle:";el.appendChild(head);
  for(const id of bans){const c=document.createElement("button");c.type="button";c.className="ban-chip";c.textContent="⊘ "+itemName(id)+" ×";c.title=selectLang==='ko'?"제외 해제":"Restore";
    c.addEventListener("click",()=>{bans.delete(id);saveBans();populateSlots();renderBanList();});el.appendChild(c);}
}
document.querySelectorAll(".ban").forEach(b=>b.addEventListener("click",e=>{e.stopPropagation();const m=$("#banMenu");if(!m.hidden&&banSlot===b.dataset.ban){m.hidden=true;return;}openBanMenu(b.dataset.ban);}));
$("#banMenu").addEventListener("click",e=>e.stopPropagation());

/* ---------------- 카테고리 켜기/끄기 ---------------- */
function renderCatBar(){
  const el=$("#catBar");if(!el)return;el.innerHTML="";
  const head=document.createElement("span");head.className="ban-head";head.textContent=selectLang==='ko'?"필터:":"Filter:";el.appendChild(head);
  const chip=c=>{
    const b=document.createElement("button");b.type="button";b.className="cat-chip"+(catsOff.has(c.id)?" off":"");
    b.textContent=(catsOff.has(c.id)?"✕ ":"✓ ")+(selectLang==='ko'?c.ko:c.en);
    b.title=selectLang==='ko'?"끄면 드롭다운과 랜덤에서 사라집니다":"Off = hidden from lists and shuffle";
    b.addEventListener("click",()=>{if(catsOff.has(c.id))catsOff.delete(c.id);else catsOff.add(c.id);saveCats();renderCatBar();if(c.id==='mask')updatePack();else populateSlots();rollSlotsOnly();if(slotQuery)renderSearchPanel(slotQuery);updatePreview();});
    el.appendChild(b);
  };
  for(const c of CATS) if(c.id!=='joint') chip(c);

}
renderCatBar();

/* ---------------- 프리셋 ---------------- */
function snapshot(){
  const o={collection:$("#collection").value,period:$("#period").value,periods:fantasyChecked(),gender:$("#gender").value,outputMode:$("#outputMode").value,exposure:$("#exposure").value,
    eerie:$('#eerie').value,backgroundEnabled:$('#backgroundEnabled').checked,background:$('#background').value,
    detail:$("#detail").value,color:$("#color").value,accent:$("#accent").value,other:$("#other").value,
    slots:{},locks:{...locks},skips:{...skips},bans:[...bans],catsOff:[...catsOff],skinChip:true,accMode:multiMode.accessories,coherent:coherentMix,mainCostume,crossMax};
  ALL_SLOTS.forEach(s=>o.slots[s]=s==='accessories'?getMulti('accessories'):$("#"+s).value);
  return o;
}
function restore(saved){
  const o={...saved};
  const alias=id=>tnCanonicalItemId(id);
  const periodAlias=id=>TN_PERIOD_ALIASES[id]||id;
  const restoreSelect=(id,value)=>{const el=$('#'+id),v=alias(value);if([...el.options].some(option=>option.value===v))el.value=v;};
  const oldPeriodLabels={'Elf':'Santa Workshop Helper','Christmas Elf':'Santa Workshop Helper','Victorian Caroler':'Christmas Caroler','Ski Lodge':'Snowy Coat Look'};
  const col=OLD_COLLECTION[o.collection]||o.collection;
  $('#collection').value=EDITIONS[col]?col:'classic';updatePack();
  if(col==='cross')setMulti('period',(o.periods||[]).map(periodAlias));else restoreSelect('period',oldPeriodLabels[o.period]||o.period);
  fillMixFields();restoreSelect('gender',o.gender);$('#fidelity').value='Editorial';restoreSelect('exposure',o.exposure||'Classic');restoreSelect('detail',o.detail);
  syncOutputMode(o.outputMode||(o.backgroundEnabled?'scene':'outfit'));fillAtmosphereFields();
  if(o.eerie)restoreSelect('eerie',o.eerie);if(o.motif&&o.motif!=='none'&&(!o.eerie||o.eerie==='random'))restoreSelect('eerie','motif:'+o.motif);
  if(o.background)restoreSelect('background',o.background);
  fillColors();restoreSelect('color',o.color||'');restoreSelect('accent',o.accent||'none');$('#other').value=o.other||'';
  const live=new Set(COLLECTIONS.flatMap(ed=>ed.periods.flatMap(p=>Object.values(p.slots).flat().map(it=>it.id))));
  bans.clear();(o.bans||[]).map(alias).filter(id=>live.has(id)).forEach(id=>bans.add(id));saveBans();
  catsOff.clear();(o.catsOff||[]).forEach(c=>catsOff.add(c));if(!o.skinChip)catsOff.add('skintone');saveCats();renderCatBar();updatePack();
  multiMode.accessories=o.accMode||'combine';if(o.coherent!==undefined)coherentMix=o.coherent;
  const oldMain=periodAlias(o.mainCostume);mainCostume=col==='cross'&&(o.periods||[]).map(periodAlias).includes(oldMain)&&EDITIONS.cross.periods.some(p=>p.id===oldMain)?oldMain:'';
  crossMax=[1,2,3].includes(Number(o.crossMax))?Number(o.crossMax):2;if(col==='cross')applyFantasyMix();
  Object.keys(skips).forEach(k=>{skips[k]=!!(o.skips||{})[k];paintSkip(k);});populateSlots();
  ALL_SLOTS.forEach(slot=>{const v=(o.slots||{})[slot];if(slot==='accessories')setMulti(slot,(v||[]).map(alias));else if(v!==undefined)restoreSelect(slot,v);});
  const lockable=new Set([...INDEX_FIELDS,...ALL_SLOTS]);
  for(const key of Object.keys(locks))if(!lockable.has(key))delete locks[key];
  for(const k of lockable){locks[k]=!!(o.locks||{})[k];const b=lockBtn(k);if(b){b.classList.toggle('locked',locks[k]);b.textContent=locks[k]?'◆':'◇';}}
  renderBanList();reconcilePicks();updatePreview();
}

function loadPresets(){try{return JSON.parse(localStorage.getItem("tinsel.presets")||"{}");}catch(e){return {};}}
function savePresets(p){try{localStorage.setItem("tinsel.presets",JSON.stringify(p));}catch(e){}}
function renderPresetList(){
  const list=$("#presetList");if(!list)return;list.innerHTML="";
  const p=loadPresets(),names=Object.keys(p),ko=selectLang==='ko';
  $("#presetName").placeholder=ko?"프리셋 이름":"preset name";$("#presetSaveGo").title=ko?"저장":"Save";
  if(!names.length){const e=document.createElement("div");e.className="preset-empty";e.textContent=ko?"저장된 프리셋 없음 — 이름을 쓰고 저장":"No presets yet — type a name and save";list.appendChild(e);return;}
  for(const n of names){
    const row=document.createElement("div");row.className="preset-row";
    const load=document.createElement("button");load.type="button";load.className="preset-load";load.textContent="★ "+n;
    load.addEventListener("click",()=>{restore(p[n]);$("#status").textContent="PRESET LOADED · "+n.toUpperCase();closeMenus();});
    const del=document.createElement("button");del.type="button";del.className="preset-del";del.textContent="×";del.title=ko?"삭제 (두 번 누름)":"delete (press twice)";
    del.addEventListener("click",()=>{
      if(del.dataset.armed){const q=loadPresets();delete q[n];savePresets(q);renderPresetList();$("#status").textContent="PRESET DELETED";return;}
      del.dataset.armed="1";del.textContent=ko?"확인?":"sure?";setTimeout(()=>{delete del.dataset.armed;del.textContent="×";},2500);
    });
    row.append(load,del);list.appendChild(row);
  }
}
function openPresetMenu(){closeMenus();$("#presetMenu").hidden=false;renderPresetList();}
$("#presetOpen").addEventListener("click",e=>{e.stopPropagation();const m=$("#presetMenu");if(m.hidden)openPresetMenu();else m.hidden=true;});
$("#presetMenu").addEventListener("click",e=>e.stopPropagation());
function savePresetFromInput(){
  const inp=$("#presetName"),name=inp.value.trim();
  if(!name){inp.focus();return;}
  const p=loadPresets();p[name]=snapshot();savePresets(p);renderPresetList();inp.value="";
  $("#status").textContent="PRESET SAVED · "+name.toUpperCase();
}
$("#presetSaveGo").addEventListener("click",savePresetFromInput);
$("#presetName").addEventListener("keydown",e=>{
  if(e.key==="Enter") savePresetFromInput();
  if(e.key==="Escape"){$("#presetMenu").hidden=true;}
});

/* 검색 */
/* 항목 검색 — 결과를 검색창 아래 패널에 '카테고리 · 항목' 으로 띄운다.
 * 전체 탭 + 결과가 있는 카테고리 탭만. 클릭하면 해당 슬롯에 바로 선택된다.
 * 드롭다운 자체는 건드리지 않는다. */
let searchCat="all";
const searchHit=(it,lq)=>((it.t||"")+" "+(it.p||"")+" "+(it.k||ID_KO[it.id]||"")).toLowerCase().includes(lq);
function slotDisplayName(slot){
  const f=fieldOf(slot);const lab=f&&f.querySelector("label");
  return lab?lab.textContent:slot;
}
function searchResults(q){
  const st=readState(),lq=q.toLowerCase(),out=[];
  const schema=schemaFor(st.edition,st.gender);
  for(const slot of ALL_SLOTS){
    if(!(slot==='accessories'||schema.includes(slot))) continue;
    for(const it of slotOptions(st.edition,slot,st)){
      if(it.t==='None'||!searchHit(it,lq)) continue;
      out.push({slot,it,target:slot});
    }
  }
  return out;
}
function pickSearchResult(target,id){
  const el=$("#"+target);
  if(![...el.options].some(o=>o.value===id)) return;
  if(target==='accessories'){ setMulti('accessories',[...new Set([...getMulti('accessories'),id])]); }
  else el.value=id;
  if(skips[target]){skips[target]=false;paintSkip(target);}
  updatePreview();
  const f=fieldOf(target);
  f.classList.remove("flash");void f.offsetWidth;f.classList.add("flash");
}
function renderSearchPanel(q){
  const panel=$("#searchPanel"),tabs=$("#searchTabs"),list=$("#searchList");
  if(!q){panel.hidden=true;tabs.innerHTML="";list.innerHTML="";return}
  const res=searchResults(q);
  panel.hidden=false;
  tabs.innerHTML="";list.innerHTML="";
  if(!res.length){
    tabs.hidden=true;
    renderElsewhere(q,list);
    placeMenu(panel,$("#slotSearch"));
    return;
  }
  tabs.hidden=false;
  const byCat=new Map();
  for(const r of res){if(!byCat.has(r.target))byCat.set(r.target,[]);byCat.get(r.target).push(r);}
  if(searchCat!=="all"&&!byCat.has(searchCat)) searchCat="all";
  const mkTab=(key,name,n)=>{
    const b=document.createElement("button");b.type="button";b.className="search-tab"+(searchCat===key?" on":"");
    b.textContent=`${name} ${n}`;b.addEventListener("click",()=>{searchCat=key;renderSearchPanel(q)});tabs.appendChild(b);
  };
  mkTab("all",selectLang==="ko"?"전체":"ALL",res.length);
  for(const [cat,arr] of byCat) mkTab(cat,slotDisplayName(cat),arr.length);
  const shown=searchCat==="all"?res:byCat.get(searchCat);
  const ed=readState().edition;
  for(const r of shown){
    const row=document.createElement("button");row.type="button";row.className="search-row";
    const name=label(r.it.t,{editionId:ed.id,itemId:r.it.id});
    const per=(ed.periods.find(p=>p.id===r.it.periodId)||{}).label||"";
    row.innerHTML=`<span class="search-cat">${slotDisplayName(r.target)}</span><span class="search-name"></span>`;
    row.querySelector(".search-name").textContent=name+(per&&FIDELITY[readState().fidelity]>=2?" · "+label(per,{editionId:ed.id,periodId:r.it.periodId}):"");
    row.addEventListener("click",()=>pickSearchResult(r.target,r.it.id));
    list.appendChild(row);
  }
  placeMenu(panel,$("#slotSearch"));
}
function searchElsewhere(q){
  /* 현재 조건에 없는 항목을 컬렉션 전체에서 찾는다 — 어느 분장에 있는지. */
  const st=readState(),lq=q.toLowerCase(),lv=FIDELITY[st.fidelity]??0,out=[];
  for(const per of st.edition.periods){
    if(per.mix||blockedPeriod(per)) continue;
    for(const [slot,items] of Object.entries(per.slots||{})){
      if(!ALL_SLOTS.includes(slot)) continue;
      for(const it of items){
        if(it.t==='None'||!searchHit(it,lq)) continue;
        if((it.cat&&catsOff.has(it.cat))||paintGone(it.p)||(it.fx!==undefined&&it.fx<lv)) continue;
        if(!genderOk(it,st.gender)) continue;
        out.push({per,slot,it,needLv:Math.max(lv,it.f||0)});
      }
    }
  }
  return out;
}
function jumpToResult(e){
  const lvName=Object.keys(FIDELITY).find(k=>FIDELITY[k]===e.needLv);
  if(FIDELITY[$("#fidelity").value]<e.needLv) $("#fidelity").value=lvName;
  $("#period").value=e.per.label;
  fillMixFields();fillAtmosphereFields();fillColors();
  populateSlots();
  pickSearchResult(e.slot,e.it.id);
  renderSearchPanel(slotQuery);
}
function renderElsewhere(q,list){
  const ed=readState().edition;
  const wrap=document.createElement("div");wrap.className="search-empty";
  const found=searchElsewhere(q);
  const ko=selectLang==='ko';
  if(!found.length){wrap.textContent=ko?`"${q}" — 이 컬렉션에 없습니다`:`"${q}" — not in this collection`;list.appendChild(wrap);return;}
  const head=document.createElement("div");head.className="search-empty-head";
  head.textContent=ko?`"${q}" — 현재 조건에는 없음. 누르면 그 분장으로 이동:`:`"${q}" — not under current settings. Click to jump:`;wrap.appendChild(head);
  const chips=document.createElement("div");chips.className="search-chips";
  for(const e of found){
    const c=document.createElement("button");c.type="button";c.className="search-chip";
    const per=label(e.per.label,{editionId:ed.id,periodId:e.per.id});
    const name=label(e.it.t,{editionId:ed.id,itemId:e.it.id});
    const lvName=Object.keys(FIDELITY)[e.it.f||0];
    const lvTag=(e.it.f||0)>(FIDELITY[$("#fidelity").value]??0)?` · ${selectI18n.staticOptions.fidelity[selectLang][lvName]||lvName}`:"";
    c.textContent=`${per} → ${name}${lvTag}`;
    c.title=slotDisplayName(e.slot);
    c.addEventListener("click",()=>jumpToResult(e));
    chips.appendChild(c);
  }
  wrap.appendChild(chips);list.appendChild(wrap);
}
function applySlotSearch(){
  const q=$("#slotSearch").value.trim();
  slotQuery=q;
  renderSearchPanel(q);
}
$("#slotSearch").addEventListener("input",applySlotSearch);
$("#slotSearchClear").addEventListener("click",()=>{
  $("#slotSearch").value="";applySlotSearch();$("#slotSearch").focus();
});
$("#slotSearch").addEventListener("focus",()=>{closeMenus();if($("#slotSearch").value.trim())renderSearchPanel($("#slotSearch").value.trim())});
$("#slotSearch").addEventListener("keydown",e=>{if(e.key==="Escape"){$("#searchPanel").hidden=true}});
/* 패널 안 클릭은 바깥으로 전파하지 않는다 — 탭 클릭으로 재렌더된 버튼은 closest() 가 못 찾는다 */
document.querySelector(".slot-search").addEventListener("click",e=>e.stopPropagation());
document.addEventListener("click",()=>{ $("#searchPanel").hidden=true; });
/* 조건이 바뀌면 결과도 다시 */
["collection","period","style","gender","fidelity","exposure"].forEach(id=>$("#"+id).addEventListener("change",()=>{if(slotQuery)renderSearchPanel(slotQuery)}));
$("#collection").addEventListener("change",()=>{updatePack();rollSlotsOnly();});
["collection","period"].forEach(id=>$("#"+id).addEventListener("change",()=>{lockFamily=null;}));
$('#outputMode').addEventListener('change',()=>{syncOutputMode();fillAtmosphereFields();reconcilePicks();updatePreview();});
$('#backgroundEnabled').addEventListener('change',()=>{syncOutputMode($('#backgroundEnabled').checked?'scene':'outfit');fillAtmosphereFields();updatePreview();});
$('#eerie').addEventListener('change',updatePreview);
$('#background').addEventListener('change',()=>{reconcilePicks();updatePreview();});
["color","accent","other"].forEach(id=>$("#"+id).addEventListener("change",updatePreview));
["period","style","motif","gender","fidelity","exposure","detail"].forEach(id=>$("#"+id).addEventListener("change",updatePreview));
Object.values(inputs).forEach(sel=>$(sel).addEventListener("change",updatePreview));
Object.values(inputs).forEach(sel=>$(sel).addEventListener("change",()=>{
  reconcilePicks();
}));
/* 24번 문 — 기본은 지금 칸 그대로 쪽지를 준다. "누를 때마다 새로 뽑기"를 켜면 안 잠긴 칸을 전부 다시 뽑은 뒤 준다.
 * 켜고 끈 상태는 이 브라우저에만 기억한다. */
const rerollToggle=$("#rerollToggle");
try{ rerollToggle.checked=localStorage.getItem("tinsel.reroll")==="1"; }catch(e){}
rerollToggle.addEventListener("change",()=>{ try{localStorage.setItem("tinsel.reroll",rerollToggle.checked?"1":"0");}catch(e){} });
$("#transcribeBtn").addEventListener("click",()=>{
  if(rerollToggle.checked) randomize();
  transcribe();
});
/* ONE MORE — 링과 같다. 잠그지 않은 것은 컬렉션 · 분장까지 전부 새로 뽑아 한 알 더. 같은 분장을 계속 보려면 분장 줄을 잠근다. */
$("#reprintBtn").addEventListener("click",()=>{randomize();transcribe();});
$("#garment").addEventListener("change",()=>{refreshFit();updatePreview();});
$("#mixScope").addEventListener("click",e=>{
  const b=e.target.closest("button[data-scope]");if(!b||b.dataset.scope===mixScope)return;
  mixScope=b.dataset.scope;
  try{localStorage.setItem("tinsel.mixScope",mixScope);}catch(e){}
  populateSlots();updatePreview();
});
$("#copyBtn").addEventListener("click",copyText);
$("#saveBtn").addEventListener("click",saveText);
updatePack();applySelectLanguage();updatePreview();
$("#langToggle").addEventListener("change",e=>{
  selectLang=e.target.checked?"en":"ko";
  applySelectLanguage();
  updatePreview();
});


function closeNote(){dismissHud();}
$("#noteClose").addEventListener("click",e=>{e.stopPropagation();closeNote();});
document.addEventListener("keydown",e=>{
  const zone=$('#resultZone');if(!zone.classList.contains('open'))return;
  if(e.key==='Escape'){e.preventDefault();closeNote();return;}
  if(e.key==='Tab'){
    const nodes=[...$('#sheet').querySelectorAll('button:not([disabled]),[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex="0"]')].filter(el=>el.getClientRects().length);
    const first=nodes[0],last=nodes.at(-1),active=document.activeElement;
    if(e.shiftKey&&(active===first||!$('#sheet').contains(active))){e.preventDefault();last?.focus();}
    else if(!e.shiftKey&&(active===last||!$('#sheet').contains(active))){e.preventDefault();first?.focus();}
  }
});
$('#sheet').addEventListener('click',e=>e.stopPropagation());
$('#resultZone').addEventListener('click',e=>{if(e.target===$('#resultZone'))closeNote();});

/* ---------------- 진열장 — 원형(갈래) 하나를 카드 한 장으로. 카드 = 대표 분장, 아래 칩 = 갈래 하나 ---------------- */
const shelf=$("#shelfModal");
const shelfName=p=>{const n=genderName(p);return selectLang==='ko'?(n.ko||n.en):n.en;};
function shelfSign(p){
  /* 그 분장을 알아보게 하는 것 — need 로 묶인 항목부터, 모자라면 머리 장식 · 손 소품 · 장신구 */
  const out=[],all=Object.values(p.slots).flat(),name=it=>selectLang==='ko'?it.k:it.t;
  for(const ids of Object.values(p.need||{})){const it=ids.map(id=>all.find(x=>x.id===id)).find(x=>x&&x.p);if(it&&!out.includes(name(it)))out.push(name(it));}
  for(const sl of ['headwear','weapon','accessories']){
    if(out.length>=3)break;
    const it=(p.slots[sl]||[]).find(x=>x.p&&!x.id.includes('-_')&&!out.includes(name(x)));
    if(it)out.push(name(it));
  }
  return out.slice(0,3).join(' · ');
}
/* 고르면 잠금 — 기본 켜짐, 이 브라우저에 기억 */
const shelfLock=$("#shelfLock");
try{ shelfLock.checked=localStorage.getItem("tinsel.shelfLock")!=="0"; }catch(e){ shelfLock.checked=true; }
shelfLock.addEventListener("change",()=>{ try{localStorage.setItem("tinsel.shelfLock",shelfLock.checked?"1":"0");}catch(e){} });
function shelfPick(k,p){
  if($("#collection").value!==k){$("#collection").value=k;$("#collection").dispatchEvent(new Event("change"));}
  $("#period").value=p.label;$("#period").dispatchEvent(new Event("change"));
  if(shelfLock.checked&&!skips.period)setLock('period',true);
  updatePreview();closeShelf();
}
function shelfGroups(){
  const seen=new Set(),secs=[];
  for(const k of ['classic','holiday','stage'])for(const p of periodList(EDITIONS[k])){
    const fam=famOf(p);if(seen.has(fam))continue;seen.add(fam);
    const fm=familyMembers(fam),ms=fm.length?fm:[{k,p}];
    const root=ms.find(m=>famRoot(m.p))||ms[0];
    const sec=(selectLang==='ko'?root.p.groupKo:root.p.groupEn)||selectI18n.staticOptions.collection[selectLang][root.k];
    let s=secs.find(x=>x.name===sec);if(!s)secs.push(s={name:sec,cards:[]});
    s.cards.push({root,ms});
  }
  /* 카드 한 장뿐인 묶음은 그 분장 유형 이름의 묶음으로 모은다 — 목차 칩이 한 장짜리로 늘어나지 않게 */
  const out=[];
  for(const s of secs){
    const name=s.cards.length>1&&s.cards[0].root.k!=='__none__'?s.name:selectI18n.staticOptions.collection[selectLang][s.cards[0].root.k];
    let t=out.find(x=>x.name===name);if(!t)out.push(t={name,cards:[]});
    t.cards.push(...s.cards);
  }
  /* 갈래 칩이 있는 카드를 앞에 — 같은 줄의 카드 높이가 같아지게(칩 없는 카드에 빈 띠가 생기지 않게) */
  for(const t of out) t.cards.sort((a,b)=>(b.ms.length>1)-(a.ms.length>1));
  return out;
}
function renderShelf(){
  const cur=currentPeriod(),curK=$("#collection").value,isCur=m=>m.p===cur&&m.k===curK;
  $("#shelfNav").innerHTML='';$("#shelfBody").innerHTML='';
  for(const s of shelfGroups()){
    const h=document.createElement("div");h.className="shelf-sec";h.textContent=s.name;
    const nb=document.createElement("button");nb.type="button";nb.textContent=s.name;
    nb.addEventListener("click",()=>h.scrollIntoView({block:'start'}));$("#shelfNav").appendChild(nb);
    const grid=document.createElement("div");grid.className="shelf-grid";
    for(const {root,ms} of s.cards){
      const card=document.createElement("div");card.className="shelf-item"+(ms.some(isCur)?" current":"");
      const pick=document.createElement("button");pick.type="button";pick.className="shelf-pick";
      const nm=document.createElement("span");nm.className="shelf-name";nm.textContent=ms.length>1?shelfName(root.p).split(' · ')[0]:shelfName(root.p);
      if(ms.length>1){const c=document.createElement("span");c.className="shelf-count";c.textContent=ms.length;nm.appendChild(c);}
      pick.appendChild(nm);
      const sign=shelfSign(root.p);
      if(sign){const sg=document.createElement("span");sg.className="shelf-sign";sg.textContent=sign;sg.title=sign;pick.appendChild(sg);}
      pick.addEventListener("click",()=>shelfPick(root.k,root.p));
      card.appendChild(pick);
      if(ms.length>1){
        const vs=document.createElement("div");vs.className="shelf-vars";
        for(const m of ms){
          const b=document.createElement("button");b.type="button";const n=shelfName(m.p);
          b.textContent=n.includes(' · ')?n.split(' · ').slice(1).join(' · '):(m===root?(selectLang==='ko'?'기본':'Base'):n);
          if(isCur(m))b.className="on";
          b.addEventListener("click",()=>shelfPick(m.k,m.p));vs.appendChild(b);
        }
        card.appendChild(vs);
      }
      grid.appendChild(card);
    }
    $("#shelfBody").append(h,grid);
  }
}
/* 칩은 한 줄만 — 넘치는 칩은 숨기고 +N 으로. 누르면 그 카드만 펼친다(카드 높이를 맞춰 줄 맞춤을 지킨다) */
function fitShelfChips(){
  for(const vs of shelf.querySelectorAll('.shelf-vars')){
    const bs=[...vs.children],W=vs.clientWidth;let hidden=0;
    for(const b of bs){if(b.offsetLeft+b.offsetWidth>W-34){b.hidden=true;hidden++;}}
    if(!hidden)continue;
    while(true){const last=bs.filter(b=>!b.hidden).pop();const right=last?last.offsetLeft+last.offsetWidth:0;if(!last||right<=W-38)break;last.hidden=true;hidden++;}
    const more=document.createElement('button');more.type='button';more.className='more';more.textContent='+'+hidden;
    more.addEventListener('click',()=>{bs.forEach(b=>b.hidden=false);more.remove();vs.classList.add('all');});
    vs.appendChild(more);
  }
}
function openShelf(){
  $("#shelfTitle").textContent=selectLang==='ko'?'진열장':'Showcase';
  $("#shelfLockText").textContent=selectLang==='ko'?'고르면 잠금':'Lock on pick';
  renderShelf();shelf.classList.add("open");fitShelfChips();
  const c=shelf.querySelector(".shelf-item.current");if(c)c.scrollIntoView({block:'center'});
}
function closeShelf(){shelf.classList.remove("open");}
$("#shelfBtn").addEventListener("click",openShelf);
$("#shelfClose").addEventListener("click",closeShelf);
shelf.addEventListener("click",e=>{if(e.target===shelf)closeShelf()});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&shelf.classList.contains("open"))closeShelf()});
/* 창 폭이 바뀌면 칩 한 줄을 다시 맞춘다 */
let shelfResize=0;
window.addEventListener("resize",()=>{if(!shelf.classList.contains("open"))return;clearTimeout(shelfResize);shelfResize=setTimeout(()=>{renderShelf();fitShelfChips();},150);});

const modal=$("#helpModal");
const openHelp=()=>modal.classList.add("open");
const closeHelp=()=>modal.classList.remove("open");
$("#helpBtn").addEventListener("click",openHelp);
$("#helpClose").addEventListener("click",closeHelp);
$("#helpOk").addEventListener("click",closeHelp);
modal.addEventListener("click",e=>{if(e.target===modal)closeHelp()});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeHelp()});
COLLECTIONS.forEach(validateRecipes);

updatePack();
applySelectLanguage();
/* 열 때마다 첫 화면도 유형 · 분장 · 성별 · 색까지 새로 뽑는다. */
randomize();
$("#status").textContent="READY";
