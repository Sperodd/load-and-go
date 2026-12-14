# LOAD & GO 직접 고치기 가이드

짐, 맵, 테마는 **`content/` 폴더의 JSON 파일**에, 나머지 게임 수치는 **`src/data/`**에 있습니다.
숫자나 목록만 바꾸면 되고, 별도 빌드 도구는 필요 없습니다. JSON 형식은 [CONTENT.md](CONTENT.md)에 자세히 있어요.
파일을 저장하고 브라우저를 새로고침하면 바로 반영됩니다.

| 바꾸고 싶은 것 | 파일 |
|---|---|
| 짐(화물) 종류·모양·무게·가격·내구도·효과음 | `content/items/<짐>.json` |
| 트럭 크기·적재량, 업그레이드 가격·효과 | `src/data/progression.js` |
| 계약(코스 모양, 방지턱, 바람, 실을 짐, 보수) | `content/maps/<계약>.json`, 게시판 순서는 `content/index.json` |
| 환경 테마(하늘색, 안개, 조명, 지형, 갓길, 도로변 시설, 건물·나무·바위·산) | `content/themes/<테마>.json` |
| 풍경 세트·랜드마크 모양 | `content/sets/`, `content/landmarks/` (일부), 나머지는 `src/world/sets.js`, `landmarks*.js` |
| 트럭 색상·디자인 | `src/world/truck.js` (맨 위 `PAINT`) |
| 나무·바위·산·구름 모양 | `src/world/props.js` |
| 경로 미리보기 카메라(속도, 시간, 높이) | `src/game/tour.js` 맨 위 상수 |
| 주변 배치 방식(배치 시도 횟수, 거리) | `src/world/scenery.js` |
| 도로변 시설(가로등, 가드레일, 커브 표지판) | `src/world/roadside.js` |
| 기믹(방지턱·포트홀·강풍·비포장·눈길)의 세기·경고·표지판·모양 | `src/mechanics/<기믹>.js` 맨 위 상수 |
| 도로·풀·모래 같은 텍스처 | `src/render/envTextures.js` |

---

## 0. 실행과 새로고침

1. 게임 폴더에서 로컬 서버를 켭니다. 브라우저 보안 때문에 `index.html`을 더블클릭해서는 실행되지 않습니다.
   ```powershell
   python -m http.server 8765
   ```
2. 브라우저에서 `http://localhost:8765` 를 엽니다.
3. 파일을 고친 뒤에는 **Ctrl + Shift + R**(강력 새로고침)을 누르세요. 일반 새로고침은 예전 파일을 캐시에서 불러올 수 있습니다.
4. 에러가 나면 F12로 개발자 도구의 콘솔을 열어 보세요. 빨간 글씨에 파일 이름이 나옵니다. 쉼표 빠짐, 마지막 항목 뒤 쉼표, `.35`처럼 0을 뺀 숫자가 JSON에서 가장 흔한 원인입니다.
5. **새 JSON 파일**을 만들었다면 `content/index.json`의 목록에도 이름을 적어야 게임이 읽습니다.

> 바꾸기 전에 Git으로 현재 상태를 저장해 두면 언제든 되돌릴 수 있습니다.
> `git add -A` 후 `git commit -m "메모"` 로 저장하고, 고친 파일을 되돌리려면 `git checkout -- 파일경로` 를 씁니다.

---

## 1. 짐 추가·수정 — `content/items/<짐>.json`

짐 하나는 **기본 도형 여러 개를 조립**해 만듭니다. 같은 도형이 화면에 보이는 모양과 물리 충돌 모양에 모두 쓰입니다.
비슷한 짐 파일을 복사해서 고치고, 새 짐이면 `content/index.json`의 `items`에 파일 이름을 넣으세요.

```json
{
  "name": "내 상자", "art": "box-medium",
  "mass": 20,
  "value": 100000,
  "str": 600,
  "sound": { "place": "impactSoft_medium", "hit": "impactSoft_medium", "brk": "impactSoft_heavy" },
  "parts": [
    { "t": "box", "s": [0.6, 0.5, 0.6], "p": [0, 0.25, 0], "c": "#ffffff", "tex": "card" }
  ]
}
```

| 값 | 의미 |
|---|---|
| `art` | 목록에 나오는 그림 이름 (`src/ui/art.js`의 CARGO) |
| `mass` | 무게 (kg) |
| `value` | 가격 (원). 파손되면 이 금액 기준으로 배상합니다 |
| `str` | 내구도. 낮을수록 잘 깨집니다 (그릇 200, 박스 500~700, 냉장고 1500). 아래에 깔리면 위에 쌓인 무게를 받습니다 |
| `sound` | 내려놓을 때, 부딪힐 때, 깨질 때 소리 ([ASSETS.md](ASSETS.md)) |

부품 종류:

| 부품 | 의미 | 값 |
|---|---|---|
| `{ "t": "box", "s": [w, h, d] }` | 상자 | 가로·높이·깊이(m) |
| `{ "t": "cyl", "r", "h" }` | 원기둥 | 반지름, 높이. `rt`·`rb`로 위·아래 반지름을 다르게, `"axis": "x"`로 눕힘 |
| `{ "t": "sph", "r" }` | 구 | 반지름 |

- `p`는 부품의 중심 위치, `c`는 색(`"#rrggbb"`)입니다. 상자를 바닥에 놓으려면 `y = 높이 / 2` 로 두세요.
- 부품에 넣을 수 있는 값:
  - `"tex": "card"`: 텍스처 (`card`, `fragile`, `mattress`, `wood` 등)
  - `"metal": 0.7, "rough": 0.3`: 금속감과 거칠기
  - `"em": "#ffd77a"`: 스스로 빛나는 색
  - `"d": 1`: 장식 전용. 화면에만 보이고 충돌 계산에서는 빠집니다. 작은 디테일에 쓰면 물리가 가벼워집니다.
  - `"w": 2`: 이 부품의 밀도 배수. 무거운 아랫부분, 무거운 머리처럼 **무게중심**을 바꿉니다(총무게 `mass`는 그대로).
  - `"inv": 1`: 충돌만 하고 보이지 않는 부품(예: 파이프 묶음 전체를 감싸는 상자). `"glass": 1`: 반투명 유리. `"liquid": 1`: 출렁이는 물 표면(어항).
- 짐 전체에 줄 수 있는 물리 값:
  - `fric`: 마찰(기본 0.55). 낮으면 잘 미끄러지고(철 파이프 0.22), 높으면 잘 버팁니다(쌀 포대 0.95).
  - `rest`: 반발(기본 0.05). 높으면 잘 튑니다(타이어 0.4).
  - `slosh: { "share", "freq", "damp" }`: 속에 든 액체. `share`는 무게 중 액체 비율, `freq`는 출렁임 진동수(Hz), `damp`는 잦아드는 정도.
  - 이 값들로 적재 화면 목록의 특성 아이콘이 자동으로 붙습니다.
- 자전거, 그릴, 커피 머신처럼 부품이 많은 짐은 `bar`(막대), `tube`(휜 관), `ring`(고리), `rbox`(둥근 상자), `ball`(타원 구), `lathe`(돌려 깎은 모양) 같은 **장식 부품**을 씁니다. 보이기만 해서 색과 모양을 마음껏 바꿔도 물리는 그대로입니다. 종류와 값은 [CONTENT.md](CONTENT.md) 2절에 있어요.
- 새 짐을 게임에 등장시키려면 맵 JSON의 `items` 목록에도 추가해야 합니다(3장 참고).
- 서랍, 다리, 손잡이처럼 같은 부품이 되풀이되는 짐은 `tools/items/<짐>.mjs`에 짧게 쓰고 `node tools/make-item.mjs tools/items/<짐>.mjs`로 JSON을 만들 수 있습니다. 소스가 있는 짐은 소스를 고쳐야 합니다. 방법은 [CONTENT.md](CONTENT.md) 2장에 있습니다.
- 새 짐의 목록 그림은 `src/ui/art.js`의 `CARGO`에 32×32 SVG로 넣습니다.
- 적재함 너비보다 긴 짐은 집을 때 자동으로 90° 돌아갑니다. Q/E/R/F로도 돌릴 수 있습니다.

---

## 2. 트럭과 업그레이드 — `src/data/progression.js`

```js
export const TRUCKS = [
  { name: '1톤 소형 트럭', w: 1.9, l: 3.0, payload: 900, wb: 2.8, cabLen: 1.7, bedY: 1.0, wheelR: .36 },
  ...
];
```

| 값 | 의미 |
|---|---|
| `w`, `l` | 적재함 너비·길이 (m) |
| `payload` | 최대 적재 무게 (kg) |
| `wb` | 앞뒤 바퀴 사이 거리 |
| `cabLen` | 운전석 길이 |
| `bedY` | 적재함 바닥 높이 |
| `wheelR` | 바퀴 반지름 |

- 트럭 모델은 이 숫자들로 자동 생성됩니다. 바퀴집 크기와 펜더 간격도 `wheelR` 기준으로 계산되므로, 숫자를 바꿔도 바퀴가 차체에 파묻히지 않습니다.
- 단, `bedY - 0.12` 가 `2 × wheelR + 0.15` 보다 커야 적재함이 뒷바퀴와 겹치지 않습니다.
- 업그레이드 효과:
  - `RAIL`: 펜스 높이
  - `SUSP`: 서스펜션. `f`가 낮을수록 출렁임이 느리고, `z`가 높을수록 빨리 가라앉습니다
  - `MAT`: 바닥 마찰
  - `WRAP`: 파손 내구도 배수
  - `DRIVER`: 가속·제동·커브 한계
- `UPGRADES` 의 `levels: [['이름', 가격], ...]` 에서 업그레이드 이름과 가격을 바꿀 수 있습니다.

**트럭 색상**은 `src/world/truck.js` 맨 위에 있습니다.

```js
export const PAINT = { cab: 0xff8a1f, stripe: 0xffffff, trim: 0x2a2d33, bumper: 0x3b4048, chassis: 0x24272c, rail: 0xdfe3e8, railCap: 0xff8a1f };
```

색은 `0x` 뒤에 16진수 색상 코드를 씁니다. 예를 들어 파란 트럭은 `cab: 0x2f6fd6` 입니다.

---

## 3. 계약·코스 만들기 — `content/maps/<계약>.json`

계약 하나가 코스 하나이고, 파일 하나입니다. 기존 파일을 복사해서 고치는 방법이 가장 쉽습니다.
새 계약이면 `content/index.json`의 `maps`에 이름을 넣으세요. **`maps`의 순서가 배차 사무소의 계약 목록 순서**입니다.

아래는 쓸 수 있는 값을 모두 보여 주는 설명용 예시예요. 실제 JSON에는 `//` 설명을 쓸 수 없고, 키에 따옴표를 붙여야 합니다(`"bumps": [0.2, 0.6]`).

```js
{ id: 'c16', title: '새 계약', client: '의뢰인 · 홍길동 님', desc: '설명', theme: 'hill', kmh: 40, base: 300000,
  mechanic: 'rough',                                  // 대표 기믹 하나 (맵 1개 = 기믹 1개)
  support: [],                                        // 꼭 필요한 보조 기믹만 (보통 비워 둠)
  pts: [[0, 0], [0, 50], [30, 90, 3], [80, 100, 5]],   // 길 모양: [x, z, 높이(선택)] 점들을 부드럽게 잇습니다
  bumps: [.2, .6],                                    // 과속방지턱 위치 (0 = 출발, 1 = 도착)
  potholes: [[.4, 1]],                                // 포트홀 [위치, 1=왼쪽 바퀴 / -1=오른쪽 바퀴]
  rough: [[.5, .6, .03]],                             // 비포장 [시작, 끝, 흔들림 크기]
  wind: [[.7, .8, 12, 1]],                            // 강풍 [시작, 끝, 풍속 m/s, 방향 ±1]
  crosswalks: [.1, .9],                               // 횡단보도 위치
  stoplights: [.1],                                   // 신호등 위치 (빨간불 급정거). 같은 위치에 횡단보도도 넣으세요
  tunnels: [[.3, .4, 2.9]],                           // 터널 [시작, 끝, 높이 제한 m(도로에서 천장까지)]
  steep: [[.1, .3, .2]],                              // 급경사 [시작, 끝, 정차 위치(선택)]. 경사 자체는 pts의 높이로 만듭니다
  rails: [.5],                                        // 철길 건널목 위치
  rubble: [[.4, .5, .7]],                             // 돌길 [시작, 끝, 1 m당 돌 개수]
  dunes: [[.1, .3, 6.5, .05]],                        // 모래 둔덕 [시작, 끝, 파장 m, 높이 m]
  puddles: [[.2, -1, 3.2]],                           // 물웅덩이 [위치, 1=왼쪽 / -1=오른쪽 바퀴, 길이 m(선택)]
  works: [[.6, .7, 3.4]],                             // 공사 구간 [시작, 끝, 차선 이동 m(선택)]
  plates: [[.8, .9]],                                 // 복공판 [시작, 끝]
  unlock: [{ cleared: 'c5' }, { upgrade: 'truck', level: 1 }, { stars: 10 }],   // 해금 조건 (없으면 앞 계약 성공)
  equipment: { strap: 4, divider: 2, pallet: 1 },     // 빌려 쓸 수 있는 장비 개수 (없으면 장비 패널이 안 나옴)
  guide: [{ tool: 'strap', text: '냉장고를 스트랩으로 묶기' }],   // 처음 플레이할 때 뜨는 장비 안내 (선택)
  items: [['sofa', 1, 1], ['box_m', 4, 2]],           // [짐 종류, 개수, 반드시 실어야 하는 개수]
},
```

- `theme`: `content/themes/`의 파일 이름(`'city'`, `'hill'`, `'coast'`, `'snow'`, `'downtown'`, `'underpass'`, `'orchard'`, `'temple'`, `'rainnight'`, `'construction'`, `'desert'`, `'snowfield'`, `'teahill'`, `'desertworks'`, `'cliff'`)이고, 4장에서 새 테마를 추가할 수도 있습니다.
- 그 밖의 값:
  - `kmh`: 주행 속도
  - `base`: 기본 보수
  - `snow: true`: 눈길 미끄러짐
- 점 사이가 너무 급하게 꺾이면 도로가 어색해집니다. 점 간격을 30~50 m 정도로 두세요.
- 바람 세기는 풍속의 제곱에 비례합니다. 풍속을 20% 줄이면 힘은 약 36% 줄어듭니다.
- 계약은 기본적으로 목록 순서대로 하나씩 열립니다(앞 계약을 성공해야 다음이 열림). `unlock`을 적으면 그 조건을 **모두** 만족해야 열립니다: `cleared`(계약 성공), `upgrade`+`level`(차고 업그레이드 단계, 키는 `progression.js`의 `UPGRADES`), `stars`(별 합계). 새 조건 종류는 `src/game/unlock.js`의 `REQUIREMENTS`에 추가합니다.
- **맵 1개 = 기믹 1개:** `mechanic`에 대표 기믹 하나를 적고, 그 밖에 쓰는 기믹은 `support`에 적습니다. 빠뜨리면 게임 시작 때 브라우저 콘솔에 경고가 뜹니다. 기믹 id는 `bump`, `pothole`, `wind`, `rough`, `snow`, `stoplight`, `tunnel`, `steep`, `rail`, `rubble`, `dunes`, `rain`, `works`, `plates`입니다(횡단보도는 장식이라 세지 않음).
- **장비:** 대여료와 세기(스트랩이 끊어지는 힘 `BREAK_N`, 팔레트 스프링 `SAG` 등)는 `src/equipment/<장비>.js` 맨 위 상수에 있습니다. 구조는 [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) 6장.
- 새 기믹을 만드는 방법과 규칙은 [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)에 있습니다.

### 3.1 계약에 실을 짐 바꾸기

계약마다 실을 짐은 그 맵 JSON의 `items`로 정합니다. 저장하고 새로고침하면 바로 바뀝니다.

```json
"items": [["tv", 1, 1], ["mattress", 1, 1], ["box_m", 3, 2], ["box_s", 4, 0]]
```

각 항목은 `[짐 종류, 개수, 그중 필수 개수]`입니다.

- **짐 종류:** 아래 표의 영어 이름 (`content/items/`의 파일 이름)
- **개수:** 그 계약에서 실을 수 있는 수
- **필수 개수:** 반드시 실어야 하는 수(적재 화면에서 ★ 표시). `0`이면 선택입니다. 필수 짐을 하나라도 빼고 출발하면 **계약 실패**입니다.

예: 1번 「원룸 이사」(`content/maps/c1.json`)에서 TV 대신 피아노를 필수로 싣게 하기

```json
"items": [["piano", 1, 1], ["mattress", 1, 1], ["box_m", 3, 2], ["box_s", 4, 0]]
```

**쓸 수 있는 짐 이름**

| 기본 짐 | 맵 6~15용과 나중에 더한 짐 |
|---|---|
| `box_s` 작은 박스, `box_m` 중간 박스, `box_l` 큰 박스, `fragile` 그릇 박스 | `server` 서버 랙, `copier` 복합기, `glass` 판유리 |
| `chair` 의자, `lamp` 스탠드 조명, `tv` TV, `plant` 화분 | `pipes` 철 파이프 묶음, `gas` LPG 가스통, `tires` 타이어 더미, `drum` 기름 드럼통 |
| `mattress` 매트리스, `sofa` 3인 소파, `fridge` 냉장고, `table` 식탁 | `watertank` 물탱크, `fishtank` 대형 어항, `eggs` 계란 상자, `melon` 수박 |
| `wardrobe` 옷장, `washer` 세탁기, `bookshelf` 책장, `mirror` 전신 거울, `piano` 업라이트 피아노 | `rice` 쌀 포대, `onggi` 장독, `lantern` 석등, `giwa` 기와 묶음 |
| | `vending` 자판기, `skis` 스키 묶음, `kayak` 카약, `cake` 웨딩 케이크 |
| | **어디에나 어울리는 짐:** `suitcase` 여행 가방, `microwave` 전자레인지, `desk` 사무용 책상, `bicycle` 자전거, `rug` 돌돌 만 러그, `bin` 리빙 박스 |
| | **펜션·별장:** `grill` 바비큐 그릴, `parasol` 파라솔, `firewood` 장작 묶음, `pianostool` 피아노 의자 |
| | **카페·데이터센터:** `espresso` 커피 머신, `coffee` 커피 원두 자루, `ups` UPS 배터리, `monitor` 모니터 상자 |
| | **과수원·절·수족관:** `apples` 사과 상자, `bell` 범종, `livefish` 활어 통, `coral` 산호 장식 |
| | **공사장·사막·플랜트:** `cement` 시멘트 포대, `cones` 라바콘 더미, `sunbed` 선베드, `cabledrum` 전선 드럼 |
| | **스키장·다원·카약 클럽:** `liftchair` 리프트 의자, `tea` 찻잎 대바구니, `paddles` 패들 묶음, `lifevest` 구명조끼 자루 |

> 새 짐을 만들면(1장) 이 표에도 한 줄 추가해 주세요.

**고칠 때 주의할 것**
- 필수 개수는 개수보다 클 수 없습니다. 짐 이름에 오타가 있으면 그 짐은 나오지 않습니다.
- **트럭에 다 들어가는지 확인하세요.** 1톤 트럭은 900 kg까지입니다. 무거운 짐을 필수로 넣으면 기본 트럭으로는 깰 수 없는 계약이 될 수 있습니다. 그럴 땐 `unlock`에 트럭 업그레이드 조건을 걸어 두세요.
- **맵의 대표 기믹과 맞추세요.** 강풍 맵에는 키 큰 짐, 방지턱 맵에는 깨지기 쉬운 짐처럼, 그 맵이 시험하는 약점을 가진 짐을 필수로 넣습니다([docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)).
- 고친 뒤에는 [GDD](docs/GDD.md) 8장 계약 표의 "필수 화물" 칸도 맞춰 두세요.

---

## 4. 환경 테마 — `content/themes/<테마>.json`

테마 하나 = 파일 하나입니다. 테마는 **보이는 것만** 정하고 게임플레이에는 영향이 없습니다. 모든 항목의 설명은 `src/themes/index.js` 맨 위에 주석으로 달려 있습니다.

```json
{
  "id": "hill", "icon": "mountain", "tag": "언덕길", "accent": "#7cb518",
  "top": "#5aa8f5", "bot": "#eaf4ff",
  "fog": [100, 520], "sun": 2.7,
  "hemi": ["#d8ecff", "#748f4a", 0.95],
  "terrain": { "amp": 7, "freq": 0.016667, "slopeW": 14, "follow": true, "base": null,
               "cols": { "a": "#79a64a", "b": "#9dbf5c", "dirt": "#9a8461", "rock": "#8b8272" } },
  "road": { "tex": "asphalt", "tint": "#fff1e0", "shoulder": { "kind": "flat", "tex": "gravel" } },
  "roadside": {},
  "scenery": {
    "houses": { "chance": 0.08, "walls": [ … ], "roofs": [ … ] },
    "rocks": { "chance": 0.07, "color": "#8a857a" },
    "trees": { "broadleaf": [ … ], "conifer": [ … ], "coniferAbove": 0.62 },
    "mountains": { "cols": { … }, "far": { "height": 210, "snowLine": 0.55 }, "near": { "height": 70, "snowLine": 2 } }
  }
}
```

- `id`는 맵의 `theme` 값, `icon`과 `tag`는 배차 사무소에 나오는 테마 아이콘(`src/ui/icons.js` 이름)과 이름입니다.
- `accent`는 그 계약의 **대표색**입니다. 배차 사무소의 목록 아이콘 칸, 상세 위쪽 띠, 고른 줄 테두리가 이 색으로 칠해집니다. 다른 테마와 겹치지 않는 색을 고르세요(오늘의 배달도 고른 테마의 색을 씁니다).
- `top`, `bot`는 하늘 위쪽 색과 지평선 색(안개 색도 이 값), `fog`는 안개 시작·끝 거리(m), `sun`은 햇빛 세기, `hemi`는 하늘빛, 땅 반사빛, 세기입니다.
- `road.shoulder` 는 갓길 모양입니다.
  - `{ kind: 'sidewalk' }`: 연석과 보도
  - `{ kind: 'flat', tex: 'gravel' }`: 자갈이나 콘크리트(`tex: 'concrete'`) 같은 평평한 갓길
  - `{ kind: 'snowbank' }`: 다진 눈과 눈둑
- `roadside` 는 도로변 시설입니다: `lamps: true`(가로등, `{ style: 'classic' }` 이면 주철 가로등, `{ start: true }` 이면 출발 지점에 화물을 비추는 밝은 가로등 추가. 밝기는 `src/world/roadside.js`의 `START_LAMP.power`), `guardrail: { postColor }`(가드레일), `delineators: true`(빨강·흰 시선유도봉), `bunting: { every, colors }`(도로 위 삼각 깃발 줄).
- 햇빛 색은 `sunColor`(선택, 노을이면 주황), 보도 색은 `shoulder: { kind: 'sidewalk', tint }` 로 바꿉니다.
- `scenery` 는 길 밖 풍경입니다.
  - `blocks`(빌딩), `houses`(집), `rocks`(바위)의 `chance` 가 배치 지점마다의 확률입니다.
  - 나무는 `trees: { palm: true, greens }`(야자수) 또는 활엽수·침엽수 색 목록입니다. `coniferAbove` 가 침엽수 비율을 정합니다: `1` 은 침엽수 없음, `-1` 은 모두 침엽수, `.62` 는 약 38%입니다. `snowCaps: true` 면 침엽수에 눈이 쌓입니다.
  - `trees.clump` 는 야자수가 무리 지어 자라는 비율입니다.
  - `shrubs: { kind: 'bush' | 'fern', greens, density, atTrees, grass }` 는 덤불·고사리와 해변 풀입니다(선택).
  - `blocks.style: 'shops'` 면 빌딩 대신 차양과 간판이 달린 상가가 섭니다(`awnings`, `maxH`).
  - `landmarks: [{ kind, at, side, dist, clear }]` 는 한 번만 세우는 건물입니다. `kind` 의 종류는 `src/themes/index.js` 의 landmarks 설명에 있고(대관람차, 시계탑, 학교, 풍차 등), 다른 맵의 랜드마크도 이름만 쓰면 됩니다. `at: 'finish'` 면 도착 지점의 의뢰인 집 대신 섭니다. 새 랜드마크는 `content/landmarks/` 에 JSON으로 만들 수 있습니다([CONTENT.md](CONTENT.md) 4절).
  - `mountains.near: null` 이면 가까운 산맥을 그리지 않습니다(해안).
- 바다는 `sea: true`, 눈 내림은 `snow: true` 로 켭니다.
- **새 테마 만들기:** 비슷한 테마 JSON을 복사해 고친 뒤, `content/index.json` 의 `themes` 에 추가하고 맵의 `theme` 에 그 id 를 씁니다. 없는 테마 이름을 쓰면 시작할 때 콘솔에 경고가 뜹니다.

---
## 5. 주변 오브젝트와 텍스처

- **나무·바위·산·구름의 모양**: `src/world/props.js`
  - `broadleafGeo`, `coniferGeo`, `palmCrownGeo`, `rockGeo`, `cloudGeo`, `mountainRing`
  - 각 함수 안의 숫자(크기, 개수, 높이)를 바꾸면 됩니다.
- **풍경 세트**(버스 정류장, 양 우리, 텐트 등): 테마 JSON의 `scenery.sets`
  - `{ "kind": "camels", "every": 78, "near": 4, "far": 16 }` 는 약 78 m마다 하나를 갓길에서 4~16 m 떨어진 곳에 놓습니다. `every` 를 줄이면 더 자주 나옵니다.
  - 종류와 모양은 `src/world/sets.js` 와 `content/sets/`, 나머지 옵션은 `src/world/placement.js` 의 주석에 있습니다. 자리가 겹치면 알아서 다른 곳을 찾거나 건너뜁니다.
- **배치 밀도**: `src/world/scenery.js`
  - `N = C.L / 3` 이 나무 등 배치 시도 횟수입니다.
  - 건물, 집, 바위의 비율은 테마 JSON의 `scenery` 에서 정합니다(4장).
- **텍스처**: `src/render/envTextures.js`
  - 모든 텍스처는 그림 파일 없이 코드로 그립니다.
  - 새 텍스처는 같은 형식으로 함수를 추가하고 `getTex('이름')` 으로 씁니다.
  - 직접 만든 이미지를 쓰고 싶다면 `new THREE.TextureLoader().load('assets/내그림.png')` 로 불러와 재질의 `map`에 넣으면 됩니다.

---

## 6. 테스트에 유용한 콘솔 명령

브라우저 콘솔(F12)에서 `__lg` 로 게임을 조작할 수 있습니다.

```js
__lg.startContract(1)          // 2번 계약 바로 시작 (0부터 셈)
__lg.place('sofa', 0, 0)       // 적재함 (x, z) 위치에 짐 놓기
__lg.equip('strap', 'sofa', null, 1)   // 소파를 앞뒤 방향 스트랩으로 묶기 (장비가 있는 맵)
__lg.equip('divider', 0, .5, 0)        // (x, z)에 가로 칸막이 세우기
__lg.equipList()               // 설치한 장비와 스트랩 장력 보기
__lg.save.money = 5000000      // 돈 바꾸기 (화면 갱신은 다음 동작 때)
__lg.save.upg.truck = 2        // 5톤 트럭으로 (다음 계약 시작 시 적용)
localStorage.removeItem('loadgo_save_v1')   // 저장 초기화 (새로고침 후 처음부터)
```

---

## 코드 구조 한눈에 보기

```
content/     ← 짐, 맵(계약), 테마, 일부 세트·랜드마크 JSON (주로 여기를 고치면 됩니다)
  index.json ← 게임이 읽을 파일 목록 (maps 순서 = 배차 사무소의 계약 목록 순서)
src/
  data/      ← JSON 읽기, 짐 계산, 트럭·업그레이드 수치(progression.js)
  world/     ← 코스·지형·도로·트럭·배경 모델 생성
  mechanics/ ← 기믹 하나 = 파일 하나 (방지턱, 포트홀, 강풍, 비포장, 눈길, 신호등, 횡단보도)
  equipment/ ← 장비 하나 = 파일 하나 (고정 스트랩, 임시 칸막이, 완충 팔레트)
  themes/    ← 테마 목록과 테마 항목 설명 (테마 자체는 content/themes/)
  render/    ← 렌더러, 조명, 하늘, 텍스처
  physics/   ← Rapier 물리 월드, 짐 시뮬레이션
  game/      ← 적재·주행·카메라·정산 등 게임 흐름
  ui/        ← 메뉴, HUD, 결과 화면
  main.js    ← 시작점, 메인 루프
tools/
  items/     ← 짐 JSON을 만드는 짧은 소스 (make-item.mjs가 content/items/로 씀)
```
