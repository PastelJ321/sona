# SONA — Identity & Material Continuity 개발 보고서

기준 커밋: `b2ffaff` (`main`)

## 1. 작업 요약

기존 SONA의 Hero(수면 + 광학 유리 리본), 8개 전시 작품 및 번호/분할/검색/필터 기능, 종이·클레이 디자인 시스템을 보존하면서 세 가지 과제를 완료했다.

1. **동아리 소개 페이지 근본 재구성 (`src/pages/AboutPage.tsx`, `src/data/club.ts`)**: 웹사이트 설계 설명 대신 양일고등학교 코딩동아리 소나(SONA)의 정체성·창작 흐름(`IMAGINE · CREATE · SHARE`)·전시 작품 포스터·전시 참여 창작자를 중심으로 재편했다.
2. **기존 Hero 유리 리본 및 수면의 전 사이트 확장 (`src/studio/sculptures/GlassRibbonAssets.ts`, `scripts/render-glass-assets.mjs`)**: 별도의 SVG 곡선이나 저품질 튜브 대신 기존 Hero의 `Sweep.ts`(`current`, `echo` 단면·스플라인)와 `optics.ts`(프레넬, 스넬 굴절, 비어-람베르트 청록/살구 흡수, 스튜디오 광원 카드) 및 `SunlitWaterSurface.ts`를 그대로 재사용해 투명 배경 고해상도 파생 WebP 자산 9종을 렌더링하고 사이트 전반에 배치했다.
3. **공개 문구 전수 검수**: 개발 보고서식 문장(`소나 전시실이 작동하는 방식`, `원본 주소 그대로 실행`, `데이터 레지스트리에 등록`, `SCALABLE ARCHIVE`, `확인된 조작 방법`, `확인 버전`, `Fluid Technology × Handmade Imagination`, `A PLAYFUL CURRENT`, `FLUID → PAPER` 등)과 중복 정보 카드(`CLUB INFORMATION`)를 제거하고 방문객 중심의 자연스러운 한국어로 정리했다.

---

## 2. 기준 자산(Canonical Asset) 분리 및 파생 자산 배치 현황

기존 Hero의 3D 렌더(`PlayfulCurrentStudio.ts`)는 수정하지 않고 유지했다. `src/studio/sculptures/optics.ts`에 기본값 `0`인 선택적 `cutout` 유니폼을 추가해 Hero 실시간 패스는 기존과 동일하게 동작하도록 유지하면서, `src/studio/sculptures/GlassRibbonAssets.ts`에서 재사용 가능한 `createGlassRibbonMaterial`, `createGlassRibbonMesh`, 카메라 프리셋 `RIBBON_PLATE_PRESETS`를 분리했다. `tests/render-assets.html`과 `scripts/render-glass-assets.mjs`로 1.5x 슈퍼샘플링 후 `public/assets/print/`에 저장했다.

| 파생 자산 (`public/assets/print/`) | 출처 렌더러 / 구도 | 크기 (용량) | 적용 페이지 및 구역 |
| --- | --- | --- | --- |
| `ribbon-about-echo.webp` | `Sweep.ts (echo)` + `optics.ts` (후면 가닥) | 1600×920 (49.3 KB) | **소개 페이지 ACT I** — 틸트된 수면 사진 카드 뒤를 통과하는 후면 레이어 (`z-index: 2`) |
| `ribbon-about-primary.webp` | `Sweep.ts (current)` + `optics.ts` (전면 주 리본) | 1600×920 (133.3 KB) | **소개 페이지 ACT I** — 코발트 색면·SONA 워드마크·수면 카드 위로 지나오는 전면 레이어 (`z-index: 4`) |
| `ribbon-bridge.webp` | `Sweep.ts (current+echo)` + `optics.ts` (파노라마 8.5:1) | 2200×260 (93.3 KB) | **메인 페이지 ACT II** — Hero 수면에서 따뜻한 종이 영역으로 넘어가는 전환 경계 (기존 평면 SVG `refraction.svg` 대체) |
| `ribbon-crest-detail.webp` | `Sweep.ts (current+echo)` + `optics.ts` (파노라마 8.5:1) | 2200×260 (91.5 KB) | **메인 페이지 ACT IV→V 전환** (작품 컬렉션과 동아리 소개 경계) 및 **소개 페이지 ACT III→IV 전환** (창작자 목록과 클로징 스튜디오 경계) |
| `ribbon-archive-arc.webp` | `Sweep.ts (current+echo)` + `optics.ts` (대각선 스튜디오 구도) | 1280×480 (106.4 KB) | **작품 기록(아카이브) 헤더** — "프로젝트 기록" 우측 조형 구역 (기존 5선 SVG `.archive-crease` 대체) |
| `ribbon-footer-weave.webp` | `Sweep.ts (current+echo)` + `optics.ts` (파노라마 8.8:1) | 2200×250 (79.1 KB) | **사이트 푸터** — 상단 경계 리본(기존 `refraction.svg` 대체) 및 종이 컷아웃 `SONA` 글자 타일 뒤를 가로지르는 배경 리본(기존 얇은 SVG 선 대체) |
| `ribbon-detail-sliver.webp` | `Sweep.ts (current+echo)` + `optics.ts` (슬림 파노라마 10:1) | 2200×220 (77.8 KB) | **개별 작품 상세 페이지 하단 (`MORE WORKS` 전환 경계)** — 개별 작품의 고유 디자인을 해치지 않는 보조 광학 경계 |
| `water-caustic-swatch.webp` | `SunlitWaterSurface.ts` + `WaveHeightfieldSim.ts` + 리본 반사 | 1040×720 (24.0 KB) | **소개 페이지 ACT I** (코랄 테이프로 고정한 수면 반사 포토 카드) 및 **작품 기록 헤더** (리본 뒤 수면 반사 프린트 카드) |
| `water-seam-strip.webp` | `SunlitWaterSurface.ts` + `WaveHeightfieldSim.ts` (와이드) | 1800×280 (20.3 KB) | **메인 페이지 ACT II 전환 상단** (물→유리→종이 연속성 보강) 및 **푸터 상단 수면 여운** |

- 서브 페이지와 전환 구역에 추가 WebGL Canvas를 생성하지 않고 정적 파생 자산으로 구성해, 홈 외 페이지 및 `?nohero=1` / WebGL 비활성화 / 모션 감소 환경에서도 동일한 광학 유리·수면 정체성을 유지하며 GPU 부담을 늘리지 않았다.

---

## 3. 동아리 소개 페이지 재구성 및 전 사이트 문구 검수

### 동아리 소개 페이지 (`src/pages/AboutPage.tsx`)
- **ACT I — WHO WE ARE**: 대형 한글 컷아웃 헤드라인(`상상을 코드로, 아이디어를 현실로.`), 양일고등학교 코딩동아리 소나 소개 문구, 코발트 블루(`#163E94`) 색면·수면 반사 카드·노란 종이 스크랩 앞뒤로 기준 유리 리본이 교차하는 입체 콜라주 구성.
- **ACT II — IMAGINE · CREATE · SHARE**: 기존 3단 접이식 종이 팸플릿 인터랙션을 보존하면서 버터 옐로우(`01 — IMAGINE / 상상하다`), 코발트·초크(`02 — CREATE / 만들다`), 코랄 블러시(`03 — SHARE / 나누다`) 독립 색면과 종이 질감·접힘 음영·그래픽 도판 적용.
- **ACT III — OUR WORKS & CREATORS**: 신규 4종을 포함한 실제 전시 작품 8편의 포스터 콜라주(`우리가 만든 것들`)와 4열 균형 배치의 전시 참여 창작자 카드(`소나의 창작자들`). 현재 공개된 제작자가 동아리 전체 명단이 아닌 전시 참여 부원임을 명시하고, 각 작품 상세 및 제작자 필터 아카이브 연결 유지.
- **ACT IV — CLOSING**: 풀-블리드 유리 리본 경계 아래로 `ClayStudioTray`를 ACT I 유리 리본과 분리된 독립 공간에 배치해 시각적 경쟁을 해소하고, 전체 작품 보기·전시실 홈 이동 및 양일고 공식 행정 홈페이지가 아니라는 안내를 정리. 중복 `CLUB INFORMATION` 카드 및 URL 반복 표기 제거, QuadraJ 지원 표기는 푸터 `HOSTING` 크레딧으로 일원화.

### 전 사이트 공개 문구 및 한글 글리프 검수
- `index.html`: 메타/OG 설명에서 내부 테마 문구(`Fluid Technology × Handmade Imagination`) 제거.
- `src/components/SiteNavigation.tsx`: 상단 챕터 표시를 `01 SONA`, `02 STORY`, `03 EXHIBITION`, `04 WORKS`, `05 CLUB`으로, 드로어 레이블을 `MENU`, `WORKS (8)`, `전체 작품 보기 →`로 정리.
- `src/pages/HomePage.tsx`: 내부 테마명(`FLUID TO PAPER`, `PLAYFUL PAPER EXHIBITION`, `EDITORIAL COLLECTION`, `YANGIL CODING COLLECTIVE`)을 `SONA EXHIBITION`, `EXHIBITION`, `WORKS`, `SONA`로 정리하고 ACT V 설명을 동아리 중심 문구로 교체.
- `src/pages/ArchivePage.tsx`, `src/components/ArchiveIndex.tsx`, `src/components/SiteFooter.tsx`, `src/components/craft/ClayStudioTray.tsx`, `src/components/craft/PaperPosterFallback.tsx`, `src/components/ProjectLightbox.tsx`, `src/App.tsx`: 내부 슬로건(`A PLAYFUL CURRENT`, `PLAYFUL COLLECTION`, `HANDCRAFTED CLAY DESK`), 개발 메타 문구(`UNREGISTERED WORK`, `TYPOGRAPHIC POSTER`, `원화 스크린샷` 등) 정리.
- `src/pages/ProjectDetailPage.tsx` 및 `src/data/projects/entries/*.ts`: `확인된 조작 방법과 실행 환경.` → `조작 방법과 실행 환경`, `확인 버전:` 표현 및 `seojun-arcade.ts`의 중복 `원본 사이트에서 실행됩니다` 안내를 정리. Render 무료 서버 초기 로딩 안내, WebGL 요구 사항, 개발 중/미완성 프로토타입 상태, 조작 방법은 방문객 필수 정보로 유지.
- `src/styles/tokens.css`: 신규 소개 문구에서 기존 서브셋 폰트에 없던 한글 6자(`눕 볼 싶 킵 창 펴`)가 깨지지 않도록 `'IBM Plex Sans KR Full'` 온디맨드 폴백(`public/fonts/IBMPlexSansKR-*.woff2`)을 추가했으며, 홈·푸터는 기존 경량 서브셋 글리프 범위 안에 유지해 초기 전송량 증가를 막았다.

---

## 4. 변경 전후 시각 검증 비교

로컬 프로덕션 빌드(`vite preview`)를 실제 Chrome 브라우저에서 열어 변경 전(`docs/identity-continuity/before/`)과 변경 후(`docs/identity-continuity/after/`)를 촬영·육안 대조했다.

- **Hero 보존**: [변경 전](identity-continuity/before/home-hero.jpg) · [변경 후](identity-continuity/after/home-hero.jpg)
- **메인 Fluid→Paper 전환**: [변경 전](identity-continuity/before/home-bridge.jpg) · [변경 후](identity-continuity/after/home-bridge.jpg) · [모바일](identity-continuity/after/home-bridge-mobile.jpg)
- **메인 하단 (컬렉션→동아리 소개)**: [변경 전](identity-continuity/before/home-collective.jpg) · [변경 후](identity-continuity/after/home-collective.jpg)
- **동아리 소개 전체**: [변경 전](identity-continuity/before/about-full.jpg) · [변경 후 데스크톱](identity-continuity/after/about-full.jpg) · [변경 후 태블릿](identity-continuity/after/about-tablet.jpg) · [변경 후 모바일](identity-continuity/after/about-mobile.jpg)
- **3단 접이식 팸플릿**: [펼침](identity-continuity/after/about-pamphlet-open.jpg) · [접힘](identity-continuity/after/about-pamphlet-folded.jpg)
- **작품 기록(아카이브)**: [변경 전](identity-continuity/before/archive.jpg) · [변경 후](identity-continuity/after/archive.jpg) · [모바일](identity-continuity/after/archive-mobile.jpg)
- **개별 작품 상세**: [상단](identity-continuity/after/detail-bingsu.jpg) · [하단 전환](identity-continuity/after/detail-bingsu-bottom.jpg)
- **푸터**: [변경 전](identity-continuity/before/footer.jpg) · [변경 후](identity-continuity/after/footer.jpg)
- **폴백 환경**: [WebGL 차단 홈](identity-continuity/after/webgl-off-home.jpg) · [WebGL 차단 소개](identity-continuity/after/webgl-off-about.jpg) · [모션 감소 홈](identity-continuity/after/reduced-motion-home.jpg) · [모션 감소 소개](identity-continuity/after/reduced-motion-about.jpg)

1차 촬영 검수에서 발견한 5가지 시각적 결함(Hero 하단 전환 리본 높이 과다, 홈 ACT V / 소개 ACT IV 리본의 사각 잘림 및 텍스트 겹침, 상세 하단 리본의 수직 잘림, 소개/아카이브 콜라주 리본 좌우 직선 경계, 전체 페이지 캡처 시 지연 로드된 하단 포스터 누락)은 파노라마 비율(8.5:1~10:1) 재렌더링, `width: max(102%, ...); height: auto;` 적용, 좌우 광학 페더 마스크, 소개 페이지 즉시 로딩 조정으로 모두 수정하고 2차·3차 재촬영으로 확인했다.

---

## 5. 자동화 테스트 및 검증 결과

`tests/browser.mjs`에 `OUT_DIR` 환경변수 지원을 추가해 기존 `docs/expansion/` 산출물을 보존하면서 이번 검증 결과를 `docs/identity-continuity/verification/`에 기록했다. 기존 테스트 코드의 검증 목적과 어설션은 수정 없이 모두 통과했다.

| 검증 항목 | 명령 / 대상 | 결과 |
| --- | --- | --- |
| 타입 검사 · 린트 · 빌드 | `npm run typecheck && npm run lint && npm run build` | 통과 (오류 0건) |
| 프레임 예산 단위 테스트 | `npm test` (`tests/controller.mjs`) | 통과 |
| Chrome 레이아웃 매트릭스 | `tests/layout.mjs` (Chrome 159, 11경로 × 23해상도 = 253조합 + 픽스처 0~50 + 404) | **253/253 통과, 오류 0건** ([chrome.json](identity-continuity/verification/chrome.json)) |
| WebKit 레이아웃 매트릭스 | `ENGINE=webkit tests/layout.mjs` (WebKit 27.2, 253조합) | **253/253 통과, 오류 0건** ([webkit.json](identity-continuity/verification/webkit.json)) |
| Firefox 레이아웃 매트릭스 | `ENGINE=firefox tests/layout.mjs` (Firefox 159, 253조합) | **253/253 통과, 오류 0건** ([firefox.json](identity-continuity/verification/firefox.json)) |
| 전시 확장·필터·상세 회귀 | `tests/expansion.mjs` (8개 작품, 상태 4필터, 제작자 필터, 정렬, 목록형, 히스토리, 14장 스크린샷, 관련 작품) | 통과 |
| 레지스트리 10개 단위 분할 | `tests/registry.mjs` (9·10·11편 주입, 11편부터 전환 탭 표시, 검색·직접 URL) | 통과 |
| Hero 터치 물리 | `tests/touch.mjs` (1180px, 390px 리본 드래그·탭·복원) | 통과 ([motion.json](identity-continuity/verification/motion.json)) |
| 사용자 경로 통합 테스트 | `tests/journeys.mjs` (모바일 팬, 라이트박스 초점, 화면 회전, 아카이브 복원, 저속 네트워크, 4회 왕복 누수, `?nohero=1`, `?nowater=1`, 소개 클레이·팸플릿, WebGL 컨텍스트 손실/복구, 모션 감소, WebGL 차단) | 통과, 콘솔/페이지 오류 0건 ([journeys.json](identity-continuity/verification/journeys.json)) |
| 61초 성능 측정 | `tests/performance.mjs` (로컬 Chrome 1180×820 DPR 2, 3,658프레임) | 중앙값 **59.88 fps**, P95 **16.8 ms**, 긴 작업 **0건**, drawCalls **11**, qualityTier **high** ([performance.json](identity-continuity/verification/performance.json)) |

### 미검증 범위
- 실제 물리 스마트폰/태블릿 단말기 및 실제 모바일 네트워크 환경 측정은 수행하지 않았으며, 로컬 macOS Playwright(Chrome·WebKit·Firefox) 에뮬레이션 기준으로 확인했다.
- 외부 배포된 개별 게임 서버(`*.chatgpt.site`, `*.onrender.com`, `flossseojun.github.io`, `asterism.quadraj.com`)의 실시간 게임 플레이는 이번 작업 범위(기존 작품 미수정)에 해당하지 않아 재실행하지 않았고, 상세 페이지의 링크 주소 무결성만 자동 검증했다.
