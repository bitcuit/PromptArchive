/* ═══════════════════════════════════════════════════════════════════
 * 공연 · 성가대 — 무대 · 노래하는 차림. 성직자 · 전례복은 넣지 않는다.
 * 성가대에는 성가대 것만 — 산타 모자 · 순록 뿔 같은 분장 소품은 이 갈래에 넣지 않는다(공용 손 소품도 뺌).
 * ═══════════════════════════════════════════════════════════════════ */
const TN_STAGE = [

  /* ─── S-01 성가대 ─── */
  costume('choir', 'Choir Robe', '성가대 로브', 'S-01', {
    tag: 'christmas, choir singer', tagReal: 'choir singer, holy night, christmas',
    colors: ['burgundy', 'red', 'navy', 'white', 'forest green'],
    noHeld: true,
    need: { neckwear: '', weapon: 'folder hymnal candle' },
    items: {
      garment: [
        ['robe', 'Choir robe', '성가대 로브', 'choir robe, long full sleeves, floor length', 'x012 nb n:high v:ch-r'],
        ['robe2', 'Choir robe with white surplice', '흰 중의를 겹친 성가대 로브', 'choir robe, white pleated surplice over it, long sleeves', 'x012 nb n:high v:ch-s'],
        ['robe3', 'Velvet choir robe', '벨벳 성가대 로브', 'velvet choir robe, gold piping, bell sleeves', 'f2 x012 nb n:high'],
        ['yoke', 'Shoulder-yoke choir robe', '배색 어깨 로브', 'choir robe, contrasting shoulder yoke, gathered full-length body, long sleeves', 'x012 nb n:high'],
        ['cape-sleeve', 'Cape-sleeve choir robe', '케이프 소매 로브', 'choir robe, cape sleeves over long inner sleeves, floor length', 'x012 nb n:high'],
        ['ensemble-skirt', 'Choir blouse and pleated skirt', '성가대 블라우스와 치마', 'high-collar choir blouse with tiny christmas stars on the cuffs, calf-length pleated skirt', 'x012 gf n:high'],
        ['ensemble-trousers', 'Choir shirt and trousers', '성가대 셔츠와 바지', 'stand-collar choir shirt with tiny embroidered holly leaves on the cuffs, tailored trousers', 'x012 gm n:high'],
        ['dress', 'Star-trim concert dress', '성탄별 연주 원피스', 'long choir concert dress, long sleeves, gold christmas star embroidery at the cuffs', 'x01 gf nb n:high'],
        ['suit', 'Holly-trim concert suit', '호랑가시 연주 정장', 'tailored choir concert suit, white shirt, fine holly embroidery on the lapel', 'x01 gm'],
      ],
      neckwear: [['ruff', 'White ruff collar', '흰 러프 깃', 'white pleated ruff collar'], ['stole', 'Satin stole', '새틴 스톨', 'gold satin stole draped over the shoulders'], ['bow', 'Big white bow', '큰 흰 리본', 'big white satin bow at the collar'], ['bowtie', 'Black bow tie', '검은 나비넥타이', 'black bow tie', 'gm']],
      footwear: [['black', 'Black shoes', '검은 구두', 'polished black shoes']],
      headwear: [['wreath', 'Holly wreath', '호랑가시 화관', 'holly and ivy wreath on the head', 'f2'], ['clip', 'Small ribbon clip', '작은 리본 핀', 'small white ribbon hair clip', 'gf']],
      accessories: [['candlering', 'Paper candle guard', '종이 촛불 받침', 'paper drip guard around the candle', 'sec'], ['musicnote', 'Music-note brooch', '음표 브로치', 'small music-note brooch pinned on the chest'], ['star', 'Star brooch', '별 브로치', 'small gold christmas star brooch']],
      weapon: [['folder', 'Black music folder', '검은 악보 폴더', 'holding an open black music folder'], ['hymnal', 'Carol book', '캐럴 악보집', 'holding an open carol songbook'], ['candle', 'Lit taper candle', '긴 촛불', 'holding a lit taper candle'], ['bell', 'Handbell', '핸드벨', 'holding a brass handbell', 'f2'], ['lightnotes', 'Glowing music notes', '빛나는 음표', 'small glowing music notes drifting from the open songbook', 'f3']],
      device: [['singing', 'Singing mouth open', '노래하는 입', 'singing, open mouth'], ['blush', 'Rosy cheeks', '발그레한 볼', 'rosy cheeks']],
      effect: [['steps', 'Church steps in snow', '눈 내린 성당 계단', 'stone church steps in falling snow, warm light from the doors'], ['stage', 'Concert hall stage', '공연장 무대', 'concert hall stage, rows of choir risers, christmas tree beside'], ['candles', 'Candlelit hall', '촛불 켠 홀', 'dim hall lit by rows of candles', 'f2'], ['stainglass', 'Stained glass light', '스테인드글라스 빛', 'colored light falling through stained glass windows', 'f2']],
    },
  }),

  /* ─── S-02 크리스마스 캐럴러 ─── */
  costume('caroler', 'Christmas Caroler', '크리스마스 캐럴러', 'S-02', {
    outdoor: true,
    tag: 'christmas, carol singer, winter caroling outfit', tagReal: 'christmas caroler outfit, christmas eve lights',
    colors: ['burgundy', 'forest green', 'plum', 'navy', 'tartan red'],
    noHeld: true,
    need: { weapon: 'songbook lantern' },
    items: {
      garment: [
        ['dress', 'Long snowflake knit dress', '긴 눈송이 니트 원피스', 'christmas knit dress, snowflake pattern, high neckline, long sleeves, calf length', 'x0 gf n:high v:ca-d'],
        ['dress2', 'Snowflake knit dress', '눈송이 니트 원피스', 'christmas knit dress, snowflake pattern, round neckline, long sleeves, knee length', 'x1 gf v:ca-d'],
        ['dress3', 'Short snowflake knit dress', '짧은 눈송이 니트 원피스', 'christmas knit dress, snowflake pattern, boat neckline, long sleeves, short hem', 'x2 gf v:ca-d'],
        ['m-coat', 'Christmas knit and trousers', '성탄 니트와 바지', 'christmas knit sweater with a reindeer pattern, tailored trousers', 'gm x012'],
        ['skirt', 'Cable knit and tartan long skirt', '꽈배기 니트와 타탄 롱스커트', 'cable knit sweater with holly embroidery, long tartan wool skirt', 'x0 gf'],
        ['velvet', 'Velvet dress with lace collar', '레이스 깃 벨벳 원피스', 'velvet concert dress, white lace collar, long sleeves, knee length, holly embroidery at the cuffs', 'x1 gf n:high'],
        ['pinafore', 'Tartan pinafore and knit', '타탄 점퍼스커트와 니트', 'tartan pinafore dress over a ribbed knit top, knee length, holly embroidery on the bib', 'x1 gf'],
        ['cardi', 'Reindeer cardigan and short skirt', '순록 가디건과 짧은 치마', 'cropped cardigan with a reindeer pattern, short pleated tartan skirt', 'x2 gf'],
        ['m-vest', 'Tartan waistcoat and shirt', '타탄 조끼와 셔츠', 'tartan waistcoat, white shirt, wool trousers, small holly sprig in the waistcoat pocket', 'x01 gm'],
        ['m-henley', 'Open-neck knit and trousers', '목 트인 니트와 바지', 'henley knit sweater with the buttons open, snowflake band across the chest, wool trousers', 'x2 gm n:low'],
      ],
      neckwear: [['scarf', 'Long knit scarf', '긴 니트 목도리', 'long knit scarf'], ['plaid', 'Tartan scarf', '타탄 목도리', 'tartan wool scarf'], ['snood', 'Knit snood', '니트 넥워머', 'knit snood']],
      outer: [['cape', 'Hooded capelet', '후드 케이플릿', 'wool hooded capelet with faux fur trim', 'gf'], ['coat', 'Long wool coat', '긴 울 코트', 'long wool coat'], ['duffle', 'Duffle coat', '더플코트', 'wool duffle coat with toggles']],
      footwear: [['boots', 'Warm ankle boots', '방한 앵클부츠', 'warm ankle boots']],
      headwear: [['beanie', 'Snowflake beanie', '눈송이 비니', 'knit beanie with a snowflake pattern'], ['earmuff', 'Earmuffs', '귀마개', 'fluffy earmuffs'], ['beret', 'Wool beret', '울 베레모', 'wool beret']],
      accessories: [['mitten', 'Knit mittens', '니트 벙어리장갑', 'knit mittens'], ['gloves', 'Leather gloves', '가죽 장갑', 'leather gloves']],
      weapon: [['songbook', 'Carol songbook', '캐럴 악보집', 'holding an open carol songbook'], ['lantern', 'Small battery lantern', '작은 휴대용 등불', 'holding a small battery lantern'], ['bell', 'Handbell', '핸드벨', 'holding a brass handbell']],
      device: [['blush', 'Rosy cheeks', '발그레한 볼', 'rosy cheeks from the cold'], ['singing', 'Singing', '노래하는 입', 'singing, open mouth']],
      effect: [['street', 'Christmas street in snow', '성탄 장식 눈길', 'snowy pedestrian street, christmas window displays, warm string lights'], ['door', 'At a front door', '어느 집 문 앞', 'in front of a door with a wreath, warm window light']],
    },
  }),

  /* ─── S-03 핸드벨 연주자 ───
   * 연주회 정장만 나오지 않게 — 맞춘 스웨터 · 산타 모자 팀 · 교회 · 동아리 차림까지. 알아보는 단서는 장갑과 종. */
  costume('handbell', 'Handbell Ringer', '핸드벨 연주자', 'S-03', {
    tag: 'christmas, handbell choir, handbell ringer', tagReal: 'handbell ringer, christmas concert',
    colors: ['black', 'burgundy', 'forest green', 'navy', 'red', 'cream'],
    noHeld: true,
    indoor: true,
    need: { weapon: 'bells raised glowbell', accessories: 'gloves' },
    items: {
      garment: [
        ['shirt', 'Bell-embroidered shirt and trousers', '종 자수 셔츠와 바지', 'concert shirt with a pair of embroidered christmas bells on the pocket, dark trousers', 'x0'],
        ['dress', 'Star-trim long dress', '성탄별 긴 원피스', 'long concert dress, long sleeves, embroidered christmas stars along the hem', 'x01 gf nb'],
        ['vest', 'Velvet vest outfit', '벨벳 조끼 차림', 'velvet vest with gold jingle bell buttons, white shirt, black trousers', 'x01'],
        ['skirt', 'Blouse and velvet skirt', '블라우스와 벨벳 치마', 'blouse, knee-length velvet skirt with a holly-embroidered hem', 'x12 gf'],
        ['sweater', 'Matching team Christmas sweater', '팀복 크리스마스 스웨터', 'matching christmas sweater with a knitted bell motif, black trousers', 'x01'],
        ['turtle', 'Snowflake turtleneck', '눈송이 터틀넥', 'turtleneck with a knitted snowflake band at the cuffs, black trousers', 'x01 n:high'],
        ['polo', 'Team polo with a bell logo', '종 로고 팀 폴로', 'matching polo shirt with a small embroidered christmas bell emblem, khaki trousers', 'x01'],
        ['cardigan', 'Church choir cardigan', '교회 핸드벨반 가디건', 'cardigan with small holly embroidery over a plaid shirt, corduroy skirt', 'x0 gf'],
        ['school', 'School handbell club uniform', '학교 핸드벨부 교복', 'school uniform blazer with a christmas bell crest, red ribbon bow at the collar, pleated skirt', 'x01 gf'],
        ['m-school', 'School handbell club uniform', '학교 핸드벨부 교복', 'school uniform blazer with a christmas bell crest, red necktie, trousers', 'x01 gm'],
        ['velvetdress', 'Velvet concert dress', '벨벳 연주 원피스', 'velvet dress, long sleeves, white collar with a tiny embroidered holly sprig, knee length', 'x01 gf'],
        ['santa', 'Santa-trim performance outfit', '산타 장식 공연복', 'fur-trimmed concert jacket, black belt with a holly buckle, matching trousers', 'x12'],
      ],
      neckwear: [['bow', 'Velvet bow tie', '벨벳 나비넥타이', 'velvet bow tie'], ['scarf', 'Satin neck scarf', '새틴 스카프', 'satin neck scarf', 'gf'], ['tie', 'Christmas print tie', '크리스마스 무늬 넥타이', 'christmas print necktie', 'gm'], ['stole', 'Gold-trimmed stole', '금테 스톨', 'red stole with gold trim'], ['scarf2', 'Plaid scarf', '체크 목도리', 'red plaid scarf']],
      footwear: [['black', 'Black shoes', '검은 구두', 'black shoes'], ['loafer', 'Loafers', '로퍼', 'loafers'], ['boots', 'Ankle boots', '앵클 부츠', 'ankle boots']],
      headwear: [['clip', 'Small bow clip', '작은 리본 핀', 'small velvet bow clip', 'gf'], ['santa', 'Santa hat', '산타 모자', 'santa hat'], ['antler', 'Antler headband', '순록 뿔 머리띠', 'fake reindeer antlers headband'], ['holly', 'Holly hair clip', '호랑가시 머리핀', 'holly leaf hair clip', 'gf']],
      accessories: [['gloves', 'White cotton gloves', '흰 면장갑', 'white cotton gloves'], ['bellpin', 'Bell brooch', '종 브로치', 'small gold bell brooch', 'sec']],
      weapon: [['bells', 'Two handbells', '핸드벨 두 개', 'holding a brass handbell in each hand'], ['raised', 'Ringing a raised bell', '높이 든 종 흔들기', 'ringing a handbell held up high'], ['chimes', 'Chime bars', '차임 바', 'holding a pair of handbell chime bars', 'x01'], ['glowbell', 'Handbells shimmering', '빛을 내는 핸드벨', 'brass handbells shimmering with golden light', 'f3']],
      device: [['focus', 'Focused expression', '집중한 표정', 'focused expression'], ['smile', 'Bright smile', '환한 웃음', 'bright smile']],
      effect: [['table', 'Padded bell table', '천 깐 종 테이블', 'long table covered with padded cloth, rows of brass handbells'], ['hall', 'Concert hall', '공연장', 'concert hall, christmas decorations'], ['church', 'Church hall', '교회 강당', 'church fellowship hall, christmas tree and garlands']],
    },
  }),

  /* ─── S-05 크리스마스 무대 아이돌 ─── */
  costume('idol', 'Christmas Stage Idol', '크리스마스 무대 아이돌', 'S-05', {
    tag: 'christmas, idol stage costume', tagReal: 'christmas idol, magical stage',
    colors: ['red', 'white', 'gold', 'pink', 'forest green', 'silver'],
    need: { garment: '' },
    items: {
      garment: [
        ['jacket', 'Fur-trimmed stage jacket set', '퍼 트림 무대 재킷 세트', 'idol stage costume, fur-trimmed cropped jacket, pleated skirt, jingle bell buttons', 'x1 gf v:id-d'],
        ['dress', 'Fur-trimmed stage dress', '퍼 트림 무대 원피스', 'idol stage costume, fur-trimmed dress, puffed skirt, ribbon bows with small jingle bells', 'x0 gf v:id-d'],
        ['mini', 'Sequin stage mini set', '스팽글 무대 미니 세트', 'idol stage costume, sequin crop top with fur trim, mini skirt with snowflake sequins', 'x2 gf n:low v:id-d'],
        ['m-jacket', 'Fur-trimmed stage jacket', '퍼 트림 무대 재킷', 'idol stage costume, velvet jacket with fur trim, black trousers, gold poinsettia brooch', 'x01 gm'],
        ['m-open', 'Open stage jacket', '풀어 입은 무대 재킷', 'idol stage costume, open velvet jacket, sleeveless shirt, trousers, white faux fur cuffs and a small holly sprig brooch', 'x2 gm'],
        ['long', 'Long velvet stage dress', '긴 벨벳 무대 원피스', 'idol stage costume, long velvet dress, high neckline, sheer sleeves, snowflake sequins, white fur hem', 'x0 gf n:high nb'],
        ['tiered', 'Tiered ribbon stage dress', '층층 리본 무대 원피스', 'idol stage costume, sleeveless bodice with ribbon lacing, tiered tulle skirt with tiny bells, knee length', 'x1 gf'],
        ['tartan', 'Tartan stage blazer set', '타탄 무대 블레이저 세트', 'idol stage costume, cropped tartan blazer, pleated skirt, gold-thread snowflake embroidery', 'x1 gf'],
        ['offshoulder', 'Off-shoulder tulle mini dress', '오프숄더 튤 미니 원피스', 'idol stage costume, off-shoulder mini dress, layered tulle, snowflake sequins, fur trim', 'x2 gf n:low'],
        ['m-long', 'Long sequin stage coat', '긴 스팽글 무대 코트', 'idol stage costume, long tailcoat with snowflake sequins, high collar, fitted trousers', 'x01 gm n:high'],
        ['m-vest', 'Velvet stage waistcoat', '벨벳 무대 조끼', 'idol stage costume, velvet waistcoat with christmas tree and star embroidery, ruffled shirt, fitted trousers', 'x01 gm'],
        ['m-sleeveless', 'Sleeveless stage vest', '민소매 무대 조끼', 'idol stage costume, sleeveless velvet vest with white fur trim, open neckline, snowflake sequins, fitted trousers', 'x2 gm n:low'],
      ],
      foundation: [TN_LEGS.thigh, TN_LEGS.redwhite, TN_LEGS.sheer],
      neckwear: [['bell', 'Bell choker', '방울 초커', 'ribbon choker with a gold bell', 'an:high'], ['bow', 'Fur bow', '퍼 리본', 'white fur bow at the collar']],
      footwear: [['boots', 'White platform boots', '흰 통굽 부츠', 'white platform boots with fur cuffs'], ['heels', 'Glitter heels', '글리터 구두', 'glitter heels', 'gf'], ['m-boots', 'Black boots', '검은 부츠', 'black boots', 'gm']],
      headwear: [['santa', 'Mini santa hat', '미니 산타 모자', 'mini santa hat clipped on'], ['antler', 'Sparkle antlers', '반짝이 순록 뿔', 'sparkly fake antlers headband'], ['mic', 'Headset mic', '헤드셋 마이크', 'stage headset microphone']],
      accessories: [['gloves', 'Fur-cuff gloves', '퍼 장갑', 'short gloves with fur cuffs'], ['earring', 'Star earrings', '별 귀걸이', 'gold star earrings', 'gf']],
      weapon: [['mic', 'Microphone', '마이크', 'holding a microphone decorated with a ribbon'], ['lightstick', 'Light stick', '응원봉', 'holding a star light stick'], ['wave', 'Waving to the crowd', '관객에게 손 흔들기', 'waving to the crowd']],
      effect: [['stage', 'Christmas concert stage', '크리스마스 콘서트 무대', 'concert stage, giant christmas tree set, spotlights, confetti'], ['snow', 'Stage snow machine', '무대 눈 연출', 'artificial snow falling on stage, light beams']],
    },
  }),

  /* ─── S-06 성탄극 ─── */
  costume('pageant', 'Christmas Pageant', '성탄극 무대', 'S-06', {
    indoor: true,
    tag: 'christmas pageant outfit', tagReal: 'christmas pageant costume, starry night',
    colors: ['white', 'beige', 'brown', 'gold', 'navy'],
    noHeld: true,
    need: { garment: '' },
    items: {
      garment: [
        ['star', 'Star role costume', '별 역할 의상', 'velvet tunic with an embroidered gold christmas star, satin-edged sleeves, matching trousers', 'x0 role:star'],
        ['shepherd', 'Shepherd role costume', '목동 역할 의상', 'shepherd role, striped woven tunic, cord belt, small christmas star clasp', 'x0 role:shepherd'],
        ['king', 'Wise traveler role costume', '동방 박사 역할 의상', 'wise traveler role, velvet robe with gold christmas star trim', 'x0 role:king'],
        ['angel', 'Angel role costume', '천사 역할 의상', 'angel role, flowing tunic with tinsel trim and tiny gold star appliques', 'x0 role:angel'],
        ['star2', 'Star cape costume', '별 망토 의상', 'star role, white satin tunic and trousers, attached star-shaped collar edged with gold tinsel', 'x0 role:star n:high'],
        ['shepherd2', 'Shepherd vest costume', '목동 조끼 의상', 'shepherd role, faux fleece vest over a long linen tunic, rope belt, small christmas star patch', 'x0 role:shepherd'],
        ['king2', 'Brocade traveler costume', '브로케이드 박사 의상', 'wise traveler role, patterned brocade tunic, satin sash, gold christmas star trim at the hem', 'x0 role:king'],
        ['angel2', 'Tiered angel costume', '층층 천사 의상', 'angel role, tiered white cotton gown, gold ribbon trim, paper star garland at the hem', 'x0 role:angel'],
      ],
      footwear: [['sandals', 'Sandals', '샌들', 'simple sandals'], ['socks', 'Socks only', '양말만', 'white socks, no shoes']],
      headwear: [['tinsel', 'Tinsel halo headband', '반짝이 후광 머리띠', 'gold tinsel halo attached to a costume headband', 'role:angel'], ['headcloth', 'Striped head cloth', '줄무늬 머릿수건', 'striped head cloth tied with a cord', 'role:shepherd'], ['crown', 'Paper crown', '종이 왕관', 'gold paper crown', 'role:king'], ['starhat', 'Star headband', '별 머리띠', 'thin velvet headband with a small gold star', 'role:star']],
      accessories: [['wings', 'Paper wings', '종이 날개', 'wearable paper and tinsel costume wings', 'role:angel']],
      weapon: [['crook', 'Shepherd\'s crook', '목동 지팡이', 'holding a shepherd\'s crook', 'role:shepherd'], ['gift', 'Gold gift box', '금색 선물 상자', 'holding a small gold gift box', 'role:king'], ['lamb', 'Toy lamb', '양 인형', 'holding a stuffed toy lamb', 'role:shepherd'], ['starstick', 'Star on a stick', '막대 별', 'holding a star on a stick', 'role:star+angel'], ['realstar', 'Glowing star', '빛나는 별', 'a small glowing star floating above the hands', 'f3']],
      device: [['shy', 'Shy smile', '수줍은 웃음', 'shy smile']],
      effect: [['stage', 'School stage', '학교 강당 무대', 'school auditorium stage, painted backdrop of a starry night'], ['stars', 'Starry night', '별밤', 'starry night sky, one bright star', 'f3']],
    },
  }),

  /* ─── S-07 겨울 거리 악단 ─── */
  costume('band', 'Winter Street Band', '겨울 거리 악단', 'S-07', {
    outdoor: true,
    tag: 'christmas, marching band uniform, street musician', tagReal: 'street band, christmas eve',
    colors: ['red', 'navy', 'forest green', 'black'],
    noHeld: true,
    need: { weapon: '' },
    items: {
      garment: [
        ['uniform', 'Band uniform', '악단 제복', 'band jacket with gold frogging, black trousers, holly sprig on the lapel and a red christmas ribbon', 'x01'],
        ['dress', 'Band jacket dress', '악단 재킷 원피스', 'band uniform jacket dress, gold buttons, pleated skirt, small christmas wreath brooch on the lapel', 'x01 gf'],
        ['mini', 'Band jacket and short skirt', '악단 재킷과 짧은 치마', 'band uniform jacket, short pleated skirt, small holly sprig on the jacket lapel', 'x2 gf'],
        ['long', 'Band coat and long skirt', '악단 재킷과 롱스커트', 'band uniform jacket with gold cord trim, long pleated wool skirt, small holly sprig on the lapel', 'x0 gf'],
        ['vest', 'Waistcoat and plaid skirt', '조끼와 체크 치마', 'band waistcoat with gold buttons, white shirt, knee-length plaid skirt, tiny bell trim', 'x1 gf'],
        ['crop', 'Cropped band jacket and shorts', '짧은 악단 재킷과 반바지', 'cropped band uniform jacket with gold frogging, high-waisted shorts, small holly sprig on the lapel', 'x2 gf'],
        ['tailcoat', 'Band tailcoat and white trousers', '악단 연미복과 흰 바지', 'double-breasted band uniform tailcoat with brass buttons and gold epaulettes, white trousers, small holly sprig on the lapel', 'x01 n:high'],
        ['m-vest', 'Waistcoat and rolled shirt', '조끼와 걷은 셔츠', 'band waistcoat with gold buttons, white shirt with rolled sleeves, black trousers, small holly sprig in the pocket', 'x12 gm'],
        ['m-open', 'Open band jacket', '앞을 연 악단 재킷', 'open band uniform jacket with gold frogging, white shirt unbuttoned at the chest, black trousers, small red christmas ribbon on the lapel', 'x2 gm n:low'],
      ],
      neckwear: [['scarf', 'Plaid scarf', '체크 목도리', 'red plaid scarf']],
      outer: [['cape', 'Short band cape', '짧은 악단 망토', 'short cape with gold trim'], ['coat', 'Wool greatcoat', '울 그레이트코트', 'long wool greatcoat']],
      footwear: [['boots', 'Black boots', '검은 부츠', 'black boots'], ['white', 'White boots', '흰 부츠', 'white boots', 'gf']],
      headwear: [['cap', 'Band cap', '악단 모자', 'band cap with a gold badge'], ['santa', 'Santa hat', '산타 모자', 'santa hat'], ['earmuff', 'Earmuffs', '귀마개', 'fluffy earmuffs']],
      accessories: [['gloves', 'White gloves', '흰 장갑', 'white gloves'], ['mitten', 'Fingerless gloves', '손가락 없는 장갑', 'knit fingerless gloves']],
      weapon: [['trumpet', 'Trumpet', '트럼펫', 'playing a trumpet'], ['drum', 'Snare drum', '작은 북', 'snare drum strapped on, drumsticks in hand'], ['violin', 'Violin', '바이올린', 'playing a violin'], ['accordion', 'Accordion', '아코디언', 'playing an accordion'], ['tuba', 'Tuba', '튜바', 'playing a tuba'], ['bell', 'Big brass bell', '큰 놋 종', 'ringing a big brass bell'], ['notes', 'Golden notes in the air', '공중의 금빛 음표', 'golden music notes floating in the air', 'f3']],
      device: [['blush', 'Cold rosy cheeks', '추워서 빨간 볼', 'rosy cheeks from the cold']],
      effect: [['corner', 'Street corner', '거리 모퉁이', 'snowy street corner, open instrument case, passersby'], ['square', 'Square with a tree', '트리 광장', 'square with a big christmas tree, crowd listening']],
    },
  }),
];
