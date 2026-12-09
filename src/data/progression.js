// Truck specs and upgrade tables. Index = upgrade level stored in the save.

export const TRUCKS = [
  { name: '1톤 소형 트럭', w: 1.9, l: 3.0, payload: 900, maxH: 2.1, wb: 2.8, cabLen: 1.7, bedY: 1.0, wheelR: .36 },
  { name: '2.5톤 중형 트럭', w: 2.1, l: 4.2, payload: 1800, maxH: 2.35, wb: 3.6, cabLen: 1.9, bedY: 1.1, wheelR: .4 },
  { name: '5톤 대형 트럭', w: 2.35, l: 5.4, payload: 3500, maxH: 2.6, wb: 4.4, cabLen: 2.1, bedY: 1.2, wheelR: .45 },
];
export const RAIL = [.35, .75, 1.15];                              // side rail height (m)
export const SUSP = [{ f: 2.0, z: .2 }, { f: 1.6, z: .4 }, { f: 1.3, z: .62 }]; // natural freq (Hz), damping ratio
export const MAT = [.42, .85];                                     // bed friction
export const WRAP = [1, 1.45, 2.0];                                // strength multiplier
export const DRIVER = [{ lat: 3.4, acc: 2.3, brk: 3.4 }, { lat: 2.4, acc: 1.5, brk: 2.2 }]; // m/s² limits

export const UPGRADES = [
  { k: 'truck', icon: '🚚', name: '트럭', levels: [['1톤 소형', 0], ['2.5톤 중형', 450000], ['5톤 대형', 1300000]], desc: l => `적재함 ${TRUCKS[l].w}×${TRUCKS[l].l}m · 최대 ${TRUCKS[l].payload}kg · 높이 제한 ${TRUCKS[l].maxH}m` },
  { k: 'rail', icon: '🧱', name: '적재함 펜스', levels: [['낮은 펜스', 0], ['중간 펜스', 110000], ['높은 펜스', 280000]], desc: l => `펜스 높이 ${RAIL[l]}m. 짐이 옆으로 넘어가지 않게 막고, 펜스 안쪽 짐은 바람을 덜 받습니다.` },
  { k: 'susp', icon: '🛞', name: '서스펜션', levels: [['낡은 판스프링', 0], ['강화 쇼바', 130000], ['에어 서스펜션', 340000]], desc: l => ['과속방지턱에서 짐이 통통 튀어 오릅니다.', '노면 충격을 꽤 흡수합니다.', '방지턱도 부드럽게 넘어갑니다.'][l] },
  { k: 'mat', icon: '🟫', name: '미끄럼 방지 매트', levels: [['맨 철판', 0], ['고무 매트', 90000]], desc: l => `적재함 바닥 마찰 ${MAT[l]}. 급정거와 커브에서 짐이 덜 미끄러집니다.` },
  { k: 'wrap', icon: '🫧', name: '포장재', levels: [['포장 없음', 0], ['에어캡 포장', 160000], ['전문 이사 포장', 400000]], desc: l => `파손 내구도 ×${WRAP[l]}` },
  { k: 'driver', icon: '🧢', name: '운전기사 교육', levels: [['초보 사장님', 0], ['안전 운전 수료', 220000]], desc: l => l ? '커브와 출발·정지가 부드러워집니다.' : '조금 급하게 커브를 돌고 급정거합니다.' },
];
