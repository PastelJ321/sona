import { formatCreatorsDisplay, resolveCreators, type CreatorEntry } from '../creators';
import { winterGames } from './entries/winter-games';
import { asterismWriteEntry } from './entries/asterism-write';
import { deadHideEntry } from './entries/dead-hide';
import { seojunArcadeEntry } from './entries/seojun-arcade';
import { timeThiefEntry } from './entries/time-thief';
import type {
  ProjectAuthorship,
  ProjectCategory,
  ProjectDefinition,
  ProjectRecord,
  ProjectSectionKind,
} from './schema';

const DEFAULT_SECTIONS: ProjectSectionKind[] = [
  'gallery',
  'subItems',
  'formats',
  'controls',
  'overview',
  'notes',
];

/**
 * Raw registry source — to add a new project to SONA, add its entry module in
 * `src/data/projects/entries/` and append it here. Zero page/router/3D changes required.
 */
export const RAW_PROJECT_DEFINITIONS: readonly ProjectDefinition[] = [
  seojunArcadeEntry,
  asterismWriteEntry,
  timeThiefEntry,
  deadHideEntry,
  ...winterGames,
];

export function isSafeExternalUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function buildProjectRegistry(definitions: readonly ProjectDefinition[]): ProjectRecord[] {
  const sorted = [...definitions].sort((a, b) => {
    if (b.year !== a.year) return b.year - a.year;
    const orderA = a.featuredOrder ?? Number.MAX_SAFE_INTEGER;
    const orderB = b.featuredOrder ?? Number.MAX_SAFE_INTEGER;
    if (orderA !== orderB) return orderA - orderB;
    return a.title.localeCompare(b.title, 'ko');
  });

  const padWidth = Math.max(2, String(sorted.length).length);

  return sorted.map((def, idx) => {
    const creators = resolveCreators(def.creatorIds);
    const orderNumber = idx + 1;
    return {
      ...def,
      orderNumber,
      indexLabel: String(orderNumber).padStart(padWidth, '0'),
      creatorDisplay: formatCreatorsDisplay(def.creatorIds),
      creatorNames: creators.map((c) => c.name),
      screenshots: def.screenshots ? [...def.screenshots] : [],
      secondaryLinks: def.secondaryLinks ? [...def.secondaryLinks] : [],
      highlights: def.highlights ? [...def.highlights] : [],
      contentSections: def.contentSections ?? DEFAULT_SECTIONS,
    };
  });
}

export const PROJECTS: ProjectRecord[] = buildProjectRegistry(RAW_PROJECT_DEFINITIONS);

export function getAllProjects(source: readonly ProjectRecord[] = PROJECTS): ProjectRecord[] {
  return [...source];
}

export function getFeaturedProjects(
  limit = 6,
  source: readonly ProjectRecord[] = PROJECTS,
): ProjectRecord[] {
  return source
    .filter((p) => p.featured)
    .sort((a, b) => (a.featuredOrder ?? 999) - (b.featuredOrder ?? 999))
    .slice(0, limit);
}

/**
 * Exact lookup by slug or id. Returns `undefined` for unregistered slugs
 * (never silently redirects to the first project!).
 */
export function getProjectBySlug(
  slug: string,
  source: readonly ProjectRecord[] = PROJECTS,
): ProjectRecord | undefined {
  const normalized = slug.trim().toLowerCase();
  if (!normalized) return undefined;
  return source.find(
    (p) => p.slug.toLowerCase() === normalized || p.id.toLowerCase() === normalized,
  );
}

export function getProjectCreators(project: ProjectRecord): CreatorEntry[] {
  return resolveCreators(project.creatorIds);
}

export function getAdjacentProjects(
  slug: string,
  source: readonly ProjectRecord[] = PROJECTS,
): {
  prev: ProjectRecord | null;
  next: ProjectRecord | null;
  related: ProjectRecord[];
} {
  if (source.length === 0) return { prev: null, next: null, related: [] };
  const idx = source.findIndex((p) => p.slug === slug || p.id === slug);
  if (idx < 0) return { prev: null, next: null, related: [] };

  const current = source[idx];
  const prev = source.length > 1 ? source[(idx - 1 + source.length) % source.length] : null;
  const next = source.length > 1 ? source[(idx + 1) % source.length] : null;

  const relatedExplicit = (current.relatedSlugs ?? [])
    .map((s) => getProjectBySlug(s, source))
    .filter((p): p is ProjectRecord => Boolean(p && p.id !== current.id));

  const fallbackRelated = source.filter(
    (p) => p.id !== current.id && !relatedExplicit.some((r) => r.id === p.id),
  );

  return {
    prev,
    next,
    related: [...relatedExplicit, ...fallbackRelated].slice(0, 3),
  };
}

export type ArchiveSortOption = 'featured' | 'newest' | 'oldest' | 'title-asc' | 'title-desc';

export interface ArchiveQuery {
  search?: string;
  category?: 'all' | ProjectCategory;
  phase?: 'all' | ProjectRecord['phase'];
  creatorId?: 'all' | string;
  authorship?: 'all' | ProjectAuthorship;
  year?: 'all' | number;
  sort?: ArchiveSortOption;
}

export function filterAndSortProjects(
  query: ArchiveQuery,
  source: readonly ProjectRecord[] = PROJECTS,
): ProjectRecord[] {
  const q = (query.search ?? '').trim().toLowerCase();

  const filtered = source.filter((p) => {
    if (query.phase && query.phase !== 'all' && p.phase !== query.phase) return false;
    if (query.category && query.category !== 'all' && p.category !== query.category) {
      return false;
    }
    if (query.creatorId && query.creatorId !== 'all' && !p.creatorIds.includes(query.creatorId)) {
      return false;
    }
    if (query.authorship && query.authorship !== 'all' && p.authorship !== query.authorship) {
      return false;
    }
    if (query.year && query.year !== 'all' && p.year !== query.year) {
      return false;
    }
    if (q) {
      const haystack = [
        p.title,
        p.shortTitle,
        p.englishTitle,
        p.status,
        p.creatorDisplay,
        ...p.creatorNames,
        p.category,
        p.tagline,
        p.description ?? '',
        ...p.tags,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  const sort = query.sort ?? 'featured';
  return filtered.sort((a, b) => {
    if (sort === 'title-asc') return a.title.localeCompare(b.title, 'ko');
    if (sort === 'title-desc') return b.title.localeCompare(a.title, 'ko');
    if (sort === 'oldest') {
      if (a.year !== b.year) return a.year - b.year;
      return a.orderNumber - b.orderNumber;
    }
    if (sort === 'newest') {
      if (b.year !== a.year) return b.year - a.year;
      return a.orderNumber - b.orderNumber;
    }
    // 'featured' default
    if (a.featured !== b.featured) return a.featured ? -1 : 1;
    return a.orderNumber - b.orderNumber;
  });
}

export interface RegistryFacets {
  categories: { value: ProjectCategory; count: number }[];
  creators: { id: string; displayName: string; name: string; count: number }[];
  years: { year: number; count: number }[];
  authorships: { value: ProjectAuthorship; label: string; count: number }[];
}

export function getRegistryFacets(source: readonly ProjectRecord[] = PROJECTS): RegistryFacets {
  const catMap = new Map<ProjectCategory, number>();
  const creatorMap = new Map<string, { id: string; displayName: string; name: string; count: number }>();
  const yearMap = new Map<number, number>();
  const authMap = new Map<ProjectAuthorship, { label: string; count: number }>();

  for (const p of source) {
    catMap.set(p.category, (catMap.get(p.category) ?? 0) + 1);
    yearMap.set(p.year, (yearMap.get(p.year) ?? 0) + 1);

    const prevAuth = authMap.get(p.authorship);
    authMap.set(p.authorship, {
      label: p.authorshipLabel,
      count: (prevAuth?.count ?? 0) + 1,
    });

    const resolvedCreators = resolveCreators(p.creatorIds);
    for (const c of resolvedCreators) {
      const prev = creatorMap.get(c.id);
      creatorMap.set(c.id, {
        id: c.id,
        displayName: c.displayName,
        name: c.name,
        count: (prev?.count ?? 0) + 1,
      });
    }
  }

  return {
    categories: Array.from(catMap.entries()).map(([value, count]) => ({ value, count })),
    creators: Array.from(creatorMap.values()).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'ko')),
    years: Array.from(yearMap.entries())
      .map(([year, count]) => ({ year, count }))
      .sort((a, b) => b.year - a.year),
    authorships: Array.from(authMap.entries()).map(([value, info]) => ({
      value,
      label: info.label,
      count: info.count,
    })),
  };
}

export function getArchiveYears(source: readonly ProjectRecord[] = PROJECTS): number[] {
  return getRegistryFacets(source).years.map((y) => y.year);
}

export interface RegistryValidationIssue {
  slug: string;
  message: string;
}

export function validateProjectRegistry(
  definitions: readonly ProjectDefinition[] = RAW_PROJECT_DEFINITIONS,
): RegistryValidationIssue[] {
  const issues: RegistryValidationIssue[] = [];
  const seenIds = new Set<string>();
  const seenSlugs = new Set<string>();

  for (const entry of definitions) {
    if (seenIds.has(entry.id)) {
      issues.push({ slug: entry.slug, message: `Duplicate project id: ${entry.id}` });
    }
    seenIds.add(entry.id);

    if (seenSlugs.has(entry.slug)) {
      issues.push({ slug: entry.slug, message: `Duplicate project slug: ${entry.slug}` });
    }
    seenSlugs.add(entry.slug);

    if (!isSafeExternalUrl(entry.externalUrl)) {
      issues.push({ slug: entry.slug, message: `Unsafe externalUrl: ${entry.externalUrl}` });
    }
    if (entry.repositoryUrl && !isSafeExternalUrl(entry.repositoryUrl)) {
      issues.push({ slug: entry.slug, message: `Unsafe repositoryUrl: ${entry.repositoryUrl}` });
    }
    for (const link of entry.secondaryLinks ?? []) {
      if (!isSafeExternalUrl(link.url)) {
        issues.push({ slug: entry.slug, message: `Unsafe secondaryLink url: ${link.url}` });
      }
    }
    if (resolveCreators(entry.creatorIds).length === 0) {
      issues.push({
        slug: entry.slug,
        message: `Unresolved creatorIds: ${entry.creatorIds.join(', ')}`,
      });
    }
  }

  return issues;
}
