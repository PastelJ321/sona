export interface CreatorEntry {
  id: string;
  name: string;
  classLabel: `${number}학년` | `${number}학년 ${number}반`;
  displayName: string;
  affiliation: string;
  roleNote?: string;
}

function defineCreator(entry: Omit<CreatorEntry, 'displayName'>): CreatorEntry {
  return { ...entry, displayName: `${entry.classLabel} ${entry.name}` };
}

export const CREATORS: Record<string, CreatorEntry> = {
  'kim-eunseo': defineCreator({
    id: 'kim-eunseo',
    name: '김은서',
    classLabel: '2학년',
    affiliation: '양일고등학교 코딩동아리 SONA',
    roleNote: '게임 제작',
  }),
  'yeom-seojun': defineCreator({
    id: 'yeom-seojun',
    name: '염서준',
    classLabel: '2학년 7반',
    affiliation: '양일고등학교 코딩동아리 SONA',
    roleNote: '웹게임 제작',
  }),
  'ahn-seongju': defineCreator({
    id: 'ahn-seongju',
    name: '안성주',
    classLabel: '2학년 2반',
    affiliation: '양일고등학교 코딩동아리 SONA',
    roleNote: '소프트웨어 · QuadraJ 연계',
  }),
  'choi-yejin': defineCreator({
    id: 'choi-yejin',
    name: '최예진',
    classLabel: '2학년 7반',
    affiliation: '양일고등학교 코딩동아리 SONA',
    roleNote: '웹게임 제작',
  }),
};

export const CREATOR_LIST: CreatorEntry[] = Object.values(CREATORS);

export function getCreatorById(id: string): CreatorEntry | undefined {
  return CREATORS[id];
}

export function resolveCreators(creatorIds: readonly string[]): CreatorEntry[] {
  return creatorIds
    .map((id) => CREATORS[id])
    .filter((entry): entry is CreatorEntry => Boolean(entry));
}

export function formatCreatorsDisplay(creatorIds: readonly string[]): string {
  const resolved = resolveCreators(creatorIds);
  if (resolved.length === 0) return '양일고등학교 코딩동아리 SONA';
  return resolved.map((c) => c.displayName).join(', ');
}
