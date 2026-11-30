# SONA — 양일고등학교 코딩동아리

**SONA — RESONANT LIGHT**

양일고등학교 코딩동아리 **소나(SONA)**의 공식 웹사이트(`sona.quadraj.com`)입니다.  
실시간 GPU 파동 시뮬레이션(Wavefield)과 빛·반사·굴절을 중심으로 부원들의 작품을 전시하고 기록합니다.

## 등록 작품

1. **서준이네 오락실** — 제작: 염서준 (`https://flossseojun.github.io/`)
2. **Asterism Write** — 제작: 안성주 (`https://asterism.quadraj.com/`, QuadraJ 연계 · `1.0.0-rc.1`)

## 주요 기술 구성

- **GPU Wavefield Simulation (`src/studio/WaveHeightfieldSim.ts`)**: Ping-Pong FBO 기반 2D 감쇠 파동 방정식(Velocity-Verlet 8-tap isotropic Laplacian, HalfFloat 불가 시 Float32 `DataTexture` 자동 폴백)
- **Optical Water & Horizon (`src/studio/ResonantWaterSurface.ts`)**: 실시간 법선 재구성, Schlick Fresnel 반사, 제어된 색분산, Laplacian 기반 수중 커스틱스
- **Resonant Hero Form (`src/studio/sculptures/ResonantHeroForm.ts`)**: 3중 반투명 박막 간섭 광학 멤브레인 & 펄 코어
- **2D Wavefield Canvas (`src/components/SonaWaveCanvas.tsx`)**: `/about`, `/archive`, WebGL 폴백 환경에서 동일한 파동 방정식을 공유

## 개발 및 빌드

```bash
npm install
npm run dev
npm run typecheck
npm run lint
npm run build
```

Cloudflare Pages 정적 배포용 `public/_redirects` 및 `public/_headers`가 포함되어 있습니다.
