# SONA — CREATIVE DIRECTION 4.0: A PLAYFUL CURRENT

**Fluid Technology × Handmade Imagination**\
양일고등학교 코딩동아리 SONA 공식 디지털 전시 공간 (`https://sona.quadraj.com`)

---

## 1. 기존 Creative Direction 3.0을 폐기한 이유

이전 3.0(*Resonant Matter*) 기준 커밋(`195fde1`)의 실제 화면(`docs/verification-4/before/`)과 코드를 점검한 결과 다음 구조적·시각적 문제가 확인되었다.

1. **고정 2작품 하드코딩**: `HomePage.tsx`의 `PROJECTS[0]`/`PROJECTS[1]`, `ProjectDetailPage.tsx`의 `if (project.id === 'asterism-write')`, `App.tsx`·`router.ts`·`ArchiveIndex.tsx`의 slug 조건 분기, 미등록 slug의 첫 작품 강제 리다이렉트.
2. **과도하게 무겁고 어두운 조형과 수면**: `ResonantMatterSculpture.ts`의 거대한 석재/티타늄 초승달 구조와 어두운 petrol/검정 수면(`#142E3B`, `#0D1B27`, `#0B1325`)이 고등학생 크리에이티브 동아리의 즐거움과 충돌했다.
3. **파동 캔버스 반복**: `Archive`, `About`, `ProjectDetail` 페이지에 동일한 2D 파동 사각형(`SonaWaveCanvas`)을 덧붙이는 방식으로 인터랙션을 대체했다.

4.0에서는 기술적 자산(60Hz GPU `WaveHeightfieldSim`, `SpringPhysics`, View Transitions API, `ProjectLightbox`, 반응형·접근성 인프라)은 보존하되, 웹사이트 전체를 **유연한 기술과 손으로 빚은 상상이 공존하는 확장 가능한 디지털 전시 공간**으로 재설계했다.

---

## 2. 라이브 레퍼런스 조사 요약

실제 브라우저에서 14개 URL을 열고 조작(포인터 이동·드래그·스크롤·클릭)하여 다음 원리를 도출하고 반영했다.

| 분야 | 확인한 레퍼런스 | 실제로 관찰·적용한 원리 | 복제하지 않은 요소 |
| --- | --- | --- | --- |
| Water & High-End Web | `unseen.co/labs/interactive-water/`, `unread.unseen.co/insights-convex-seascape-survey`, `unseen.co`, `lusion.co`, `lusion.co/projects/choo_choo_world/` | 맑은 청록빛 수면의 깊이감과 커스틱스 하이라이트, 밝은 여백과 `+` 등록 기호, 부드러운 무광 클레이 음영, 프로스티드 글라스 레이어 | 오디오 선택 강제 게이트, 풀 튜브/장난감 소품, 차단형 검은 프리로더 |
| Paper & Cardboard Craft | `tympanus.net/Tutorials/OnScrollFoldingCardboardBox/`, `tympanus.net/codrops/2020/01/14/3d-folding-technique/`, Nintendo `Paper Mario: The Origami King` & Collage | 실제 회전축(hinge)을 가진 골판지 상자 플랩과 골판지 단면, 3단 접힘 지면의 각도별 명도 대비, 따뜻한 크림 종이 바탕(`#F4F1E8`)과 찢어진 종이 경계(deckle edge), 다이컷 그림자 | 게임 캐릭터·로고·UI 자산, 파라메트릭 디버그 슬라이더 |
| Collage & Kinetic Type | `tympanus.net/codrops/2024/04/02/on-scroll-expanding-image-animation-within-typography/`, `tympanus.net/codrops/2023/12/05/on-scroll-sliced-text-animation/` | 스크롤에 따라 한국어 문장 내부에서 작품 이미지 창이 가로로 확장되는 연출(`ExpandingTypeBanner`), CSS 클립 스트립 기반 슬라이스 타이포그래피(`KineticCollageHeading`) | 전체 다크모드 배경, 본문 가독성을 해치는 과잉 모션 |

*(참고: `experiments.withgoogle.com/ctrl-paper`는 라이브 데모가 아카이브되어 정적 프리뷰만 확인했으며, 미확인 동작을 가정하지 않았다.)*

---

## 3. 소재 어휘와 색채 시스템

허용 소재를 **4종(Glass · Water · Clay · Paper/Cardboard)**으로 엄격히 제한하고 화면별 역할을 분리했다.

- **Foundation (Paper / Kraft / Ink)**: Warm Paper `#F4F1E8`, Soft Chalk `#FFFCF4`, Natural Kraft `#C5A782`, Editorial Ink `#213E50` (대비 9.95:1), Muted Ink `#496374` (대비 5.60:1)
- **Fluid World (Water / Glass)**: Glacial Blue `#D8EFF5`, Clear Aqua `#64CBE2`~`#BCE0EC`, Lagoon Blue `#228EB8`~`#72B5CA`, Deep Water `#145F89`~`#397E9B`, Sea Glass `#9CCFC5`
- **Handcrafted Accents (Clay / Print)**: Soft Coral Clay `#E7A29A`, Sun Yellow `#EDD16F`, Leaf Green `#A9C493`, Apricot `#E5AC79`, Blue Ink `#426EAA`, Crimson Stamp `#B13A3C`

### 화면별 소재 분담
- **Hero (Act I)**: Glass Ribbon + Sunlit Water + Optical Glass UI
- **Home Act II–IV & Archive**: Paper + Cardboard + Editorial Collage
- **Project Detail**: Paper + Editorial + 작품별 Presentation Config + Clay Token
- **About**: Paper Pamphlet + Tactile Matte Clay Studio Desk
- **Navigation**: Multi-layer Optical Glassmorphism (바 + 확장 드로어)
- **Footer**: Paper Cut-Out SONA Wordmark Assembly + Ribbon Curve

---

## 4. 페이지별 변화와 6계열 인터랙션

| 계열 | 구현 위치 | 실제 입력과 물리/시각 반응 |
| --- | --- | --- |
| **A. Fluid Interaction** | `PlayfulCurrentStudio.ts`, `SunlitWaterSurface.ts`, `WaveHeightfieldSim.ts` | 60Hz GPU Ping-Pong FBO 파동 방정식, 단일 패스 선형 HDR 평면 반사, 포인터 속도·드래그 궤적 웨이크와 클릭 충격파, 무입력 시 평온한 정적 유지 |
| **B. Ribbon Deformation** | `GlassRibbonSculpture.ts` | 이전 Git 기록(`0d16946`, `9726f21`)의 리본 원리를 발전시킨 가변 폭·베벨 두께의 Bishop Parallel Transport Frame 유리 리본. 포인터 국소 변형, 드래그 탄성 복원, 클릭 전달 파동 |
| **C. Paper Folding** | `PaperExhibitionBox.tsx`, `AboutPage.tsx` | 실제 경첩축(`transform-origin`)을 가진 4종 개봉 구조(`folding-box` 4플랩 골판지 상자, `accordion-spread` 3단 접지, `popup-diorama` 3중 Z-depth 팝업, `collage-envelope` 크래프트 봉투) + About 3단 안내지 접힘 |
| **D. Kinetic Collage** | `KineticCollageHeading.tsx`, `ExpandingTypeBanner.tsx` | 단어 단위 컷아웃 종이 글자 타일, 순수 CSS 슬라이스 텍스트, 스크롤 연동 문장 내 이미지 확장 아페처, 접근성 `aria-label` 단일 시맨틱 헤딩 분리 |
| **E. Tactile Clay** | `TactileClayToken.tsx`, `ClayStudioTray.tsx` | 무광 서브서피스 음영·미세 질감의 점토 오브젝트. 60Hz `SpringValue` 기반 부피 보존 스쿼시·스트레치, 드래그 복원, 4조각 조합 스탬프 완성 |
| **F. Structural Transition** | `ArchiveIndex.tsx`, `router.ts`, `PaperGalleryStage.tsx` | Archive 검색·분야·제작자·연도·정렬 변경 시 FLIP 레이아웃 재배치, View Transitions API 공유 요소 전환 + 종이 접힘 폴백, 상세 페이지 4종 종이 갤러리 전환(`paper-flip`, `poster-unfold`, `photo-slide`, `collage-slice`) |

---

## 5. 등록 작품 (4종) 및 작품별 개성

모든 작품은 `src/data/projects/entries/*.ts` 데이터와 `presentation` 설정만으로 구별되는 전시 개성을 표현한다.

1. **서준이네 오락실** — `2학년 7반 염서준` (`folding-box` / `paper-flip` / `poster-spread`)
2. **Asterism Write** — `2학년 2반 안성주` (`accordion-spread` / `poster-unfold` / `editorial-folio`)
3. **TIME THIEF · 시간도둑** — `2학년 7반 최예진` (`popup-diorama` / `photo-slide` / `arcade-diorama`, v1.2.0 실사·캡처 반영)
4. **DEAD HIDE** — `2학년 7반 최예진` (`collage-envelope` / `collage-slice` / `case-dossier`, v1.8.0 실사·캡처 반영)
