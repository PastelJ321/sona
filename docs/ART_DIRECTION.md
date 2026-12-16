# SONA Creative Direction 3.0 — Art Direction Document

**Concept**: `RESONANT MATTER — THE COLOUR OF MATTER`  
**Target**: 양일고등학교 코딩동아리 SONA (`https://sona.quadraj.com`)  
**Baseline Commit Audited**: `81693bf254ac5c93d4887c668ff97fd4e696b22a`

---

## 1. Baseline Visual Audit (Pre-3.0 Diagnosis)

기존 사이트를 로컬 서버(`http://127.0.0.1:5173/`)에서 Desktop(`1440×900`, `1920×1080`), Tablet(`1024×768`, `834×1194`), Mobile(`390×844`, `360×800`) 및 전 라우트(`/`, `/works/seojun-arcade`, `/works/asterism-write`, `/archive`, `/about`)로 실행·캡처하고 흑백 명도 검사를 수행한 결과, 다음 8가지 핵심 결함을 확인했다.

1. **명도 구조 붕괴 및 실루엣 소실 (Grayscale Audit Failure)**
   - Hero 흑백 변환 시 하늘(~82% 명도), 수면(~84%), 주 조형물(~88%), 중앙 구체(~95%)가 모두 유사한 고명도 영역에 몰려 조형물의 외곽선이 배경에 녹아 사라진다.
   - Asterism Write 구간은 3D 배경 전체가 85% 균일 회색으로 무너져 조형물이 거의 식별되지 않는다.
2. **플라스틱화된 재질 표현**
   - `sculpturalCeramicPrimary`에 `metalness: 0.06`, `clearcoat: 0.42`, `iridescence: 0.32`, `sheen: 0.52`가 동시에 중첩되어 석재·세라믹이 아닌 진주빛 플라스틱으로 보인다.
   - `opticalCrystalLens`는 `transmission`, `thickness`, `ior`가 설정되지 않은 채 `iridescence: 1.0`, `clearcoat: 1.0`만 적용되어 불투명한 흰색 탁구공처럼 렌더링된다.
3. **실시간 그림자 부재 및 수면 접촉감 결여**
   - `renderer.shadowMap.enabled = false` 상태이며 아치가 너무 가늘고 수면이 지나치게 밝아 조형물이 물에서 솟아난 것이 아니라 파스텔 평면 위에 떠 있는 것처럼 보인다.
4. **평면 반사 계단 현상 (Jagged Reflection Aliasing)**
   - 저해상도(`512×288`, 미샘플링) 평면 반사 타깃 때문에 특히 Tablet Portrait(`834×1194`)과 Mobile(`390×844`, `360×800`)에서 검은 금속 링 반사가 심한 톱니 픽셀 블록으로 깨지며 `SONA` 타이포 뒤를 오염시킨다.
5. **가짜 TV 모니터로 보이는 3D 전시 플레이트**
   - `plateMesh + backGlass + railLeft/Right + top/bottomBar` 조합이 실제 렌더링에서 흰색 LED 베젤이 빛나는 공중 부양 TV 모니터처럼 보이며, 그 위로 흰색 구체가 웹캠처럼 삐져나와 조형미를 해친다.
6. **경쟁하는 RGB/네온 조명과 환경맵 급전환**
   - `StudioEnvironment.ts`의 `chromatic` 모드가 핑크(`#ff5fa8`), 민트(`#4ef2c6`), 노랑(`#ffd23f`) 패널을 세 방향에서 동시에 투사해 게임 스크린샷 자체의 다채로운 색과 충돌한다.
   - 스크롤 임곗값(`arcadeMood > 0.42`, `asterismMood > 0.45`)에서 PMREM 환경맵이 한 프레임에 뚝 끊겨 전환된다.
7. **파스텔 혼합 및 서브페이지 이질감**
   - `/about`, `/archive`, `/works/*`의 `SonaWaveCanvas` 스트립이 흐릿한 분홍·파랑 파스텔 막대처럼 보이고, Footer 상단의 무지개 파스텔 선이 다크 네이비 콜로폰과 충돌한다.
8. **태블릿·모바일 구도 붕괴**
   - `834×1194`, `390×844`, `360×800` Hero에서 상단 40~45%가 빈 파스텔 하늘로 비고 조형물이 하단에 뭉개지며, Mobile Arcade에서는 하단 불투명 패널이 3D 모니터 하단과 수면 반사를 잘라먹는다.

---

## 2. Exploratory Creative Directions (3 Substantive Candidates)

단순 색 변경이 아닌 실루엣·공간·재질·조명·색채·정보 구조가 본질적으로 다른 3개의 스타일 프레임을 생성·비교했다.

### Direction A — *Mineral Architecture*
- **실루엣 & 공간**: Tadao Ando와 Six N. Five에서 착안한 묵직한 사각·사선 석회암(`#EDE7DA`)과 검은 현무암(`#41494B`) 모놀리스, 내부 홈의 브론즈 슬릿(`#D69A45`), 깊은 페트롤-슬레이트 수면(`#193B49`).
- **장점**: 압도적인 물질적 중량감, 완벽한 흑백 명도 대비, 깊은 수면 접촉 그림자.
- **한계**: 직육면체 위주 실루엣이 다소 정적이고 건축 모형에 치우쳐 SONA의 '파동·공명(Resonant)' 및 키네틱 인터랙션 정체성을 표현하기에 경직되어 있다.

### Direction B — *Chromatic Optics*
- **실루엣 & 공간**: 미드나잇 코발트-옵시디언(`#101A21` → `#18264D`) 어두운 갤러리 수면 위, 곡선 브러시드 티타늄 캔틸레버 리브들이 두꺼운 캐스트 광학 유리 렌즈와 따뜻한 앰버-버밀리언 내부 광원(`#D69A45` / `#C94F40`)을 감싸는 구조.
- **장점**: 독창적이고 즉시 각인되는 곡선 리브 실루엣, 빛의 굴절과 내부 발광을 통한 품격 있는 고채도 통제, 역동적인 키네틱 에너지.
- **한계**: 사이트 전체를 어두운 실내 챔버로 고정하면 무조건적인 다크모드로 회귀해 낮과 밤, 절제와 폭발의 드라마틱한 장면 대비(Act I → III → IV)를 잃는다.

### Direction C — *Resonant Matter (Dual-Face Lithic-Optical Synthesis)* — **SELECTED**
- **실루엣 & 공간**: 열린 수평선 위 깊은 페트롤-슬레이트 수면(`#193B49`)에서 솟아오르는 **비대칭 분할 곡면 광물 크레센트 쉘**과 계단형 절개 리베이트, 그리고 중앙 개구부에 떠 있는 **다각 베벨 캐스트 광학 유리 프리즘**.
- **본질적 혁신 (외부 vs 내부의 이중 물질성)**:
  - **외피(Exterior)**: 무광 웜 미네랄 석회암/포슬린(`#EAE2D3`) — 자연광과 실제 방향성 그림자(`PCFSoftShadowMap`)를 받아 건축적 깊이를 만든다.
  - **절단면(Cut Rebate)**: 방향성 브러시드 티타늄(`#B2B8BA`) — 시점과 빛의 각도에 따라 이방성(anisotropic) 하이라이트가 미끄러진다.
  - **내벽 & 내부 리브(Interior Cavity & 6 Articulated Lamellae)**: 깊은 양극산화 페트롤-코발트 금속(`#193B49` → `#2854C5`) — Hero에서는 틈 사이로 절제되어 보이다가, 스크롤에 따라 쉘이 좌우로 전개되면서 숨겨져 있던 고채도 내부 구조와 앰버 광학 코어(Direction B의 미학)를 공간 전체로 해방시킨다!
- **선정 이유**:
  1. **흑백 실루엣·명도 구조 완벽 해결**: 밝은 웜 미네랄 쉘(`L* ≈ 88`)이 깊은 페트롤 수면(`L* ≈ 24`)과 차가운 빙하 미스트 하늘(`L* ≈ 72`) 사이에서 강력한 입체 실루엣과 실제 그림자를 형성한다.
  2. **단일 세계의 다층적 색채 서사**: Direction A의 자연광 석재 중량감(Act I, IV)과 Direction B의 미드나잇 코발트·앰버 광학 드라마(Act III)를 단 하나의 조형 언어로 완벽하게 통합한다.
  3. **색채가 '입혀지는' 것이 아니라 '드러나는' 구조**: 쉘이 열리고 내부 라멜라가 회전할 때 숨겨져 있던 코발트 내벽과 앰버 굴절광이 물리적 인과관계를 갖고 나타난다.
  4. **기존 SONA 자산의 진정한 계승**: GPU PDE 파동 시뮬레이션, 실시간 평면 반사, 스프링 물리, 실제 작품 데이터와 한국어 에디토리얼 정체성을 훼손 없이 한 차원 높게 승화한다.

---

## 3. Sculptural World & Exhibition Architecture

### 3.1 Unified 3D Sculpture (`ResonantMatterSculpture.ts`)
- **Custom Parametric Geometry**: `Parallel Transport Frame`(Frenet 플립 없음) + 가변 단면 프로파일 + 다중 Material Group(외부 석재 / 절단 티타늄 베벨 / 내부 코발트 캐비티)으로 설계된 2개의 대형 비대칭 크레센트 쉘.
- **6 Articulated Kinetic Lamellae**: 쉘 내부 곡률을 따라 배치된 6개의 정밀 베벨 금속 라멜라. 포인터 속도와 클릭 임펄스에 위상차를 두고 연쇄 반응(Carlos Cruz-Diez *Physichromie* 원리).
- **True Optical Cast-Glass Prism Core**: 12면 베벨 렌티큘러 프리즘(`transmission: 0.94`, `ior: 1.52`, `thickness: 1.45`, `dispersion: 0.34`, 흡수 색조)과 그 내부에 부유하는 조각된 앰버-코퍼 공명 커널.
- **Waterline Monolith Plinth & Real Shadows**: 두 쉘의 기둥이 수면 아래까지 견고하게 잠기고, `PCFSoftShadowMap`으로 쉘 상호 간·수면 위 실제 그림자와 접촉 오클루전을 형성한다.

### 3.2 Re-engineered Project Exhibition (Removing the Fake TV Monitor)
- 기존 `ResonantMonument` 내부의 직사각형 `plateMesh`, `backGlass`, `railLeft/Right`, `top/bottomBar`를 **완전 폐기**한다.
- 3D 캔버스는 오직 순수한 조형 공간(분할 크레센트 쉘, 내부 라멜라, 광학 프리즘, 반사 수면)만을 표현한다.
- 실제 작품 스크린샷(`서준이네 오락실`, `Asterism Write`)은 열린 3D 조형 공간과 전경·후경 깊이 관계를 이루는 **무프레임 에디토리얼 갤러리 플레이트(Exhibition Plate)**로 배치한다:
  - 원화 해상도와 색채를 100% 보존(과도한 블룸·굴절·왜곡 금지).
  - 화면 탭 전환 시 3D 조형물의 공명 임펄스·라멜라 파동·코어 광원 미세 변화와 동기화된 곡면 파면 리빌(`WaveRevealImage`) 실행.
  - 클릭 시 상세 페이지(`/works/:slug`)로 View Transition 공유 요소 모프 진입, 또는 인라인 원화 확대 라이트박스(Lightbox)로 고해상도 UI/PDF 필기 화면 정밀 확인 가능.

---

## 4. Typography & Editorial Graphic System

- **Typeface System**: 로컬 호스팅 `IBM Plex Sans KR`(400/500/600/700) + `IBM Plex Mono`(400–500) 유지(외부 폰트 의존·FOIT 없음, 한·영 조화 검증).
- **Editorial Discipline**:
  - 모든 둥근 장식 카드, 무의미한 알약 배지, 흐릿한 무지개 구분선 제거.
  - 1px 건축 헤어라인, 모노 인덱스 번호(`00`, `01`, `02`), 비대칭 2단 에디토리얼 그리드, `word-break: keep-all` + `text-wrap: balance`로 정교한 한국어 행간·줄바꿈 유지.
  - 타이포그래피 색채를 장면 상태와 동기화하되(Deep Ink `#101A21` ↔ Mineral Chalk `#F2EDE2`), 항상 WCAG AA(본문 ≥ 4.5:1, 대형 제목 ≥ 3:1)를 충족하고 스크롤 중 텍스트 깜빡임이 없도록 임계 히스테리시스를 적용한다.

---

## 5. Discarded Directions & Anti-Patterns

- **폐기 1**: 베이비 파스텔(복숭아·분홍·라벤더·하늘색) 전방위 혼합 하늘 및 수면.
- **폐기 2**: 세라믹 위 `clearcoat + sheen + iridescence` 동시 중첩(플라스틱 광택).
- **폐기 3**: 핑크·민트·노랑 3원색 RGB 네온 동시 조명(서준이네 오락실).
- **폐기 4**: 3D 씬 안의 직사각형 TV 모니터형 `plateMesh` 및 상단 흰색 구체 돌출.
- **폐기 5**: 전체 화면을 3중 파스텔 그라디언트 커튼으로 덮는 기존 `WaveTransition`.
- **폐기 6**: 서브페이지의 흐릿한 파스텔 리본 캔버스 및 Footer 상단 무지개 바.
