# SONA — 양일고등학교 코딩동아리

**SONA — SIGNAL INTO FORM (Creative Direction 4.1)**

양일고등학교 코딩동아리 **소나(SONA)**의 공식 디지털 전시 공간(`https://sona.quadraj.com`)입니다.

광학 유리 리본과 맑은 낮빛 수면의 실시간 3D 그래픽, 실제 경첩축으로 접히고 펼쳐지는 종이 공예 전시물, 60Hz 스프링 물리 기반의 무광 클레이 오브젝트, 한국어 컷아웃·슬라이스·확장형 콜라주 타이포그래피, 그리고 데이터 기반 확장형 아카이브로 부원들의 실제 작품을 전시합니다.

## 등록 작품 (2026)

1. **서준이네 오락실** — `2학년 7반 염서준` (`https://flossseojun.github.io/`)
2. **Asterism Write** — `2학년 2반 안성주` (`https://asterism.quadraj.com/`, QuadraJ 연계 · `1.0.0-rc.1`)
3. **TIME THIEF · 시간도둑** — `2학년 7반 최예진` (`https://time-thief-uci2.onrender.com`, `v1.2.0`)
4. **DEAD HIDE** — `2학년 7반 최예진` (`https://dead-hide-1.onrender.com/`, `v1.8.0`)
5. [팍!빙수](https://snowbowl-bingsu-8dc029.gjmannn.chatgpt.site/) — `2학년 김은서` · 공개
6. [Beat Factory](https://beat-factory.gjmannn.chatgpt.site/) — `2학년 김은서` · 공개
7. [BEATLINE](https://neon-sekai-rhythm.gjmannn.chatgpt.site/) — `2학년 김은서` · 개발 중단 · 미완성 프로토타입
8. [RIFT SHIFT](https://astral-three-1030.gjmannn.chatgpt.site/) — `2학년 김은서` · 개발 중단 · 미완성 프로토타입

[전시 확장 화면과 검증 결과](docs/EXHIBITION_EXPANSION.md)

## 핵심 아키텍처

- **Scalable Project & Creator Registry (`src/data/creators.ts`, `src/data/projects/`)**: 제작자 레지스트리와 모듈형 작품 엔트리(`entries/*.ts`), `PresentationConfig` 기반 일반화 전시 시스템. 하드코딩 분기 없이 데이터 추가만으로 홈·아카이브·상세·내비게이션·푸터에 자동 반영되며 이미지가 없는 작품도 종이 타이포그래피 포스터(`PaperPosterFallback`)로 자동 전시됩니다.
- **Hinge-Based Paper Craft Engine (`src/components/craft/PaperExhibitionBox.tsx`, `PaperGalleryStage.tsx`)**: 4종의 서로 다른 물리 접힘/개봉 구조(`folding-box`, `accordion-spread`, `popup-diorama`, `collage-envelope`)와 4종의 종이 갤러리 전환(`paper-flip`, `poster-unfold`, `photo-slide`, `collage-slice`).
- **Tactile Clay & Editorial Collage (`src/components/craft/TactileClayToken.tsx`, `ClayStudioTray.tsx`, `KineticCollageHeading.tsx`, `ExpandingTypeBanner.tsx`)**: 60Hz `SpringValue` 스쿼시·스트레치·드래그 복원 무광 클레이, 단어 단위 컷아웃/슬라이스 한국어 타이포그래피, 스크롤 연동 문장 내 이미지 확장 아페처.
- **Interactive FLIP Archive (`src/components/ArchiveIndex.tsx`, `src/pages/ArchivePage.tsx`)**: 실시간 검색(작품명·제작자·태그·설명), 분야·제작자·연도 필터, 정렬, URL 쿼리 동기화, 전시형/목록형 보기 전환 및 FLIP 레이아웃 재배치 애니메이션.
- **Sunlit Fluid Hero & Optical Glass Ribbon (`src/studio/PlayfulCurrentStudio.ts`, `GlassRibbonSculpture.ts`, `SunlitWaterSurface.ts`, `WaveHeightfieldSim.ts`)**: 단일 패스 선형 HDR 평면 반사와 60Hz GPU Ping-Pong FBO 파동 시뮬레이션, 호 길이 기반 가변 폭·두께 유리 리본과 120Hz 변형 시뮬레이션(국소 포인터 변형·드래그 탄성 복원·파동 전달).
- **Optical Glass UI & Spatial Routing (`src/components/SiteNavigation.tsx`, `ProjectLightbox.tsx`, `src/lib/router.ts`)**: 다층 광학 글라스 내비게이션·확장 드로어·라이트박스, View Transitions API 공유 요소 전환 및 종이 접힘 폴백, 미등록 slug 404 처리.

## 진단 및 검증 플래그

프로덕션 UI에는 노출되지 않으며 URL 쿼리로만 동작합니다.

- `/?perf=1` — Hero 실시간 FPS / 프레임 타임 / Draw Calls / Triangles / DPR 텔레메트리
- `/?perf=1&tier=balanced` — high / balanced / lite 고정 비교
- `/?nowater=1` — 수면과 반사 제외
- `/?nohero=1` — Hero Independence Test (Hero 비활성화 상태 검증)
- `/?noripple=1` — Ripple Independence Test (파동 비활성화 상태 검증)
- `/archive?fixture=25` — 대량 작품(0~100개) 및 무이미지 포스터 확장성 픽스처 검증
- `/?fallback=1` — WebGL 미지원 기기별 WebP 폴백 검증
- `/?reduced=1` — `prefers-reduced-motion: reduce` 정적 경로 검증

## 문서 (`docs/`)

- [4.1 전후 비교 및 구현 기록](docs/CREATIVE_DIRECTION_4_1.md) · [화면 및 영상](docs/verification-4-1/index.html)
- [모바일·태블릿 검증](docs/MOBILE_TABLET_VERIFICATION.md) · [성능 측정](docs/PERFORMANCE_REPORT.md)
- [`docs/CREATIVE_DIRECTION_4.md`](docs/CREATIVE_DIRECTION_4.md) — Creative Direction 4.0 레퍼런스 연구, 색채·소재, 6계열 인터랙션 설계
- [`docs/PROJECT_REGISTRY_GUIDE.md`](docs/PROJECT_REGISTRY_GUIDE.md) — 신규 작품·제작자 등록 및 `PresentationConfig` 가이드
- [`docs/VERIFICATION_4.md`](docs/VERIFICATION_4.md) — 1~3차 시각 개선 사이클, 독립성·확장성·반응형·성능 검수 보고 및 시각 증거 목록
- *(이전 버전 문서는 역사적 기록으로 `docs/`에 보존되어 있습니다.)*

## 개발 및 빌드

```bash
npm install
npm run dev
npm run typecheck
npm run lint
npm run build
```

Cloudflare Pages 정적 배포용 `public/_redirects` 및 `public/_headers`를 유지합니다.
