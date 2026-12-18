import { formatCreatorsDisplay } from '../../creators';
import type { ProjectDefinition } from '../schema';

const creatorIds = ['choi-yejin'];

export const timeThiefEntry: ProjectDefinition = {
  id: 'time-thief',
  slug: 'time-thief',
  title: 'TIME THIEF · 시간도둑',
  shortTitle: '시간도둑',
  englishTitle: 'TIME THIEF',
  creatorIds,
  creatorRole: '개인 제작',
  authorship: 'individual',
  authorshipLabel: '개인 작품',
  category: '게임',
  categoryEn: 'ENDLESS RUNNER',
  tags: ['웹게임', '픽셀아트', '엔드리스 러너', '타임 어택'],
  year: 2026,
  phase: 'public',
  status: '공개 · v1.2.0',
  tagline: '10초 카운트다운 안에서 시계를 모으고 시간도둑을 쫓는 3레인 픽셀 러너.',
  description:
    '최예진이 만든 3레인 엔드리스 러너 아케이드 게임입니다. 10초부터 줄어드는 제한 시간 속에서 파란 +1 스톱워치와 시계, 코인을 챙기고 늑대 도둑 LOOP를 비롯한 시간도둑들을 상대하며 최대한 먼 거리(m)를 달립니다.',
  extendedDescription: [
    '〈TIME THIEF · 시간도둑〉은 최예진이 HTML5 캔버스 픽셀 아트로 제작한 3레인 타임 서바이벌 러너입니다. 10.00초 타이머가 0이 되기 전에 좌우 차선을 옮겨 다니며 +1 스톱워치와 초록 시계를 연속 획득(TIME CHAIN)해 생존 시간을 늘려 나갑니다.',
    '달리면서 모은 코인과 기록·업적 조건으로 기본 캐릭터 ‘TIME RUNNER’를 포함한 12종의 캐릭터, LOOP·고양이·토끼·로봇·유령·황금 도둑 등 6종의 시간도둑, 그리고 트레일 이펙트를 상점에서 해금할 수 있습니다. PC 키보드와 모바일·태블릿 터치 화면 모드를 모두 지원합니다.',
  ],
  externalUrl: 'https://time-thief-uci2.onrender.com',
  externalLabel: '게임 실행',
  hostingNotice:
    '무료 Render 서버에서 동작하므로 첫 접속 시 서버가 깨어나는 데 30~60초 정도 걸릴 수 있습니다.',
  secondaryLinks: [],
  artwork: {
    posterSrc: '/assets/print/time.svg',
    coverSrc: '/assets/projects/time-thief/title.webp',
    coverAlt: `TIME THIEF · 시간도둑 타이틀 화면 — ${formatCreatorsDisplay(creatorIds)} 제작 픽셀 러너 게임`,
  },
  screenshots: [
    {
      id: 'title',
      src: '/assets/projects/time-thief/title.webp',
      alt: 'TIME THIEF · 시간도둑 타이틀 화면과 캐릭터 TIME RUNNER, 늑대 도둑 LOOP',
      label: '타이틀',
      caption: 'TIME THIEF feat. LOOP — 캐릭터·도둑 도감과 상점으로 이어지는 첫 화면',
      badge: 'TITLE',
      width: 1024,
      height: 640,
    },
    {
      id: 'gameplay',
      src: '/assets/projects/time-thief/gameplay.webp',
      alt: '3레인 도로 위에서 +1 스톱워치와 코인을 모으며 달리는 TIME THIEF 플레이 화면',
      label: '플레이',
      caption: '3개 차선을 이동하며 +1 스톱워치와 시계, 코인을 획득하는 실시간 질주 화면',
      badge: 'GAMEPLAY',
      width: 1024,
      height: 959,
    },
    {
      id: 'result',
      src: '/assets/projects/time-thief/result.webp',
      alt: 'TIME THIEF 타임업 결과 화면 — 주행 거리, 훔친 시간, 타임 체인 및 코인 정산',
      label: '결과 정산',
      caption: 'TIME’S UP — 주행 거리(m), STOLEN TIME, TIME CHAIN과 획득 코인 정산',
      badge: 'RESULT',
      width: 1024,
      height: 959,
    },
  ],
  controls: [
    { input: '← / → 또는 A / D', action: '좌우 3레인 차선 이동', platform: 'desktop' },
    { input: '화면 좌·우 클릭/터치', action: '마우스·모바일 차선 전환', platform: 'all' },
    { input: 'P / Enter', action: '일시정지 및 타이틀에서 바로 시작', platform: 'desktop' },
  ],
  deviceSupport: {
    desktop: true,
    mobile: true,
    note: 'PC 키보드·마우스 및 모바일/태블릿 터치 지원 (설정에서 자동/PC/모바일/태블릿 화면 모드 선택 가능)',
  },
  highlights: [
    {
      index: '01',
      title: '10초 카운트다운 × 타임 체인',
      body: '시간이 빠르게 줄어드는 긴장감 속에서 +1 스톱워치와 시계를 연속으로 잡아 주행 거리를 늘립니다.',
    },
    {
      index: '02',
      title: '12종 캐릭터 · 6종 시간도둑 컬렉션',
      body: '코인과 업적(11종) 달성으로 새 러너와 도둑, 트레일 이펙트를 수집할 수 있습니다.',
    },
    {
      index: '03',
      title: '기기별 화면 모드와 2D 픽셀 UI',
      body: 'Galmuri 픽셀 폰트와 깔끔한 2D 스프라이트로 데스크톱과 모바일 모두에서 선명하게 즐길 수 있습니다.',
    },
  ],
  honestNotes: [
    '외부 Render 주소(time-thief-uci2.onrender.com)에서 실행됩니다. 일정 시간 접속이 없었을 경우 초기 로딩이 잠시 길어질 수 있습니다.',
    '확인 버전: TIME THIEF v1.2.0 (Galmuri OFL 폰트 사용).',
  ],
  featured: true,
  featuredOrder: 3,
  relatedSlugs: ['dead-hide', 'seojun-arcade'],
  contentSections: ['gallery', 'controls', 'overview', 'notes'],
  presentation: {
    layout: 'arcade-diorama',
    reveal: 'popup-diorama',
    galleryTransition: 'photo-slide',
    motion: 'energetic',
    headerTone: 'paper',
    paperTreatment: {
      stock: 'tinted-print',
      edgeStyle: 'notched',
      boxLabel: 'POP-UP DIORAMA · 03',
    },
    typography: {
      displayStyle: 'pixel-stamp',
      stampLabel: 'FEAT. LOOP · 3-LANE RUNNER',
    },
    palette: {
      paper: '#F1F3EA',
      surface: '#FBFBF6',
      ink: '#22283A',
      muted: '#4B5763',
      accent: '#AE4254',
      accentInk: '#FFFCF8',
      secondary: '#A9C493',
      seal: '#EDD16F',
      border: 'rgba(34, 40, 58, 0.16)',
    },
    clayToken: {
      shape: 'stopwatch-pill',
      color: '#E7A29A',
      label: '스톱워치 클레이 태그',
    },
  },
};
