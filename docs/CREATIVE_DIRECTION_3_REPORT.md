# PROJECT SONA — Creative Direction 3.0 Final Report
## RESONANT MATTER — THE COLOUR OF MATTER

- **Repository**: `PastelJ321/sona` (Baseline Commit: `81693bf254ac5c93d4887c668ff97fd4e696b22a`)
- **Live Domain**: `https://sona.quadraj.com`
- **Organization**: 양일고등학교 코딩동아리 SONA (Hosting Partner: QuadraJ)
- **Preserved Real Works**:
  1. **서준이네 오락실** — 염서준 (`https://flossseojun.github.io/`, 개인 작품)
  2. **Asterism Write** — 안성주 (`https://asterism.quadraj.com/`, QuadraJ 연계 · `1.0.0-rc.1`)

---

## 1. Existing Baseline Audit — What Was Broken (`81693bf`)

개정 착수 전 기존 배포 버전을 데스크톱(`1440×900`, `1920×1080`), 태블릿(`1024×768`, `834×1194`), 모바일(`390×844`, `360×800`)과 흑백 명도 변환으로 직접 검수해 다음 핵심 결함을 도출했다.

1. **명도 구조 붕괴(Grayscale Failure)**: 기존 Hero 화면을 흑백으로 변환했을 때 하늘·수면·조형물이 모두 82–95% 고명도 구간에 뭉쳐 실루엣과 전경·후경 분리가 소실되었다.
2. **파스텔 혼합 및 플라스틱 질감**: Warm Rose, Soft Peach, Lavender Mist, Sky Reflection, Sea Glass가 화면 전역에 균일하게 섞이고 세라믹에 `clearcoat`+`sheen`+`iridescence`가 동시 적용되어 모든 재질이 유사한 플라스틱 광택으로 보였다.
3. **3D 내부 모니터 박스 회귀**: 기존 `ResonantMonument.ts` 내부의 직사각형 `plateMesh` + `backGlass` + `rail` + `bar` 구조가 공중에 떠 있는 TV 모니터처럼 보이며, 실제 작품 스크린샷 가독성과 3D 조형미 모두를 훼손했다.
4. **그림자 부재 및 경쟁적 RGB 조명**: `shadowMap`이 꺼져 공간 깊이가 부족했고, 서준이네 오락실 구간에서 핑크·민트·노랑 조명이 동시에 경쟁해 오락실 RGB 네온처럼 보였다.
5. **불연속 환경·페이지 전환**: 스크롤 임곗값에서 3개 PMREM 환경맵이 순간 교체되며 반사가 튀었고, 페이지 전환은 목적지와 무관한 전면 그라디언트 커튼에 의존했다.

---

## 2. Reference Research Summary (`docs/REFERENCE_STUDY.md`)

- **실제 브라우저 인터랙션 검증(HTTP 200 호스트 검증 완료)**:
  - Primary 6선: `lusion.co`, `labs.lusion.co`, `unseen.co`, `unseen.co/world/`, `activetheory.net`, `lusion.co/projects/of_the_oak/`
  - Awwwards 추가 발굴 4선: `igloo.inc`, `monopo.london`, `aristidebenoist.com`, `obys.agency`
  - Creator Interviews 4선: Codrops(Lusion, Unseen Studio), Communication Arts(Lusion), Webby Awards(Active Theory)
- **현대 미술·건축·CGI 색채 원리 10선**: James Turrell, Olafur Eliasson, Anish Kapoor, Carlos Cruz-Diez, Hiroshi Sugimoto, Tadao Ando, Six N. Five, Builders Club, ManvsMachine, FIELD.IO.
- **핵심 추출 원리**: 1) 흑백 명도 대비를 먼저 세운 뒤 색채를 물질과 빛의 상호작용으로 발생시킨다. 2) 3D 조형은 순수하게 비워두고 작품 스크린샷은 무프레임 에디토리얼 플레이트로 타협 없이 선명하게 제시한다. 3) 입력은 호버 장식이 아니라 물리적 질량과 파동의 원인이 된다.

---

## 3. Creative Direction Selection & Discarded Alternatives (`docs/ART_DIRECTION.md`)

3개의 본질적으로 다른 16:9 Style Frame 시안을 생성·비교했다.
- **Direction A — Mineral Architecture**: 묵직한 석재·세라믹과 건축적 정적에 강점이 있으나, 인터랙티브한 광학 에너지와 작품별 색채 대비 폭이 상대적으로 보수적이었다.
- **Direction B — Chromatic Optics**: 깊은 코발트·앰버 광학 에너지가 강렬하나, 전체 사이트를 어두운 유리 공간에 고정하면 Asterism Write의 정밀한 지면 감성과 주간 공간의 호흡이 약해졌다.
- **최종 선정 — Direction C Synthesis ("RESONANT MATTER — THE COLOUR OF MATTER")**: Mineral Architecture의 촉각적 석재·세라믹 질량감과 Chromatic Optics의 깊은 수면·양극산화 금속·물리 투과 유리·통제된 앰버/코발트 광학을 단일 세계관으로 통합했다.

### 의도적으로 폐기한 방향·팔레트·구조
- **폐기 구조**: `src/studio/sculptures/ResonantMonument.ts` 및 내부 3D 모니터 박스(`plateMesh`/`backGlass`/`rail`/`bar`), 스크롤 임곗값 3-PMREM 스냅 교체, 전면 그라디언트 라우트 커튼.
- **배제 팔레트/기법**: 화면 전역의 분홍·보라 파스텔 혼합, 모든 표면에 거는 무지개 `iridescence`, 서준이네 오락실의 핑크·민트·노랑 동시 RGB 네온, 카드 테두리 남발·글래스모피즘·가짜 프리로더.

---

## 4. Master Colour System & Spatial Choreography (`docs/COLOUR_SCRIPT.md`, `docs/MOTION_DESIGN.md`)

| Act / Scene | Colour State | Dominant (55–75%) | Secondary (15–35%) | Accent (3–12%) | 공간·조형 안무 |
|---|---|---|---|---|---|
| **Act I — Hero** | `01 MINERAL DAYLIGHT` | Mineral Ivory-Glacial Sky + Deep Petrol Water (`#142E3B`) | Honed Limestone & Glazed Porcelain Shells | Focused Amber Kernel (`#D69A45`) | 밝은 상단 하늘(Deep Ink 타이포)과 깊은 하단 수면(Chalk `SONA` 타이포)의 극적 명도 분할 |
| **Act II — Bridge** | `KINETIC THRESHOLD` | Deep Petrol Slate | Brushed Titanium Flanges | Diagonal Optical Sweep | 좌우 크레센트 쉘 개방 시작, 스크롤 연동(`--bridge-p`) 2D 공명 시그니처 |
| **Act III — 서준이네 오락실** | `02 CHROMATIC RESONANCE` | Midnight Cobalt (`#111C38`) | Anodized Petrol-Cobalt Cavity | Warm Amber (`#E2A44B`) | 조형물 좌측(`x=-1.94`) 이동 / 우측 무프레임 16:10 전시 플레이트 & `ProjectLightbox` |
| **Act IV — Asterism Write** | `03 OPTICAL PRECISION` | Warm Mineral Chalk (`#F5F2E9`) | Glacial Blue & Satin Titanium | Mineral Cobalt (`#2D5399`) | 조형물 우측(`x=+1.94`) 대칭 전환 / 좌측 에디토리얼 & 포맷 그리드 |
| **Act V — Archive** | `MINERAL PAPER` | Warm Paper (`#F1ECE2`) | Deep Ink Hairlines | Cobalt / Amber Focus | Index ↔ Board 전환, 우측 단일 라이브 프리뷰, 3D 루프 자동 정지 |
| **Act VI — Footer** | `04 NOCTURNAL MATTER` | Deep Ink (`#101A21`) | Petrol Slate Gradient | Champagne-Emerald Horizon | `ResonantFieldSignature` 및 QuadraJ 크레딧을 담은 여운 프레임 |

- **색채 아키텍처**: `colourSystem.ts` + `scenePalettes.ts` + `ChromaticDirector.ts`가 3D 선형 광량 보간과 DOM OKLab CSS 변수를 단일 타임라인으로 동기화(매 프레임 React 리렌더 0회). `tokens.css`에 Display-P3 `@supports (color: color(display-p3 ...))` 점진적 향상 및 sRGB 안정 폴백을 포함했다.

---

## 5. Autonomous Visual Critique Loop (Cycles 1 → 3b)

단순 코드 수정이 아닌 **실제 브라우저 실행 → 스크린샷 육안 검수 → 흑백 명도 검증 → 구조 수정 → 재검증**의 3회 이상 실질 사이클을 수행했다.

### Cycle 1 — Art Direction & Structural Critique (`step_69`–`step_98`)
- **발견 결함**: (1) 쉘 첨단의 거친 흰색 절단 캡, (2) 수면 반사의 흰색 `'X'` HDR 스페큘러 파이어플라이, (3) 공중에 떠 있는 잘린 링 조각, (4) 12면 저폴리 유리 코어의 디스코볼 반사, (5) 오락실 하늘에 번진 갈색 헤이즈, (6) 데스크톱/모바일에서 조형물과 전시 카드의 겹침.
- **실행 수정**: `createVaultedCrescentShell` 첨단 테이퍼 및 다크 아노다이즈드 씰 도입, `sampleReflClamped` + 9-tap tent 반사 필터 구현, 수면에 뿌리내린 4개 캔틸레버 리브로 전면 교체, 64분할 양면 볼록 광학 유리 렌즈 제작, 오락실 `sunGlow` 반경 축소 및 블루 스카이라이트 교체, Act III(좌 3D / 우 플레이트)·Act IV(좌 플레이트 / 우 3D) 완전 비충돌 구도 확립.

### Cycle 2 — Material, Lighting & Seam Critique (`step_107`–`step_152`, Material Lab 7샷 포함)
- **발견 결함**: (1) `anodizedCavity`/`brushedTitanium`의 대각선/수직 노멀 타일링, (2) Material Lab `05` 표본의 잔여 12면 프리즘 및 밝은 배경에서의 HUD 가독성 저하, (3) 중앙 렌즈 내부의 미세한 음양 굴절 왜곡, (4) Arcade↔Asterism 스크롤 중간 지점의 수평 스크림 경계선(`y=452`), (5) `#works` 앵커 스크롤 오프셋.
- **실행 수정**: 주기적 수평 새틴 브러시 텍스처로 재작성, Material Lab `05` 표본을 64분할 매끄러운 양면 볼록 렌즈로 교체 및 배경 명도별 자동 Light/Dark HUD 적용, CSS 수직 `mask-image` 페더링으로 스크롤 경계선 완전 제거, `#works` `scroll-margin-top` 및 상세 페이지 키커 대비 개선.

### Cycle 3 & 3b — Motion, Interaction, Routing, Silhouette Purity & Telemetry (`step_161`–`step_288`)
- **발견 결함**: (1) 홈→상세 전환 시 Act 플레이트와 하단 `ArchiveIndex` 간 중복 `view-transition-name` 콘솔 오류, (2) `/about` 2D 캔버스 `ResizeObserver loop` 경고, (3) Act II Bridge 상단 `y=99` 위치에 노출된 Hero 하단 스크림 끝선, (4) 4점 티타늄 플랜지의 미세한 다이아몬드 패싯 및 좌측 외곽 칼라의 비대칭 돌출·관통, (5) `1024×768` 태블릿 가로 Arcade의 미세한 우측 20px 스침.
- **실행 수정**: 홈 컴팩트 `ArchiveIndex`의 중복 `view-transition-name` 제거, `SonaWaveCanvas`/`HomePage` `ResizeObserver`를 `requestAnimationFrame` 래핑, `.chapter--hero::after` 양방향 페이드 확장으로 Bridge 경계선 0% 달성, 플랜지 7점 세분화 + `segU: 84/88`로 다이아몬드 패싯 제거, `ior: 1.24 / thickness: 0.42` + 정구형 앰버 코어 교정, `1024×768` 조형물 좌우 오프셋(`±1.88`)·스케일(`0.78`) 조정, 관통하던 하단 칼라 제거 후 **좌측 무광 라임스톤 / 우측 유광 포슬린** 대비 구조로 최종 완성.
- **최종 재검증 결과 (`step_247`–`step_288`)**: 전체 경로·뷰포트·인터랙션·Material Lab·Reduced Motion(`?reduced=1`)·WebGL Fallback(`?fallback=1`)에서 **콘솔 오류·WebGL 경고 0건**, **60.0 FPS / 16.7ms / 37 draw calls / 100,588 tris**, 흑백 명도 위계 통과 확인.

---

## 6. Verification Gate & Deliverable Inventory

### Static & Build Verification
- `npm run typecheck` (`tsc --noEmit`): **PASS (0 errors)**
- `npm run lint` (`eslint .`): **PASS (0 errors, 0 warnings)**
- `npm run build` (`tsc -b && vite build`): **PASS (`723 ms`, 0 chunk warnings, clean Cloudflare Pages `dist/`)**

### Documentation Deliverables (`docs/`)
1. `docs/REFERENCE_STUDY.md` — 라이브 웹 레퍼런스 10선 + 인터뷰 4선 + 현대 예술/CGI 10선
2. `docs/ART_DIRECTION.md` — 3개 크리에이티브 시안 탐색 및 최종 방향 선정 근거
3. `docs/COLOUR_SCRIPT.md` — 장면별 Colour Script, 명도·채도 위계 및 전환 안무
4. `docs/MATERIAL_STUDY.md` — 5종 촉각 재질, 6종 조명 비교, AgX vs ACES 및 흑백 검증
5. `docs/MOTION_DESIGN.md` — 5계층 모션 언어, 3질량 물리 입력 및 공간 라우트 전환
6. `docs/RENDERING_ARCHITECTURE.md` — 통합 WebGL2 파이프라인, 기하·조명·반사·품질 티어
7. `docs/PERFORMANCE_REPORT.md` — 실측 렌더링 텔레메트리, 코드 스플리팅 및 테스트 한계
8. `docs/CREATIVE_DIRECTION_3_REPORT.md` — 본 종합 보고서

### Visual Audit Archive (Strictly Outside `public/` and `dist/`)
- Baseline Archive: `scratch/audit/baseline/` (Desktop/Tablet/Mobile + `grayscale/`)
- Exploratory Style Frames: `direction_a_mineral_architecture_*.jpg`, `direction_b_chromatic_optics_*.jpg`, `direction_c_resonant_matter_v2_*.jpg`
- Final Verified Archive: `scratch/audit/final/` (14 core desktop Colour Script frames, `routes/` 5 routes, `viewports/` 9 responsive frames, `material_study/` 7 lighting & AgX/ACES frames, `grayscale/` 6 luminance checks)

---

## 7. Honest Remaining Limitations & Next Steps

1. **실제 물리 모바일 기기 GPU 실측 미수행**: `390×844` 및 `360×800`의 시각 구도·반응형 품질 티어 전환(`medium`, DPR `1.35`, 반사 `224×405`)은 검증했으나, 실제 중저가 iOS/Android 스마트폰 GPU 실측 프레임레이트는 물리 단말기 배포 후 확인이 필요하다.
2. **샌드박스 브라우저 `emulateMedia` 미지원**: `prefers-reduced-motion: reduce`는 OS 미디어 쿼리와 동일한 코드 경로를 타는 `?reduced=1` 진단 플래그로 시각 검증을 완료했다. 실제 macOS/iOS 시스템 설정의 '동작 줄이기' 토글 연동은 로컬 브라우저에서 한 번 더 확인하면 완벽하다.
3. **스크린 레코딩 미생성**: 연속 인터랙션과 스크롤 전환은 라이브 브라우저에서 단계별 프레임 캡처(정지·드래그/클릭 파동·전환 중간 프레임·역방향 복귀)로 검증했으며, 별도 MP4/WebM 녹화 파일은 생성하지 않았다.
4. **신규 동아리 작품 확장성**: `src/data/projects.ts`에 새 작품을 추가하면 Archive Index/Board, 프로젝트 상세, 라이트박스, 색채 시스템이 기존 디자인 문법 안에서 그대로 확장되도록 설계되었다.
