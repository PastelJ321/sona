# SONA Creative Direction 3.0 — Motion & Interaction Design System

> **Core Thesis — INPUT AS MATERIAL**: 움직임은 요소를 장식하기 위해 덧붙이는 CSS 애니메이션이 아니다. SONA의 모든 모션은 물질의 질량(석재·티타늄·광학 유리·수면)과 빛의 관성을 공유하는 단일 물리·안무 시스템에서 파생된다.

---

## 1. Five-Tier Motion Vocabulary

모든 애니메이션에 동일한 easing을 사용하지 않고, 역할과 물리적 질량에 따라 5개 계층을 엄격히 분리한다.

| Motion Layer | 담당 대상 | 물리 모델 / Easing & Duration | 핵심 소스 파일 |
|---|---|---|---|
| **1. Micro Motion** | 내비게이션 언더라인, 탭 인디케이터, 버튼 호버, 포커스 링, 라이트박스 닫기 | `cubic-bezier(0.22, 1, 0.36, 1)`, `180–280ms` (즉각·절도 있는 응답) | `src/styles/base.css`, `src/styles/pages.css` |
| **2. Tactile Motion** | 마그네틱 버튼(`useMagneticSignal`), 3계층 포인터 물리(`light`/`mid`/`heavy`), 드래그 관성(`dragYaw`/`dragSpread`), 클릭 파동 임펄스 | 감쇠 조화 스프링(`SpringValue`, `stiffness` 46–190, `damping` 13–18, `mass` 0.62–1.85) | `src/studio/SpringPhysics.ts`, `src/motion/SignalMotion.ts` |
| **3. Editorial Motion** | 1px 헤어라인 마스크 등장(`useSignalReveal`), `WaveRevealImage` 스캔 리빌, Bridge 스크롤 연동(`--bridge-p`), Archive Index ↔ Board 전환 | `IntersectionObserver` 단발 기하 언마스크 + 패시브 스크롤 CSS 변수(`--hero-scroll`, `--bridge-p`) | `src/motion/SignalMotion.ts`, `src/components/WaveRevealImage.tsx` |
| **4. Cinematic Motion** | Act I–VI 카메라 구도 이동, 분할 크레센트 쉘 개방(`spread`), 4개 캔틸레버 라멜라 부채꼴 전개, 광학 코어 호흡, 수면 60Hz 고정 스텝 PDE 파동 | 스크롤 진행도 + 프레임 독립 감쇠 보간(`1 - exp(-k * dt)`) + 60Hz 고정 스텝 어큐뮬레이터 | `src/studio/ResonantWaveStudio.ts`, `src/studio/sculptures/ResonantMatterSculpture.ts`, `src/studio/WaveHeightfieldSim.ts` |
| **5. Chromatic Motion** | 4대 색채 상태 전환 + State 05 Spectral Moment 펄스, 광원 색온도·강도·노출·재질 알베도·DOM 토큰 동기화 | 선형 3D 계단식 시차 보간(코어·내벽 선행 → 대기·배경 후행) + OKLab 지각 균일 DOM 양자화 동기화 | `src/studio/ChromaticDirector.ts`, `src/design/colourSystem.ts` |

---

## 2. Three-Mass Physical Interaction (`PointerDynamics`)

`src/studio/SpringPhysics.ts`는 포인터의 단순 위치 `(x, y)` 대신 **속도(`velX`, `velY`), 방향(`dirX`, `dirY`), 가속도(`acceleration`), 드래그 지속 시간(`dragDuration`), 누적 에너지(`energy`)**를 실시간 적분하고, 이를 **3개의 서로 다른 질량 계층**으로 분배한다.

1. **Heavy Mass — Split Limestone & Glazed Porcelain Shells** (`stiffness: 46, damping: 15, mass: 1.85`)
   - 가장 묵직하게 지연 추종하며, 수평 드래그(`dragYaw`, `dragSpread`) 시 좌우 석재 쉘이 물리적으로 벌어지며 내부 양극산화 코발트 금속 챔버를 드러낸다. 드래그를 놓으면(`endDrag`) 회전 여운 임펄스(`velX * 0.22`) 후 본래 평형점으로 천천히 복원된다.
2. **Medium Mass — Four Anchored Cantilever Titanium & Anodized Ribs** (`stiffness: 108, damping: 16, mass: 1.0`)
   - 석재 쉘과 광학 코어 사이에서 순차적 위상 차이를 두고 반응하며, 시점 각도가 바뀔 때 이방성 금속 하이라이트와 코발트 내부 반사광을 이동시킨다.
3. **Light Mass — Cast Optical Glass Lens & Resonance Kernel** (`stiffness: 190, damping: 18, mass: 0.62`)
   - 가장 민감하게 포인터와 클릭 임펄스에 반응한다. 빠른 포인터 이동이나 클릭 시 `energy` 스프링과 `spectralImpulse`가 짧은 광학적 반짝임과 코어 맥동을 만든다.

### 2.1 Continuous Swept-Segment Water Wakes & Click Resonance
- **포인터 이동**: 레이캐스터가 수면 평면(`y = -1.35`)과 교차한 이전 UV와 현재 UV를 선분으로 묶어 GPU PDE 셰이더(`evalWakeSegment`)에 전달한다. 점(circle)을 찍는 대신 전방 선수파(bow crest)와 후방 저압 골(trailing trough)을 지닌 연속적인 켈빈 파문을 조각한다.
- **클릭 인터랙션**: 빈 공간 클릭(드래그 이동 거리 `< 10px`이며 버튼/링크가 아닌 경우) 시 `triggerSurfaceRipple`로 강한 동심원 수면 파동 + `PointerDynamics.triggerClickImpulse` + `ChromaticDirector`의 짧은 `spectralImpulse`를 동시 발화해 입력이 공간 전체에 물리적 파문을 일으킨다.
- **터치 & 스크롤 공존**: 모바일/태블릿에서는 수직 스크롤을 절대 가로채지 않는다(`touch-action` 및 `dragStateRef` 방향 판별). 12px 이상 수평 의도가 명확할 때만 조형물 수평 드래그로 전환되며, 탭 시 부드러운 국소 파동만 발생한다.

---

## 3. Spatial Choreography Across Acts I–VI

스크롤을 강제로 잠그거나(scroll-hijacking) 가짜 로딩 바를 띄우지 않고, 네이티브 문서 스크롤의 기하적 진행도(`computeScrollChapters`)를 실시간 카메라·조형·조명·색채의 공통 타임라인으로 사용한다.

| Act | DOM 구간 | 카메라 & 조형 배치 (Desktop 기준) | 조형 변형 & 색채 안무 |
|---|---|---|---|
| **Act I — Presence** | Hero (`min-height: 100svh`) | 조형물 중앙(`x=0.04`), 카메라 `(0.0, 0.26, 6.28)` | 절제된 Mineral Daylight 속에서 좌우 쉘이 좁은 틈(`spread=0.22`)으로 닫혀 앰버 코어를 감싼다. 포인터·드래그 시 실시간 개방 및 파동 발생. |
| **Act II — Kinetic Threshold** | Bridge (`.chapter-bridge`) | 조형물 중앙 전진(`z` 근접), 카메라 앙각 변화 | 좌우 쉘이 본격적으로 전개(`spread` 증가)되며 대각선 스카이라이트 스윕과 깊은 Petrol Slate 교량 상태가 통과한다. |
| **Act III — Chromatic Resonance** | 서준이네 오락실 (`.chapter--arcade`) | 조형물 **좌측(`x=-1.94`)** 이동, 우측 무프레임 전시 플레이트와 완전 비충돌 프레이밍 | 쉘 개방 극대화(`spread=1.02`), 양극산화 코발트 내벽·앰버 코어가 주역으로 부상. 스크린샷 탭(`01`/`02`/`03`) 전환 시 `triggerProjectResonance`로 수면 파동과 미묘한 앰버-코퍼 색온도 변주가 동기화된다. |
| **Act IV — Optical Precision** | Asterism Write (`.chapter--asterism`) | 조형물 **우측(`x=+1.94`)** 이동, 좌측 전시 플레이트와 대칭 전환 | 조형물이 다시 정밀하게 수렴(`spread=0.44`)하며 찬 티타늄·글래시얼 블루 광학 렌즈·코발트 코어로 재편된다. 상단·하단 마스크 페더링으로 Act III→IV 경계선 없이 용해된다. |
| **Act V — Recomposition** | Home Archive (`#works`) & `/archive` | 따뜻한 미네랄 페이퍼(`#F1ECE2`) 지면이 대기 베일(`.chapter-archive-veil`) 뒤로 자연스럽게 부상 | WebGL 캔버스가 뷰포트를 벗어나면 `IntersectionObserver`가 렌더 루프를 자동 정지해 CPU/GPU 부하를 0으로 낮춘다. |
| **Act VI — Afterimage** | `SiteFooter` | Deep Ink(`#101A21`) 지면 + `ResonantFieldSignature` | 첫 장면의 분할 크레센트 기하와 앰버 광원을 2D 에디토리얼 시그니처로 재해석해 시각적 여운을 남긴다. |

- **역방향 및 고속 스크롤 안정성**: 모든 카메라·조형·색채 목표값은 누적 오차가 없는 순수 스크롤 함수로 매 프레임 계산되고 지수 감쇠(`1 - exp(-k * dt)`)로 수렴하므로, 빠르게 아래위로 스크롤하거나 `Home` 키로 단번에 복귀해도 상태가 꼬이거나 잔상이 남지 않는다.

---

## 4. Spatial Page Transitions & Route Continuity (`src/lib/router.ts`)

기존 타이머 기반 3중 그라디언트 전면 덮기 전환을 폐기하고, 목적지와 시각적 인과관계를 맺는 공간적 전환으로 재구축했다.

1. **Primary Path — Native View Transitions API (`document.startViewTransition`)**:
   - 홈 전시 플레이트나 `/archive`에서 프로젝트를 클릭할 때 `sharedSlug`를 동기 설정(`flushSync`)해 출발 이미지(`view-transition-name: project-plate-<slug>`)가 상세 페이지의 대표 스테이지 이미지로 직접 모핑·확장된다. (홈 하단 컴팩트 `ArchiveIndex`에는 중복 `view-transition-name`을 방지하기 위해 `sharedSlug={null}`을 명시한다.)
   - `popstate`(브라우저 뒤로/앞으로 가기)에도 View Transition과 **라우트별 스크롤 위치 복원(`scrollHistoryRef`)**을 결합했다.
2. **Fallback Path — Optical Aperture Dissolve (`WaveTransition.tsx`)**:
   - View Transitions API 미지원 브라우저에서는 목적지 색온도(`daylight` / `arcade` / `asterism` / `archive` / `about`)를 담은 극도로 절제된 140ms/170ms 광학 디졸브 베일로 전환한다.
3. **Rapid Navigation & Accessibility Safety**:
   - 시퀀스 카운터(`navSeqRef`)로 연타 클릭·빠른 재입력을 안전하게 취소/대체하고, 전환 완료 직후 `#main-content` 랜드마크로 포커스를 이동(`preventScroll: true`)한다.

---

## 5. `prefers-reduced-motion` Compliance

- `prefers-reduced-motion: reduce` 활성 시:
  - 3D 씬의 자동 호흡·지속 진동·포인터 패럴랙스·연속 파동 적분을 비활성화하고 정적이고 균형 잡힌 고해상도 건축 프레임을 렌더링한다.
  - 스크롤 시 조형물/카메라/색채 변화가 과도한 흔들림 없이 즉각·절제되게 전환되며, `useSignalReveal`은 초기부터 즉시 노출(`revealed = true`), `useMagneticSignal`은 비활성화, 라우트 전환은 View Transition 없이 즉각 교체된다.
