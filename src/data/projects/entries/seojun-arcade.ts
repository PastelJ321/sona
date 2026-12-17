import { formatCreatorsDisplay } from '../../creators';
import type { ProjectDefinition } from '../schema';

const creatorIds = ['yeom-seojun'];

export const seojunArcadeEntry: ProjectDefinition = {
  id: 'seojun-arcade',
  slug: 'seojun-arcade',
  title: '서준이네 오락실',
  shortTitle: '오락실',
  englishTitle: 'SEOJUN ARCADE',
  creatorIds,
  creatorRole: '개인 제작',
  authorship: 'individual',
  authorshipLabel: '개인 작품',
  category: '게임',
  categoryEn: 'WEB GAMES',
  tags: ['웹게임', '클리커', '시뮬레이션', 'PWA'],
  year: 2026,
  status: '운영 중',
  tagline: '브라우저에서 바로 여는 웹게임 두 편 모음.',
  description:
    '염서준이 만든 웹게임 두 편이 올라가 있는 포털입니다. 탭 클리커 〈키 키우기〉와 학교생활 시뮬레이션 〈나는 이번생은 양일고다!〉를 설치 없이 바로 실행할 수 있습니다.',
  extendedDescription: [
    '〈서준이네 오락실〉은 염서준이 운영하는 웹게임 사이트입니다. 첫 화면의 ‘PRESS START’ 아래로 게임 카드 두 개가 나란히 놓여 있어 원하는 쪽을 골라 바로 시작할 수 있습니다.',
    '〈키 키우기〉는 50cm 아기에서 출발해 화면을 탭하고 업그레이드·대결·꾸미기를 채우며 키를 키우는 클리커 게임이고, 〈나는 이번생은 양일고다!〉는 교실 칠판 화면에서 무작위 능력치로 입학해 3년을 보내며 졸업 카드와 엔딩을 모으는 학교생활 시뮬레이션입니다.',
  ],
  externalUrl: 'https://flossseojun.github.io/',
  externalLabel: '사이트 열기',
  repositoryUrl: 'https://github.com/flossseojun/flossseojun.github.io',
  secondaryLinks: [
    {
      label: '키 키우기',
      url: 'https://flossseojun.github.io/Growth-/',
      kind: 'game',
    },
    {
      label: '나는 이번생은 양일고다!',
      url: 'https://flossseojun.github.io/yangil/',
      kind: 'game',
    },
    {
      label: 'GitHub',
      url: 'https://github.com/flossseojun/flossseojun.github.io',
      kind: 'repo',
    },
  ],
  artwork: {
    posterSrc: '/assets/print/arcade.svg',
    coverSrc: '/assets/projects/seojun-arcade/portal.webp',
    coverAlt: `서준이네 오락실 메인 화면 — ${formatCreatorsDisplay(creatorIds)} 제작 웹게임 포털`,
  },
  screenshots: [
    {
      id: 'portal',
      src: '/assets/projects/seojun-arcade/portal.webp',
      alt: '서준이네 오락실 메인 화면',
      label: '메인 화면',
      caption: 'flossseojun.github.io — 두 게임을 골라 들어가는 첫 화면',
      badge: 'PORTAL',
      width: 1440,
      height: 900,
    },
    {
      id: 'growth',
      src: '/assets/projects/seojun-arcade/growth.webp',
      alt: '키 키우기 플레이 화면',
      label: '키 키우기',
      caption: '50cm부터 시작해 탭·자동·강화·꾸미기로 키를 키우는 클리커',
      badge: 'CLICKER',
      width: 1440,
      height: 1349,
    },
    {
      id: 'yangil',
      src: '/assets/projects/seojun-arcade/yangil.webp',
      alt: '나는 이번생은 양일고다! 시작 화면',
      label: '양일고 시뮬',
      caption: '무작위 능력치로 입학해 3년 동안 선택하며 엔딩을 모으는 게임',
      badge: 'SCHOOL SIM',
      width: 1440,
      height: 1349,
    },
  ],
  deviceSupport: {
    desktop: true,
    mobile: true,
    note: 'PC·모바일 브라우저 실행 및 모바일 홈 화면 추가(PWA) 지원',
  },
  subItems: [
    {
      title: '키 키우기',
      genre: '탭 클리커',
      summary: '화면을 탭해 키를 키우고 업그레이드와 30초 대결, 과제를 채워 가는 게임.',
      url: 'https://flossseojun.github.io/Growth-/',
      ctaLabel: '플레이',
      accent: '#E7A29A',
    },
    {
      title: '나는 이번생은 양일고다!',
      genre: '학교생활 시뮬',
      summary: '무작위 능력치로 입학해 시험과 학교 사건을 겪으며 졸업 카드와 엔딩을 모으는 게임.',
      url: 'https://flossseojun.github.io/yangil/',
      ctaLabel: '플레이',
      accent: '#426EAA',
    },
  ],
  highlights: [
    {
      index: '01',
      title: '설치 없이 바로 실행',
      body: '별도 로그인이나 앱 설치 없이 주소로 들어가 게임을 바로 시작할 수 있으며, 모바일 홈 화면 추가(PWA)도 지원합니다.',
    },
    {
      index: '02',
      title: '포털형 다중 게임 구성',
      body: '서로 다른 장르의 두 게임을 한 입구에서 선택할 수 있고, 학기말 보스전과 신규 이벤트가 꾸준히 더해지고 있습니다.',
    },
  ],
  honestNotes: [
    '모든 게임은 제작자 염서준의 원본 사이트(flossseojun.github.io)에서 실행됩니다.',
  ],
  featured: true,
  featuredOrder: 1,
  relatedSlugs: ['time-thief', 'dead-hide'],
  contentSections: ['gallery', 'subItems', 'overview', 'notes'],
  presentation: {
    layout: 'poster-spread',
    reveal: 'folding-box',
    galleryTransition: 'paper-flip',
    motion: 'playful',
    headerTone: 'paper',
    paperTreatment: {
      stock: 'warm-paper',
      edgeStyle: 'perforated',
      boxLabel: 'ARCADE CARTON · 01',
    },
    typography: {
      displayStyle: 'cutout',
      stampLabel: 'PRESS START · 2 GAMES',
    },
    palette: {
      paper: '#F6F0E3',
      surface: '#FFFCF5',
      ink: '#1F2F46',
      muted: '#4B5E75',
      accent: '#3E5FA8',
      accentInk: '#FFFCF5',
      secondary: '#EDD16F',
      seal: '#E7A29A',
      border: 'rgba(31, 47, 70, 0.16)',
    },
    clayToken: {
      shape: 'star-blob',
      color: '#EDD16F',
      label: '오락실 스타 토큰',
    },
  },
};
