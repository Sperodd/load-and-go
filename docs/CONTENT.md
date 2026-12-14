# 콘텐츠 JSON 가이드

짐, 세트, 랜드마크, 테마, 맵은 **코드가 아닌 JSON 파일**로 `content/` 폴더에 있습니다.
JSON은 사람, Claude, 그리고 나중에 만들 편집 프로그램이 모두 읽고 쓸 수 있는 형식이에요.

| 종류 | 폴더 | 현재 상태 |
|---|---|---|
| 짐 | [`content/items/`](../content/items/) | 89개 전부 JSON. 일부는 [`tools/items/`](../tools/items/)의 생성 스크립트로 만들어요([2절](#생성-스크립트로-만들기-부품이-많은-짐)) |
| 맵 (계약) | [`content/maps/`](../content/maps/) | 16개 전부 JSON |
| 테마 | [`content/themes/`](../content/themes/) | 16개 전부 JSON |
| 꾸미기 | [`content/cosmetics/`](../content/cosmetics/) | 51개: 캡 도색 20, 줄무늬 8, 휠 림 9, 적재함 패널 8, 트림·범퍼 6 ([6.1절](#61-꾸미기--contentcosmeticsidjson)) |
| 세트 | [`content/sets/`](../content/sets/) | `kiosk`, `ticketBooth`, `balloonCart`, `candyStall`은 JSON. 나머지는 `src/world/sets.js` 코드 |
| 랜드마크 | [`content/landmarks/`](../content/landmarks/) | `windmill`, `carousel`, `parkGate`, `circusTent`, `coaster`는 JSON. 나머지는 `src/world/landmarks*.js` 코드 |

---

## 1. 공통 규칙

### 새로 만들거나 고칠 때
1. `content/<종류>/<이름>.json` 파일을 만들거나 고칩니다. 비슷한 파일을 복사해서 시작하면 쉬워요.
2. 새 파일이면 [`content/index.json`](../content/index.json)의 해당 목록에 이름을 적습니다. **적지 않으면 게임이 읽지 않아요.**
3. 게임을 강력 새로고침(**Ctrl + Shift + R**)하고 확인합니다.
   - F12 → Console에 빨간 오류가 없는지 봅니다. 오류에는 파일 이름이 나와요. 예: `content/items/sofa.json: JSON 형식 오류`
   - 그 짐, 세트, 랜드마크가 나오는 맵을 열어 눈으로 봅니다.

### JSON 작성 규칙
| 규칙 | 예 | 설명 |
|---|---|---|
| 색은 `"#rrggbb"` 문자열 | `"c": "#d9473f"` | 게임이 읽을 때 숫자로 바꿔요 |
| 회전 `rot`은 **도(°)** 단위 `[x, y, z]` | `"rot": [0, 90, 0]` | 다른 각도 값(`band`의 `a0`, `a1`)은 라디안이에요 |
| `_`로 시작하는 키는 메모 | `"_note": "문 손잡이"` | JSON에는 주석이 없어서 메모로 씁니다. 게임은 무시해요 |
| 숫자는 앞에 0을 붙임 | `0.35` | `.35`는 JSON 오류예요 |
| 마지막 항목 뒤에 쉼표 없음 | `[1, 2, 3]` | `[1, 2, 3,]`는 JSON 오류예요 |
| 단위는 미터 | | y가 위, +z가 앞 (짐은 트럭 앞쪽, 세트와 랜드마크는 도로 쪽) |

---

## 2. 짐 — `content/items/<짐 key>.json`

```json
{
  "name": "냉장고", "art": "fridge", "mass": 80, "value": 1800000, "str": 1500,
  "sound": { "place": "impactMetal_heavy", "hit": "impactMetal_heavy", "brk": "impactMetal_heavy" },
  "parts": [
    { "t": "box", "s": [0.7, 1.75, 0.7], "p": [0, 0.875, 0], "c": "#f1f1ec", "rough": 0.35 },
    { "t": "box", "s": [0.035, 0.45, 0.04], "p": [-0.27, 1.45, 0.37], "c": "#a3abb5", "d": 1, "metal": 0.8 }
  ]
}
```

- **파일 이름 = 짐 key**예요. 계약의 `items`에서 `["fridge", 1, 1]`처럼 부르는 이름이에요.
- 새 짐을 게임에 내보내려면 맵 JSON의 `items`에도 넣어야 합니다([5절](#5-맵-계약--contentmapsidjson)).

### 생성 스크립트로 만들기 (부품이 많은 짐)
JSON에는 반복문이 없어서, 다리 4개나 서랍 3칸처럼 같은 부품이 되풀이되면 파일이 길어져요.
이럴 때는 짧은 **소스 파일**(`tools/items/<짐 key>.mjs`)을 쓰고 스크립트로 JSON을 만들어요.

```js
// tools/items/dresser.mjs
import { B, BALL, deco, rep, both, SOUND } from '../itemKit.mjs';
export default {
  name: '서랍장', art: 'dresser', mass: 40, value: 260000, str: 1000, sound: SOUND.wood,
  parts: [
    B(.8, .9, .45, 0, .45, 0, 0xa86f43),                          // 충돌체: 몸통 하나
    ...deco([                                                     // 아래는 모두 장식(d: 1)
      B(.84, .03, .48, 0, .915, 0, 0x8a5733),
      ...rep(3, i => [B(.72, .24, .02, 0, .16 + i * .28, .232, 0xbd8253),
                      ...both(s => BALL(.025, .025, .02, s * .18, .16 + i * .28, .25, 0x5a3a22))]),
    ]),
  ],
};
```

```powershell
node tools/make-item.mjs tools/items/dresser.mjs
```

- 소스 하나만 주면 그 짐만, 아무것도 안 주면 `tools/items/`의 소스를 모두 만들어요.
- 스크립트는 값을 검사하고(필수 값, 충돌체가 있는지, 그림 이름이 `art.js`에 있는지, 장식에 `d: 1`이 있는지), `content/items/<key>.json`을 쓰고, 새 짐이면 `content/index.json`에 이름을 넣어요. 끝나면 크기, 부품 수, 파일 크기를 한 줄로 보여 줘요.
- 색은 `0xrrggbb` 숫자로 써도 `"#rrggbb"`로 바뀌어 저장돼요. 회전 `rot`은 JSON과 같이 도 단위예요.
- **소스가 있는 짐은 소스를 고치고 다시 만드세요.** JSON을 직접 고친 뒤 스크립트를 다시 돌리면 손으로 고친 내용이 사라져요. 소스가 없는 짐은 지금처럼 JSON을 고치면 돼요.
- 도우미 함수는 [`tools/itemKit.mjs`](../tools/itemKit.mjs)에 있어요.

| 함수 | 만드는 것 |
|---|---|
| `B(w, h, d, x, y, z, 색, 옵션)` | `box` 충돌체 |
| `CY(r, h, x, y, z, 색, 옵션)` | `cyl` 충돌체 (옵션 `axis`, `rt`, `rb`) |
| `SP(r, x, y, z, 색, 옵션)` | `sph` 충돌체 |
| `hit(부품)` | 보이지 않는 충돌체(`inv: 1`). 장식으로 그린 묶음을 감쌀 때 |
| `deco(부품 목록)` | 목록의 부품을 모두 장식(`d: 1`)으로 |
| `BAR(a, b, r, 색)` | 점 a에서 점 b까지 막대 |
| `TUBE(점 목록, r, 색)`, `RING(r, tr, x, y, z, 색)`, `RBOX(w, h, d, r, x, y, z, 색)`, `BALL(sx, sy, sz, x, y, z, 색)`, `LATHE(윤곽, 색)` | 장식 부품 (`tube`, `ring`, `rbox`, `ball`, `lathe`) |
| `rep(n, i => …)` | n번 되풀이 |
| `both(s => …)` | s = -1, 1 두 번 (좌우 대칭) |
| `around(n, r, (x, z, 각도, i) => …)` | 반지름 r인 원 위에 n개 |
| `shift(부품, dx, dy, dz)` | 부품을 옮김 |
| `SOUND.wood`, `SOUND.metal` 등 | 자주 쓰는 소리 조합 (`box`, `boxHeavy`, `soft`, `woodLight`, `wood`, `woodHeavy`, `metal`, `metalHeavy`, `appliance`, `screen`, `glass`) |

### 짐 전체 값
| 키 | 뜻 |
|---|---|
| `name`, `art` | 목록에 나오는 이름, 그림 이름(`src/ui/art.js`) |
| `mass` | 무게 (kg) |
| `value` | 가격 (원). 파손되면 이 금액으로 배상하고, 운송료도 여기서 계산돼요 |
| `str` | 내구도 (N). 이보다 센 힘을 받으면 상하기 시작해요 (그릇 200, 박스 500~700, 냉장고 1500) |
| `sound` | `{ place: 내려놓기, hit: 부딪힘, brk: 깨짐 }`. 소리 이름은 [ASSETS.md](ASSETS.md) |
| `fric` | 마찰 (기본 0.55). 철 0.2~0.35, 고무·포대 0.9 이상 |
| `rest` | 반발 (기본 0.05). 타이어, 수박 0.3~0.4 |
| `slosh` | `{ share, freq, damp }`: 무게 중 액체 비율, 출렁임 진동수(Hz), 잦아드는 정도 |

이 값들로 적재 화면의 특성 아이콘(무게중심 높음, 잘 미끄러짐 등)이 자동으로 붙어요.

### 부품 (`parts`)
**충돌체 부품:** `box`, `cyl`, `sph` 세 가지예요. 보이는 모양과 물리 충돌에 같이 쓰여요.

| 부품 | 키 |
|---|---|
| `box` 상자 | `s: [가로, 높이, 깊이]` |
| `cyl` 원기둥 | `r`, `h`, 선택: `rt`·`rb`(위·아래 반지름), `axis: "x"`·`"z"`(눕힘) |
| `sph` 구 | `r` |

- `p`는 부품의 **중심** 위치예요. 게임이 충돌체 전체를 원점에 맞추기 때문에, 모든 부품을 같이 옮겨도 결과는 같아요.
- 부품 옵션:
  - `"d": 1`: 장식. 그리기만 하고 부딪히지 않아요. 작은 디테일은 장식으로 두면 물리가 가벼워져요.
  - `"inv": 1`: 충돌만 하고 보이지 않아요. 파이프 묶음처럼 여러 장식을 감싸는 상자에 써요.
  - `"w": 2`: 이 부품의 밀도 배수예요. 무게중심을 바꿔요(총무게 `mass`는 그대로).
  - 재질: `rough`(거칠기), `metal`(금속감), `em`(스스로 빛나는 색), `tex`(텍스처 이름), `relief`(텍스처를 요철로), `glass`, `liquid`, `side2`(얇은 판), `cut`(구멍 난 그물)

**장식 전용 부품**(`"d": 1`과 같이 씀, `src/render/itemShapes.js`):

| 부품 | 키 |
|---|---|
| `bar` 막대 | `v`: 방향과 길이 벡터, `r`, `r2`(끝 반지름) |
| `tube` 휜 관 | `pts`: 지나는 점들, `r`, `closed` |
| `ring` 고리 | `r`(고리 반지름), `tr`(굵기), `axis` |
| `band` 원통 띠 | `r`, `w`, `a0`·`a1`(라디안) |
| `rbox` 둥근 상자 | `s`, `r`(모서리 반지름) |
| `ball` 타원 구 | `s: [x, y, z 반지름]` |
| `prof` 옆모습 판 | `pts: [[z, y], …]`, `w`(두께) |
| `lathe` 회전체 | `pts: [[반지름, y], …]`, `lump` |
| `pillow` 포대 | `s`, `pw`(모서리 각진 정도), `lump` |
| `loft` 단면 잇기 | `rows`: 단면마다의 점 목록 (카약 선체) |
| `leaves` 작은 잎 여러 장 | `at: [[x, y, z, 방향, 기울기, 크기], …]` |

### 표면 주름 `lump`
쌀 포대, 커피 자루, 시멘트 포대, 구명조끼, 산호, 석등, 케이크의 울퉁불퉁한 표면은 **물결 여러 개를 더한 것**으로 적어요.

```json
"lump": [
  { "amp": 0.16, "k": [12, 0], "cos": 1, "ramp": [0.62, 0.05] },
  { "amp": 0.03, "k": [31, 14], "phase": 1 }
]
```

| 키 | 뜻 |
|---|---|
| `amp` | 물결 세기. 반지름(또는 높이)이 최대 이만큼의 비율로 늘고 줄어요 (0.1 = ±10%) |
| `k` | `[u 방향 촘촘함, v 방향 촘촘함]`. `lathe`는 u = 둘레 각도, v = 높이이고, `pillow`는 u = 가로, v = 세로예요 |
| `phase` | 물결을 옆으로 미는 값 |
| `cos: 1` / `abs: 1` | sin 대신 cos를 씀 / 물결의 절댓값을 써서 꽃잎처럼 볼록한 모양만 냄 |
| `ramp: [시작, 길이]` | v가 시작값부터 길이만큼 가는 동안 물결이 0에서 최대로 커져요 (자루 목 부분 주름) |
| `peak: [중심, 기울기]` | v = 중심에서 가장 세고, v가 1 멀어질 때마다 기울기만큼 약해져요 |

---

## 3. 세트 — `content/sets/<kind>.json`

세트는 테마가 도로변에 반복해서 까는 중간 크기 장식이에요(버스 정류장, 굴착기 등). 어디에 몇 개 놓을지는 테마의 `scenery.sets`에서 정해요.

```json
{
  "slope": 0.5,
  "vars": [{ "main": "#d9473f" }, { "main": "#2f7a5a" }],
  "parts": [
    { "t": "box", "c": "#f4ead5", "s": [3.6, 2.7, 2.6], "p": [0, 0, -0.2] },
    { "t": "box", "c": "$main", "s": [3.8, 0.5, 0.16], "p": [0, 2.75, 1.1] }
  ]
}
```

- `slope`: 발밑 땅의 높이 차이 허용값(m)이에요.
- `vars`: **변형** 목록이에요. 변형마다 색만 다르게 하려면 색 자리에 `"$이름"`을 쓰고 변형마다 값을 줍니다. 변형이 하나면 `vars`를 빼세요.
- 세트 부품의 `p`는 **바닥** 기준이에요(y = 부품의 밑면). 짐과 달라요.

### 부품 (세트와 랜드마크 공통)
| 부품 | 키 |
|---|---|
| `box` 상자 | `s: [w, h, d]`, `rot` |
| `cyl` 원기둥 | `r` 또는 `r: [위, 아래]`, `h`, `seg`(기본 8), `rot` |
| `cone` 원뿔 | `r`, `h`, `seg`(기본 8), `rot` |
| `ball` 공 | `r`, `scale: [x, y, z]`, `detail`(기본 1), `rot`. p가 공의 중심 |
| `dome` 반구 | `r`, `sy`(높이 배율) |
| `roof` 박공지붕 | `s: [w, h, d]`, `rot`. 용마루가 x 방향 |
| `rod` 막대 | `r`, `a`(시작점), `b`(끝점), `seg`(기본 5) |
| `group` 묶음 | `p`, `rot`, `parts`: 안의 부품을 함께 돌리고 옮겨요 |

### 코드에 남은 세트를 JSON으로 옮기기 (`src/world/setKit.js`의 함수)
| 코드 | JSON |
|---|---|
| `bx(c, w, h, d, x, y, z, rot)` | `{ "t": "box", "c", "s": [w, h, d], "p": [x, y, z], "rot" }` |
| `cy(c, rt, rb, h, x, y, z, seg, rot)` | `{ "t": "cyl", "c", "r": [rt, rb], "h", "p", "seg", "rot" }` |
| `cn(c, r, h, x, y, z, seg, rot)` | `{ "t": "cone", "c", "r", "h", "p", "seg", "rot" }` |
| `bl(c, r, x, y, z, [sx, sy, sz], detail, rot)` | `{ "t": "ball", "c", "r", "p", "scale", "detail", "rot" }` |
| `dome(c, r, x, y, z, sy)` | `{ "t": "dome", "c", "r", "p", "sy" }` |
| `roof(c, w, h, d, x, y, z, rot)` | `{ "t": "roof", "c", "s": [w, h, d], "p", "rot" }` |
| `rod(c, r, a, b, seg)` | `{ "t": "rod", "c", "r", "a", "b", "seg" }` |
| `at([부품들], x, y, z, ry)` | `{ "t": "group", "p": [x, y, z], "rot": [0, ry°, 0], "parts": [부품들] }` |
| `rep(6, i => …)`, `[-1, 1].map(s => …)` | 반복을 계산해서 부품을 하나씩 적어요 |
| `geo: v => … v ? A : B …` | `vars`와 `"$이름"`으로 바꿔요 |

- 코드의 `rot`은 라디안이니 도로 바꿔 적어요(`Math.PI / 2` → `90`).
- 파일 맨 위 색 이름: `WHITE` `#f7f7f2`, `WOOD` `#8f6238`, `DARK` `#33383f`, `STEEL` `#9aa1a8`, `SNOW` `#f8fbff`, `YELLOW` `#f2b21c`, `GLASS` `#7fa6bd`, `LIT` `#ffd98a`
- `bench`, `pane`, `car`, `beast` 같은 공용 함수는 `setKit.js`를 보고 부품으로 풀어 적어요. 예: `pane(x, y, z, w, h)`는 틀 `box(#ffffff, w+0.2, h+0.2, 0.08, x, y-0.1, z)`와 유리 `box(#7fa6bd, w, h, 0.06, x, y, z+0.03)`이에요.
- 다 적었으면 `content/index.json`의 `sets`에 이름을 넣고, `src/world/sets.js`의 `SETS`에서 그 줄을 지워요.

> 세트는 부품이 많아서 손으로 옮기면 실수하기 쉬워요. Claude에게 *"docs/CONTENT.md대로 busStop 세트를 JSON으로 옮겨줘"*라고 맡기면 빠릅니다.

---

## 4. 랜드마크 — `content/landmarks/<kind>.json`

랜드마크는 맵에 하나씩 놓이는 큰 건물이에요(풍차, 학교 등). 세트와 같은 부품을 쓰고, **도는 부분**을 하나 가질 수 있어요.

```json
{
  "options": { "speed": 0.35 },
  "parts": [ { "t": "cyl", "c": "#f6ecd8", "r": [2, 3.2], "h": 9, "p": [0, 1.2, 0], "seg": 10 } ],
  "spin": {
    "p": [0, 9.9, 3.3],
    "parts": [ { "t": "group", "rot": [0, 0, 90], "parts": [ … ] } ]
  }
}
```

- `parts`: 움직이지 않는 몸체예요.
- `spin`: `p`를 중심으로 z축 둘레를 계속 도는 부분이에요. `"axis": "y"`를 주면 세로축으로 돌아요(회전목마 `carousel`).
- `options`: 기본 설정값이에요. 테마의 랜드마크 항목에 같은 이름을 쓰면 덮어써요. 예: `{ "kind": "windmill", "speed": 0.6 }`. `"$이름"` 색에도 쓸 수 있어요.
- **놓는 위치**는 테마의 `scenery.landmarks`(`at`, `side`, `dist`)에서 정해요.
- 코드에 남은 랜드마크를 옮길 때는 세트와 같은 변환표를 쓰고, 다 적었으면 `src/world/landmarksKit.js`에서 그 함수와 `KIT_LANDMARKS`의 이름을 지워요.

---

## 5. 맵 (계약) — `content/maps/<id>.json`

> 게시판 맨 위의 **오늘의 배달**은 JSON 파일이 아니라 `src/data/daily.js`가 날짜로 만드는 계약입니다. 형식은 아래와 같고, 짐은 같은 테마 맵의 `items`에서 고르므로 맵에 새 짐을 넣으면 그 테마의 오늘의 배달에도 나올 수 있습니다.

```json
{
  "id": "c5", "title": "시내 카페 납품", "client": "의뢰인 · 카페 「모퉁이」 사장님", "desc": "…",
  "theme": "downtown", "kmh": 45, "base": 450000,
  "mechanic": "stoplight", "support": ["bump"],
  "pts": [[0, 0], [0, 45], [20, 125, 3]],
  "stoplights": [0.15, 0.38], "crosswalks": [0.15, 0.38], "bumps": [0.27, 0.7],
  "equipment": { "strap": 6, "divider": 2, "pallet": 2 },
  "items": [["fridge", 1, 1], ["fragile", 4, 3], ["chair", 4, 0]]
}
```

- **`content/index.json`의 `maps` 순서가 배차 사무소의 계약 목록 순서**예요. 새 맵은 원하는 자리에 이름을 넣으세요.
- 위치 값(`bumps`, `stoplights` 등)은 경로 길이에 대한 비율이에요(0 = 출발, 1 = 도착).
- `pts`: 경로 점 `[x, z]` 또는 `[x, z, 높이]`. 점 간격은 30~50 m가 자연스러워요.
- `items`: `[짐 key, 개수, 그중 필수 개수]`. 필수 짐을 빼고 출발하면 계약 실패예요.
- `theme`: `content/themes/`의 파일 이름이에요.
- 기믹 값(`wind`, `tunnels`, `steep` 등)과 `unlock`, `guide`의 설명은 `src/data/contracts.js` 맨 위와 [CUSTOMIZING.md](CUSTOMIZING.md) 3장에 있어요.

---

## 6. 테마 — `content/themes/<id>.json`

테마는 맵이 **어떻게 보이는지**만 정해요(하늘, 빛, 땅, 갓길, 길가 시설, 풍경). 게임플레이에는 영향이 없어요.

- 항목 설명은 `src/themes/index.js` 맨 위에 모두 있어요. 요약은 [CUSTOMIZING.md](CUSTOMIZING.md) 4장에 있어요.
- `accent`는 계약의 대표색이에요(배차 사무소의 목록 아이콘, 상세 띠, 선택 테두리). 테마마다 다른 색을 써 주세요.
- 새 테마는 비슷한 테마 파일을 복사해 만들고, `content/index.json`의 `themes`에 넣은 뒤 맵의 `theme`에 그 이름을 써요.
- 테마가 쓰는 세트(`scenery.sets`)와 랜드마크(`scenery.landmarks`)는 다른 맵의 것도 이름만 적으면 쓸 수 있어요.

### 6.1 꾸미기 — `content/cosmetics/<id>.json`

차고 **꾸미기** 탭에서 파는 트럭 겉모습이에요. **보이는 것만** 바꾸고 물리에는 영향이 없어요.
`content/index.json`의 `cosmetics` 순서가 상점에 나오는 순서예요.

```json
{ "slot": "paint", "name": "민트", "price": 40000,
  "colors": { "cab": "#4fc9a6", "railCap": "#4fc9a6", "logo": "#2a9d7e" },
  "unlock": [{ "stars": 15 }] }
```

| 값 | 뜻 |
|---|---|
| `slot` | `"paint"` 캡 도색, `"stripe"` 줄무늬, `"rim"` 휠 림, `"bed"` 적재함 패널, `"trim"` 트림·범퍼 |
| `name` | 상점에 보이는 이름 |
| `price` | 원. **0이면 처음부터 가진 기본값**이에요. 슬롯마다 하나씩 있어야 해요 |
| `colors` | 슬롯마다 쓰는 키가 달라요. 도색: `cab`(캡), `railCap`(펜스 윗단, 없으면 cab), `logo`(로고 아랫줄, 없으면 cab). 줄무늬: `stripe`. 림: `rim`. 적재함 패널: `rail`. 트림: `trim`, `bumper`(없으면 trim). 색 대신 `"cab"`을 쓰면 지금 캡 도색 색을 따라가요 |
| `metal`, `rough` | 줄무늬·림·패널·트림의 금속 느낌과 거칠기(0~1). 반짝일수록 `rough`가 작아요. 없으면 그 슬롯 기본 아이템 값을 써요. `metal`이 0.6 이상이면 견본에 광택이 그려져요 |
| `unlock` | 살 수 있게 되는 조건. 맵의 `unlock`과 같은 형식이에요(`stars`, `cleared`, `upgrade`) |

잘못된 값은 게임을 시작할 때 콘솔에 `[꾸미기 <id>] ...` 경고로 나와요.
새 **슬롯**(예: 경광등)을 만들려면 `src/data/cosmetics.js`의 `SLOTS`에 한 줄, `src/world/truck.js`의 `LIVERY`·`FINISH`에 색 키와 재질을 적어요. 그 부위가 다른 부품과 재질을 같이 쓰면 따로 떼어 내야 해요(예: 경광등은 방향지시등과 같은 `amber` 재질).

---

## 7. 아직 JSON으로 못 옮기는 것

| 대상 | 이유 | 방법 |
|---|---|---|
| 간판이 달린 랜드마크 (school, studioFlats 등) | 글씨를 그리는 간판 부품이 JSON에 아직 없어요 | Claude에게 `"t": "sign"` 부품 지원을 요청 |
| 흔들리거나 다르게 움직이는 랜드마크 (pumpjack 등) | `spin` 말고 다른 움직임이 아직 없어요 | 움직임 종류를 추가 요청 |
| `landmarks.js`, `landmarksMore.js`의 랜드마크 (관람차, 시계탑, 카페, 고가도로 등) | three.js 재질과 그림 텍스처를 직접 써요 | 지금은 코드로 둡니다 |
| 트럭, 나무, 바위, 산, 기믹(철길, 터널 등) | 코드가 계산해서 만드는 모양이에요 | 지금은 코드로 둡니다 |
| 트럭 크기와 업그레이드 | `src/data/progression.js`에 있어요 | 필요하면 같은 방식으로 옮길 수 있어요 |

---

## 8. 코드 쪽 구조 (참고)

| 파일 | 하는 일 |
|---|---|
| `src/data/content.js` | `content/index.json`과 목록의 JSON을 게임 시작 전에 모두 읽고, 색과 각도를 변환해요 |
| `src/data/items.js` | 짐 JSON에서 크기, 밀도, 무게중심, 운송료, 특성 아이콘을 계산해요 |
| `src/data/contracts.js` | 맵 JSON을 `index.json` 순서대로 계약 목록으로 만들어요 |
| `src/data/cosmetics.js` | 꾸미기 JSON으로 슬롯별 목록, 장착한 것, 트럭에 칠할 색(`truckLook`)을 만들어요 |
| `src/themes/index.js` | 테마 JSON 목록과 모든 테마 항목 설명 |
| `src/render/itemShapes.js` | 짐의 장식 부품(`lathe`, `pillow`, `lump` 등)을 모양으로 만들어요 |
| `src/world/kitModel.js` | 세트와 랜드마크 JSON의 부품 목록을 모양으로 만들어요 |
| `tools/make-item.mjs`, `tools/itemKit.mjs` | `tools/items/`의 짐 소스로 짐 JSON을 만들어요 (게임은 읽지 않아요) |

JSON에 새 필드를 만들면 위 파일이나 그 값을 쓰는 코드도 함께 고쳐야 해요.
