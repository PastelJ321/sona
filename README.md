# SONA — 양일고등학교 코딩동아리

**SONA — RESONANT MATTER (Creative Direction 3.0)**

양일고등학교 코딩동아리 **소나(SONA)**의 공식 웹사이트(`https://sona.quadraj.com`)입니다.  
**RESONANT MATTER — THE COLOUR OF MATTER** 크리에이티브 디렉션 아래, 실시간 3D 건축 조형, 물리 기반 재질(석재·유약 세라믹·브러시드 티타늄·양극산화 코발트·캐스트 광학 유리), GPU 파동 시뮬레이션, 영화적 6역할 조명, 선형-OKLab 통합 색채 연출, 그리고 에디토리얼 타이포그래피로 부원들의 실제 작품을 전시하고 기록합니다.

## 등록 작품

1. **서준이네 오락실** — 제작: 염서준 (`https://flossseojun.github.io/`)
2. **Asterism Write** — 제작: 안성주 (`https://asterism.quadraj.com/`, QuadraJ 연계 · `1.0.0-rc.1`)

## 핵심 아키텍처

- **Unified Sculptural System (`src/studio/sculptures/ResonantMatterSculpture.ts`)**: Parallel Transport Frame 기반 가변 단면 다중 재질 분할 크레센트 쉘(좌측 무광 라임스톤 / 우측 유광 포슬린 외벽, 7점 정밀 분할 티타늄 플랜지, 양극산화 코발트 오목 내벽), 수면에 뿌리내린 4개 캔틸레버 라멜라, 64분할 양면 볼록 캐스트 광학 유리 렌즈와 중앙 구체 공명 코어
- **Tactile PBR Material Library (`src/studio/MaterialLibrary.ts`)**: 512px 다중 스케일 절차적 광물·세라믹·브러시드 금속 텍스처(`SRGBColorSpace` vs `NoColorSpace` 분리), 물리 투과(`transmission`, `ior: 1.24`, `thickness: 0.42`, `dispersion`) 및 반사 패스 전용 프록시
- **Real-Time Rendering & Lighting (`src/studio/ResonantWaveStudio.ts`, `src/studio/StudioEnvironment.ts`)**: `AgXToneMapping`, `PCFSoftShadowMap` 실시간 자가그림자, 단일 고대비 건축 스튜디오 PMREM, 6역할 조명(Key/Fill/Rim/Bounce/Hemi/Core Practical), 적응형 품질 티어(High/Medium/Low)
- **GPU Wavefield & Planar Reflection (`src/studio/WaveHeightfieldSim.ts`, `src/studio/ResonantWaterSurface.ts`)**: 60Hz 고정 스텝 Ping-Pong HalfFloat FBO 2D 감쇠 파동 방정식(8-tap 등방성 라플라시안 + 켈빈 웨이크 + CPU Float32 자동 폴백) 및 HDR 파이어플라이 클램프 + 9-tap tent 필터 멀티샘플 평면 반사
- **Master Colour Architecture (`src/design/colourSystem.ts`, `src/design/scenePalettes.ts`, `src/studio/ChromaticDirector.ts`)**: 선형 3D 광량/재질 보간과 OKLab 지각 균일 DOM 토큰 동기화, Display-P3 점진적 향상 및 sRGB 안정 폴백
- **Physical Interaction & Spatial Continuity (`src/studio/SpringPhysics.ts`, `src/motion/SignalMotion.ts`, `src/lib/router.ts`, `src/components/ProjectLightbox.tsx`)**: 3질량 포인터·드래그 관성 물리, View Transitions API 공유 요소 전환 + 광학 디졸브 폴백, 원화 풀해상도 라이트박스, `prefers-reduced-motion` 및 WebGL 폴백(`src/components/SonaWaveCanvas.tsx`)

## 진단 및 스튜디오 검증 플래그

기본 프로덕션 UI에는 노출되지 않으며, URL 쿼리로만 활성화됩니다.

- `/?studio=material&light=neutral|warm|cool|chromatic|lowkey|directional&tm=agx|aces` — 5종 재질·6종 조명·AgX/ACES 비교 랩
- `/?perf=1` — 실시간 FPS / 프레임 타임 / 드로우 콜 / 삼각형 수 / 품질 티어 / DPR 텔레메트리
- `/?fallback=1` — WebGL 미지원 정적 에디토리얼 폴백 확인
- `/?reduced=1` — `prefers-reduced-motion: reduce` 동일 경로 시각 검증

## 문서 (`docs/`)

- [`docs/REFERENCE_STUDY.md`](docs/REFERENCE_STUDY.md) — 라이브 웹 레퍼런스, 크리에이터 인터뷰 및 현대 예술·CGI 색채 연구
- [`docs/ART_DIRECTION.md`](docs/ART_DIRECTION.md) — 3개 크리에이티브 방향 탐색 및 최종 아트 디렉션 선정 근거
- [`docs/COLOUR_SCRIPT.md`](docs/COLOUR_SCRIPT.md) — 장면별 Colour Script, 명도·채도 위계 및 전환 안무
- [`docs/MATERIAL_STUDY.md`](docs/MATERIAL_STUDY.md) — 5종 촉각 재질 설계, 6종 조명 비교 및 AgX vs ACES 분석
- [`docs/MOTION_DESIGN.md`](docs/MOTION_DESIGN.md) — 5계층 모션 언어, 3질량 포인터 물리 및 공간 라우트 전환
- [`docs/RENDERING_ARCHITECTURE.md`](docs/RENDERING_ARCHITECTURE.md) — 프레임 파이프라인, 기하·조명·반사·품질 티어 설계
- [`docs/PERFORMANCE_REPORT.md`](docs/PERFORMANCE_REPORT.md) — 실측 렌더링 텔레메트리, 번들 크기 및 테스트 환경 한계
- [`docs/CREATIVE_DIRECTION_3_REPORT.md`](docs/CREATIVE_DIRECTION_3_REPORT.md) — Creative Direction 3.0 종합 보고서 및 1~3차 시각 검수 로그

## 개발 및 빌드

```bash
npm install
npm run dev
npm run typecheck
npm run lint
npm run build
```

Cloudflare Pages 정적 배포용 `public/_redirects` 및 `public/_headers`가 포함되어 있습니다.
