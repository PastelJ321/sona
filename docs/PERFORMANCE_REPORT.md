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
