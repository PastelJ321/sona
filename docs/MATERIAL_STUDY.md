# SONA Creative Direction 3.0 — Tactile Material & Lighting Study

> **Objective (§07)**: 색채를 걷어내 흑백(grayscale)으로 보더라도 다섯 가지 물질(무광 석재, 유약 세라믹, 브러시드 티타늄, 양극산화 코발트 금속, 캐스트 광학 유리)과 유체 수면이 촉각적으로 즉시 구별되도록 설계한다.

---

## 1. Baseline Material Audit (Before Creative Direction 3.0)

기존 커밋(`81693bf`)의 `MaterialLibrary.ts`를 실렌더링과 함께 분석한 결과 다음과 같은 물리적·시각적 결함이 확인되었다.

1. **플라스틱화된 세라믹**: 세라믹 재질에 `clearcoat`, `sheen`, `iridescence`가 동시에 과잉 중첩되어 석재나 도자기가 아닌 코팅 플라스틱 장난감처럼 보였다.
2. **가짜 광학 유리**: `opticalCrystalLens`에 물리적 `transmission`과 `thickness`가 누락되어 굴절·내부 흡수·배경 왜곡 없이 단순 반투명 재질로 렌더링되었다.
3. **256px 저해상도 반복 노멀맵**: 근접 시 표면 기공과 금속 가공 결의 거시/미시 스케일이 분리되지 않아 균일한 플라스틱 톤으로 뭉개졌다.
4. **그림자 부재**: 렌더러의 `shadowMap`이 비활성화되어 재질 간의 접촉 음영과 표면 두께감이 사라졌다.

---

## 2. Five-Material Tactile System (`src/studio/MaterialLibrary.ts`)

데스크톱 `512×512`, 모바일 `256×256` 해상도로 시드 기반 다중 스케일 절차적 PBR 맵을 런타임 생성하며, **컬러 텍스처(`SRGBColorSpace`)와 데이터 텍스처(`NoColorSpace`)를 엄격히 분리**해 감마 이중 변환을 차단했다.

| Material ID | 명칭 | 적용 부위 (`ResonantMatterSculpture`) | 핵심 PBR 파라미터 | 색공간 & 텍스처 채널 |
|---|---|---|---|---|
| **A1** | **Honed Mineral Limestone** | 좌측 메인 크레센트 쉘 외벽 | `color: #ECE4D6`, `metalness: 0.0`, `roughnessMap` (0.72–0.92), `normalScale: 0.46`, `clearcoat: 0`, `iridescence: 0`, `sheen: 0` | Albedo: `SRGBColorSpace` / Normal·Rough: `NoColorSpace` (거시 퇴적층 + 미시 기공 분리) |
| **A2** | **Satin Glazed Porcelain** | 우측 메인 크레센트 쉘 외벽 | `color: #F3EEE4`, `metalness: 0.0`, `roughnessMap` (0.34–0.50), `normalScale: 0.18`, `clearcoat: 0.28`, `clearcoatRoughness: 0.24`, `iridescence: 0` | Normal·Rough: `NoColorSpace` (유약 미세 굴곡) — 좌측 무광 석재와 직접 대비 |
| **B1** | **Machined Brushed Titanium** | 양 쉘 챔퍼 플랜지, 외측 캔틸레버 리브 2개 | `color: #C8CDCC`, `metalness: 0.94`, `roughnessMap` (0.16–0.34), `normalScale: 0.14`, `anisotropy: 0.82`, `clearcoat: 0` | 주기적 수평 새틴 브러시 결 (`NoColorSpace`) — 방향성 하이라이트 확장 |
| **B2** | **Deep Anodized Petrol-Cobalt** | 양 쉘 오목 내벽, 내측 캔틸레버 리브 2개 | `color: #1B4357`, `metalness: 0.86`, `roughnessMap` (0.16–0.34), `normalScale: 0.08`, `anisotropy: 0.56`, `clearcoat: 0.12`, `iridescence: 0` | 짙은 양극산화 염색 금속 (무지갯빛 광택 제거, 깊은 그림자 반사) |
| **C** | **Cast Optical Prism Glass** | 중앙 64분할 양면 볼록 광학 렌즈 | `transmission: 0.96` (모바일 `0.90`), `ior: 1.24`, `thickness: 0.42`, `attenuationColor: #D8ECF6`, `attenuationDistance: 4.4`, `dispersion: 0.22` (데스크톱) | 실제 배경 투과·굴절 + 평면 반사 패스 전용 경량 프록시(`opticalGlassReflProxy`) 분리 |
| **D** | **Fluid Mirror Water Basin** | `ResonantWaterSurface.ts` 수면 평면 | 60Hz GPU Ping-Pong PDE 높이장 → 법선 재구성 + Schlick Fresnel + HDR 파이어플라이 클램프 + 9-tap tent 반사 필터 + 선형 지평선 용해 | `#include <tonemapping_fragment>` + `#include <colorspace_fragment>` 선형 일치 |

### 2.1 무광 석재 vs 유약 세라믹 대비의 조형적 통합
Cycle 3b 최종 정교화에서 조형물 하단의 외곽 칼라 메시 간 미세 관통을 제거하고, **좌측 크레센트 쉘 외벽을 무광 라임스톤(A1)**, **우측 더 높은 크레센트 쉘 외벽을 반광 유약 포슬린(A2)**으로 짝지었다. 이로써 별도의 장식 파츠 없이도 조형물 본체에서 무광 광물과 유약 세라믹의 확산/반사 차이가 컬러와 흑백 모두에서 선명하게 읽힌다.

---

## 3. Six-Lighting Studio Verification (`?studio=material`)

`src/studio/MaterialStudyStage.ts` 진단 랩(`/?studio=material&light=<preset>&tm=<agx|aces>`)을 통해 5종 재질 표본(`01 LIMESTONE`, `02 GLAZED PORCELAIN`, `03 BRUSHED TITANIUM`, `04 ANODIZED COBALT`, `05 CAST OPTICAL GLASS`)을 6가지 조명 환경에서 직접 렌더링·검수했다.

| # | Lighting Preset | URL Query | 검증 아카이브 파일 (`scratch/audit/final/material_study/`) | 관찰 결과 |
|---|---|---|---|---|
| 1 | **Neutral Studio** | `?studio=material&light=neutral` | `01_neutral_agx.png` | 5개 표본의 고유 명도·거칠기·투과도 위계가 편향 없이 분리됨. 석재 기공 vs 포슬린 광택 대비 명확 |
| 2 | **Warm Daylight** | `?studio=material&light=warm` | `02_warm_daylight_agx.png` | 따뜻한 주광이 석재·포슬린의 아이보리 톤을 살리고, 차가운 필라이트가 그림자 색온도를 유지 |
| 3 | **Cool Daylight** | `?studio=material&light=cool` | `03_cool_daylight_agx.png` | 한랭 주광 아래 티타늄과 광학 유리의 글래시얼 반사가 선명하며, 코발트 음영이 회색으로 들뜨지 않음 |
| 4 | **Deep Chromatic (Cobalt × Amber)** | `?studio=material&light=chromatic` | `04_deep_chromatic_agx.png` | 서준이네 오락실(State 02) 환경 검증. 깊은 코발트 공간 속에서 티타늄·유리에만 따뜻한 앰버 하이라이트가 집중 |
| 5 | **Low-Key Cinematic** | `?studio=material&light=lowkey` | `05_lowkey_cinematic_agx.png` | 저조도에서도 양극산화 코발트와 석재 음영이 순흑으로 뭉개지지 않고 가장자리 림으로 입체 유지 |
| 6 | **Strong Directional** | `?studio=material&light=directional` | `06_strong_directional_agx.png` | 강한 측광 아래 티타늄의 이방성(anisotropic) 띠 반사와 받침대 방향성 그림자 확인 |

---

## 4. Tone Mapping Empirical Comparison: AgX vs ACESFilmic

동일한 Neutral Studio 조명 환경에서 `?tm=agx` (`01_neutral_agx.png`)와 `?tm=aces` (`01_neutral_aces.png`)를 직접 비교 검수했다.

- **`ACESFilmicToneMapping`**: 중명도 대비가 강하고 그림자가 깊어지나, 고휘도 앰버 코어와 밝은 석재 하이라이트 구간에서 색조가 미세하게 노랗게 꺾이거나 급격히 밝아지는 경향이 관찰되었다.
- **`AgXToneMapping` (최종 채택)**: 밝은 하이라이트에서 자연스러운 탈채도 롤오프(highlight roll-off)를 제공하면서 따뜻한 앰버, 깊은 코발트, 미네랄 아이보리의 색조 정확도와 그림자 내부 디테일을 가장 균형 있게 보존했다.

---

## 5. Grayscale Distinction & Iterative Refinements

`ffmpeg -vf format=gray`로 변환한 흑백 검수본(`scratch/audit/final/grayscale/material_neutral_gray.png`, `01_hero_rest_gray.png`, `04_arcade_gray.png`, `08_asterism_gray.png`)을 직접 육안 검수한 결과:
- `01 LIMESTONE`(무광 다공성 확산) ↔ `02 GLAZED PORCELAIN`(매끄러운 정반사 하이라이트) ↔ `03 BRUSHED TITANIUM`(강한 이방성 금속 밴드) ↔ `04 ANODIZED COBALT`(저명도 깊은 금속 광택) ↔ `05 CAST OPTICAL GLASS`(배경 굴절 + 림 프레넬)이 **흑백 화면에서도 단번에 구별**된다.

### 1~3차 검수를 통한 핵심 재질·기하 개선 이력
1. **12면 저폴리 유리 프리즘 → 64분할 연속 양면 볼록 렌즈**: Cycle 1의 다면체 디스코볼 반사 아티팩트 완전 제거.
2. **금속 수직/대각선 타일링 → 주기적 수평 새틴 브러시**: Cycle 2에서 `anodizedCavity` 및 `brushedTitanium`에 나타난 반복 이음매를 주기적(periodic) 수평 스트릭 노멀맵과 낮은 `normalScale`로 제거.
3. **렌즈 음양(yin-yang) 굴절 왜곡 보정**: Cycle 3에서 어두운 아치 경계 앞 `thickness: 1.25 / ior: 1.38`이 만들던 과한 반전 그림자를 `thickness: 0.42 / ior: 1.24`와 정구형(`1.0, 1.0, 0.92`) 앰버 코어로 교정해 맑은 광학 렌징 확보.
4. **내측 티타늄 플랜지 다이아몬드 패싯 제거**: Cycle 3에서 관찰된 4점 단면 쿼드 왜곡을 7점 미세 분할 + `segU: 84/88` 고밀도 스윕으로 해결해 CNC 가공 티타늄 같은 매끄러운 곡면 반사 달성.
5. **수면 반사 흰색 `'X'` 파이어플라이 제거**: Cycle 1의 HalfFloat HDR 초고휘도 픽셀이 대각선 필터에서 번지던 현상을 `sampleReflClamped` 소프트 클램프 + 9-tap tent 필터로 100% 제거.
