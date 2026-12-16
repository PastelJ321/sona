# SONA Creative Direction 3.0 — Master Colour Script

> **Chromatic Philosophy**: *Colour is not applied. It emerges from material, light, reflection, absorption, shadow, and motion.*  
> 모든 장면은 하나의 통합된 물리 공간이 서로 다른 빛의 각도·노출·조형 전개 상태에 놓인 결과다. DOM 색채 보간은 지각적으로 균일한 **OKLab** 색공간에서 수행하고, 3D 광량과 반사는 **Linear-sRGB / AgX Filmic** 파이프라인에서 계산한다.

---

## 1. Curated Master Palette (Selected & Disciplined)

기존 후보군 중 실제 재질·조명 시안과 작품 스크린샷(`서준이네 오락실`, `Asterism Write`)의 조화를 기준으로 핵심 색채만 엄선하고 불필요한 색은 과감히 배제했다.

### Foundation / Mineral & Metal Matter
| Token | Name | Hex | Role |
|---|---|---|---|
| `--matter-chalk` | Chalk | `#F5F2E9` | Act IV 광학 정밀 지면, 다크 씬 하이라이트 잉크 |
| `--matter-ivory` | Mineral Ivory | `#EDE7DA` | Act I 외피 석회암 하이라이트, 에디토리얼 페이퍼 |
| `--matter-limestone` | Warm Limestone | `#D4C6AF` | 석재 미세 톤 변주, 따뜻한 반사면 |
| `--matter-titanium` | Satin Titanium | `#B5B9B8` | 절단 베벨, 내부 키네틱 라멜라 하이라이트 |
| `--matter-graphite` | Volcanic Graphite | `#3A4349` | 다크 씬 외피 음영, 구조적 중량감 |

### Depth / Atmosphere & Water
| Token | Name | Hex | Role |
|---|---|---|---|
| `--depth-ink` | Deep Ink | `#101A21` | 기본 다크 타이포 잉크, Act III/VI 심연 기반 |
| `--depth-petrol` | Petrol Blue | `#193B49` | Act I 수면 분지, 조형물 내벽 기본 톤, Footer 깊이 |
| `--depth-ocean` | Deep Slate Ocean | `#273E48` | 수면 중경, 차가운 건축 그림자 색온도 |
| `--depth-cobalt` | Midnight Cobalt | `#162447` | Act III 공간 지배색 (보라빛 없는 깊은 청색) |
| `--depth-atmos` | Atmospheric Mist | `#91AFBD` | Act I 상층 하늘, 차가운 원경 대기 |

### Controlled Chromatic Accents (Never Used Simultaneously)
| Token | Name | Hex | Role |
|---|---|---|---|
| `--accent-ultramarine` | Ultramarine | `#2854C5` | Act III 개방된 내벽 양극산화 금속 반사 |
| `--accent-cobalt` | Mineral Cobalt | `#2D5399` | Act IV / Archive / About 정밀 액센트 (WCAG AA ≥ 7.4:1 on Ivory) |
| `--accent-amber` | Warm Amber | `#D69A45` | Act I 미세 코어 광채, Act III 단일 주 강조색 |
| `--accent-vermilion` | Mineral Vermilion | `#C94F40` | Act III 강입력/스펙트럴 전환 시 제한적 코어 굴절 펄스 |
| `--accent-emerald` | Deep Emerald | `#286A58` | Act VI Footer 심야 수면 반사 부조색 |

### Optical / Reflected Light
| Token | Name | Hex | Role |
|---|---|---|---|
| `--light-glacial` | Glacial Blue | `#C5DCE7` | 광학 유리 프레넬 가장자리, Act IV 하늘 반사 |
| `--light-champagne` | Champagne Light | `#F3DBA5` | 따뜻한 키라이트 스페큘러, Footer 여운 광선 |

**배제한 색상**: 값싼 RGB 핑크(`#ff70b0`) + 형광 민트(`#5ef2c8`) + 원색 옐로우(`#ffd23f`) 동시 조합, 라벤더-복숭아-하늘색 다중 파스텔 혼합, 순수 무채 `#000000` / `#FFFFFF`.

---

## 2. Five Unified Scene States

| State | Scene | Dominant (60–72%) | Secondary (20–30%) | Accent (4–10%) | Ink / Contrast |
|---|---|---|---|---|---|
| **01. Mineral Daylight** | Hero & Entry | Ivory Mist `#EDE7DA` / Petrol Water `#193B49` | Warm Limestone `#D4C6AF` / Atmos Blue `#91AFBD` | Champagne-Amber Core `#D69A45` | Deep Ink `#101A21` (≥ 11:1) |
| **02. Kinetic Threshold** | Bridge | Deep Slate `#273E48` → Petrol `#193B49` | Brushed Titanium `#B5B9B8` / Limestone `#D4C6AF` | Emerging Amber `#D69A45` | Adaptive Ink (smooth lock) |
| **03. Chromatic Resonance** | Seojun Arcade | Midnight Cobalt `#162447` / Deep Ink `#101A21` | Ultramarine Interior `#2854C5` / Titanium `#B5B9B8` | Amber `#D69A45` + Vermilion `#C94F40` | Chalk `#F5F2E9` (≥ 13:1) |
| **04. Optical Precision** | Asterism Write | Warm Chalk `#F5F2E9` / Glacial Mist `#DAE5EC` | Mineral Slate Water `#526E7D` / Titanium `#B5B9B8` | Mineral Cobalt `#2D5399` | Deep Ink `#101A21` (≥ 14:1) |
| **05. Nocturnal Matter** | Archive & Footer | Mineral Paper `#F1ECE2` → Deep Ink `#101A21` | Petrol Blue `#193B49` / Deep Emerald `#286A58` | Champagne Light `#F3DBA5` | Chalk `#F5F2E9` (≥ 13.5:1) |

---

## 3. Sixteen-Frame Colour Script

| # | Frame | Dominant | Secondary | Accent | Bg Lum | Sculpture Lum | Shadow Temp | Highlight Temp | Tension & Negative Space |
|---|---|---|---|---|---|---|---|---|---|
| 01 | **Initial Loading / Entry** | `#EDE7DA` + `#193B49` | `#91AFBD` | `#F3DBA5` | High-Mid / Low split | High (`86%`) outer, Low (`22%`) core cavity | Cool 6500K | Warm 3900K | 즉각적 완성 상태 등장(가짜 로더 없음), 쉘의 미세한 0.8s 정착 호흡 |
| 02 | **Hero at Rest** | Warm Ivory Horizon `#EAE3D5` + Petrol Basin `#193B49` | Limestone `#DDD3C2` + Atmos Blue `#8EAAB8` | Recessed Amber Glass `#D69A45` (4%) | Sky `78%` / Water `22%` | Lit `88%`, Shadow `36%` | Cool Petrol-Slate | Warm 3800K Sun | 좌측 45% 열린 타이포 여백, 우중단 비대칭 크레센트 쉘 |
| 03 | **Hero Pointer Interaction** | Petrol Basin + Ivory Sky | Titanium Rebate Glint `#B5B9B8` | Shifting Champagne Refraction `#F3DBA5` | Stable | Dynamic specular sweep | Cool 6400K | Directional moving 4000K | 포인터 각도에 따라 내부 라멜라 하이라이트와 프리즘 굴절 이동 |
| 04 | **Hero Strong Interaction (Click / Drag)** | Deepened Petrol Ripple | Anodized Cobalt Cavity `#2854C5` revealed | Warm Amber Pulse `#D69A45` (8%) | Stable | Cavity opens ~14% | Deep Petrol | Crisp Glacial + Amber | 쉘이 미세하게 열리며 숨겨진 코발트 내벽과 앰버 굴절이 짧게 번짐 |
| 05 | **Bridge (Kinetic Threshold)** | Slate Dusk `#273E48` → `#193B49` | Titanium & Limestone transition | Amber slit `#D69A45` | Mid-Low (`34%`) | High-contrast rims | Deep Indigo-Slate | Warm 3600K | 수평선 정적에서 회전 전개로 전환되는 감정적 도약, 탁한 중간 회색 회피 |
| 06 | **Arcade Exhibition** | Midnight Cobalt `#162447` → `#101A21` | Ultramarine Cavity `#2854C5` + Titanium `#B5B9B8` | Amber `#D69A45` (7%) | Low (`12%`) | Shadow `24%`, Rim `82%` | Deep Ink `#0C1424` | Warm 3400K Amber | 좌측 차분한 다크 에디토리얼, 우측 전개된 쉘 + 선명한 무프레임 플레이트 |
| 07 | **Arcade Screenshot Transition** | Midnight Cobalt `#162447` | Ultramarine & Slate Water | Vermilion-Amber Optical Pulse `#C94F40` → `#D69A45` | Low (`12%`) | Momentary rim pulse | Deep Ink | Warm Optical Wavefront | 탭 전환 시 240ms 곡면 광학 파면 리빌 + 코어 온도 미세 이동(원화 색 보존) |
| 08 | **Asterism Exhibition** | Warm Chalk `#F5F2E9` → `#DAE5EC` | Mineral Slate Water `#526E7D` + Titanium `#B5B9B8` | Mineral Cobalt `#2D5399` (5%) | High (`90%`) / Water `42%` | Lit `92%`, Rebate `56%` | Cool Slate 6200K | Crisp North Daylight 5600K | 좌측 열린 조형 + 선명한 편집기 원화, 우측 정밀 타이포그래피 |
| 09 | **Asterism Screenshot Transition** | Warm Chalk `#F5F2E9` | Glacial Blue Refraction `#C5DCE7` | Mineral Cobalt hairline `#2D5399` | High (`90%`) | Calm phase shift | Cool Soft Slate | Clean Silver Daylight | 차분한 수면 잔물결과 유리 스페큘러 글린트로 문서/PDF 원화 교체 |
| 10 | **Project Entry (Detail Transition)** | Source→Target continuous tint | Shared Plate Continuity | Project Accent (`#D69A45` / `#2D5399`) | Continuous morph | Persistent world fade | Matched | Matched | View Transition 공유 요소 모프(플레이트 확장) + 광학 어퍼처 크로스페이드 |
| 11 | **Archive (`/archive` & Home Act V)** | Mineral Paper `#F1ECE2` | Warm Stone Hairlines `#D4C6AF` | Cobalt `#2D5399` / Amber `#C27E28` hover | High (`91%`) | Clean 2D mineral wave | Subtle Slate | Crisp Matte | 전시 도록 지면; 호버 작품에 따라 인터랙티브 파동 스트립 색온도만 절제 반응 |
| 12 | **About (`/about`)** | Mineral Ivory `#EDE7DA` | Deep Petrol 2D PDE Basin `#193B49` | Amber / Glacial highlights | High (`89%`) | Deep Petrol Contrast | Petrol Slate | Champagne Specular | 좌측 담백한 한국어 타이포 + 우측 고대비 페트롤 수면 인터랙티브 캔버스 |
| 13 | **Navigation (Fixed Header)** | Scene-synced adaptive translucent glass | 1px Architectural Hairline | Active scene accent (`#2D5399` / `#E4AA52`) | Synced | N/A | N/A | N/A | 스크롤 중 히스테리시스 극성 전환으로 텍스트 깜빡임·대비 저하 제로 |
| 14 | **Footer (Act VI Afterimage)** | Deep Ink `#101A21` → Deep Petrol `#142A35` | Deep Emerald `#286A58` subtle glow | Champagne Light `#F3DBA5` horizon line | Very Low (`9%`) | Sculpted wave motif | Deep Ink | Warm Champagne | 첫 장면의 수평선·파동을 심야의 여운으로 재해석(무지개 바 완전 폐기) |
| 15 | **Mobile Hero (`390×844` / `360×800`)** | Ivory Mist `#EDE7DA` + Petrol Basin `#193B49` | Limestone + Titanium | Amber Core `#D69A45` | Split 52/48 | Centered upper-mid focal | Cool 6500K | Warm 3900K | 상단 공백 해소; 조형물과 수면 반사를 상·중단에 배치, 하단 `SONA` 고대비 확보 |
| 16 | **Mobile Exhibition** | Cobalt `#162447` / Chalk `#F5F2E9` | Unfolded 3D Stage + Full-Width Plate | Amber `#D69A45` / Cobalt `#2D5399` | Dedicated | Full reflection preserved | Matched | Matched | 상단 3D 조형 챔버(잘림 없음) + 하단 선명한 원화 플레이트 및 터치 최적화 CTA |

---

## 4. Temporal Choreography of Chromatic Transitions

장면 전환 시 모든 색채 요소가 동시에 단조롭게 페이드되지 않도록 **시간적 위상차(Staggered Chromatic Choreography)**를 적용한다:

1. **`t = 0.00 → 0.25` (Sculptural Opening)**: 분할 크레센트 쉘이 회전·분리되기 시작하며 숨겨져 있던 내부 금속 캐비티가 시야에 노출된다.
2. **`t = 0.15 → 0.55` (Optical Core & Specular Shift)**: 중앙 프리즘의 흡수 색조와 내부 포인트 라이트가 먼저 이동하여 티타늄 라멜라와 수면 반사에 새 색온도가 비친다.
3. **`t = 0.25 → 0.80` (Atmospheric & Lighting Grade)**: 하늘 사이클로라마, 수면 바디, 키/필/림 라이트, 노출(exposure)이 선형 공간에서 연속 보간된다(중간 경유 정점으로 깊은 Petrol Slate `#193B49`를 거쳐 탁한 회색·보라색 오염 방지).
4. **`t = 0.40 → 0.90` (DOM & Typography Sync)**: OKLab 보간과 대비 히스테리시스를 통해 헤더·인덱스·본문 색상이 흔들림 없이 새 극성에 안착한다.

---

## 5. Project Colour Harmony Rules

- **서준이네 오락실**: 원본 스크린샷 3장(`portal.webp`, `growth.webp`, `yangil.webp`)이 이미 핑크·하늘·연두·칠판초록·노랑 등 매우 다채롭다. 따라서 주변 공간은 **깊은 미드나잇 코발트(`#162447` ~ `#101A21`)와 절제된 단일 앰버(`#D69A45`)**로 통제해 스크린샷 자체가 가장 선명하게 빛나도록 만든다.
- **Asterism Write**: 원본 스크린샷 3장(`editor.webp`, `properties.webp`, `pdf.webp`)이 밝은 순백(`#FFFFFF`) + 쿨 블루-그레이 UI다. 따라서 주변 공간을 순백이나 탁한 회색이 아닌 **따뜻한 미네랄 초크(`#F5F2E9`) + 차가운 빙하 반사 + 깊은 슬레이트 수면(`#526E7D`)**으로 구성해 따뜻한 지면 위에 정밀한 백색 문서 편집기가 또렷하게 떠오르게 만든다.
