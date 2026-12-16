# SONA Creative Direction 3.0 — Real-Time Rendering Architecture

> **Engine Overview**: Three.js (`0.187.0`) 기반 단일 통합 WebGL2 3D 스튜디오(`src/studio/ResonantWaveStudio.ts`). 하나의 WebGL 컨텍스트 위에서 60Hz 고정 스텝 GPU 파동 시뮬레이션, 멀티샘플 평면 반사, `PCFSoftShadowMap` 건축 그림자, `MeshPhysicalMaterial` 물리 투과 유리, 6역할 시네마틱 조명, 선형-sRGB/AgX 컬러 파이프라인, 적응형 품질 티어 및 Material Study 진단 랩을 통합 운영한다.

---

## 1. End-to-End Frame Pipeline

매 프레임(`requestAnimationFrame`)은 제로-할당(zero per-frame heap allocation) 구조로 다음 순서를 실행한다.

```
[Input & Scroll]
  PointerDynamics.update(dt) + ScrollChapters (smoothed)
        │
        ▼
[ChromaticDirector.update()] ──► Linear 3D FrameState (Sky, Water, 6 Lights, Materials, Exposure)
                             └──► Quantized OKLab DOM CSS Custom Properties (zero React setState)
        │
        ▼
[Pass 1: WaveHeightfieldSim.step(dt)]
  60Hz Fixed-Timestep Accumulator (max 3 substeps/frame)
  Ping-Pong HalfFloat RGBA FBO (192² / 128² / 96²)
  8-tap isotropic Laplacian + swept-segment Kelvin wake + PML sponge
  (Automatic CPU Float32 DataTexture fallback when HalfFloat FBO unsupported)
        │
        ▼
[Pass 2: Planar Reflection Pass]
  Mirrored reflectionCamera across y = -1.35 (with oblique-safe projection)
  WebGL2 Multisampled RenderTarget (4x MSAA on High, HalfFloatType)
  Note: Cast glass lens swaps to lightweight opaque optical proxy during reflection pass
        (prevents WebGL recursive transmission framebuffer feedback loop!)
        │
        ▼
[Pass 3: Main Scene Render (AgX / ACESFilmic Tone Mapping)]
  1. Linear Atmospheric Sky Cyclorama (with procedural film grain to eliminate 8-bit banding)
  2. ResonantMatterSculpture (real-time shadow casters & receivers + physical transmission glass)
  3. ResonantWaterSurface (reconstructed wave normals, Schlick Fresnel, HDR-clamped 9-tap tent
     reflection filter, linear horizon melt, Laplacian micro-caustics)
```

---

## 2. Geometry Craft (`src/studio/sculptures/ResonantMatterSculpture.ts`)

기존 `ResonantMonument.ts`와 3D 내부 모니터 박스(`plateMesh`/`backGlass`/`rail`/`bar`)를 완전 폐기하고, 순수 건축 설치미술 언어로 재설계했다.

- **Parallel Transport Frame (Bishop Frame) Multi-Material Vaulted Shells**:
  - 좌/우 주 크레센트 쉘은 단순 `ExtrudeGeometry`나 기본 도형 조합이 아니다. 호장 매개변수화된 3D 스플라인 곡선(`u ∈ [0, 1]`)을 따라 Frenet 꼬임 없는 Parallel Transport Frame을 계산하고, 가변 단면 프로파일(두꺼운 베이스에서 `u > 0.84` 매끄러운 첨단 테이퍼 + 45° 정밀 챔퍼 베벨)을 스윕하여 커스텀 `BufferGeometry`를 직접 생성한다.
  - **단일 메시 내 Multi-Material Group 분할**: 좌측 주 쉘 외벽은 무광 Honed Mineral Limestone, 우측 더 높은 카운터 쉘 외벽은 반광 Glazed Porcelain으로 구성하고, 양 쉘 모두 7점 세분화 브러시드 티타늄 챔퍼 플랜지(`segU: 84/88`)와 깊은 양극산화 페트롤-코발트 오목 내벽에 개별 `geometry.addGroup()` 머티리얼 인덱스를 부여했다. Cycle 3b에서 미세 관통이 발견된 하단 외곽 칼라를 제거해 모든 카메라 각도에서 0% 관통·순수 실루엣과 무광 석재 vs 유약 세라믹 대비를 달성했다.
- **4 Anchored Cantilevered Tapered Ribs**:
  - 떠다니는 잘린 링(Cycle 1에서 폐기) 대신 수면 아래로 단단히 뿌리내린 4개의 캔틸레버 곡선 리브(외측 2개 Brushed Titanium + 내측 2개 Anodized Petrol-Cobalt)를 가변 타원 단면 스윕으로 제작해 조형적 접지감과 시점 각도별 광학 대비를 구현했다.
- **64-Segment Smooth Bi-Convex Cast Optical Glass Lens & Centered Resonance Kernel**:
  - Cycle 1의 12면 저폴리 프리즘(디스코볼 아티팩트)과 Cycle 2–3의 과한 반전 굴절을 거쳐, 연속적 `32×64` 매끄러운 타원형 양면 볼록 캐스트 유리 렌즈(`ior: 1.24`, `transmission: 0.96`, `thickness: 0.42`, `dispersion: 0.22`)와 정중앙 구체 공명 코어(`r = 0.165`, `scale(1, 1, 0.92)`)로 완성했다.

---

## 3. Lighting, Shadows, Environment & Color Pipeline

### 3.1 Single Neutral High-Contrast Architectural PMREM (`StudioEnvironment.ts`)
- 기존 스크롤 임곗값마다 3개 환경맵을 순간 교체하던 구조(반사 튐 현상)를 폐기했다.
- 단 하나의 고대비 중립 건축 스튜디오 PMREM(넓은 주광 소프트박스, 저휘도 측광, 네거티브 필 블랙 플래그, 수평 반사 스트립)을 초기화 시 1회 생성하고, 스크롤·포인터에 따라 `scene.environmentIntensity`와 `scene.environmentRotation`을 연속 변조한다.

### 3.2 Six-Role Cinematic Lighting Rig
1. **Key Light** (`DirectionalLight`, `castShadow = true`): `PCFSoftShadowMap` (`1024²` High / `512²` Med / `0` Low), `shadow.normalBias = 0.025`, `shadow.radius = 2.6` — 석재 쉘·리브 간 실제 건축 자가그림자를 조각.
2. **Fill Light** (`DirectionalLight`): 그림자를 지우지 않고 어두운 면의 광물 기공 디테일만 보존하는 저강도 차가운 보조광.
3. **Rim Light** (`DirectionalLight`): 배경에서 조형물 실루엣과 티타늄 엣지를 분리하는 후측방 윤곽광.
4. **Bounce Light** (`DirectionalLight`, 하방 → 상방): 수면에서 석재 쉘 밑면으로 되튀어 오르는 간접 반사광 근사.
5. **Hemisphere Light**: 상부 대기(천정)와 하부 수면의 저주파 색온도 구배.
6. **Core Practical Accent Light** (`PointLight`): 조형물 중심 광학 챔버 내부에 배치되어, 쉘이 열릴 때 내부 금속 벽면을 실제로 비추는 물리적 발광원.

### 3.3 Color Management & Tone Mapping
- `renderer.outputColorSpace = THREE.SRGBColorSpace`.
- **데이터 텍스처 vs 컬러 텍스처 분리**: `MaterialLibrary`의 알베도 텍스처는 `THREE.SRGBColorSpace`, Normal/Roughness 데이터 맵은 `THREE.NoColorSpace`(Linear)로 명시 설정해 감마 이중 변환을 원천 차단.
- **AgX Filmic Tone Mapping 기본 채택**: `THREE.AgXToneMapping`을 기본으로 채택(URL 파라미터 `?tm=aces`로 `ACESFilmicToneMapping` 즉시 A/B 비교 가능). 고휘도 앰버·코발트 하이라이트가 백색으로 클리핑되거나 색조가 틀어지는 현상을 방지하고, 커스텀 `SKY_FRAG` 및 `WATER_FRAG` 말단에도 `#include <tonemapping_fragment>` + `#include <colorspace_fragment>`를 일관 적용했다.
- **HDR Firefly Anti-Aliasing (`ResonantWaterSurface.ts`)**: Cycle 1에서 발견된 수면 반사의 흰색 `'X'` 스페큘러 파이어플라이를 해결하기 위해, 반사 텍스처 샘플링 직전에 픽셀 휘도를 소프트 클램프(`sampleReflClamped`)한 뒤 9-tap tent 필터로 부드럽게 합성한다.

---

## 4. Adaptive Quality Tiers, Lifecycle & Recovery

| Tier | 진입 조건 / 동적 강등 | DPR 상한 | Wave FBO | Planar Reflection RT | Shadows |
|---|---|---|---|---|---|
| **High** | 데스크톱 기본 (`deviceClass === 'desktop'`) | `min(dpr, 1.75)` | `192 × 192` | `640 × 360` (WebGL2 `samples: 4`) | `1024 × 1024` `PCFSoftShadowMap` |
| **Medium** | 태블릿 기본 또는 High에서 프레임 타임 지속 악화 시 | `min(dpr, 1.4)` | `128 × 128` | `448 × 252` (`samples: 2`) | `512 × 512` `PCFSoftShadowMap` |
| **Low** | 모바일 기본 또는 저성능 강등 시 | `min(dpr, 1.2)` | `96 × 96` | `320 × 180` (`samples: 0`) | 비활성(방향성 음영·접촉 톤으로 조형 보존) |

- **시각 정체성 보존 원칙**: 품질 티어가 내려가더라도 5개 재질의 기본 색채, 6역할 조명 색온도, 분할 크레센트 실루엣, ChromaticDirector 팔레트는 절대 변형하거나 단순 단색 카드로 강등하지 않고, 오직 렌더 타깃 해상도·MSAA·그림자 맵 크기만 단계적으로 축소한다.
- **가시성 기반 정지(Visibility-Based Rendering)**: `IntersectionObserver`(3D 구간이 화면 밖으로 벗어남)와 `document.visibilitychange`(백그라운드 탭)가 `studio.setVisible(false)`를 호출해 `requestAnimationFrame` 루프를 완전히 중단한다.
- **컨텍스트 손실 복구 & 메모리 해제**: `webglcontextlost` / `webglcontextrestored` 리스너를 등록하고, `dispose()`에서 모든 Geometry, Material, Procedural Texture, PMREM, RenderTarget, WaveHeightfieldSim 리소스를 누수 없이 해제한다.
- **Diagnostic Lab Hooks (프로덕션 기본 UI에 미노출)**:
  - `?studio=material&light=neutral|warm|cool|chromatic|lowkey|directional&tm=agx|aces` — 5종 재질 비교 스튜디오(`MaterialStudyStage.ts`)
  - `?perf=1` — 실시간 `window.__SONA_STUDIO_STATS__` 텔레메트리 배지
  - `?fallback=1` — WebGL 미지원 정적 에디토리얼 폴백 강제 검수
  - `?reduced=1` — `prefers-reduced-motion: reduce` 경로 진단 검수
