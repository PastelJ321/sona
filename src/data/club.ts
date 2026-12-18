export interface ClubPillar {
  num: string;
  en: string;
  ko: string;
  body: string;
  tone: 'imagine' | 'create' | 'share';
}

export const CLUB_INFO = {
  name: 'SONA',
  koreanName: '소나',
  affiliation: '양일고등학교 코딩동아리',
  domain: 'https://sona.quadraj.com',
  headline: '상상을 코드로, 아이디어를 현실로.',
  shortLine: '양일고등학교 코딩동아리 소나(SONA). 각자의 관심사와 아이디어를 게임과 소프트웨어로 만들어 공유합니다.',
  homeSummary:
    '양일고등학교 코딩동아리 소나(SONA)는 프로그래밍을 통해 각자의 관심사와 아이디어를 실제로 작동하는 게임과 소프트웨어로 만들어 나가는 동아리입니다.',
  aboutLead: '양일고등학교 코딩동아리 소나(SONA)입니다.',
  aboutParagraphs: [
    '소나는 프로그래밍을 통해 각자의 관심사와 아이디어를 실제로 작동하는 작품으로 만들어 나가는 동아리입니다. 게임부터 소프트웨어까지, 서로 다른 관심에서 출발한 다양한 프로젝트를 만나볼 수 있습니다.',
    '이곳에서는 소나 부원들이 만든 작품을 소개하고 그 결과를 함께 나눕니다.',
  ],
  creatorsNote:
    '현재 전시에 작품을 공개한 부원들과 각자의 프로젝트입니다.',
  integrityNotice:
    '소나 부원들의 작품을 소개하는 동아리 사이트이며, 양일고등학교 공식 행정 홈페이지가 아닙니다.',
  hostPartner: {
    name: 'QuadraJ',
    url: 'https://quadraj.com/',
    note: '도메인 · 호스팅 지원',
    logoSrc: '/assets/partners/quadraj-flat-logo.svg',
  },
} as const;

export const CLUB_PILLARS: readonly ClubPillar[] = [
  {
    num: '01',
    en: 'IMAGINE',
    ko: '상상하다',
    body: '관심 있는 분야에서 아이디어를 발견하고, 만들고 싶은 것을 구체화합니다.',
    tone: 'imagine',
  },
  {
    num: '02',
    en: 'CREATE',
    ko: '만들다',
    body: '프로그래밍을 활용해 아이디어를 실제로 작동하는 게임과 소프트웨어로 발전시킵니다.',
    tone: 'create',
  },
  {
    num: '03',
    en: 'SHARE',
    ko: '나누다',
    body: '완성된 작품과 새로운 시도를 소개하고, 서로 다른 창작의 결과를 함께 경험합니다.',
    tone: 'share',
  },
] as const;
