import { buildProjectRegistry } from './registry';
import type {
  DetailLayoutKind,
  GalleryTransitionKind,
  MotionPresetKind,
  PaperRevealKind,
  ProjectCategory,
  ProjectDefinition,
  ProjectRecord,
} from './schema';

const REVEALS: PaperRevealKind[] = [
  'folding-box',
  'accordion-spread',
  'popup-diorama',
  'collage-envelope',
];
const LAYOUTS: DetailLayoutKind[] = [
  'poster-spread',
  'editorial-folio',
  'arcade-diorama',
  'case-dossier',
];
const GALLERIES: GalleryTransitionKind[] = [
  'paper-flip',
  'poster-unfold',
  'photo-slide',
  'collage-slice',
];
const MOTIONS: MotionPresetKind[] = ['playful', 'precise', 'energetic', 'suspenseful'];
const CATEGORIES: ProjectCategory[] = ['게임', '소프트웨어', '웹', '실험'];
const CREATOR_IDS = ['yeom-seojun', 'ahn-seongju', 'choi-yejin'];

/**
 * Generates synthetic fixture registries of arbitrary size (0, 1, 4, 10, 25, 50+)
 * ONLY for scalability testing & automated Add-a-Project verification — NEVER shipped in production data.
 */
export function generateScalabilityFixtures(count: number): ProjectRecord[] {
  const defs: ProjectDefinition[] = [];
  for (let i = 0; i < count; i++) {
    const idx = i + 1;
    const isLongKo = i % 7 === 1;
    const isLongEn = i % 7 === 2;
    const isNoImage = i % 3 === 0;
    const isNoDesc = i % 5 === 0;
    const creatorId = CREATOR_IDS[i % CREATOR_IDS.length];

    const title = isLongKo
      ? `양일고등학교 종이공예 실험실 프로젝트 기록집 제${idx}호 특별판`
      : isLongEn
        ? `Experimental Interactive Paper Typography Showcase Edition ${idx}`
        : `테스트 전시 작품 ${idx}`;

    defs.push({
      id: `fixture-work-${idx}`,
      slug: `fixture-work-${idx}`,
      title,
      shortTitle: `작품 ${idx}`,
      englishTitle: `FIXTURE WORK ${idx}`,
      creatorIds: [creatorId],
      creatorRole: '테스트 픽스처',
      authorship: i % 4 === 0 ? 'member-linked' : 'individual',
      authorshipLabel: i % 4 === 0 ? '연계 프로젝트' : '개인 작품',
      category: CATEGORIES[i % CATEGORIES.length],
      categoryEn: 'FIXTURE',
      tags: ['픽스처', `시리즈${(i % 5) + 1}`, isNoImage ? '텍스트전시' : '이미지전시'],
      year: 2026 - (i % 3),
      phase: 'public',
  status: '테스트',
      tagline: `확장성 검증용 샘플 작품 ${idx}번입니다.`,
      description: isNoDesc
        ? undefined
        : `확장성 테스트를 위해 자동 생성된 작품 #${idx} 설명입니다.`,
      externalUrl: `https://example.com/sona-fixture-${idx}`,
      externalLabel: '외부 실행',
      artwork: isNoImage
        ? undefined
        : {
            coverSrc: '/assets/projects/time-thief/title.webp',
            coverAlt: `픽스처 ${idx}`,
          },
      screenshots: isNoImage
        ? []
        : [
            {
              id: `shot-${idx}`,
              src: '/assets/projects/time-thief/title.webp',
              alt: `픽스처 ${idx}`,
              label: '대표 화면',
              caption: `픽스처 ${idx} 대표 캡처`,
              width: 1024,
              height: 640,
            },
          ],
      featured: i < 4,
      featuredOrder: i < 4 ? idx : undefined,
      presentation: {
        layout: LAYOUTS[i % LAYOUTS.length],
        reveal: REVEALS[i % REVEALS.length],
        galleryTransition: GALLERIES[i % GALLERIES.length],
        motion: MOTIONS[i % MOTIONS.length],
        headerTone: 'paper',
        paperTreatment: {
          stock: 'warm-paper',
          edgeStyle: 'clean-cut',
          boxLabel: `FIXTURE · ${String(idx).padStart(2, '0')}`,
        },
        typography: {
          displayStyle: 'cutout',
          stampLabel: 'SCALABILITY FIXTURE',
        },
        palette: {
          paper: '#F4F1E8',
          surface: '#FFFCF4',
          ink: '#213E50',
          muted: '#4A6273',
          accent: '#426EAA',
          accentInk: '#FFFCF4',
          secondary: '#EDD16F',
          seal: '#E7A29A',
          border: 'rgba(33, 62, 80, 0.16)',
        },
        clayToken: {
          shape: 'wave-disc',
          color: '#A9C493',
          label: '테스트 토큰',
        },
      },
    });
  }

  return buildProjectRegistry(defs);
}
