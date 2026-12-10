// Delivery contracts. Positions along the route are fractions of its length.
//   mechanic  the map's ONE main mechanic id (docs/DEVELOPMENT.md: One Map = One Mechanic)
//   support   other mechanics the map also uses (keep few and mild; listed so it is a deliberate choice)
//   pts       route control points [x, z, y?]
//   bumps     speed bumps            potholes  [[frac, side]]
//   rough     [[from, to, amplitude]]   wind  [[from, to, speed m/s, dir ±1]]
//   snow      true = snowy road     crosswalks  zebra crossings (decoration, start of the 4 m crossing)
//   stoplights  traffic lights (start of the crossing they guard; put a crosswalk at the same spot)
//   equipment  loading equipment handed out, { strap, divider, pallet: count } (src/equipment/); none = no equipment
//   guide     equipment tutorial checklist [{ tool, text }] shown while loading
//   Each mechanic's data format is described at the top of its file in src/mechanics/.
//   items     [[type, count, requiredCount]]
export const CONTRACTS = [
  { id: 'c1', title: '원룸 이사', client: '의뢰인 · 대학생 김민지 님', desc: '학교 앞 원룸에서 새 자취방으로. 짐은 적지만 TV가 비싸요.', theme: 'city', kmh: 40, base: 80000,
    mechanic: 'bump', support: ['pothole'],
    pts: [[0, 0], [0, 40], [0, 80], [15, 120], [55, 140], [100, 140], [135, 160], [150, 200], [150, 250], [130, 290], [95, 305], [60, 305]],
    bumps: [.16, .47, .8], potholes: [[.3, 1], [.64, -1]], crosswalks: [.06, .38, .69, .95],
    items: [['tv', 1, 1], ['mattress', 1, 1], ['box_m', 3, 2], ['box_s', 4, 0], ['box_l', 2, 0], ['chair', 2, 0], ['lamp', 1, 0], ['plant', 1, 0], ['fragile', 2, 0]] },
  { id: 'c2', title: '언덕 위 신혼집', client: '의뢰인 · 박서준·이하은 부부', desc: '경사가 가파른 언덕 동네예요. 냉장고와 소파는 꼭 무사히!', theme: 'hill', kmh: 45, base: 220000,
    mechanic: 'rough', support: ['bump', 'pothole'],
    pts: [[0, 0, 0], [0, 40, 0], [5, 80, 2], [30, 110, 6], [70, 118, 9], [100, 100, 10], [115, 65, 7], [145, 45, 4], [185, 52, 2], [205, 88, 0], [198, 128, 0], [168, 150, 0]],
    bumps: [.12, .42, .7, .9], potholes: [[.55, 1], [.34, -1]], rough: [[.6, .68, .025]], crosswalks: [.05, .96],
    items: [['sofa', 1, 1], ['fridge', 1, 1], ['table', 1, 1], ['chair', 4, 0], ['box_m', 4, 2], ['fragile', 3, 1], ['plant', 2, 0], ['mirror', 1, 0], ['lamp', 1, 0], ['tv', 1, 0]] },
  { id: 'c3', title: '해안 펜션 납품', client: '의뢰인 · 바다소리 펜션', desc: '바닷바람이 거센 해안도로. 키 큰 가구는 바람을 정면으로 맞습니다.', theme: 'coast', kmh: 55, base: 380000,
    mechanic: 'wind', support: ['bump'],
    pts: [[0, 0], [0, 50], [15, 100], [50, 130], [95, 135], [130, 160], [140, 210], [120, 255], [125, 300], [160, 330], [210, 335], [250, 310], [265, 265]],
    crosswalks: [.03],
    // Wind force ∝ speed², so speeds are ×√0.7 of the original 13/16/12 m/s → 30 % less push.
    bumps: [.08, .5], wind: [[.18, .36, 10.9, 1], [.52, .72, 13.4, -1], [.84, .95, 10.0, 1]],
    items: [['wardrobe', 1, 1], ['washer', 1, 1], ['mattress', 2, 1], ['bookshelf', 1, 0], ['box_l', 3, 1], ['box_m', 3, 0], ['mirror', 2, 0], ['tv', 1, 0], ['lamp', 2, 0]] },
  { id: 'c4', title: '산골 별장 이사', client: '의뢰인 · 피아니스트 최윤 님', desc: '눈 덮인 산길과 헤어핀 커브. 600만 원짜리 피아노가 실려 있습니다.', theme: 'snow', kmh: 35, base: 750000, snow: true,
    mechanic: 'snow', support: ['bump', 'rough'],
    pts: [[0, 0, 0], [0, 40, 0], [10, 80, 2], [45, 95, 4], [70, 80, 6], [65, 50, 7], [90, 30, 8], [125, 40, 8], [135, 75, 8], [115, 105, 7], [120, 140, 5], [155, 155, 3], [190, 140, 2]],
    bumps: [.25, .6], rough: [[.3, .48, .035], [.7, .85, .045]],
    items: [['piano', 1, 1], ['fridge', 1, 1], ['sofa', 1, 0], ['bookshelf', 2, 0], ['box_m', 4, 2], ['fragile', 3, 0], ['plant', 2, 0], ['chair', 2, 0], ['table', 1, 0]] },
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
    items: [['fridge', 1, 1], ['fragile', 4, 3], ['mirror', 1, 1], ['lamp', 2, 1], ['box_m', 4, 2], ['table', 2, 0], ['chair', 4, 0], ['plant', 2, 0]] },
];
