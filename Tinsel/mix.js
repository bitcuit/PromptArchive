// 조합 분장. 원형은 몸통과 알아볼 소품, 의상 결은 재단, 문양은 옷에 보이는 장식을 정한다.
// 선택축을 완성된 분장 이름에 합치지 않는다.
const TN_MIX_STYLES = {
  classic_lolita: { en: 'Velvet trim', ko: '벨벳 장식' },
  gothic_lolita: { en: 'Lace layers', ko: '레이스 겹장식' },
  moe: { en: 'Ribbon accents', ko: '리본 장식' },
  idol: { en: 'Stage outfit', ko: '무대 의상' },
  street: { en: 'Winter casual', ko: '겨울 캐주얼' },
};

const TN_MOTIFS = {
  none: { en: 'None', ko: '없음', p: '' },
  snowflake: { en: 'Snowflake', ko: '눈송이', p: 'snowflake embroidery on the outfit' },
  holly: { en: 'Holly', ko: '호랑가시', p: 'holly leaf and berry embroidery along the hem' },
  plaid: { en: 'Tartan', ko: '타탄 체크', p: 'red tartan panels on the outfit' },
  star: { en: 'Star', ko: '별', p: 'small gold star embroidery on the outfit' },
  candy: { en: 'Candy stripe', ko: '사탕 줄무늬', p: 'red and white candy stripe trim' },
  bell: { en: 'Jingle bell', ko: '방울', p: 'small jingle bells sewn along the trim' },
  ribbon: { en: 'Gift ribbon', ko: '선물 리본', p: 'gift ribbon bands crossing the front of the outfit' },
  cookie: { en: 'Gingerbread', ko: '진저브레드', p: 'little gingerbread man appliques on the outfit' },
  poinsettia: { en: 'Poinsettia', ko: '포인세티아', p: 'poinsettia flower appliques on the outfit' },
  stocking: { en: 'Gift stocking applique', ko: '선물 양말 아플리케', p: 'small red christmas stocking applique on the outfit' },
  mistletoe: { en: 'Mistletoe brooch', ko: '겨우살이 브로치', p: 'small mistletoe sprig brooch tied with a red ribbon on the outfit' },
  wreath: { en: 'Christmas wreath brooch', ko: '크리스마스 리스 브로치', p: 'small evergreen christmas wreath brooch with red berries on the outfit' },
};

/* 재단은 같은 디자인의 기장과 목선만 바꾼다. 색과 문양은 이 표에 쓰지 않는다. */
const TN_MIX_CUTS = {
  dress: {
    f: ['high neckline, long sleeves, ankle-length skirt', 'square neckline, puff sleeves, knee-length skirt', 'off-shoulder neckline, detached sleeves, short skirt'],
    m: ['high collar, long sleeves, fitted trousers', 'open collar, short sleeves, fitted shorts'],
  },
  bell: {
    f: ['high collar, puff sleeves, ankle-length bell skirt with petticoat', 'round collar, puff sleeves, knee-length bell skirt with petticoat', 'off-shoulder sleeves, short bell skirt with petticoat'],
    m: ['high collar, puff sleeves, knee breeches', 'open collar, short sleeves, short breeches'],
  },
  robe: {
    f: ['high neckline, long bell sleeves, floor-length skirt', 'square neckline, flowing sleeves, knee-length skirt', 'off-shoulder neckline, sheer detached sleeves, short layered skirt'],
    m: ['high collar, long sleeves, tailored trousers', 'open collar, short sleeves, tailored shorts'],
  },
  casual: {
    f: ['high neckline, long sleeves, ankle-length skirt', 'round neckline, long sleeves, knee-length skirt', 'open neckline, short sleeves, short skirt'],
    m: ['high collar, long sleeves, fitted trousers', 'open collar, short sleeves, fitted shorts'],
  },
};

function mixGarments(cfg) {
  const out = [];
  for (const [style, designs] of Object.entries(cfg.designs)) {
    designs.forEach((d, index) => {
      const cuts = TN_MIX_CUTS[d.cut || (style === 'street' ? 'casual' : cfg.cut)];
      const lvl = d.level || 1;
      cuts.f.forEach((cut, x) => {
        const gown = /(?:^|\W)gown(?:\W|$)/i.test(d.en + ' ' + d.f);
        const shape = gown ? cut.replace(/(?:knee-length|short|ankle-length) ([\w -]*skirt)/i, 'floor-length $1') : cut;
        out.push([
          `${style}-${index}-f${x}`, `${d.en} · ${['modest', 'standard', 'bold'][x]}`,
          `${d.ko} · ${['단정형', '기본형', '과감형'][x]}`,
          `${d.f}, ${shape}`,
          `f${lvl} gf x${x} v:${cfg.id}-${style}-${index}${x === 0 ? ' n:high' : x === 2 ? ' n:low' : ''}${d.noBoots || /floor-length/i.test(shape) ? ' nb' : ''}`,
        ]);
      });
      (d.mCuts || cuts.m).forEach((cut, x) => out.push([
        `${style}-${index}-m${x}`, `${d.mEn || d.en} · ${x ? 'bold' : 'modest / standard'}`,
        `${d.mKo || d.ko} · ${x ? '과감형' : '단정·기본형'}`,
        `${d.m}, ${cut}`,
        `f${lvl} gm x${x ? '2' : '01'}${x === 0 ? ' n:high' : ' n:low'}${d.noBoots ? ' nb' : ''}`,
      ]));
    });
  }
  return out;
}

function mixCostume(cfg) {
  const period = costume(cfg.id, cfg.en, cfg.ko, cfg.callNo, {
    tag: cfg.tag, tagM: cfg.tagM, tagReal: cfg.tagReal, tagRealM: cfg.tagRealM,
    colors: cfg.colors, need: cfg.need, labelM: cfg.labelM,
    items: { ...cfg.items, garment: mixGarments(cfg) },
  });
  period.labelEn = cfg.en;
  period.mixStyles = Object.keys(cfg.designs);
  period.mixMotifs = ['none', ...cfg.motifs];
  for (const it of period.slots.accessories) if (cfg.blend?.includes(it.id.slice((cfg.id + '-ac-').length))) it.blend = true;
  period.styleColors = Object.fromEntries(Object.entries(cfg.styleColors || {}).map(([style, colors]) => [style, tnExpandColors(colors)]));
  period.groupKo = '조합 원형';
  period.groupEn = 'Remix Bases';
  return period;
}

const TN_MIX_PERIODS = [
  mixCostume({
    id: 'mx-santa', en: 'Santa', ko: '산타', callNo: 'R-01', cut: 'dress',
    tag: 'christmas, santa costume', tagReal: 'santa costume, christmas eve magic',
    colors: ['red', 'burgundy'],
    styleColors: { gothic_lolita: ['black', 'burgundy', 'red'], moe: ['red', 'pink'], street: ['red', 'black', 'heather grey'] },
    motifs: ['snowflake', 'holly', 'plaid', 'star', 'candy', 'bell', 'ribbon', 'poinsettia'],
    blend: ['mittens', 'bellear'],
    need: { headwear: '' },
    designs: {
      classic_lolita: [{ en: 'Scallop-hem santa dress', ko: '물결 밑단 산타 원피스', f: 'santa dress, velvet bodice, white fur trim, scalloped hem', m: 'santa jacket, velvet, fur trim, lace neck frill', mEn: 'Velvet santa jacket', mKo: '벨벳 산타 재킷' }],
      gothic_lolita: [{ en: 'Lace-layer santa dress', ko: '레이스 산타 원피스', f: 'santa dress, black lace layers, fur trim, corset lacing', m: 'santa coat, black lace panels, fur trim', mEn: 'Lace-trim santa coat', mKo: '레이스 테두리 산타 코트' }],
      moe: [{ en: 'Ribbon santa dress', ko: '리본 산타 원피스', f: 'santa dress, big bow at the chest, fluffy fur pom-poms, tiered ruffles', m: 'santa jacket, ribbon loops at the cuffs, fluffy pom-pom buttons', mEn: 'Ribbon santa jacket', mKo: '리본 산타 재킷' },
        { en: 'Fluffy santa cape dress', ko: '복슬 케이프 산타 원피스', f: 'santa dress, attached fluffy capelet, pom-pom ties, layered tulle', m: 'santa coat, attached fluffy capelet, pom-pom ties', mEn: 'Fluffy santa cape coat', mKo: '복슬 케이프 산타 코트' }],
      idol: [{ en: 'Santa stage dress', ko: '무대 산타 원피스', f: 'santa idol stage dress, sequin trim, fur cuffs, pleated skirt', m: 'santa idol stage jacket, sequin trim, fur cuffs', mEn: 'Santa stage jacket', mKo: '무대 산타 재킷' }],
      street: [{ en: 'Santa hoodie dress', ko: '산타 후드 원피스', f: 'oversized santa hoodie dress, fur-trimmed hood, cargo pockets', m: 'oversized santa hoodie, fur-trimmed hood, cargo pockets', mEn: 'Santa hoodie set', mKo: '산타 후드 세트' }],
    },
    items: {
      structure: [['belt', 'Gold buckle belt', '금 버클 벨트', 'black belt with a gold buckle'], ['corset', 'Lace-up corset belt', '끈 코르셋 벨트', 'black lace-up corset belt', 'x12'], ['harness', 'Gift pouch belt', '선물 주머니 벨트', 'belt with small gift pouches']],
      foundation: [TN_LEGS.redwhite, TN_LEGS.thigh, ['frill', 'Frilled knee socks', '프릴 니삭스', 'white frilled knee socks', 'gf'], ['furwarmers', 'Fur leg warmers', '퍼 레그워머', 'faux fur leg warmers']],
      neckwear: [['bell', 'Bell choker', '방울 초커', 'ribbon choker with a gold bell', 'an:high'], ['fur', 'Fur collar', '퍼 목도리', 'white fur collar wrap'], ['pompom', 'Pom-pom ribbon tie', '폼폼 리본 타이', 'ribbon neck tie with fluffy pom-pom tips']],
      outer: [
        ['capelet', 'Fur capelet', '퍼 케이플릿', 'capelet with white fur trim'],
        ['jacket', 'Cropped puffer', '짧은 패딩', 'cropped puffer jacket'],
        ['scallop', 'Scalloped velvet capelet', '물결 테두리 벨벳 케이프', 'short velvet capelet, scalloped edge'],
        ['ribboncape', 'Ribbon-tied wool cape', '리본 여밈 울 케이프', 'short wool cape, ribbon fastening'],
      ],
      footwear: [['boots', 'Fur-cuffed boots', '퍼 부츠', 'boots with white fur cuffs'], ['platform', 'Platform mary janes', '통굽 메리제인', 'platform mary jane shoes', 'gf'], ['sneakers', 'Chunky sneakers', '청키 스니커즈', 'chunky sneakers']],
      headwear: [
        ['hat', 'Santa hat', '산타 모자', 'santa hat'],
        ['mini', 'Mini santa hat', '미니 산타 모자', 'mini santa hat clipped on'],
        ['bonnet', 'Fur bonnet', '퍼 보닛', 'fur-trimmed bonnet with ribbon ties'],
        ['bow', 'Santa hat with bow', '리본 산타 모자', 'santa hat with a big bow'],
        ['furhood', 'Fur-trimmed Santa hood', '퍼 테두리 산타 후드', 'fur-trimmed santa hood'],
        ['cathood', 'Cat-ear Santa hood', '고양이 귀 산타 후드', 'fur-trimmed santa hood with sewn-on cat ears'],
        ['bearhood', 'Bear-ear Santa hood', '곰 귀 산타 후드', 'fur-trimmed santa hood with sewn-on round bear ears'],
      ],
      accessories: [
        ['mittens', 'Fur mittens', '퍼 벙어리장갑', 'mittens with fur cuffs'],
        ['bellear', 'Bell earrings', '방울 귀걸이', 'small gold bell earrings', 'gf'],
        ['berrypin', 'Red berry brooch', '붉은 열매 가지 브로치', 'small red berry sprig brooch'],
        ['poinsettia', 'Poinsettia brooch', '포인세티아 브로치', 'poinsettia flower brooch'],
      ],
      weapon: [['sack', 'Sack of presents', '선물 자루', 'carrying a sack of presents over the shoulder'], ['cane', 'Candy cane staff', '사탕지팡이 지팡이', 'holding a tall candy cane staff'], ['bag', 'Gift-shaped bag', '선물 상자 가방', 'gift box shaped handbag']],
      device: [['rosy', 'Rosy cheeks', '발그레한 볼', 'rosy cheeks']],
    },
  }),

  mixCostume({
    id: 'mx-elf', en: 'Santa Workshop Helper', ko: '산타 공방 도우미', callNo: 'R-02', cut: 'bell',
    tag: 'christmas, santa workshop helper outfit', tagReal: 'santa workshop helper outfit, christmas workshop magic',
    colors: ['forest green', 'red', 'emerald'],
    styleColors: { gothic_lolita: ['black', 'bottle green', 'burgundy'] },
    motifs: ['holly', 'bell', 'candy', 'star', 'plaid', 'cookie'],
    blend: ['gloves', 'pin'],
    need: { headwear: '' },
    designs: {
      classic_lolita: [{ en: 'Bell-trim helper dress', ko: '방울 테두리 도우미 원피스', f: 'workshop helper dress, zigzag hem, bell buttons', m: 'workshop helper jacket, zigzag hem, bell buttons', mEn: 'Bell-trim helper jacket', mKo: '방울 테두리 도우미 재킷' }],
      gothic_lolita: [{ en: 'Lace-trim helper dress', ko: '레이스 도우미 원피스', f: 'workshop helper dress, black lace zigzag hem', m: 'workshop helper jacket, black lace zigzag hem', mEn: 'Lace-trim helper jacket', mKo: '레이스 도우미 재킷' }],
      moe: [{ en: 'Bell helper dress', ko: '방울 도우미 원피스', f: 'workshop helper dress, bells on the zigzag hem, velvet bow on the bodice', m: 'workshop helper tunic, bells on the zigzag hem, ribbon-trimmed cuffs', mEn: 'Bell helper tunic', mKo: '방울 도우미 튜닉' }],
      idol: [{ en: 'Workshop stage outfit', ko: '무대 공방 도우미복', f: 'workshop helper idol stage outfit, sequin zigzag hem, cropped jacket', m: 'workshop helper idol stage outfit, sequin zigzag trim jacket', mEn: 'Workshop stage jacket', mKo: '무대 공방 재킷' }],
      street: [{ en: 'Workshop track outfit', ko: '공방 트랙 수트', f: 'christmas workshop track jacket and skirt, zigzag stripe trim', m: 'christmas workshop track jacket, zigzag stripe trim', mEn: 'Workshop track suit', mKo: '공방 트랙 수트' }],
    },
    items: {
      structure: [['belt', 'Wide buckle belt', '넓은 버클 벨트', 'wide belt with a gold buckle'], ['tools', 'Tool belt', '공구 벨트', 'tool belt with toy hammers']],
      foundation: [['stripe', 'Striped tights', '줄무늬 타이츠', 'red and green striped tights'], TN_LEGS.thigh],
      neckwear: [['collar', 'Pointed bell collar', '방울 뾰족 깃', 'pointed collar with bells', 'an:low']],
      footwear: [['curl', 'Curled bell shoes', '앞코 말린 신발', 'curled toe shoes with bells'], ['platform', 'Platform boots', '통굽 부츠', 'platform boots']],
      headwear: [['hat', 'Pointed Christmas bell cap', '뾰족 방울 성탄 모자', 'pointed christmas cap with a bell'], ['band', 'Mini Christmas cap headband', '성탄 모자 머리띠', 'mini christmas cap on a headband'], ['cap', 'Workshop cap', '공방 캡', 'green cap with a pointed tip']],
      accessories: [['gloves', 'Striped gloves', '줄무늬 장갑', 'striped fingerless gloves'], ['pin', 'Toy train pin', '장난감 기차 핀', 'small enamel toy train brooch']],
      weapon: [['toy', 'Wooden toy', '나무 장난감', 'holding a wooden toy'], ['ribbon', 'Ribbon roll', '리본 두루마리', 'holding a roll of ribbon'], ['hammer', 'Toy hammer', '장난감 망치', 'holding a toy hammer over the shoulder']],
    },
  }),

  mixCostume({
    id: 'mx-reindeer', en: 'Reindeer', ko: '순록', callNo: 'R-03', cut: 'dress',
    tag: 'christmas, reindeer costume', tagReal: 'reindeer costume, christmas eve magic',
    colors: ['brown', 'camel', 'cream'],
    styleColors: { gothic_lolita: ['chocolate brown', 'black', 'burgundy'] },
    motifs: ['snowflake', 'bell', 'plaid', 'star', 'holly'],
    blend: ['tail'],
    need: { headwear: '' },
    designs: {
      classic_lolita: [{ en: 'Velvet reindeer dress', ko: '벨벳 순록 원피스', f: 'reindeer costume dress, cream faux fur edging, velvet, bell buttons', m: 'reindeer costume jacket, cream faux fur edging, velvet', mEn: 'Velvet reindeer jacket', mKo: '벨벳 순록 재킷' }],
      moe: [{ en: 'Fluffy reindeer dress', ko: '복슬 순록 원피스', f: 'fluffy reindeer dress, cream belly panel, pom-pom ties', m: 'fluffy reindeer hoodie, cream panel, pom-pom ties', mEn: 'Fluffy reindeer hoodie', mKo: '복슬 순록 후드' }],
      idol: [{ en: 'Reindeer stage outfit', ko: '무대 순록 의상', f: 'reindeer idol stage outfit, brown sequin jacket, fluffy skirt', m: 'reindeer idol stage outfit, brown sequin jacket', mEn: 'Reindeer stage jacket', mKo: '무대 순록 재킷' }],
      street: [{ en: 'Reindeer puffer set', ko: '순록 패딩 세트', f: 'brown puffer dress, hood with sewn-on fabric antlers, cargo pockets', m: 'brown puffer jacket, hood with sewn-on fabric antlers, cargo pockets', mEn: 'Reindeer puffer set', mKo: '순록 패딩 세트' }],
    },
    items: {
      structure: [['bells', 'Jingle bell belt', '방울 벨트', 'red belt with jingle bells']],
      foundation: [TN_LEGS.tights, TN_LEGS.knit, TN_LEGS.thigh],
      neckwear: [['bell', 'Bell ribbon choker', '방울 리본 초커', 'red ribbon choker with a gold jingle bell'], ['scarf', 'Plaid scarf', '체크 목도리', 'red plaid scarf']],
      footwear: [['hoof', 'Hoof boots', '발굽 부츠', 'brown boots with hoof-shaped toes'], ['fluffy', 'Fluffy boots', '복슬 부츠', 'fluffy boots']],
      headwear: [['antler', 'Antler headband', '순록 뿔 머리띠', 'fake reindeer antlers headband'], ['bow', 'Antlers with bows', '리본 단 뿔 머리띠', 'fake reindeer antlers headband with bows'], ['hood', 'Antler hood', '뿔 후드', 'hood with sewn-on fabric antlers']],
      accessories: [['tail', 'Fabric tail', '달아 놓은 천 꼬리', 'small fluffy fabric costume tail accessory attached at the back'], ['mitt', 'Hoof mittens', '발굽 벙어리장갑', 'brown hoof mittens']],
      weapon: [['reins', 'Sleigh reins', '썰매 고삐', 'holding red sleigh reins'], ['bell', 'Big bell', '큰 방울', 'holding a big jingle bell']],
      device: [['blush', 'Rosy cheeks', '발그레한 볼', 'rosy cheeks']],
    },
  }),

  mixCostume({
    id: 'mx-angel', en: 'Christmas Angel', ko: '크리스마스 천사', callNo: 'R-04', cut: 'robe',
    tag: 'christmas, angel costume', tagReal: 'christmas angel costume, holy night magic',
    colors: ['white', 'ivory', 'gold'],
    styleColors: { gothic_lolita: ['black', 'ivory', 'gold'] },
    motifs: ['star', 'snowflake', 'holly', 'ribbon', 'poinsettia'],
    blend: ['wings'],
    need: { accessories: 'wings', headwear: '' },
    designs: {
      classic_lolita: [{ en: 'Pintucked angel dress', ko: '핀턱 천사 원피스', f: 'angel costume dress, white lace, gold ribbon trim, pintucked bodice', m: 'angel costume jacket, white lace front panel, gold trim', mEn: 'Lace-front angel jacket', mKo: '레이스 앞판 천사 재킷' }],
      gothic_lolita: [{ en: 'Lace-layer angel dress', ko: '겹레이스 천사 원피스', f: 'angel costume dress, black and white lace layers, gold trim', m: 'angel costume coat, black and white lace, gold trim', mEn: 'Lace-trim angel coat', mKo: '레이스 테두리 천사 코트' }],
      moe: [{ en: 'Ribbon angel dress', ko: '리본 천사 원피스', f: 'angel dress, tiered chiffon, big ribbon bows', m: 'angel tunic, chiffon layers, ribbon bow', mEn: 'Ribbon angel tunic', mKo: '리본 천사 튜닉' }],
      idol: [{ en: 'Angel stage dress', ko: '무대 천사 원피스', f: 'angel idol stage dress, pearl beading, sheer layers', m: 'angel idol stage jacket, pearl beading', mEn: 'Angel stage jacket', mKo: '무대 천사 재킷' }],
    },
    items: {
      structure: [['cord', 'Gold cord belt', '금 끈 벨트', 'gold cord belt']],
      foundation: [['white', 'White tights', '흰 타이츠', 'white tights', 'gf'], ['frill', 'Frilled socks', '프릴 양말', 'white frilled socks', 'gf']],
      neckwear: [['star', 'Star pendant', '별 펜던트', 'gold star pendant'], ['ribbon', 'Neck ribbon', '목 리본', 'white satin neck ribbon', 'an:high']],
      footwear: [['mary', 'White mary janes', '흰 메리제인', 'white mary jane shoes'], ['sandal', 'Gold sandals', '금색 샌들', 'gold sandals'], ['boots', 'White boots', '흰 부츠', 'white boots']],
      headwear: [['halo', 'Halo headband', '후광 머리띠', 'gold halo headband'], ['tinsel', 'Tinsel halo headband', '반짝이 후광 머리띠', 'gold tinsel halo attached to a costume headband'], ['heart', 'Heart halo', '하트 후광', 'heart-shaped halo headband']],
      accessories: [['wings', 'Feather wings', '깃털 날개', 'wearable white feather costume wings'], ['minwings', 'Small wings', '작은 날개', 'small detachable white costume wings']],
      weapon: [['candle', 'Candle', '촛불', 'holding a lit candle'], ['harp', 'Small harp', '작은 하프', 'holding a small gold harp']],
    },
  }),

  mixCostume({
    id: 'mx-snowman', en: 'Snowman', ko: '눈사람', callNo: 'R-05', cut: 'bell',
    tag: 'christmas, snowman costume', tagReal: 'snowman costume, magical snow',
    colors: ['white', 'snow white', 'ivory'],
    styleColors: { street: ['white', 'black', 'red'] },
    motifs: ['snowflake', 'star', 'plaid', 'candy', 'bell'],
    blend: ['mitten', 'charm'],
    need: { neckwear: '', headwear: '' },
    designs: {
      classic_lolita: [{ en: 'Quilted snowman dress', ko: '누빔 눈사람 원피스', f: 'winter dress, snowman embroidery on the quilted bodice, black button dots', m: 'winter jacket, snowman embroidery on the quilted pockets, black buttons', mEn: 'Quilted snowman jacket', mKo: '누빔 눈사람 재킷' }],
      moe: [{ en: 'Fluffy snowman dress', ko: '복슬 눈사람 원피스', f: 'fluffy white snowman dress, round black buttons, pom-pom trim', m: 'fluffy white snowman jacket, round black buttons', mEn: 'Fluffy snowman jacket', mKo: '복슬 눈사람 재킷' }],
      idol: [{ en: 'Snowman stage outfit', ko: '무대 눈사람 의상', f: 'snowman idol stage outfit, white sequin jacket, black buttons, layered tulle trim', m: 'snowman idol stage outfit, white sequin jacket, black buttons', mEn: 'Snowman stage jacket', mKo: '무대 눈사람 재킷' }],
      street: [{ en: 'Snowman puffer set', ko: '눈사람 패딩 세트', f: 'white puffer dress, black button patches', m: 'white puffer jacket, black button patches, quilted pockets', mEn: 'Snowman puffer set', mKo: '눈사람 패딩 세트' }],
    },
    items: {
      foundation: [TN_LEGS.tights, TN_LEGS.knit],
      neckwear: [['scarf', 'Striped scarf', '줄무늬 목도리', 'red and white striped knit scarf'], ['plaid', 'Plaid scarf', '체크 목도리', 'red plaid scarf']],
      footwear: [['boots', 'Snow boots', '스노 부츠', 'white snow boots'], ['black', 'Black boots', '검은 부츠', 'black boots']],
      headwear: [['tophat', 'Mini top hat', '미니 실크해트', 'mini black top hat'], ['beanie', 'Pom-pom beanie', '방울 비니', 'knit pom-pom beanie'], ['earmuff', 'Earmuffs', '귀마개', 'fluffy earmuffs']],
      accessories: [['mitten', 'Red mittens', '빨간 벙어리장갑', 'red knit mittens'], ['charm', 'Snowman charm', '눈사람 참', 'tiny enamel snowman charm at the cuff']],
      weapon: [['snowball', 'Snowball', '눈뭉치', 'holding a snowball'], ['broom', 'Twig broom', '싸리 빗자루', 'holding a twig broom']],
      device: [['carrot', 'Carrot nose clip', '당근 코', 'clip-on fabric carrot nose prop'], ['rosy', 'Rosy cheeks', '발그레한 볼', 'rosy cheeks']],
    },
  }),

  mixCostume({
    id: 'mx-ginger', en: 'Gingerbread', ko: '진저브레드', callNo: 'R-06', cut: 'bell',
    tag: 'christmas, gingerbread costume', tagReal: 'gingerbread costume, candy land',
    colors: ['gingerbread brown', 'caramel', 'brown'],
    motifs: ['candy', 'cookie', 'holly', 'star', 'ribbon'],
    blend: ['earring', 'charm'],
    need: {},
    designs: {
      classic_lolita: [{ en: 'Icing-trim cookie dress', ko: '아이싱 테두리 원피스', f: 'velvet dress with white icing-inspired scalloped piping, gumdrop-shaped buttons', m: 'velvet jacket with icing-inspired white piping, gumdrop-shaped buttons', mEn: 'Icing-trim cookie jacket', mKo: '아이싱 테두리 재킷' }],
      moe: [{ en: 'Cookie dress', ko: '쿠키 원피스', f: 'gingerbread dress, icing squiggle trim, candy buttons, big bow', m: 'gingerbread bib overalls, icing squiggle trim, candy buttons', mEn: 'Cookie overalls', mKo: '쿠키 멜빵바지', mCuts: ['high-collar long-sleeve shirt underneath, knee-length overall legs', 'open-collar short-sleeve shirt underneath, short overall legs'] }],
      idol: [{ en: 'Gingerbread stage outfit', ko: '무대 진저브레드 의상', f: 'gingerbread idol stage outfit, icing sequin trim, candy buttons', m: 'gingerbread idol stage jacket, icing sequin trim', mEn: 'Gingerbread stage jacket', mKo: '무대 진저브레드 재킷' }],
    },
    items: {
      structure: [['ribbon', 'Peppermint ribbon', '박하 리본', 'red and white striped ribbon sash']],
      foundation: [TN_LEGS.redwhite, TN_LEGS.tights],
      neckwear: [['bow', 'Red bow', '빨간 리본', 'red bow at the collar']],
      footwear: [['mary', 'Mary janes', '메리제인', 'brown mary jane shoes'], ['platform', 'Platform shoes', '통굽 구두', 'platform shoes']],
      headwear: [['bow', 'Candy bow', '사탕 리본', 'big red bow headpiece'], ['cookie', 'Cookie clips', '쿠키 머리핀', 'gingerbread cookie hair clips']],
      accessories: [['earring', 'Gumdrop earrings', '젤리 귀걸이', 'gumdrop earrings', 'gf'], ['charm', 'Gingerbread charm', '진저브레드 참', 'small gingerbread cookie charm on a velvet wrist ribbon']],
      weapon: [['house', 'Gingerbread house', '과자집', 'holding a small gingerbread house'], ['cookie', 'Big cookie', '큰 쿠키', 'holding a big gingerbread cookie']],
    },
  }),
];
