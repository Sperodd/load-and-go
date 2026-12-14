# LOAD & GO — 에셋 정리표

게임에 나오는 물건, 트럭, 환경, 소리를 한곳에 모아 둔 표입니다.
새 짐이나 소리를 추가할 때 여기부터 채우고, 코드에 반영한 뒤 **상태** 칸을 바꿔 주세요.

- 무게·가치·내구도 같은 **밸런스 숫자의 기준은 코드**입니다(`src/data/*.js`). 여기 적힌 숫자는 참고용이고, 다르면 코드가 맞습니다. 자세한 설계 의도는 [GDD](GDD.md)에 있습니다.
- 화물 소리의 실제 설정은 짐마다 `content/items/<짐>.json`의 `"sound"`입니다. 이 문서를 바꾸면 그 값도 같이 고쳐 주세요.
- 소리 이름은 `assets/audio/sfx/` 안의 파일 묶음 이름입니다. 예를 들어 `impactSoft_medium`은 `impactSoft_medium_000.ogg` ~ `_004.ogg` 5개 중 하나를 무작위로 재생한다는 뜻입니다.
- 소리는 [tools/sound-preview.html](../tools/sound-preview.html)에서 들어볼 수 있습니다(로컬 서버 실행 후 `/tools/sound-preview.html`).

**상태 표기**

| 표기 | 뜻 |
|---|---|
| ✅ 사용 중 | 게임에 연결되어 있음 |
| 🟡 후보 | 파일은 있지만 아직 확정·연결 전 |
| 🔧 합성 | 파일 없이 코드(WebAudio)로 만드는 소리 |
| ⬜ 계획 | 아직 없음. 나중에 만들 것 |

---

## 1. 화물 (`content/items/`)

| ID | 이름 | 이모지 | 재질 | 무게 kg | 내구도 | 내려놓기 소리 | 부딪힘 소리 | 파손 소리 | 상태 |
|---|---|---|---|---|---|---|---|---|---|
| box_s | 작은 박스 | 📦 | 골판지 | 6 | 600 | impactSoft_medium | impactSoft_medium | impactSoft_heavy | ✅ 사용 중 |
| box_m | 중간 박스 | 📦 | 골판지 | 12 | 550 | impactSoft_medium | impactSoft_medium | impactSoft_heavy | ✅ 사용 중 |
| box_l | 큰 박스 | 📦 | 골판지 | 18 | 500 | impactSoft_heavy | impactSoft_heavy | impactSoft_heavy | ✅ 사용 중 |
| fragile | 그릇 박스 | 🍽️ | 골판지 + 그릇 | 10 | 120 | impactSoft_medium | impactGlass_light | impactGlass_medium | ✅ 사용 중 |
| chair | 의자 | 🪑 | 나무 | 7 | 350 | impactWood_light | impactWood_light | impactWood_heavy | ✅ 사용 중 |
| lamp | 스탠드 조명 | 🛋️ | 금속 + 천 갓 | 5 | 110 | impactMetal_medium | impactMetal_medium | impactGlass_light | ✅ 사용 중 |
| tv | TV | 📺 | 플라스틱 + 유리 | 12 | 150 | impactPlank_medium | impactPlank_medium | impactGlass_medium | ✅ 사용 중 |
| plant | 화분 | 🪴 | 토분 + 흙 | 15 | 220 | impactSoft_heavy | impactSoft_medium | impactGlass_light | ✅ 사용 중 |
| mattress | 매트리스 | 🛏️ | 천 + 스프링 | 25 | 2,500 | impactSoft_heavy | impactSoft_medium | — (안 깨짐에 가까움) | ✅ 사용 중 |
| sofa | 3인 소파 | 🛋️ | 천 + 나무 틀 | 60 | 1,500 | impactSoft_heavy | impactSoft_heavy | impactWood_heavy | ✅ 사용 중 |
| fridge | 냉장고 | 🧊 | 금속 | 80 | 1,400 | impactMetal_heavy | impactMetal_heavy | impactMetal_heavy | ✅ 사용 중 |
| table | 식탁 | 🍴 | 나무 | 25 | 500 | impactWood_medium | impactWood_medium | impactWood_heavy | ✅ 사용 중 |
| wardrobe | 옷장 | 🚪 | 나무 | 70 | 1,000 | impactWood_heavy | impactWood_medium | impactWood_heavy | ✅ 사용 중 |
| washer | 세탁기 | 🫧 | 금속 | 65 | 1,600 | impactMetal_heavy | impactMetal_medium | impactMetal_heavy | ✅ 사용 중 |
| bookshelf | 책장 | 📚 | 나무 | 35 | 600 | impactWood_medium | impactPlank_medium | impactWood_heavy | ✅ 사용 중 |
| mirror | 전신 거울 | 🪞 | 나무 틀 + 유리 | 8 | 70 | impactWood_light | impactGlass_light | impactGlass_medium | ✅ 사용 중 |
| piano | 업라이트 피아노 | 🎹 | 나무 + 금속 현 | 220 | 1,500 | impactPunch_heavy | impactWood_heavy | impactWood_heavy | ✅ 사용 중 |
| server | 서버 랙 | 🗄️ | 금속 | 140 | 1,400 | impactMetal_heavy | impactMetal_medium | impactGlass_medium | ✅ 사용 중 |
| copier | 복합기 | 🖨️ | 플라스틱 + 금속 | 90 | 900 | impactPlank_medium | impactPlank_medium | impactGlass_medium | ✅ 사용 중 |
| glass | 판유리 | 🪟 | 유리 + 나무 틀 | 40 | 320 | impactWood_light | impactGlass_light | impactGlass_medium | ✅ 사용 중 |
| pipes | 철 파이프 묶음 | 🔩 | 강철 | 130 | 6,000 | impactMetal_heavy | impactMetal_heavy | impactMetal_heavy | ✅ 사용 중 |
| gas | LPG 가스통 | 🧯 | 강철 + 가스 | 48 | 3,000 | impactMetal_medium | impactMetal_medium | impactMetal_heavy | ✅ 사용 중 |
| tires | 타이어 더미 | 🛞 | 고무 | 36 | 5,000 | impactSoft_heavy | impactSoft_medium | impactSoft_heavy | ✅ 사용 중 |
| drum | 기름 드럼통 | 🛢️ | 강철 + 기름 | 180 | 2,600 | impactMetal_heavy | impactMetal_heavy | impactMetal_heavy | ✅ 사용 중 |
| watertank | 물탱크 | 💧 | 플라스틱 + 물 | 230 | 1,300 | impactSoft_heavy | impactSoft_heavy | impactSoft_heavy | ✅ 사용 중 |
| fishtank | 대형 어항 | 🐠 | 유리 + 물 | 90 | 600 | impactPlank_medium | impactGlass_light | impactGlass_medium | ✅ 사용 중 |
| eggs | 계란 상자 | 🥚 | 종이 + 계란 | 9 | 45 | impactSoft_medium | impactGlass_light | impactSoft_heavy | ✅ 사용 중 |
| melon | 수박 | 🍉 | 과일 | 7 | 260 | impactSoft_medium | impactSoft_medium | impactPunch_heavy | ✅ 사용 중 |
| rice | 쌀 포대 | 🌾 | 포대 | 20 | 3,500 | impactSoft_heavy | impactSoft_heavy | impactSoft_heavy | ✅ 사용 중 |
| onggi | 장독 | 🏺 | 옹기 | 55 | 230 | impactWood_medium | impactGlass_light | impactGlass_medium | ✅ 사용 중 |
| lantern | 석등 | 🏮 | 돌 | 170 | 1,700 | impactPunch_heavy | impactWood_heavy | impactPunch_heavy | ✅ 사용 중 |
| giwa | 기와 묶음 | 🧱 | 기와(점토) | 65 | 650 | impactWood_medium | impactGlass_light | impactGlass_medium | ✅ 사용 중 |
| vending | 자판기 | 🥤 | 금속 + 유리 | 270 | 1,500 | impactMetal_heavy | impactMetal_medium | impactGlass_medium | ✅ 사용 중 |
| skis | 스키 묶음 | 🎿 | 나무·플라스틱 | 14 | 420 | impactWood_light | impactPlank_medium | impactWood_heavy | ✅ 사용 중 |
| kayak | 카약 | 🛶 | 플라스틱 | 26 | 550 | impactPlank_medium | impactPlank_medium | impactWood_heavy | ✅ 사용 중 |
| cake | 웨딩 케이크 | 🎂 | 케이크 | 8 | 80 | impactSoft_medium | impactSoft_medium | impactSoft_heavy | ✅ 사용 중 |
| suitcase | 여행 가방 | — | 플라스틱 | 18 | 900 | impactPlank_medium | impactPlank_medium | impactPlank_medium | ✅ 사용 중 |
| microwave | 전자레인지 | — | 금속 + 유리 | 14 | 380 | impactMetal_medium | impactMetal_medium | impactGlass_medium | ✅ 사용 중 |
| desk | 사무용 책상 | — | 나무 + 철판 | 34 | 800 | impactWood_medium | impactWood_medium | impactWood_heavy | ✅ 사용 중 |
| bicycle | 자전거 | — | 금속 + 고무 | 14 | 300 | impactMetal_medium | impactMetal_medium | impactMetal_heavy | ✅ 사용 중 |
| rug | 돌돌 만 러그 | — | 천 | 18 | 2,500 | impactSoft_heavy | impactSoft_medium | impactSoft_heavy | ✅ 사용 중 |
| bin | 리빙 박스 | — | 플라스틱 | 8 | 240 | impactPlank_medium | impactPlank_medium | impactGlass_light | ✅ 사용 중 |
| grill | 바비큐 그릴 | — | 금속 | 24 | 450 | impactMetal_medium | impactMetal_medium | impactMetal_heavy | ✅ 사용 중 |
| parasol | 파라솔 | — | 금속 + 천 | 25 | 600 | impactWood_medium | impactWood_light | impactWood_heavy | ✅ 사용 중 |
| firewood | 장작 묶음 | — | 통나무 | 24 | 3,000 | impactWood_heavy | impactWood_medium | impactWood_heavy | ✅ 사용 중 |
| pianostool | 피아노 의자 | — | 나무 + 금속 | 9 | 320 | impactWood_light | impactWood_light | impactWood_heavy | ✅ 사용 중 |
| espresso | 커피 머신 | — | 금속 + 물 | 55 | 450 | impactMetal_heavy | impactMetal_medium | impactGlass_medium | ✅ 사용 중 |
| coffee | 커피 원두 자루 | — | 황마 + 원두 | 60 | 1,400 | impactSoft_heavy | impactSoft_heavy | impactSoft_heavy | ✅ 사용 중 |
| ups | UPS 배터리 | — | 금속 + 납 | 95 | 2,600 | impactMetal_heavy | impactMetal_heavy | impactMetal_heavy | ✅ 사용 중 |
| monitor | 모니터 상자 | — | 골판지 + 유리 | 8 | 130 | impactSoft_medium | impactPlank_medium | impactGlass_medium | ✅ 사용 중 |
| apples | 사과 상자 | — | 나무 + 과일 | 16 | 300 | impactWood_medium | impactWood_light | impactPunch_heavy | ✅ 사용 중 |
| bell | 범종 | — | 청동 | 120 | 3,000 | impactPunch_heavy | impactMetal_heavy | impactMetal_heavy | ✅ 사용 중 |
| livefish | 활어 통 | — | 고무 + 물 | 85 | 800 | impactSoft_heavy | impactPlank_medium | impactPunch_heavy | ✅ 사용 중 |
| coral | 산호 장식 | — | 산호 | 12 | 80 | impactWood_light | impactGlass_light | impactGlass_medium | ✅ 사용 중 |
| cement | 시멘트 포대 | — | 종이 + 시멘트 | 40 | 620 | impactSoft_heavy | impactSoft_heavy | impactPunch_heavy | ✅ 사용 중 |
| cones | 라바콘 더미 | — | 고무 | 12 | 1,500 | impactSoft_medium | impactSoft_medium | impactPlank_medium | ✅ 사용 중 |
| sunbed | 선베드 | — | 플라스틱 + 나무 | 13 | 420 | impactPlank_medium | impactPlank_medium | impactWood_heavy | ✅ 사용 중 |
| liftchair | 리프트 의자 | — | 금속 | 42 | 800 | impactMetal_heavy | impactMetal_medium | impactMetal_heavy | ✅ 사용 중 |
| tea | 찻잎 대바구니 | — | 대나무 + 찻잎 | 7 | 110 | impactSoft_medium | impactSoft_medium | impactWood_heavy | ✅ 사용 중 |
| cabledrum | 전선 드럼 | — | 나무 + 전선 | 170 | 2,500 | impactWood_heavy | impactWood_heavy | impactWood_heavy | ✅ 사용 중 |
| paddles | 패들 묶음 | — | 플라스틱 | 7 | 160 | impactWood_light | impactPlank_medium | impactWood_heavy | ✅ 사용 중 |
| lifevest | 구명조끼 자루 | — | 천 + 폼 | 6 | 2,500 | impactSoft_medium | impactSoft_medium | impactSoft_heavy | ✅ 사용 중 |

**공통 소리 (화물 종류와 상관없음)**

| 상황 | 소리 | 상태 |
|---|---|---|
| 짐 다시 집기(우클릭)·돌리기(Q/E/R/F) | impactGeneric_light | ✅ 사용 중 |
| 짐이 트럭 밖 도로로 떨어짐 | impactPunch_heavy | ✅ 사용 중 |
| 인벤토리에서 짐 고르기 | `Snd.click()` 합성 | ✅ 사용 중 |

> 새 짐을 추가할 때: 재질이 비슷한 기존 짐의 소리를 그대로 쓰면 됩니다. 재질이 완전히 새로우면(예: 유리 테이블) 아래 4장 목록에서 고르고, 없으면 ⬜ 계획으로 적어 두세요.

---

## 2. 트럭 (`src/data/progression.js`, `src/world/truck.js`)

| 단계 | 이름 | 적재함 (m) | 적재량 kg | 엔진음 프리셋 | 상태 |
|---|---|---|---|---|---|
| 0 | 1톤 소형 트럭 | 1.9 × 3.0 | 900 | `small` (높고 가벼운 소리) | 🔧 합성 · ✅ 사용 중 |
| 1 | 2.5톤 중형 트럭 | 2.1 × 4.2 | 1,800 | `medium` | 🔧 합성 · ✅ 사용 중 |
| 2 | 5톤 대형 트럭 | 2.35 × 5.4 | 3,500 | `large` (낮고 묵직한 소리) | 🔧 합성 · ✅ 사용 중 |

- 엔진음 코드: `src/systems/engineSynth.js` (`ENGINE_PRESETS`에서 음높이·저음·밝기 조절). 회전수가 조금씩 흔들리고, 공회전 때 가끔 털털거리는 변주가 들어 있습니다.
- 게임 연결: `src/systems/audio.js`의 `Snd.engine()`. 속도를 가상 기어(`GEARS`)로 나눠 회전수를 만들고, 업그레이드한 트럭 단계에 맞는 프리셋을 자동으로 씁니다.

**트럭 관련 소리 (계획)**

| 상황 | 소리 | 상태 |
|---|---|---|
| 시동 걸기 / 끄기 | — | ⬜ 계획 |
| 브레이크 (에어 브레이크 칙 소리) | — | ⬜ 계획 |
| 후진 경고음 | — | ⬜ 계획 |
| 서스펜션 삐걱임 (판스프링 단계) | — | ⬜ 계획 |

---

## 3. 도로와 환경 (`content/themes/`, `content/maps/`)

### 3.1 도로 이벤트

| 이벤트 | 소리 | 상태 |
|---|---|---|
| 과속방지턱 통과 | `Snd.thud()` 합성 | ✅ 사용 중 |
| 포트홀 | `Snd.thud()` 합성 | ✅ 사용 중 |
| 비포장 구간 (덜컹거림) | — | ⬜ 계획 |
| 강풍 구간 (바람 소리) | — | ⬜ 계획 |
| 눈길 (타이어 뽀드득) | — | ⬜ 계획 |
| 철길 레일 (바퀴마다) | `Snd.thud()` 합성 | ✅ 사용 중 |
| 건널목 경보 | 합성음(땡땡) | ✅ 사용 중 |
| 복공판 이음매 | impactMetal_medium | ✅ 사용 중 |
| 물웅덩이 | impactSoft_heavy | ✅ 사용 중 |
| 터널·급경사·돌길·모래 둔덕·공사 구간 | — | ⬜ 계획 |

### 3.2 테마별 분위기

| 테마 | 분위기 | 배경음악 | 환경음 | 상태 |
|---|---|---|---|---|
| 메뉴·차고·적재 | — | Happy Clappy Loop | — | ✅ 사용 중 |
| city 🏙 도심 | 맑은 낮, 도시 | Happy Clappy Loop | 도시 소음 | 음악 ✅ / 환경음 ⬜ |
| hill ⛰ 언덕길 | 맑은 낮, 전원 | Happy Clappy Loop | 새소리, 바람 | 음악 ✅ / 환경음 ⬜ |
| coast 🌊 해안도로 | 강한 햇빛, 해변 | Happy Clappy Loop | 파도, 갈매기 | 음악 ✅ / 환경음 ⬜ |
| snow ❄ 설산 | 흐림, 눈 | Happy Clappy Loop | 눈바람 | 음악 ✅ / 환경음 ⬜ |
| downtown 🌇 카페거리 | 노을, 구도심 상가 | Happy Clappy Loop | 거리 소음, 놀이공원 | 음악 ✅ / 환경음 ⬜ |
| underpass 🌁 고가도로 도심 | 흐린 도심, 고가도로 | Happy Clappy Loop | 고가 위 차량 소음 | 음악 ✅ / 환경음 ⬜ |
| orchard 🍎 기찻길 과수원 | 늦여름 들판 | Happy Clappy Loop | 건널목 땡땡(합성 ✅), 기차 소리 | 음악 ✅ / 환경음 일부 ✅ |
| temple 🍁 단풍 산사길 | 가을 산사 | Happy Clappy Loop | 풍경 소리, 목탁 | 음악 ✅ / 환경음 ⬜ |
| rainnight 🌧 비 오는 밤거리 | 밤, 비, 네온 | Happy Clappy Loop | 빗소리, 물 튀는 소리(웅덩이 ✅) | 음악 ✅ / 환경음 일부 ✅ |
| construction 🏗 신도시 공사장 | 공사판 | Happy Clappy Loop | 굴착기, 망치 | 음악 ✅ / 환경음 ⬜ |
| desert 🏜 사막 오아시스 | 뜨거운 사막 | Happy Clappy Loop | 모래바람 | 음악 ✅ / 환경음 ⬜ |
| snowfield 🌨 눈보라 고원 | 눈보라 | Happy Clappy Loop | 눈바람, 풍력발전기 | 음악 ✅ / 환경음 ⬜ |
| teahill 🍵 비 내리는 녹차밭 | 안개 낀 봄비 | Happy Clappy Loop | 빗소리, 새소리 | 음악 ✅ / 환경음 ⬜ |
| desertworks 🛢 사막 플랜트 | 사막 공사판 | Happy Clappy Loop | 플랜트 소음, 불꽃 | 음악 ✅ / 환경음 ⬜ |
| cliff 🌊 해안 절벽길 | 바다 절벽 | Happy Clappy Loop | 파도, 터널 울림 | 음악 ✅ / 환경음 ⬜ |

> 배경음악은 첫 클릭 때 시작해서 모든 화면에서 계속 반복됩니다(최대 볼륨 `Snd.bgmVol`, 실제 볼륨은 설정 패널의 배경음악 값). 지금은 곡이 하나라 모든 테마가 같은 곡을 씁니다. 테마마다 다른 곡을 넣고 싶으면 이 표의 칸만 바꿔 두고 나중에 코드에 반영하면 됩니다.

---

## 4. 소리 파일 목록

### 4.1 효과음 (`assets/audio/sfx/`, 각 5개씩)

| 묶음 이름 | 느낌 | 쓰이는 곳 (1장 기준) | 상태 |
|---|---|---|---|
| impactSoft_medium | 부드러운 쿵 (중) | 박스, 매트리스 | ✅ 사용 중 |
| impactSoft_heavy | 부드러운 쿵 (강) | 큰 박스, 소파, 화분 | ✅ 사용 중 |
| impactWood_light | 나무 툭 (약) | 의자, 거울 | ✅ 사용 중 |
| impactWood_medium | 나무 쿵 (중) | 식탁, 옷장, 책장 | ✅ 사용 중 |
| impactWood_heavy | 나무 쾅 (강) | 가구 파손, 피아노 | ✅ 사용 중 |
| impactPlank_medium | 나무판 | TV, 책장 | ✅ 사용 중 |
| impactMetal_medium | 금속 (중) | 조명, 세탁기 | ✅ 사용 중 |
| impactMetal_heavy | 금속 (강) | 냉장고, 세탁기 | ✅ 사용 중 |
| impactPunch_heavy | 묵직한 쿵 | 도로 낙하, 피아노 | ✅ 사용 중 |
| impactGeneric_light | 가벼운 톡 | 짐 집기·돌리기 | ✅ 사용 중 |
| impactGlass_light | 유리 (약) | 그릇·거울 흔들림 | ✅ 사용 중 |
| impactGlass_medium | 유리 (중) | 그릇·거울·TV 파손 | ✅ 사용 중 |

### 4.2 배경음악 (`assets/audio/bgm/`)

| 파일 | 길이 | 크기 | 느낌 | 상태 |
|---|---|---|---|---|
| HappyClappyLoop.wav | 17.4초 (반복용) | 6.2 MB (32비트 WAV) | 밝고 경쾌한 피아노·박수 | ✅ 사용 중 |

> 웹 게임에 넣기엔 큰 파일입니다. 확정하면 OGG나 MP3(약 0.5~1 MB)로 줄이는 것을 권장합니다.

### 4.3 UI 효과음 (`src/systems/audio.js`, 합성)

| 함수 | 쓰이는 곳 | 상태 |
|---|---|---|
| `Snd.click()` | 버튼, 짐 놓기 | ✅ 🔧 사용 중 |
| `Snd.warn()` | 경고 토스트 | ✅ 🔧 사용 중 |
| `Snd.cash()` | 정산 성공 | ✅ 🔧 사용 중 |
| `Snd.fail()` | 계약 실패 | ✅ 🔧 사용 중 |

---

## 5. 출처와 라이선스

| 에셋 | 만든 사람 | 출처 | 라이선스 | 크레딧 표기 |
|---|---|---|---|---|
| Impact Sounds (효과음 60개) | Kenney | https://kenney.nl/assets/impact-sounds | CC0 1.0 | 필수 아님 (`assets/audio/sfx/KENNEY_LICENSE.txt`) |
| Happy Clappy Loop (배경음악) | OwlishMedia | https://opengameart.org/content/happy-clappy-loop | CC0 1.0 | 필수 아님 |
| 엔진음, UI 효과음 | 프로젝트 자체 코드 | `src/systems/` | — | — |
| UI 아이콘 (버튼·HUD·기믹·테마·업그레이드·꾸미기·달력·시계 57종) | Lucide v1.90.0 | https://lucide.dev | ISC | 필수 (저작권·허가 문구 유지, 아래 전문) |

> CC-BY처럼 크레딧이 필요한 에셋을 추가하면 이 표에 꼭 적고, 게임 안 크레딧 화면에도 넣어야 합니다.

### Lucide 아이콘 (`src/ui/icons.js`)

버튼·HUD·기믹 아이콘은 [Lucide](https://lucide.dev) v1.90.0의 SVG 경로를 그대로 옮겨 씁니다(`lucide-static` 패키지의 `icons/*.svg`). Lucide에 없는 기믹·테마·꾸미기 아이콘 15종(방지턱, 포트홀, 신호등, 높이 제한, 덤프트럭, 복공판, 돌길, 비포장, 모래 둔덕, 횡단보도, 서스펜션, 타워 크레인, 단풍잎, 줄무늬, 범퍼)은 같은 규칙(24×24, 선 두께 2, 둥근 끝, 채우지 않음)으로 이 프로젝트에서 직접 그렸고 `// custom`이 붙어 있습니다. 새 Lucide 아이콘을 추가할 때는 같은 방식으로 `PATHS`에 경로만 넣고, 직접 그린 아이콘은 이름 옆 주석에 "custom"이라고 적어 구분해 주세요. ISC 라이선스는 아래 저작권·허가 문구를 함께 배포하는 조건으로 사용·수정·배포를 허락합니다.

화물 62종, 장비 5종, 짐 특성 8종의 컬러 일러스트(`src/ui/art.js`)는 Lucide를 쓰지 않고 이 프로젝트에서 처음부터 그린 그림이라 프로젝트 라이선스를 따릅니다. 고치는 방법은 파일 맨 위 설명에 있고, 개발 서버를 켠 채 `tools/art-preview.html`을 열면 전부 한눈에 볼 수 있습니다.

```
ISC License

Copyright (c) 2026 Lucide Icons and Contributors

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.

---

The following Lucide icons are derived from the Feather project:

airplay, alert-circle, alert-octagon, alert-triangle, aperture, arrow-down-circle, arrow-down-left, arrow-down-right, arrow-down, arrow-left-circle, arrow-left, arrow-right-circle, arrow-right, arrow-up-circle, arrow-up-left, arrow-up-right, arrow-up, at-sign, calendar, cast, check, chevron-down, chevron-left, chevron-right, chevron-up, chevrons-down, chevrons-left, chevrons-right, chevrons-up, circle, clipboard, clock, code, columns, command, compass, corner-down-left, corner-down-right, corner-left-down, corner-left-up, corner-right-down, corner-right-up, corner-up-left, corner-up-right, crosshair, database, divide-circle, divide-square, dollar-sign, download, external-link, feather, frown, hash, headphones, help-circle, info, italic, key, layout, life-buoy, link-2, link, loader, lock, log-in, log-out, maximize, meh, minimize, minimize-2, minus-circle, minus-square, minus, monitor, moon, more-horizontal, more-vertical, move, music, navigation-2, navigation, octagon, pause-circle, percent, plus-circle, plus-square, plus, power, radio, rss, search, server, share, shopping-bag, sidebar, smartphone, smile, square, table-2, tablet, target, terminal, trash-2, trash, triangle, tv, type, upload, x-circle, x-octagon, x-square, x, zoom-in, zoom-out

The MIT License (MIT) (for the icons listed above)

Copyright (c) 2013-present Cole Bemis

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
