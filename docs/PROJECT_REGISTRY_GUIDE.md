# SONA Project & Creator Registry Guide

SONA 4.1은 **데이터 기반 전시 아키텍처**로 구축되어 있습니다. 새 작품을 추가할 때 `HomePage`, `ProjectDetailPage`, `ArchiveIndex`, `router`, 3D 엔진 코드를 수정할 필요 없이 **제작자·작품 데이터 파일과 이미지 자산만 등록**하면 사이트 전체에 자동 반영됩니다.

---

## 1. 파일 구조

```text
src/data/
├── creators.ts                  # 제작자 레지스트리 (고유 id로 구별)
├── club.ts                      # 동아리 기본 정보 (작품 수·목록은 레지스트리에서 자동 산출)
├── projects.ts                  # 호환용 배럴 export
└── projects/
    ├── schema.ts                # ProjectDefinition, ProjectRecord, PresentationConfig 스키마
    ├── registry.ts              # 정렬·인덱스 산출·검색·필터·URL 안전성 검증 엔진
    ├── scalability.fixtures.ts  # 확장성/무이미지 테스트 전용 픽스처 (fixture 쿼리로 호출)
    └── entries/
        ├── seojun-arcade.ts
        ├── asterism-write.ts
        ├── time-thief.ts
        ├── dead-hide.ts
        └── winter-games.ts
```

---

## 2. 제작자 등록 방법 (`src/data/creators.ts`)

동일 제작자가 여러 작품을 만들더라도 정보를 한 곳에서만 관리합니다.

```ts
'hong-gildong': defineCreator({
  id: 'hong-gildong',
  name: '홍길동',
  classLabel: '2학년 1반',
  affiliation: '양일고등학교 코딩동아리 SONA',
  roleNote: '웹게임 제작',
}),
```

- 공개 동의를 확인한 학년·반을 `classLabel`에 입력합니다. 학년만 확인되면 `2학년`처럼 학년만 입력합니다. `defineCreator`가 학년·반과 이름을 합쳐 `displayName`을 만듭니다. 동명이인은 각자 다른 `id`를 사용합니다.
- 확인되지 않은 가상의 프로필·연락처·사진은 추가하지 않습니다.

---

## 3. 신규 작품 등록 절차

### Step 1. 이미지 자산 준비 (선택 사항)
- 대표 화면 및 스크린샷을 `public/assets/projects/<slug>/`에 WebP 형식으로 저장합니다(권장 가로 1024~1440px, 25~120KB).
- 전시용 인쇄물이 있으면 `artwork.posterSrc`에 경로를 지정합니다. 예시로 `/assets/print/write.svg`를 참고하세요. 실제 실행 화면은 `coverSrc`와 `screenshots`에 따로 보존합니다.
- 새 한글 글리프가 필요하면 NumPy, SciPy, Pillow, fonttools, brotli가 설치된 환경에서 `python3 scripts/print-assets.py`로 글꼴 부분집합과 재질을 다시 만듭니다. 원본과 라이선스는 `public/fonts`에 있습니다.
- **이미지가 아직 없는 작품**도 `artwork: undefined`, `screenshots: []`로 안전하게 등록할 수 있습니다. 이 경우 `PaperPosterFallback`이 SONA 종이 타이포그래피 포스터를 자동 생성합니다.

### Step 2. 작품 엔트리 작성 (`src/data/projects/entries/<slug>.ts`)
`ProjectDefinition` 스키마에 맞춰 새 파일을 작성합니다.

- **필수 항목**: `id`, `slug`, `title`, `shortTitle`, `englishTitle`, `creatorIds`, `creatorRole`, `authorship`, `authorshipLabel`, `category`, `categoryEn`, `tags`, `year`, `phase`, `status`, `tagline`, `externalUrl`, `externalLabel`, `featured`, `presentation`
- 아카이브 분류에는 `phase`를 사용합니다. 공개는 `public`, 개발 중은 `development`, 프로토타입은 `prototype`입니다. 개발 중단 여부와 버전 등은 `status`에 적습니다.
- **선택 항목**: `publishedAt`, `description`, `extendedDescription`, `hostingNotice`, `repositoryUrl`, `secondaryLinks`, `artwork`, `screenshots`, `controls`, `deviceSupport`, `highlights`, `subItems`, `formatIcons`, `honestNotes`, `featuredOrder`, `relatedSlugs`, `contentSections`

### Step 3. 레지스트리 배열에 추가 (`src/data/projects/registry.ts`)
`RAW_PROJECT_DEFINITIONS` 배열에 새 엔트리를 import 후 추가하면 끝입니다.

- 작품 번호(`indexLabel`: `01`, `02`, `03`, ...)와 전체 작품 수(`WORK 05 / 05`), 제작자별 작품 수, 아카이브 필터·검색, 내비게이션 드로어, 푸터 링크, 상세 페이지가 모두 자동으로 갱신됩니다.

---

## 4. Presentation Config 가이드

작품별 개성은 조건 분기 대신 `presentation` 설정으로 조합합니다.

| 필드 | 선택지 | 역할 |
| --- | --- | --- |
| `reveal` | `'folding-box'` \| `'accordion-spread'` \| `'popup-diorama'` \| `'collage-envelope'` | 홈 Act III 종이 전시물 개봉 방식 |
| `layout` | `'poster-spread'` \| `'editorial-folio'` \| `'arcade-diorama'` \| `'case-dossier'` | 상세 페이지 그리드·리듬 |
| `galleryTransition` | `'paper-flip'` \| `'poster-unfold'` \| `'photo-slide'` \| `'collage-slice'` | 상세 페이지 스크린샷 전환 방식 |
| `paperTreatment.edgeStyle` | `'clean-cut'` \| `'deckle'` \| `'perforated'` \| `'notched'` | 종이 가장자리 가공 표현 |
| `typography.displayStyle` | `'cutout'` \| `'editorial'` \| `'pixel-stamp'` \| `'stencil-dossier'` | 제목 타이포그래피 연출 |
| `clayToken.shape` | `'star-blob'` \| `'nib-pebble'` \| `'stopwatch-pill'` \| `'keyhole-stamp'` \| `'wave-disc'` | 작품 대표 무광 클레이 오브젝트 |
| `palette` | `paper`, `surface`, `ink`, `muted`, `accent`, `accentInk`, `secondary`, `seal`, `border` | WCAG AA(4.5:1 이상) 준수 색채 조합 |

---

## 5. 외부 링크 · Featured · 검증 규칙

- **외부 호스팅 정책**: 개별 게임·앱은 원본 주소(`https://` 또는 `http://`)에서 실행되며 `target="_blank" rel="noopener noreferrer"`로 연결합니다. 무료 Render 서버처럼 콜드 스타트가 있는 경우 `hostingNotice`에 짧고 정직하게 안내합니다.
- **Featured 설정**: 홈 Act III는 `featured: true` 작품을 `featuredOrder` 오름차순으로 네 편씩 묶어 마지막 묶음부터 보여 주며, 모든 작품은 `/archive`(및 `/works`)에서 탐색할 수 있습니다.
- **등록 후 검증**:
  ```bash
  npm run typecheck
  npm run lint
  npm run build
  ```
  `validateProjectRegistry()`는 중복 `id`/`slug`, 안전하지 않은 URL 프로토콜, 미등록 `creatorIds`를 즉시 검출합니다.
