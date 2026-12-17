# SONA 4.0 — VERIFICATION & VISUAL CRITIQUE LOG

**대상 버전**: Creative Direction 4.0 (*A Playful Current*)\
**검증 일자**: 2026-12-16\
**검증 환경**: macOS Desktop Chromium (1440×900, 1024×768, 834×1194, 390×844, 360×800), Vite 7.3.8, Node 26.4.0\
*(참고: 모바일·태블릿 뷰포트 테스트는 데스크톱 브라우저 반응형 에뮬레이션 결과이며, 실기기 모바일 GPU 측정과는 구분하여 기록합니다.)*

---

## 1. 빌드 · 정적 검사 · 레지스트리 자동 검증

```text
npm run typecheck  -> PASS (0 errors)
npm run lint       -> PASS (0 errors, 0 warnings)
npm run build      -> PASS (built in 4.00s)
```

### 번들 구성 (`dist/` — 검수용 PNG 미포함 확인 완료)
- `dist/assets/index-*.css`: `74.99 kB` (`14.17 kB` gzip)
- `dist/assets/index-*.js`: `121.52 kB` (`35.95 kB` gzip)
- `dist/assets/PlayfulCurrentStudio-*.js`: `41.67 kB` (`13.58 kB` gzip — Home Act I 전용 지연 로드)
- `dist/assets/react-vendor-*.js`: `221.72 kB` (`68.91 kB` gzip)
- `dist/assets/three-*.js`: `522.78 kB` (`129.86 kB` gzip — Home Act I 전용)

### 레지스트리 & WCAG 2.1 대비 실측
- `validateProjectRegistry()`: `0 issues` (중복 ID/slug, 안전하지 않은 URL, 미등록 제작자 0건)
- 제작자 크레딧 확인: `2학년 7반 염서준`, `2학년 2반 안성주`, `2학년 7반 최예진`
- 기본 본문 대비: `#213E50` on `#F4F1E8` = **9.95:1**, `#496374` on `#F4F1E8` = **5.60:1**
- 작품별 팔레트 대비 (Cycle 1 보정 후 전원 WCAG AA 4.5:1 이상 통과):
  - `seojun-arcade`: 본문 `11.90:1`, 보조 `5.86:1`, 버튼 `6.02:1`
  - `asterism-write`: 본문 `11.61:1`, 보조 `6.02:1`, 버튼 `6.37:1`
  - `time-thief`: 본문 `13.09:1`, 보조 `6.60:1`, 버튼 `5.31:1` *(Cycle 1에서 `#C95A6B` 3.98:1 → `#AE4254`로 보정)*
  - `dead-hide`: 본문 `13.29:1`, 보조 `6.53:1`, 버튼 `5.68:1`

---

## 2. 신규 작품 2종 실사 결과 (실제 브라우저 접속 및 플레이)

1. **TIME THIEF · 시간도둑** (`https://time-thief-uci2.onrender.com`, 제작: `2학년 7반 최예진`)
   - Render 콜드 스타트(초기 503 대기) 통과 후 실제 타이틀·3레인 주행 플레이·일시정지·타임업 정산(`334m`) 확인.
   - 확인 버전 `v1.2.0`, Galmuri(OFL) 폰트, 조작(`←/→`, `A/D`, `P`, `Enter`, 화면 좌우 클릭/터치), 12종 캐릭터·6종 도둑·상점·업적 확인.
   - WebP 캡처 저장: `public/assets/projects/time-thief/{title,gameplay,result}.webp` (각 30~35KB).
2. **DEAD HIDE** (`https://dead-hide-1.onrender.com/`, 제작: `2학년 7반 최예진`)
   - Render 콜드 스타트 통과 후 실제 타이틀·레벨 1 브리핑(팔척귀신)·은신처 `①~⑧` 추리 플레이·`FLASH`/`BANANA`/`SOUND` 함정·`STAGE CLEAR` 및 390×844 모바일 레이아웃 확인.
   - 확인 버전 `v1.8.0`, 6구역 100레벨·튜토리얼 10단계·점프스케어 약하게 설정 확인.
   - WebP 캡처 저장: `public/assets/projects/dead-hide/{title,gameplay,briefing,clear}.webp` (각 25~45KB).

---

## 3. 3회 실질적 시각·코드 개선 사이클 기록

| 사이클 | 발견한 실제 결함 | 실제 코드 수정 | 검증 결과 |
| --- | --- | --- | --- |
| **Cycle 1** (레이아웃·색채·구조) | ① 카드 01 골판지 상자 플랩과 카드 04 크래프트 봉투 플랩/슬립이 헤더·제목과 겹침 ② `/archive` 아이브로우와 제목 간격 충돌 및 정렬 셀렉트 높이 불일치 ③ `TIME THIEF · 시간도둑` 단어 중간 줄바꿈(`시`/`간도둑`) ④ `time-thief` 강조 버튼 대비 `3.98:1` ⑤ Footer `WORKS` 화살표 줄바꿈 ⑥ Hero 수면·리본 채도 약함 | `craft.css` 3D stage 패딩·플랩 비례·봉투 포켓 클립 재설계, `KineticCollageHeading.tsx` 단어 단위 `cutout-word` 그룹화, `time-thief.ts` accent `#AE4254` 보정, `pages.css` 컬럼/셀렉트 정렬 수정 | 카드 01~04 닫힘·열림 겹침 0건, `/archive` 헤더·정렬 및 Footer 단일 행 정렬 해소 |
| **Cycle 2** (재질·색공간·인터랙션·접근성) | ① 평면 반사 패스에서 이중 톤매핑·이중 감마 인코딩이 발생해 수면이 뿌옇게 희석됨 ② 카드 01·04가 110°~152° 열릴 때 내부 문자(`SEOJUN ARCADE`, `SEAL`)가 거꾸로 뒤집힘 ③ 카드 02 버전 문자열 하이픈 줄바꿈 ④ 상세 페이지 `<h1>` 접근성 트리 노출 개선 필요 | `PlayfulCurrentStudio.ts`·`GlassRibbonSculpture.ts`에 `u_isReflPass` 분기를 추가해 반사 RT를 순수 선형 HDR로 렌더, `craft.css` 열린 플랩 문자 `rotateX(180deg)` 정방향 보정, `KineticCollageHeading.tsx`를 실물 `<h1 aria-label>` 구조로 개편 | 맑은 청록 수면·리본 반사 복원, 열린 플랩 정방향 가독성 확보, `/works/dead-hide` `heading [level=1]` 노출 확인 |
| **Cycle 3** (UX·확장성·모바일) | ① `/archive?fixture=25` 무이미지 포스터 카드 하단에 중복 노란 배지 겹침 ② `360×800` 초소형 모바일에서 헤더 `작품 기록`/`목록 04` 2줄 줄바꿈 ③ `390×844` 모바일에서 유리 리본이 SONA 카드 뒤에 일부 가려짐 | `ArchiveIndex.tsx` 이미지 존재 시에만 코너 스탬프 출력, `base.css` 410px 이하 헤더 컴팩트 단일 행 규칙, `GlassRibbonSculpture.ts` 모바일 `baseHoverY` 상향 및 `studio.css` 상단 시야 여백 확보 | 무이미지 카드 중복 배지 0건, 360px·390px 헤더 1줄 정렬·가로 오버플로 0px, 모바일 상단 유리 리본 명확 노출 |

---

## 4. 필수 테스트 통과 현황

- **실시간 렌더링 텔레메트리 (`/?perf=1`, Desktop 1440×900)**:\
  `FPS: 60.0 | FRAME: 16.7ms | CALLS: 4 | TRIS: 31,202 | TIER: high | DPR: 1.75` · 콘솔 에러 `0`건.
- **Hero Independence Test (`/?nohero=1`)**: PASS — Hero 없이도 Act II 확장 타이포그래피, Act III 4종 종이 전시물 개봉, Act IV 아카이브, Act V 클레이 데스크가 완전하게 동작 (`docs/verification-4/after/18-test-hero-independence.png`).
- **Ripple Independence Test (`/?noripple=1`)**: PASS — 수면 파동을 끈 상태에서도 유리 리본, 종이 상자 접힘/개봉, 클레이 4/4 스퀴시, 아카이브 FLIP 필터, 상세 갤러리 전환이 독립 작동 (`docs/verification-4/after/19-test-ripple-independence.png`).
- **Scalability & Add-a-Project Test**: PASS — `0, 1, 4, 10, 25, 50`개 픽스처 자동 검증 및 `/archive?fixture=25`·무이미지 상세(`/works/fixture-work-1?fixture=25`) 실브라우저 확인, 신규 데이터 1건 추가 시 하드코딩 수정 0줄로 자동 전시·검색·상세 동작 확인 후 프로덕션 데이터에는 미반영 유지 (`20-test-scalability-25.png`, `21-test-imageless-poster.png`).
- **Invalid Slug 404 (`/works/unregistered-demo`)**: PASS — 첫 작품 리다이렉트 없이 `404 · UNREGISTERED WORK` 종이 카드 표시 (`22-test-invalid-slug-404.png`).
- **Reduced Motion (`/?reduced=1`) & WebGL Fallback (`/?fallback=1`)**: PASS — 정적 에디토리얼 완성도와 상자 개봉 기능 유지 (`23-test-reduced-motion.png`, `24-test-webgl-fallback.png`).
- **반응형 오버플로 실측**: `1440×900`, `1024×768`, `834×1194`, `390×844`, `360×800` 모든 뷰포트에서 `scrollWidth === innerWidth` (가로 오버플로 `0px`, 콘솔 에러 `0`건).

---

## 5. 보존된 시각 증거 목록 (`docs/verification-4/`)

### 개선 전 기준선 (`docs/verification-4/before/`)
- `01-home-hero.png` · `02-home-arcade.png` · `03-home-archive.png` · `04-archive.png` · `05-about.png` · `06-detail-arcade.png` · `07-detail-asterism.png`

### 개선 후 및 인터랙션·테스트 증거 (`docs/verification-4/after/`)
- **Home & Hero**: `01-home-hero.png` (맑은 수면·유리 리본 정지), `01b-hero-ribbon-interacted.png` (드래그·클릭 파동 직후), `02-home-act2-expanding-type.png`
- **4종 종이 전시물 닫힘 → 열림**: `03-boxes-01-02-closed.png`, `04-boxes-01-02-open.png`, `05-boxes-03-04-closed.png`, `06-boxes-03-04-open.png`
- **Navigation · Archive · About · Footer**: `07-nav-glass-drawer.png`, `08-archive-exhibition.png`, `09-archive-filtered-yejin.png`, `10-archive-editorial-list.png`, `11-about-clay-and-pamphlet.png`, `17-footer-cutout.png`
- **작품 상세 4종 & 라이트박스**: `12-detail-seojun-arcade.png`, `13-detail-asterism-write.png`, `14-detail-time-thief.png`, `15-detail-dead-hide.png`, `16-detail-lightbox.png`
- **필수 테스트 & 반응형**: `18-test-hero-independence.png`, `19-test-ripple-independence.png`, `20-test-scalability-25.png`, `21-test-imageless-poster.png`, `22-test-invalid-slug-404.png`, `23-test-reduced-motion.png`, `24-test-webgl-fallback.png`, `25-tablet-1024-home.png`, `26-mobile-390-home.png`, `27-mobile-390-exhibition.png`, `28-mobile-390-archive.png`, `29-mobile-390-detail.png`, `30-mobile-360-home.png`

---

## 6. 남은 한계

- 반응형 성능과 터치 체감은 데스크톱 Chromium 모바일 에뮬레이션 기준으로 확인했으며, 실제 iOS Safari / Android 모바일 GPU 기기 실측 FPS는 별도 실기기 테스트가 필요합니다.
- 화면 녹화(MP4/WebM) 대신 주요 인터랙션(리본·수면 입력 전후, 4종 상자 닫힘/열림, 클레이 4/4 스퀴시, 아카이브 필터·목록 전환, 상세 갤러리·라이트박스)의 시작·결과 프레임 세트로 증거를 보존했습니다.
- 외부 Render 무료 서버 작품(`TIME THIEF · 시간도둑`, `DEAD HIDE`)은 비활성 시간 이후 첫 실행 시 30~60초 콜드 스타트가 발생할 수 있으며, 카드와 상세 페이지에 이를 정직하게 안내했습니다.
