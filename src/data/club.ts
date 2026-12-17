import { CREATOR_LIST } from './creators';
import { PROJECTS } from './projects/registry';

export const CLUB_INFO = {
  name: 'SONA',
  koreanName: '소나',
  affiliation: '양일고등학교 코딩동아리',
  domain: 'https://sona.quadraj.com',
  shortLine: '양일고등학교 코딩동아리 소나. 부원들이 직접 만든 게임과 소프트웨어를 모아 전시합니다.',
  aboutParagraphs: [
    '양일고등학교 코딩동아리 소나(SONA)는 부원들이 스스로 기획하고 코드로 완성한 웹게임과 소프트웨어를 한곳에 모아 공유하는 디지털 전시 공간입니다.',
    '개별 작품은 제작자의 원본 주소에서 그대로 실행되며, 소나는 각 작업의 개성과 기록을 오래 남기는 아카이브 역할을 맡습니다. 새로운 작품이 완성될 때마다 연도와 제작자 정보와 함께 이어서 등록합니다.',
  ],
  integrityNotice:
    '소나 부원들의 작업물을 모아 두는 동아리 전시 사이트이며, 양일고등학교 공식 행정 홈페이지가 아닙니다.',
  hostPartner: {
    name: 'QuadraJ',
    url: 'https://quadraj.com/',
    note: '도메인 · 호스팅 지원',
    logoSrc: '/assets/partners/quadraj-flat-logo.svg',
  },
} as const;

export function getClubFacts(): { label: string; value: string }[] {
  const workCount = PROJECTS.length;
  const creatorSummary = CREATOR_LIST.map((c) => c.displayName).join(', ');
  const workSummary = PROJECTS.map((p) => `${p.shortTitle}(${p.creatorDisplay})`).join(' · ');

  return [
    { label: '동아리', value: '양일고등학교 코딩동아리 SONA' },
    { label: '등록 작품 수', value: `${workCount}개 작품 (2026)` },
    { label: '참여 제작자', value: creatorSummary },
    { label: '전시 목록', value: workSummary },
    { label: '주소', value: 'sona.quadraj.com' },
  ];
}
