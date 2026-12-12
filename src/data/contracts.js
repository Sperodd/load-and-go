// Delivery contracts. Positions along the route are fractions of its length.
//   mechanic  the map's ONE main mechanic id (docs/DEVELOPMENT.md: One Map = One Mechanic)
//   support   other mechanics the map also uses (keep few and mild; listed so it is a deliberate choice)
//   pts       route control points [x, z, y?]
//   bumps     speed bumps            potholes  [[frac, side]]
//   rough     [[from, to, amplitude]]   wind  [[from, to, speed m/s, dir ±1]]
//   snow      true = snowy road     crosswalks  zebra crossings (decoration, start of the 4 m crossing)
//   stoplights  traffic lights (start of the crossing they guard; put a crosswalk at the same spot)
//   tunnels   [[from, to, height limit m]]   steep  [[from, to, stopAt?]]   rails  [frac]
//   rubble    [[from, to, stones/m]]   dunes  [[from, to, wavelength m, height m]]
//   puddles   [[frac, side, length?]]   works  [[from, to, shift?]]   plates  [[from, to]]
//   equipment  loading equipment handed out, { strap, divider, pallet: count } (src/equipment/); none = no equipment
//   guide     tools taught by the equipment tutorial [{ tool, text }] (ui/tutorial.js, first play)
//   tutorial  'controls': show the controls tutorial on first play (contract #1)
//   Each mechanic's data format is described at the top of its file in src/mechanics/.
//   items     [[type, count, requiredCount]]   (cargo: src/data/items.js, itemsExtra.js)
//   unlock    what opens this contract (src/game/unlock.js); none = the previous contract cleared
//             e.g. [{ cleared: 'c13' }, { upgrade: 'truck', level: 1 }, { stars: 20 }]
export const CONTRACTS = [
  { id: 'c1', tutorial: 'controls', title: '원룸 이사', client: '의뢰인 · 대학생 김민지 님', desc: '학교 앞 원룸에서 새 자취방으로. 짐은 적지만 TV가 비싸요.', theme: 'city', kmh: 40, base: 80000,
    mechanic: 'bump', support: ['pothole'],
    pts: [[0, 0], [0, 40], [0, 80], [15, 120], [55, 140], [100, 140], [135, 160], [150, 200], [150, 250], [130, 290], [95, 305], [60, 305]],
    bumps: [.16, .47, .8], potholes: [[.3, 1], [.64, -1]], crosswalks: [.06, .38, .69, .95],
    items: [['tv', 1, 1], ['mattress', 1, 1], ['box_m', 3, 2], ['box_s', 4, 0], ['box_l', 2, 0], ['chair', 2, 0], ['suitcase', 1, 0], ['microwave', 1, 0], ['fragile', 2, 0]] },
  { id: 'c2', title: '언덕 위 신혼집', client: '의뢰인 · 박서준·이하은 부부', desc: '경사가 가파른 언덕 동네예요. 냉장고와 소파는 꼭 무사히!', theme: 'hill', kmh: 45, base: 220000,
    mechanic: 'rough', support: ['bump', 'pothole'],
    pts: [[0, 0, 0], [0, 40, 0], [5, 80, 2], [30, 110, 6], [70, 118, 9], [100, 100, 10], [115, 65, 7], [145, 45, 4], [185, 52, 2], [205, 88, 0], [198, 128, 0], [168, 150, 0]],
    bumps: [.12, .42, .7, .9], potholes: [[.55, 1], [.34, -1]], rough: [[.6, .68, .025]], crosswalks: [.05, .96],
    items: [['sofa', 1, 1], ['fridge', 1, 1], ['table', 1, 1], ['chair', 4, 0], ['box_m', 4, 2], ['fragile', 2, 1], ['rug', 1, 0], ['bicycle', 1, 0], ['bin', 2, 0], ['mirror', 1, 0], ['tv', 1, 0]] },
  { id: 'c3', title: '해안 펜션 납품', client: '의뢰인 · 바다소리 펜션', desc: '바닷바람이 거센 해안도로. 키 큰 가구는 바람을 정면으로 맞습니다.', theme: 'coast', kmh: 55, base: 380000,
    mechanic: 'wind', support: ['bump'],
    pts: [[0, 0], [0, 50], [15, 100], [50, 130], [95, 135], [130, 160], [140, 210], [120, 255], [125, 300], [160, 330], [210, 335], [250, 310], [265, 265]],
    crosswalks: [.03],
    // Wind force ∝ speed², so speeds are ×√0.7 of the original 13/16/12 m/s → 30 % less push.
    bumps: [.08, .5], wind: [[.18, .36, 10.9, 1], [.52, .72, 13.4, -1], [.84, .95, 10.0, 1]],
    items: [['wardrobe', 1, 1], ['washer', 1, 1], ['mattress', 2, 1], ['bookshelf', 1, 0], ['box_l', 3, 1], ['grill', 1, 0], ['parasol', 1, 0], ['bin', 2, 0], ['mirror', 2, 0], ['tv', 1, 0]] },
  { id: 'c4', title: '산골 별장 이사', client: '의뢰인 · 피아니스트 최윤 님', desc: '눈 덮인 산길과 헤어핀 커브. 600만 원짜리 피아노가 실려 있습니다.', theme: 'snow', kmh: 35, base: 750000, snow: true,
    mechanic: 'snow', support: ['bump', 'rough'],
    pts: [[0, 0, 0], [0, 40, 0], [10, 80, 2], [45, 95, 4], [70, 80, 6], [65, 50, 7], [90, 30, 8], [125, 40, 8], [135, 75, 8], [115, 105, 7], [120, 140, 5], [155, 155, 3], [190, 140, 2]],
    bumps: [.25, .6], rough: [[.3, .48, .035], [.7, .85, .045]],
    items: [['piano', 1, 1], ['fridge', 1, 1], ['sofa', 1, 0], ['bookshelf', 2, 0], ['box_m', 3, 2], ['pianostool', 1, 0], ['firewood', 3, 0], ['rug', 1, 0], ['chair', 2, 0], ['table', 1, 0]] },
  { id: 'c5', title: '시내 카페 납품', client: '의뢰인 · 카페 「모퉁이」 사장님', desc: '노을 지는 구도심 카페거리. 신호등이 많아 급정거가 잦아요. 새 장비로 짐을 단단히 고정해 보세요!', theme: 'downtown', kmh: 45, base: 450000,
    mechanic: 'stoplight', support: ['bump'],
    // first map with equipment: it teaches all three tools
    equipment: { strap: 6, divider: 2, pallet: 2 },
    guide: [
      { tool: 'divider', text: '칸막이를 세워 작은 짐이 앞으로 쏠리지 않게 막기' },
      { tool: 'strap', text: '냉장고를 스트랩으로 묶기 (Q/E로 앞뒤 방향)' },
      { tool: 'pallet', text: '그릇 박스를 완충 팔레트에 올리기' },
    ],
    pts: [[0, 0], [0, 45], [0, 90], [20, 125], [60, 135], [105, 135], [140, 150], [150, 190], [150, 235], [175, 265], [215, 270], [255, 270]],
    stoplights: [.15, .38, .6, .82], crosswalks: [.15, .38, .6, .82], bumps: [.27, .7, .93],
    items: [['fridge', 1, 1], ['fragile', 4, 3], ['mirror', 1, 1], ['lamp', 1, 1], ['box_m', 2, 2], ['espresso', 1, 0], ['coffee', 2, 0], ['microwave', 1, 0], ['table', 2, 0], ['chair', 4, 0]] },

  // ---- maps 6-15: each one a new theme and a new main mechanic (or a known theme with a new one)
  { id: 'c6', title: '데이터센터 이전', client: '의뢰인 · 하늘 데이터센터', desc: '고가도로 아래 지하차도를 지나요. 높이 제한 2.9m! 키 큰 서버 랙은 눕혀야 들어갑니다.', theme: 'underpass', kmh: 45, base: 520000,
    mechanic: 'tunnel', support: ['bump'],
    equipment: { strap: 4, divider: 2, pallet: 1 },
    pts: [[0, 0], [0, 50], [0, 100], [20, 140], [60, 155], [110, 155], [150, 170], [165, 210], [165, 260], [150, 300], [115, 320], [70, 320]],
    tunnels: [[.17, .21, 2.9], [.45, .58, 2.9], [.74, .78, 2.9]], bumps: [.1, .66], crosswalks: [.05, .93],
    items: [['server', 2, 2], ['copier', 2, 1], ['box_m', 2, 2], ['ups', 2, 0], ['monitor', 3, 0], ['desk', 1, 0], ['chair', 4, 0]] },
  { id: 'c7', title: '사과골 과수원 납품', client: '의뢰인 · 사과골 농원', desc: '철길 건널목을 두 번 건넙니다. 레일마다 덜컹! 계란은 깨지기 쉽고 수박은 굴러다녀요.', theme: 'orchard', kmh: 50, base: 560000,
    mechanic: 'rail', support: ['rough'],
    equipment: { strap: 4, divider: 3, pallet: 2 },
    pts: [[0, 0], [0, 60], [10, 110], [45, 140], [95, 145], [140, 130], [175, 150], [190, 195], [185, 245], [160, 285], [120, 300]],
    rails: [.28, .68], rough: [[.45, .53, .02]],
    items: [['eggs', 4, 3], ['melon', 6, 3], ['rice', 6, 2], ['apples', 4, 0], ['fragile', 1, 0]] },
  { id: 'c8', title: '단풍사 기와 납품', client: '의뢰인 · 단풍사 주지 스님', desc: '경사 15%가 넘는 산길과 돌길. 좁은 오르막에서 내려오는 덤프트럭에 비켜 서면 차가 기울고, 언덕 출발 때는 뒤로 살짝 밀렸다 덜컥 나갑니다. 석등은 머리가 무겁습니다.', theme: 'temple', kmh: 35, base: 650000,
    mechanic: 'steep', support: ['rubble'],
    equipment: { strap: 5, divider: 2, pallet: 2 },
    pts: [[0, 0, 0], [0, 40, 0], [10, 80, 4], [30, 115, 10], [60, 135, 16], [95, 140, 20], [125, 125, 21], [150, 100, 18], [170, 70, 12], [200, 55, 8], [235, 65, 9], [255, 95, 14], [260, 130, 20], [250, 160, 24]],
    steep: [[.09, .31, .2], [.47, .68], [.79, .99, .88]], rubble: [[.37, .45, .7]],
    items: [['lantern', 1, 1], ['onggi', 3, 2], ['giwa', 6, 4], ['bell', 1, 0], ['rice', 2, 0]] },
  { id: 'c9', title: '한밤의 수족관 배달', client: '의뢰인 · 바다 수족관 사장님', desc: '비 오는 밤, 물이 가득 찬 어항과 웨딩 케이크를 싣고 갑니다. 물웅덩이를 밟으면 차가 휘청, 어항 물은 계속 출렁여요.', theme: 'rainnight', kmh: 50, base: 700000,
    mechanic: 'rain', support: ['stoplight'],
    equipment: { strap: 5, divider: 2, pallet: 2 },
    pts: [[0, 0], [0, 55], [0, 110], [20, 150], [60, 165], [110, 165], [150, 150], [185, 165], [200, 205], [200, 255], [180, 295], [140, 310]],
    puddles: [[.15, -1], [.44, -1, 4], [.83, 1, 3.6]], stoplights: [.35, .76], crosswalks: [.35, .76],
    items: [['fishtank', 1, 1], ['cake', 1, 1], ['fragile', 3, 1], ['livefish', 1, 0], ['coral', 2, 0], ['box_m', 1, 0], ['mirror', 1, 0]] },
  { id: 'c10', title: '신도시 공사 현장', client: '의뢰인 · 신도시 건설 현장소장', desc: '공사 구간에서 차로가 갑자기 바뀌고, 복공판 위에서는 계속 덜컹거립니다. 판유리는 세워야 할까, 눕혀야 할까?', theme: 'construction', kmh: 40, base: 760000,
    mechanic: 'works', support: ['plates'],
    equipment: { strap: 6, divider: 3, pallet: 2 },
    pts: [[0, 0], [0, 60], [0, 120], [15, 165], [50, 190], [100, 195], [150, 195], [190, 215], [205, 255], [205, 310], [190, 350]],
    works: [[.07, .22], [.6, .73]], plates: [[.32, .42], [.82, .9]],
    items: [['glass', 2, 2], ['pipes', 2, 1], ['gas', 3, 2], ['tires', 2, 0], ['cement', 4, 0], ['cones', 2, 0]] },
  { id: 'c11', title: '사막 오아시스 리조트', client: '의뢰인 · 오아시스 리조트', desc: '모래 둔덕이 일정한 간격으로 이어집니다. 낡은 판스프링과 박자가 맞아 출렁임이 점점 커져요. 물탱크 물도 함께 출렁입니다.', theme: 'desert', kmh: 50, base: 820000,
    mechanic: 'dunes',
    equipment: { strap: 5, divider: 2, pallet: 2 },
    pts: [[0, 0], [0, 70], [0, 140], [10, 190], [45, 225], [95, 240], [150, 240], [205, 240], [250, 255], [270, 295], [270, 345]],
    dunes: [[.04, .26, 6.5, .05], [.5, .66, 6.5, .06], [.86, .97, 6.5, .05]],
    items: [['watertank', 1, 1], ['drum', 2, 1], ['fragile', 3, 2], ['sunbed', 2, 0], ['parasol', 1, 0], ['suitcase', 2, 0], ['mirror', 1, 0]] },
  { id: 'c12', title: '하얀봉 스키장 납품', client: '의뢰인 · 하얀봉 스키장', desc: '탁 트인 눈 덮인 고원 도로. 시속 60km로 달리는데 옆바람이 몰아칩니다. 키 큰 자판기를 어떻게 실을까요?', theme: 'snowfield', kmh: 60, base: 880000, snow: true,
    mechanic: 'wind', support: ['snow'],
    equipment: { strap: 6, divider: 2 },
    pts: [[0, 0, 0], [0, 80, 0], [10, 160, 1], [40, 230, 2], [90, 280, 3], [150, 305, 3], [220, 310, 2], [285, 300, 1], [340, 320, 0]],
    wind: [[.12, .3, 18, 1], [.42, .6, 20, -1], [.7, .9, 18.5, 1]],
    items: [['vending', 1, 1], ['skis', 4, 3], ['liftchair', 1, 0], ['wardrobe', 1, 0], ['suitcase', 2, 0], ['mattress', 1, 0]] },
  { id: 'c13', title: '보향 다원 찻잎 납품', client: '의뢰인 · 보향 다원', desc: '비에 젖은 가파른 녹차밭 고개. 미끄러운 적재함 바닥으로는 버티기 어려워요. 고무 매트를 깐 트럭만 받습니다.', theme: 'teahill', kmh: 35, base: 950000,
    mechanic: 'steep', support: ['rain'],
    unlock: [{ cleared: 'c12' }, { upgrade: 'mat', level: 1 }],
    equipment: { strap: 5, divider: 3, pallet: 2 },
    pts: [[0, 0, 0], [0, 40, 0], [15, 75, 5], [45, 95, 11], [80, 95, 16], [110, 75, 20], [135, 50, 22], [170, 45, 20], [200, 65, 15], [215, 100, 10], [240, 125, 12], [275, 130, 17], [305, 115, 22]],
    steep: [[.08, .33, .22], [.48, .67], [.79, .99, .92]], puddles: [[.26, -1], [.53, 1], [.62, -1], [.84, -1]],
    items: [['onggi', 4, 3], ['fragile', 3, 2], ['tea', 3, 0], ['box_s', 4, 0], ['eggs', 2, 0]] },
  { id: 'c14', title: '사막 가스 플랜트 자재', client: '의뢰인 · 사막 플랜트 건설단', desc: '복공판이 길게 깔린 사막 공사장. 무거운 철 파이프·드럼통에 키 큰 제어반 랙과 판유리까지, 1톤 트럭으로는 다 못 실어요.', theme: 'desertworks', kmh: 45, base: 1200000,
    mechanic: 'plates', support: ['dunes'],
    unlock: [{ cleared: 'c13' }, { upgrade: 'truck', level: 1 }],
    equipment: { strap: 8, divider: 3, pallet: 2 },
    pts: [[0, 0], [0, 70], [0, 140], [20, 190], [60, 220], [115, 230], [175, 230], [230, 240], [260, 275], [265, 325], [245, 365]],
    plates: [[.06, .24], [.5, .64], [.84, .94]], dunes: [[.3, .42, 6.5, .05]],
    items: [['pipes', 3, 2], ['drum', 3, 2], ['server', 1, 1], ['glass', 2, 1], ['gas', 3, 1], ['cabledrum', 2, 0]] },
  { id: 'c15', title: '절벽 카약 클럽', client: '의뢰인 · 절벽 카약 클럽', desc: '바다 위 절벽 길, 곶마다 높이 2.85m의 낮은 터널이 있고, 터널을 나서면 돌풍이 붑니다. 3m가 넘는 카약은 큰 트럭에만 실려요.', theme: 'cliff', kmh: 50, base: 1500000,
    mechanic: 'tunnel', support: ['wind'],
    unlock: [{ cleared: 'c14' }, { upgrade: 'truck', level: 1 }, { stars: 20 }],
    equipment: { strap: 8, divider: 3, pallet: 2 },
    pts: [[0, 0, 14], [0, 60, 15], [15, 120, 17], [50, 165, 19], [100, 185, 20], [160, 180, 19], [210, 160, 17], [250, 175, 16], [275, 220, 16], [275, 280, 17], [255, 330, 18], [215, 360, 18]],
    tunnels: [[.16, .26, 2.85], [.5, .6, 2.85], [.78, .86, 2.85]], wind: [[.26, .36, 13, 1], [.6, .7, 14, -1], [.86, .95, 12, 1]],
    items: [['kayak', 2, 2], ['vending', 1, 1], ['fridge', 1, 0], ['paddles', 2, 0], ['lifevest', 3, 0], ['bicycle', 1, 0], ['mattress', 2, 0]] },
];
