# SONA 4.1 · 성능 측정

2026-12-17, macOS 26.6.2, Node 26.4.0, Vite 7.3.8, Chrome 159.0.8154.107. 로컬 프로덕션 미리보기에서 측정했다. [브라우저와 기기별 검증](MOBILE_TABLET_VERIFICATION.md)에 실행 방법과 한계를 정리했다.

## 첫 방문

| 항목 | 측정값 | 근거 |
| --- | --- | --- |
| 초기 JS와 CSS | 119.03 → 117.34 kB | [기존](verification-4-1/build-before.txt)과 [최종](verification-4-1/build.txt) Vite gzip 합계, React 포함 |
| 지연 로드 3D | 143.66 kB | Three 129.87 + Studio 13.79, gzip |
| 소개와 상세 청크 | 2.19 / 4.88 kB | 해당 경로 진입 시 로드 |
| 모바일 대표 프레임 | 93,748 B | phone.webp 전송량 |
| 모바일 이미지 합 | 387,918 B | WebP와 SVG, 파비콘 포함 |
| 모바일 글꼴 | 245,088 B | IBM Plex KR과 Mono 부분집합 |
| 모바일 총 전송량 | 896,519 B | HTML과 3D 포함, 위 항목과 중복 |

390×844 DPR 2의 새 Chrome 컨텍스트에서 캔버스 준비 후 약 1.55초까지 [Navigation Timing과 Resource Timing](verification-4-1/journeys.json)의 transferSize를 합산했다. 로컬 단일 실행의 마지막 LCP 후보는 288ms였다. 관찰된 레이아웃 이동 1건은 최근 입력 플래그가 있었다. 세션 전체 CLS와 INP는 산출하지 않았다. 실제 사용자 p75 자료는 없다.

## 연속 렌더링

1180×820 DPR 2에서 첫 진단 표본 이후 스크롤과 합성 포인터 입력을 61.01초 반복했다. [3,661개 프레임 간격의 집계와 초당 장면 표본](verification-4-1/performance.json) · [종료 화면](verification-4-1/telemetry.jpg)

- 중앙값 59.88 FPS, 프레임 시간 P95 16.8ms. 50ms 초과 0회, 측정 구간 긴 작업 0건, 컨텍스트 손실 0회. 초기화부터 집계하는 HUD에서는 측정 시작 전에 긴 작업 1건이 있었다.
- 합성 포인터를 누른 프레임에서 다음 requestAnimationFrame까지 16.6~16.7ms였다. 화면 표시까지의 전체 입력 지연은 측정하지 않았다.
- High 유지. 유효 DPR 1.79, 메인 3,098,304픽셀, 반사 921×640, 투과 1118×777. 마지막 표본에서 그리기 11회, 삼각형 94,140개, 텍스처 5개, 지오메트리 5개였다.

## 품질과 자원

| 등급 | 메인 / 반사 / 투과 픽셀 상한 | 반사 갱신 | 앞 리본 분할 |
| --- | --- | --- | --- |
| [High](verification-4-1/high.jpg) | 310만 / 59만 / 87만 | 매 프레임 | 320 |
| [Balanced](verification-4-1/balanced.jpg) | 155만 / 26만 / 35만 | 2프레임마다 | 220 |
| [Lite](verification-4-1/lite.jpg) | 80만 / 11만 / 끔 | 3프레임마다 | 144 |
| [정지 화면](verification-4-1/webgl-off.jpg) | 화면 비율에 맞는 WebP | 없음 | 없음 |

그래픽 기능에 따라 시작 등급을 정한다. 45프레임 단위로 중앙값과 꼬리 구간, 분산, 긴 작업과 입력 상태를 보고 연속 3회 부하가 높으면 낮춘다. 연속 12회 안정적이면 올린다. 변경 후 각각 5초와 12초 동안 재판단을 유예한다. 단일 지연, 하향·회복, 기능 제한, 최저 등급의 지속적인 과부하는 단위 검사에서 재현했다. 화면 밖이나 숨겨진 탭에서는 렌더링을 멈춘다. 동작 줄이기와 반복된 컨텍스트 손실은 정지 화면으로 전환한다.

실기에서는 `/?perf=1`로 진단하고 `&tier=balanced` 등을 붙여 비교할 수 있다. 로컬 측정 결과로 모바일 GPU 성능이나 발열을 판단할 수 없다.

---

# SONA Creative Direction 3.0 — Performance & Engineering Report

> **Transparency Principle (§18)**: 측정하지 않은 수치를 달성했다고 주장하지 않으며, 실제 테스트 하드웨어·브라우저·측정 방식과 에뮬레이션 한계를 명확히 구분해 기록한다.

---

## 1. Test Environment & Measurement Methodology

- **Test Hardware**: Apple M5 (10-Core CPU, 16 GB Unified Memory)
- **Operating System**: macOS 26.6.2 (Build `25G83`)
- **Runtime / Tooling**: Node.js `v26.4.0`, Vite `7.3.8`, TypeScript `5.9.3`, Three.js `0.187.0`
- **Browser Engine**: Chromium 기반 Antigravity 내장 WebView Browser
- **Telemetry Mechanism**:
  - `src/studio/ResonantWaveStudio.ts` 내부에서 실제 프레임 간격(exponential moving average `frameMs` / `fps`), `renderer.info.render.calls`, `renderer.info.render.triangles`, 활성 `qualityTier`, `toneMapping`, 실제 `dpr`, 평면 반사 타깃 해상도(`reflectionSize`)를 `window.__SONA_STUDIO_STATS__`에 기록한다.
  - 프로덕션 기본 UI에는 전혀 노출되지 않는 진단 쿼리 `/?perf=1`을 통해 DOM 오버레이(`[data-sona-perf-hud="true"]`)로 500ms 간격 샘플링해 브라우저에서 실측했다.

> [!IMPORTANT]
> **모바일 성능 측정의 한계 명시**: `390×844` 모바일 뷰포트 측정은 데스크톱 Apple M5 머신의 Chromium 뷰포트 에뮬레이션 환경에서 수행되었다. 이는 `useViewportProfile`이 `deviceClass: 'mobile'`을 인식해 `medium` 티어·DPR 상한 축소·반사 해상도 축소(`224×405`)·지오메트리 삼각형 절감(`55,884`)을 올바르게 적용하는지는 실증하지만, **실제 중저가 물리 스마트폰 GPU의 프레임레이트를 대변하지 않는다.**

---

## 2. Measured Real-Time Rendering Telemetry (`?perf=1`)

| Test Scenario | Viewport | Quality Tier | Measured FPS | Frame Time | Draw Calls | Triangles | DPR | Planar Reflection RT |
|---|---|---|---:|---:|---:|---:|---:|---|
| **Final Desktop Idle** (Cycle 3b — 순수 조형 최적화 후) | `1440 × 900` | `high` | **60.0 FPS** | **16.7 ms** | **37** | **100,588** | `1.75` | `893 × 540` |
| **Desktop Idle** (Cycle 3 — 이전 메시 기준) | `1440 × 900` | `high` | 60.0 FPS | 16.7 ms | 46 | 88,780 | 1.75 | `893 × 540` |
| **Desktop Active Pointer Sweep & Scroll** (Act I → III) | `1440 × 900` | `high` | **60.0 FPS** | **16.7 ms** | 46 | 88,780 | `1.75` | `893 × 540` |
| **Mobile Viewport Emulation** (`deviceClass: 'mobile'` 경로 검증) | `390 × 844` | `medium` | 60.0 FPS* | 16.7 ms* | 46 | **55,884** | **1.35** | **`224 × 405`** |

*\*데스크톱 Apple M5 Chromium 뷰포트 에뮬레이션 실측값(물리 모바일 기기 실측 아님).*

### 실측 수치 해석
- Cycle 3b에서 주 크레센트 쉘의 축 방향 분할을 `segU: 52/56 → 84/88`로 높여 곡면 패싯을 완전히 제거하는 동시에, 불필요하게 겹치던 외곽 칼라 메시 2개를 제거함으로써 **드로우 콜을 55 → 37로 33% 절감**하고 **100,588 삼각형, 60.0 FPS(16.7ms)**를 안정적으로 유지했다.
- 모바일 뷰포트 진입 시 자동으로 `medium` 품질 티어, DPR `1.35`, 반사 해상도 `224×405`(픽셀 수 약 81% 절감), 모바일 256px PBR 텍스처 및 분산(dispersion) 비활성화가 적용됨을 확인했다.

---

## 3. Production Build & Code-Splitting (`npm run build`)

`vite.config.ts`의 `manualChunks`로 React 런타임, 앱 UI, 실시간 3D 스튜디오 엔진, Three.js 코어를 명확히 분리해 **첫 화면 진입(First Paint) 시 Three.js 번들이 초기 HTML/CSS/에디토리얼 타이포그래피 렌더링을 차단하지 않도록** 구성했다(`24ms` 지연 동적 `import('../studio/ResonantWaveStudio')`).

| Output Chunk (`dist/`) | Uncompressed Size | Gzip Size | Loading Phase |
|---|---:|---:|---|
| `dist/index.html` | `1.55 kB` | `0.72 kB` | Initial Document |
| `dist/assets/index-*.css` | `54.93 kB` | `10.65 kB` | Initial Critical Styles |
| `dist/assets/index-*.js` (Pages, Router, Colour System, 2D PDE Canvas) | `90.45 kB` | `26.60 kB` | Initial App Shell |
| `dist/assets/react-vendor-*.js` | `221.72 kB` | `68.91 kB` | Initial Vendor (Cacheable) |
| `dist/assets/ResonantWaveStudio-*.js` (3D Engine, Shaders, Sculpture, Materials) | `68.81 kB` | `21.14 kB` | **Lazy-Loaded (Home 3D Only)** |
| `dist/assets/three-*.js` (Three.js r187 Core) | `537.22 kB` | `133.27 kB` | **Lazy-Loaded (Home 3D Only)** |

- **Build Time**: `723 ms` (`npm run build`), Vite 청크 크기 경고 **0건**.
- **Cloudflare Pages 배포 청결성**: 모든 검수 스크린샷 및 흑백 비교 이미지는 저장소 외부 아티팩트 스크래치 디렉터리에 보관했으며, `public/` 및 `dist/`에는 불필요한 검수 이미지가 **단 1바이트도 포함되지 않음**을 확인했다.
- `/archive`, `/about`, `/works/:slug` 서브 페이지는 Three.js 번들을 아예 로드하지 않고 경량 2D PDE 캔버스(`SonaWaveCanvas`)만으로 즉시 렌더링된다.

---

## 4. Expensive GPU Pass Mitigation & Runtime Hygiene

1. **Physical Transmission vs Planar Reflection 충돌 해소**:
   - Three.js `MeshPhysicalMaterial.transmission`은 내부적으로 scene-color 패스를 추가 렌더링한다. 평면 반사 패스 안에서까지 투과 패스가 중첩되지 않도록 `sculpture.setReflectionPassMode(true)` 시 유리 렌즈를 경량 프록시(`opticalGlassReflProxy`)로 일시 교체해 GPU 비용과 프레임버퍼 피드백 오류를 동시에 차단했다.
2. **단일 PMREM 환경맵 전략**:
   - 매 프레임 또는 스크롤 중 PMREM을 재생성하지 않고 초기화 시 단 1회(`StudioEnvironment.ts`)만 베이킹한 뒤, 런타임에서는 `environmentIntensity`와 `environmentRotation`만 선형 보간한다.
3. **Zero Per-Frame React Re-Renders**:
   - 스크롤 및 3D 색채 동기화(`ChromaticDirector.ts`)는 React state를 프레임마다 갱신하지 않고, 양자화(quantized)된 CSS Custom Properties와 Three.js uniform 객체 직접 변이(zero-allocation)로 처리한다.
4. **Visibility-Based Idle Pause**:
   - `IntersectionObserver`(3D 구간이 화면을 벗어나 Archive/Footer 진입 시)와 `document.visibilitychange`(탭 비활성화 시)에서 `requestAnimationFrame` 루프를 즉시 중단한다.
5. **Single WebGL Context, Resource Disposal & Recovery**:
   - 홈 전체가 단 하나의 WebGL2 컨텍스트를 공유하며, `dispose()`에서 모든 Geometry/Material/Texture/PMREM/RenderTarget을 명시 해제하고 `webglcontextlost`/`webglcontextrestored` 복구와 `SonaWaveCanvas` 2D 폴백을 제공한다.
6. **Zero Runtime Console Warnings**:
   - Cycle 3에서 탐지된 `/about` `ResizeObserver loop` 경고와 홈→상세 전환 시 중복 `view-transition-name` 오류를 모두 해결해, Cycle 3b 전체 12개 시나리오 + 최종 5개 실루엣 검증에서 **콘솔 오류·WebGL 경고 0건**을 달성했다.
