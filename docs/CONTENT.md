# 콘텐츠 JSON 가이드

짐, 세트, 랜드마크, 테마, 맵을 **코드가 아닌 JSON 파일**로 관리하는 방법입니다.
JSON은 사람, Claude, 그리고 나중에 만들 편집 프로그램이 모두 읽고 쓸 수 있는 형식이에요.

지금은 종류별로 **하나씩만** 옮겨져 있습니다. 나머지는 이 문서를 보고 같은 방식으로 옮기면 됩니다.

| 종류 | 옮긴 예시 | 원래 있던 곳 (아직 안 옮긴 것들) |
|---|---|---|
| 짐 | [`content/items/fridge.json`](../content/items/fridge.json) | `src/data/items.js`, `itemsExtra.js` |
| 세트 | [`content/sets/kiosk.json`](../content/sets/kiosk.json) | `src/world/sets.js` |
| 랜드마크 | [`content/landmarks/windmill.json`](../content/landmarks/windmill.json) | `src/world/landmarksKit.js` (그 밖의 랜드마크는 [아래](#6-아직-json으로-못-옮기는-것) 참고) |
| 테마 | [`content/themes/downtown.json`](../content/themes/downtown.json) | `src/themes/<이름>.js` |
| 맵 (계약) | [`content/maps/c5.json`](../content/maps/c5.json) | `src/data/contracts.js` |

---

## 1. 공통 규칙

### 옮기는 순서 (모든 종류 공통)
1. `content/<종류>/<이름>.json` 파일을 만듭니다.
2. [`content/index.json`](../content/index.json)의 해당 목록에 이름을 적습니다. **적지 않으면 게임이 읽지 않아요.**
3. 원래 코드에서 그 항목을 지웁니다. 종류마다 지우는 방법이 조금 다르니 아래 각 절을 보세요.
4. 게임을 강력 새로고침(**Ctrl + Shift + R**)하고 확인합니다.
   - F12 → Console에 빨간 오류가 없는지 봅니다. 오류에는 파일 이름이 나와요. 예: `content/sets/hedge.json: JSON 형식 오류`
   - 그 짐, 세트, 랜드마크가 나오는 맵을 열어 눈으로 봅니다.

### JSON 작성 규칙
| 규칙 | 예 | 설명 |
|---|---|---|
| 색은 `"#rrggbb"` 문자열 | `"c": "#d9473f"` | 코드의 `0xd9473f`와 같아요 |
| 회전 `rot`은 **도(°)** 단위 `[x, y, z]` | `"rot": [0, 90, 0]` | 코드에서는 라디안이었어요. `Math.PI / 2` = `90`, `.3` = `17.19` |
| `_`로 시작하는 키는 메모 | `"_note": "문 손잡이"` | JSON에는 주석이 없어서 메모로 씁니다. 게임은 무시해요 |
| 숫자는 앞에 0을 붙임 | `0.35` | `.35`는 JSON 오류예요 |
| 마지막 항목 뒤에 쉼표 없음 | `[1, 2, 3]` | `[1, 2, 3,]`는 JSON 오류예요 |
| 단위는 미터 | | y가 위, +z가 앞 (짐은 트럭 앞쪽, 세트와 랜드마크는 도로 쪽) |

### 자동 변환 도구 (짐, 테마, 맵)
짐, 테마, 맵은 손으로 옮기지 않아도 됩니다. 게임을 켠 브라우저에서 F12 → Console에 붙여 넣으세요.

```js
const X = await import('/tools/export-content.js');
copy(X.item('sofa'))     // 짐   → content/items/sofa.json 에 붙여 넣기
copy(X.theme('hill'))    // 테마 → content/themes/hill.json
copy(X.map('c3'))        // 맵   → content/maps/c3.json
```

`copy()`가 결과를 클립보드에 넣어 줍니다. 테마 15개, 맵 15개, 짐 62개 모두 이 도구로 옮겨도 게임 결과(짐은 모양까지)가 같은 것을 확인했어요.
콘솔에 `코드(함수)라서 JSON으로 옮길 수 없습니다` 경고가 나오면 그 값은 빠진 채로 나온 것이니, 그 파일은 쓰지 말고 Claude에게 알려 주세요.
세트와 랜드마크는 코드가 직접 모양을 그리기 때문에 이 도구로 읽을 수 없어서, 손으로 옮겨야 합니다([3절](#3-세트), [4절](#4-랜드마크)).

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

- **파일 이름 = 짐 key**입니다. 계약의 `items`에서 `["fridge", 1, 1]`처럼 부르는 이름이에요.
- 값의 뜻은 코드와 같습니다(`src/data/items.js`, `itemsExtra.js` 맨 위 설명). 원래 따로 있던 효과음 표(`SOUNDS`)는 `"sound"`로 들어왔어요.
- 부품의 `p`는 **중심** 위치입니다. 게임이 충돌체 전체를 원점에 맞추기 때문에, 짐 전체를 옮겨도 결과는 같아요.

| 코드 | JSON |
|---|---|
| `B(w, h, d, x, y, z, c, {…})` | `{ "t": "box", "s": [w, h, d], "p": [x, y, z], "c": "#…", … }` |
| `CY(r, h, x, y, z, c, {…})` | `{ "t": "cyl", "r": r, "h": h, "p": [x, y, z], "c": "#…", … }` (`rt`, `rb`, `axis`도 그대로) |
| `SP(r, x, y, z, c, {…})` | `{ "t": "sph", "r": r, "p": [x, y, z], "c": "#…" }` |
| `DC`, `{ d: 1 }` | `"d": 1` (장식: 그리기만 하고 부딪히지 않음) |
| `pianoParts()` 같은 함수 | 자동 변환 도구를 쓰세요. 결과가 수백 줄이 될 수 있어요 |
| `lump` (표면 주름, 볼록함) | 물결 목록. 아래 설명 참고 |
| `loft`의 `sec` (카약 선체) | 도구가 단면 점 목록 `rows`로 풀어 줘요. 그래서 카약 JSON은 아주 길어요 |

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
| `k` | `[u 방향 촘촘함, v 방향 촘촘함]`. 회전체(`lathe`)는 u = 둘레 각도, v = 높이이고, 포대(`pillow`)는 u = 가로, v = 세로예요 |
| `phase` | 물결을 옆으로 미는 값 |
| `cos: 1` / `abs: 1` | sin 대신 cos를 씀 / 물결의 절댓값을 써서 꽃잎처럼 볼록한 모양만 냄 |
| `ramp: [시작, 길이]` | v가 시작값부터 길이만큼 가는 동안 물결이 0에서 최대로 커져요 (자루 목 부분 주름) |
| `peak: [중심, 기울기]` | v = 중심에서 가장 세고, v가 1 멀어질 때마다 기울기만큼 약해져요 |

숫자를 바꾸면 주름이 더 깊어지거나 촘촘해져요. 나중에 편집기에서는 슬라이더로 조절할 수 있게 하려는 형식이에요.

**코드에서 지우기:** `ITEMS`(또는 `EXTRA_ITEMS`)의 그 줄과, `SOUNDS`(또는 `EXTRA_SOUNDS`)의 그 줄을 지웁니다.
`items.js`와 `itemsExtra.js`의 짐은 구분 없이 모두 `content/items/`에 넣어요. 다 옮긴 뒤에는 `itemsExtra.js`, `itemModels.js`를 지워도 되지만, `items.js` 아래쪽의 계산 부분과 `CONTENT.items`를 읽는 줄은 남겨야 해요.

---

## 3. 세트 — `content/sets/<kind>.json`

세트는 테마가 도로변에 반복해서 까는 중간 크기 장식이에요(버스 정류장, 굴착기 등).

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

- `slope`: 발밑 땅의 높이 차이 허용값(m)으로, 코드와 같아요.
- `vars`: **변형** 목록이에요. 변형마다 색만 다르게 하려면 색 자리에 `"$이름"`을 쓰고 변형마다 값을 줍니다. 변형이 하나면 `vars`를 빼세요.
- 세트 부품의 `p`는 **바닥** 기준입니다(y = 부품의 밑면). 짐과 달라요.

### 코드 → JSON 변환표 (`src/world/setKit.js`의 함수)
| 코드 | JSON |
|---|---|
| `bx(c, w, h, d, x, y, z, rot)` | `{ "t": "box", "c", "s": [w, h, d], "p": [x, y, z], "rot" }` |
| `cy(c, rt, rb, h, x, y, z, seg, rot)` | `{ "t": "cyl", "c", "r": [rt, rb], "h", "p", "seg", "rot" }` (rt = rb면 `"r": 0.5`처럼 하나만) |
| `cn(c, r, h, x, y, z, seg, rot)` | `{ "t": "cone", "c", "r", "h", "p", "seg", "rot" }` |
| `bl(c, r, x, y, z, [sx, sy, sz], detail, rot)` | `{ "t": "ball", "c", "r", "p", "scale": [sx, sy, sz], "detail", "rot" }` (p가 공의 중심) |
| `dome(c, r, x, y, z, sy)` | `{ "t": "dome", "c", "r", "p", "sy" }` |
| `roof(c, w, h, d, x, y, z, rot)` | `{ "t": "roof", "c", "s": [w, h, d], "p", "rot" }` (용마루가 x 방향) |
| `rod(c, r, [ax, ay, az], [bx, by, bz], seg)` | `{ "t": "rod", "c", "r", "a": [ax, ay, az], "b": [bx, by, bz], "seg" }` |
| `at([부품들], x, y, z, ry)` | `{ "t": "group", "p": [x, y, z], "rot": [0, ry°, 0], "parts": [부품들] }` |
| `rep(6, i => bx(…i…))` | i = 0~5를 계산해서 부품 6개를 적습니다 |
| `[-1, 1].map(s => …)` | s = -1, 1 각각 적습니다 |
| `geo: v => … v ? A : B …` | `vars`와 `"$이름"`으로 바꿉니다 |

- `seg`, `detail`, `rot`, `scale`은 코드에서 안 썼으면 빼도 됩니다. 기본값은 코드와 같아요(seg: cyl·cone 8, rod 5).
- 파일 맨 위 색 이름도 숫자로 풀어 씁니다: `WHITE` `#f7f7f2`, `WOOD` `#8f6238`, `DARK` `#33383f`, `STEEL` `#9aa1a8`, `SNOW` `#f8fbff`, `YELLOW` `#f2b21c`, `GLASS` `#7fa6bd`, `LIT` `#ffd98a`.
- 공용 부품 함수는 풀어서 적습니다.
  - `bench(x, z)`: 앉는 판, 등받이, 다리 2개를 `group` 하나로 묶어요.
  - `pane(x, y, z, w, h)`: 틀 `box(#ffffff, w+0.2, h+0.2, 0.08, x, y-0.1, z)`와 유리 `box(#7fa6bd, w, h, 0.06, x, y, z+0.03)` 두 개로 풀어요.
  - `car`, `beast`도 `src/world/setKit.js`를 보고 같은 방식으로 풀어요.

**코드에서 지우기:** `src/world/sets.js`의 `SETS`에서 그 줄을 지웁니다.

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

- `parts`: 움직이지 않는 몸체. 부품 형식은 [세트](#3-세트)와 똑같아요.
- `spin`: `p`를 중심으로 z축 둘레를 계속 도는 부분이에요(코드의 `spinner`).
- `options`: 기본 설정값입니다. 테마의 랜드마크 항목에 같은 이름을 쓰면 덮어써요. 예: `{ "kind": "windmill", "speed": 0.6 }`. `$이름` 색에도 쓸 수 있어요.
- **놓는 위치**는 랜드마크 파일이 아니라 테마의 `scenery.landmarks`(`at`, `side`, `dist`)에서 정해요.

**코드에서 지우기:** `src/world/landmarksKit.js`에서 그 함수를 지우고, 맨 아래 `KIT_LANDMARKS` 목록에서 이름을 지웁니다.

---

## 5. 테마와 맵

### 테마 — `content/themes/<id>.json`
- 자동 변환 도구로 만듭니다: `copy(X.theme('hill'))`
- 항목 설명은 `src/themes/city.js` 맨 위에 그대로 있어요.
- **코드에서 지우기:** `src/themes/<id>.js` 파일을 지우고, `src/themes/index.js`에서 `import` 줄을 지운 뒤 `const { downtown } = CONTENT.themes;`에 이름을 더합니다. 예: `const { downtown, hill } = CONTENT.themes;`

### 맵 (계약) — `content/maps/<id>.json`
- 자동 변환 도구로 만듭니다: `copy(X.map('c3'))`
- 항목 설명은 `src/data/contracts.js` 맨 위에 그대로 있어요.
- **코드에서 지우기:** `src/data/contracts.js`의 `CONTRACTS` 목록에서 그 계약 `{ … }`을 통째로 지우고, **같은 자리에** `CONTENT.maps.c3,`를 넣습니다. 목록 순서가 게시판 순서라서 자리가 중요해요.

---

## 6. 아직 JSON으로 못 옮기는 것

| 대상 | 이유 | 방법 |
|---|---|---|
| 간판이 달린 랜드마크 (school, studioFlats 등) | 글씨를 그리는 간판 부품이 JSON에 아직 없어요 | Claude에게 `"t": "sign"` 부품 지원을 요청 |
| 흔들리거나 다르게 움직이는 랜드마크 (pumpjack 등) | `spin` 말고 다른 움직임이 아직 없어요 | 움직임 종류를 추가 요청 |
| `landmarks.js`, `landmarksMore.js`의 랜드마크 (관람차, 시계탑, 카페, 고가도로 등) | three.js 재질과 그림 텍스처를 직접 써요 | 지금은 코드로 둡니다 |
| 트럭, 나무, 바위, 산, 기믹(철길, 터널 등) | 코드가 계산해서 만드는 모양이에요 | 지금은 코드로 둡니다 |

옮긴 것과 코드에 남은 것은 게임 안에서 섞여도 괜찮아요. 하나씩 옮기면서 확인하세요.

---

## 7. 코드 쪽 구조 (참고)

| 파일 | 하는 일 |
|---|---|
| `src/data/content.js` | `content/index.json`과 목록의 JSON을 게임 시작 전에 모두 읽고, 색과 각도를 변환해요 |
| `src/world/kitModel.js` | 세트와 랜드마크 JSON의 부품 목록을 모양으로 만들어요 |
| `tools/export-content.js` | 코드에 남은 짐, 테마, 맵을 JSON으로 꺼내요 |

JSON에 새 필드를 만들면 위 파일이나 그 값을 쓰는 코드도 함께 고쳐야 해요.
