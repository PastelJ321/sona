import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  PROJECTS,
  filterAndSortProjects,
  getRegistryFacets,
  isSafeExternalUrl,
  type ArchiveSortOption,
} from '../data/projects/registry';
import type { ProjectCategory, ProjectRecord } from '../data/projects/schema';
import { prefersReducedMotion } from '../motion/SignalMotion';
import { PaperPosterFallback } from './craft/PaperPosterFallback';

interface ArchiveIndexProps {
  compact?: boolean;
  sharedSlug?: string | null;
  searchQueryString?: string;
  sourceProjects?: readonly ProjectRecord[];
  onSyncSearchParams?: (nextSearch: string) => void;
  onOpenProject: (slug: string, options?: { sharedSlug?: string }) => void;
  onOpenFullArchive?: () => void;
}

type LayoutMode = 'exhibition' | 'editorial';

const phases = {
  all: '전체 상태',
  public: '공개',
  development: '개발 중',
  prototype: '미완성 프로토타입',
};
type Phase = keyof typeof phases;
const SORT_OPTIONS: { value: ArchiveSortOption; label: string }[] = [
  { value: 'featured', label: '추천 전시순' },
  { value: 'newest', label: '최신순' },
  { value: 'oldest', label: '오래된순' },
  { value: 'title-asc', label: '제목 ㄱ-ㅎ' },
  { value: 'title-desc', label: '제목 ㅎ-ㄱ' },
];

function parseInitialParams(searchStr?: string) {
  const params = new URLSearchParams(searchStr ?? '');
  const q = params.get('q') ?? '';
  const cat = (params.get('cat') as 'all' | ProjectCategory) || 'all';
  const creator = params.get('creator') || 'all';
  const yearRaw = params.get('year');
  const year: 'all' | number = yearRaw && /^\d{4}$/.test(yearRaw) ? Number(yearRaw) : 'all';
  const sort = (params.get('sort') as ArchiveSortOption) || 'featured';
  const view: LayoutMode = params.get('view') === 'editorial' ? 'editorial' : 'exhibition';
  const value = params.get('phase') as Phase;
  const phase: Phase = Object.keys(phases).includes(value) ? value : 'all';
  return { q, phase, cat, creator, year, sort, view };
}

/**
 * Interactive Scalable Archive Collection — Interaction Family F (STRUCTURAL TRANSITION / FLIP).
 *
 * - Zero hardcoded project slugs or fixed 2-item assumptions
 * - Supports search (title, creator, tags, description), category, creator, year, sort, and
 *   Exhibition (paper poster deck) vs Editorial List view toggle
 * - Syncs filter state to URL query parameters for shareable & restorable links
 * - True FLIP layout rearrangement animation whenever filter/sort/view changes
 * - Scales cleanly from 0 to 50+ works including imageless entries and long Korean/English titles
 */
export function ArchiveIndex({
  compact = false,
  sharedSlug = null,
  searchQueryString,
  sourceProjects = PROJECTS,
  onSyncSearchParams,
  onOpenProject,
  onOpenFullArchive,
}: ArchiveIndexProps) {
  const initial = useMemo(() => parseInitialParams(searchQueryString), [searchQueryString]);

  const [search, setSearch] = useState(initial.q);
  const [phase, setPhase] = useState<Phase>(initial.phase);
  const [category, setCategory] = useState<'all' | ProjectCategory>(initial.cat);
  const [creatorId, setCreatorId] = useState<string>(initial.creator);
  const [year, setYear] = useState<'all' | number>(initial.year);
  const [sort, setSort] = useState<ArchiveSortOption>(initial.sort);
  const [layoutMode, setLayoutMode] = useState<LayoutMode>(compact ? 'exhibition' : initial.view);
  const [focusedId, setFocusedId] = useState<string>(sourceProjects[0]?.id ?? '');

  // FLIP animation refs
  const itemNodesRef = useRef<Map<string, HTMLElement>>(new Map());
  const prevRectsRef = useRef<Map<string, DOMRect>>(new Map());

  const capturePositionsForFlip = () => {
    if (prefersReducedMotion()) return;
    const map = new Map<string, DOMRect>();
    itemNodesRef.current.forEach((node, id) => {
      if (node.isConnected) {
        map.set(id, node.getBoundingClientRect());
      }
    });
    prevRectsRef.current = map;
  };

  // Sync URL query params cleanly when used on full Archive page
  useEffect(() => {
    if (compact || !onSyncSearchParams) return;
    const params = new URLSearchParams(window.location.search);
    // Preserve diagnostic params like ?fixture= if present
    const next = new URLSearchParams();
    const fixture = params.get('fixture');
    const reduced = params.get('reduced');
    if (fixture) next.set('fixture', fixture);
    if (reduced) next.set('reduced', reduced);
    if (search.trim()) next.set('q', search.trim());
    if (phase !== 'all') next.set('phase', phase);
    if (category !== 'all') next.set('cat', category);
    if (creatorId !== 'all') next.set('creator', creatorId);
    if (year !== 'all') next.set('year', String(year));
    if (sort !== 'featured') next.set('sort', sort);
    if (layoutMode !== 'exhibition') next.set('view', layoutMode);

    const qs = next.toString();
    const currentQs = window.location.search.replace(/^\?/, '');
    if (qs !== currentQs) {
      onSyncSearchParams(qs);
    }
  }, [compact, onSyncSearchParams, search, phase, category, creatorId, year, sort, layoutMode]);

  const facets = useMemo(() => getRegistryFacets(sourceProjects), [sourceProjects]);

  const filtered = useMemo(
    () =>
      filterAndSortProjects(
        {
          search,
          phase,
          category,
          creatorId,
          year,
          sort,
        },
        sourceProjects,
      ),
    [search, phase, category, creatorId, year, sort, sourceProjects],
  );

  // Play FLIP rearrangement animations synchronously after filtered/sorted layout commits
  useLayoutEffect(() => {
    if (prefersReducedMotion() || prevRectsRef.current.size === 0) {
      prevRectsRef.current.clear();
      return;
    }
    const prevRects = prevRectsRef.current;
    prevRectsRef.current = new Map();

    itemNodesRef.current.forEach((node, id) => {
      const first = prevRects.get(id);
      node.getAnimations().forEach((a) => a.cancel());
      if (!node.isConnected) return;
      const last = node.getBoundingClientRect();

      if (first) {
        const dx = first.left - last.left;
        const dy = first.top - last.top;
        if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
          node.animate(
            [
              { transform: `translate3d(${dx}px, ${dy}px, 0) scale(0.985)` },
              { transform: 'translate3d(0, 0, 0) scale(1)' },
            ],
            {
              duration: 420,
              easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            },
          );
        }
      } else {
        // Newly revealed item folds gently into place
        node.animate(
          [
            { opacity: 0, transform: 'translate3d(0, 14px, 0) scale(0.97)' },
            { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' },
          ],
          {
            duration: 320,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          },
        );
      }
    });
  }, [filtered, layoutMode]);

  const registerItemNode = (id: string) => (el: HTMLElement | null) => {
    if (el) itemNodesRef.current.set(id, el);
    else itemNodesRef.current.delete(id);
  };

  const activePreview: ProjectRecord | undefined =
    filtered.find((p) => p.id === focusedId) ?? filtered[0] ?? sourceProjects[0];

  const hasActiveFilters =
    search.trim().length > 0 ||
    phase !== 'all' ||
    category !== 'all' ||
    creatorId !== 'all' ||
    year !== 'all' ||
    sort !== 'featured';

  const resetAllFilters = () => {
    capturePositionsForFlip();
    setSearch('');
    setPhase('all');
    setCategory('all');
    setCreatorId('all');
    setYear('all');
    setSort('featured');
  };

  const updateWithFlip = (fn: () => void) => {
    capturePositionsForFlip();
    fn();
  };

  return (
    <div className="archive-collection">
      {/* Optical Glass Search & Filter Controls */}
      <div className="archive-controls">
        {!compact && (
          <div className="archive-search-row">
            <label className="glass-search-box" aria-label="작품 검색">
              <span className="glass-search-box__icon mono" aria-hidden="true">
                SEARCH
              </span>
              <input
                type="search"
                value={search}
                onChange={(e) => updateWithFlip(() => setSearch(e.target.value))}
                placeholder="작품명, 제작자, 태그, 설명으로 찾기..."
                className="glass-search-box__input"
              />
              {search && (
                <button
                  type="button"
                  className="glass-search-box__clear mono"
                  onClick={() => updateWithFlip(() => setSearch(''))}
                  aria-label="검색어 지우기"
                >
                  ×
                </button>
              )}
            </label>

            <div className="archive-view-cluster">
              <label className="archive-sort-select mono">
                <span className="sr-only">정렬 방식</span>
                <select
                  value={sort}
                  onChange={(e) => updateWithFlip(() => setSort(e.target.value as ArchiveSortOption))}
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>

              <div className="archive-view-toggle" role="group" aria-label="보기 방식 전환">
                <button
                  type="button"
                  className={layoutMode === 'exhibition' ? 'is-active' : ''}
                  aria-pressed={layoutMode === 'exhibition'}
                  onClick={() => updateWithFlip(() => setLayoutMode('exhibition'))}
                >
                  전시형
                </button>
                <button
                  type="button"
                  className={layoutMode === 'editorial' ? 'is-active' : ''}
                  aria-pressed={layoutMode === 'editorial'}
                  onClick={() => updateWithFlip(() => setLayoutMode('editorial'))}
                >
                  목록형
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="archive-filter-bar">
          <div className="archive-filter-group" role="group" aria-label="분야 필터">
            <span className="archive-filter-group__label mono">CATEGORY</span>
            <button
              type="button"
              className={`paper-chip ${category === 'all' ? 'is-active' : ''}`}
              aria-pressed={category === 'all'}
              onClick={() => updateWithFlip(() => setCategory('all'))}
            >
              전체 <em>{sourceProjects.length}</em>
            </button>
            {facets.categories.map((cat) => (
              <button
                key={cat.value}
                type="button"
                className={`paper-chip ${category === cat.value ? 'is-active' : ''}`}
                aria-pressed={category === cat.value}
                onClick={() => updateWithFlip(() => setCategory(cat.value))}
              >
                {cat.value} <em>{cat.count}</em>
              </button>
            ))}
          </div>

          {!compact && (
            <div className="edition-tabs" role="group" aria-label="작품 상태">
              {(Object.keys(phases) as Phase[]).map((key) => (
                <button
                  type="button"
                  key={key}
                  aria-pressed={phase === key}
                  onClick={() => updateWithFlip(() => setPhase(key))}
                >
                  {phases[key]}
                </button>
              ))}
            </div>
          )}
          {!compact && facets.creators.length > 0 && (
            <div className="archive-filter-group" role="group" aria-label="제작자 필터">
              <span className="archive-filter-group__label mono">CREATOR</span>
              <button
                type="button"
                className={`paper-chip ${creatorId === 'all' ? 'is-active' : ''}`}
                aria-pressed={creatorId === 'all'}
                onClick={() => updateWithFlip(() => setCreatorId('all'))}
              >
                전체 제작자
              </button>
              {facets.creators.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={`paper-chip ${creatorId === c.id ? 'is-active' : ''}`}
                  aria-pressed={creatorId === c.id}
                  onClick={() => updateWithFlip(() => setCreatorId(c.id))}
                >
                  {c.displayName} <em>{c.count}</em>
                </button>
              ))}
            </div>
          )}

          {!compact && facets.years.length > 1 && (
            <div className="archive-filter-group" role="group" aria-label="연도 필터">
              <span className="archive-filter-group__label mono">YEAR</span>
              <button
                type="button"
                className={`paper-chip ${year === 'all' ? 'is-active' : ''}`}
                aria-pressed={year === 'all'}
                onClick={() => updateWithFlip(() => setYear('all'))}
              >
                전체 연도
              </button>
              {facets.years.map((y) => (
                <button
                  key={y.year}
                  type="button"
                  className={`paper-chip ${year === y.year ? 'is-active' : ''}`}
                  aria-pressed={year === y.year}
                  onClick={() => updateWithFlip(() => setYear(y.year))}
                >
                  {y.year} <em>{y.count}</em>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="archive-status-strip mono" aria-live="polite">
          <span>
            SHOWING{' '}
            <strong>
              {String(compact ? Math.min(4, filtered.length) : filtered.length).padStart(2, '0')}
            </strong>{' '}
            OF {String(sourceProjects.length).padStart(2, '0')} WORKS
          </span>
          {hasActiveFilters && (
            <button type="button" className="archive-reset-btn" onClick={resetAllFilters}>
              필터 초기화 ×
            </button>
          )}
        </div>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="archive-empty-paper">
          <span className="mono archive-empty-paper__code">00 RESULTS</span>
          <p>조건에 맞는 전시 작품이 없습니다.</p>
          {hasActiveFilters && (
            <button type="button" className="btn btn--paper-ink" onClick={resetAllFilters}>
              모든 작품 다시 보기
            </button>
          )}
        </div>
      ) : layoutMode === 'exhibition' ? (
        /* EXHIBITION VIEW: Asymmetric Paper Poster & Collage Cards with FLIP Rearrangement */
        <div className={`archive-poster-grid ${compact ? 'is-compact' : ''}`}>
          {(compact ? filtered.slice(0, 4) : filtered).map((project, idx) => {
            const { palette, paperTreatment, typography } = project.presentation;
            const coverSrc =
              project.artwork?.posterSrc ?? project.artwork?.coverSrc ?? project.screenshots[0]?.src;
            const coverAlt = project.artwork?.coverAlt ?? project.screenshots[0]?.alt ?? project.title;
            const safeUrl = isSafeExternalUrl(project.externalUrl) ? project.externalUrl : '#';
            const isWide = !compact && filtered.length % 2 === 1 && idx === 0;
            const tiltDeg = idx % 3 === 0 ? -0.9 : idx % 3 === 1 ? 0.8 : -0.4;

            return (
              <article
                key={project.id}
                ref={registerItemNode(project.id)}
                className={`poster-card poster-card--edge-${paperTreatment.edgeStyle} ${
                  isWide ? 'poster-card--featured' : ''
                }`}
                style={
                  {
                    '--card-paper': palette.paper,
                    '--card-surface': palette.surface,
                    '--card-ink': palette.ink,
                    '--card-muted': palette.muted,
                    '--card-accent': palette.accent,
                    '--card-secondary': palette.secondary,
                    '--card-border': palette.border,
                    '--card-tilt': `${tiltDeg}deg`,
                  } as CSSProperties
                }
                onPointerEnter={() => setFocusedId(project.id)}
              >
                <div className="poster-card__pin mono">
                  <span>{project.indexLabel}</span>
                  <span>
                    {project.category} · {phases[project.phase]}
                  </span>
                  <span>{project.year}</span>
                </div>

                <button
                  type="button"
                  className="poster-card__media"
                  style={
                    sharedSlug === project.slug
                      ? { viewTransitionName: `project-plate-${project.slug}` }
                      : undefined
                  }
                  onClick={() => onOpenProject(project.slug, { sharedSlug: project.slug })}
                  aria-label={`${project.title} 상세 전시 보기`}
                >
                  {coverSrc ? (
                    <>
                      <img
                        src={coverSrc}
                        alt={project.artwork?.posterSrc ? '' : coverAlt}
                        loading="lazy"
                        decoding="async"
                        className="poster-card__img"
                      />
                      <span className="poster-card__stamp mono" hidden={!!project.artwork?.posterSrc}>
                        {typography.stampLabel}
                      </span>
                    </>
                  ) : (
                    <PaperPosterFallback project={project} compact />
                  )}
                </button>

                <div className="poster-card__body">
                  <div className="poster-card__creator mono">{project.creatorDisplay}</div>
                  <h3 className="poster-card__title">
                    <button
                      type="button"
                      onClick={() => onOpenProject(project.slug, { sharedSlug: project.slug })}
                    >
                      {project.title}
                    </button>
                  </h3>
                  <p className="poster-card__tagline">{project.tagline}</p>

                  <div className="poster-card__tags mono">
                    {project.tags.slice(0, 3).map((tag) => (
                      <span key={tag}>#{tag}</span>
                    ))}
                  </div>

                  <div className="poster-card__actions mono">
                    <button
                      type="button"
                      className="archive-inline-action"
                      onClick={() => onOpenProject(project.slug, { sharedSlug: project.slug })}
                    >
                      상세 전시 →
                    </button>
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="archive-inline-action archive-inline-action--ext"
                    >
                      {project.externalLabel} ↗
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        /* EDITORIAL LIST VIEW: Crisp Scannable Catalogue + Sticky Paper Preview Plate */
        <div className="archive-editorial-stage">
          <ol className="archive-ledger-list">
            {filtered.map((project) => {
              const isFocused = activePreview?.id === project.id;
              const { palette } = project.presentation;
              const safeUrl = isSafeExternalUrl(project.externalUrl) ? project.externalUrl : '#';
              const coverSrc =
                project.artwork?.posterSrc ?? project.artwork?.coverSrc ?? project.screenshots[0]?.src;

              return (
                <li
                  key={project.id}
                  ref={registerItemNode(project.id)}
                  className={`archive-ledger-row ${isFocused ? 'is-focused' : ''}`}
                  style={{ '--row-accent': palette.accent } as CSSProperties}
                  onPointerEnter={() => setFocusedId(project.id)}
                >
                  <div className="archive-ledger-row__meta mono">
                    <span className="archive-ledger-row__idx">{project.indexLabel}</span>
                    <span>
                      {project.category} · {phases[project.phase]}
                    </span>
                    <span>·</span>
                    <span>{project.creatorDisplay}</span>
                    <span className="archive-ledger-row__year">{project.year}</span>
                  </div>

                  <div className="archive-ledger-row__main">
                    <h3 className="archive-ledger-row__title">
                      <button
                        type="button"
                        onFocus={() => setFocusedId(project.id)}
                        onClick={() => onOpenProject(project.slug, { sharedSlug: project.slug })}
                      >
                        <span>{project.title}</span>
                        <span className="archive-ledger-row__arrow" aria-hidden="true">
                          →
                        </span>
                      </button>
                    </h3>
                    <p className="archive-ledger-row__tagline">{project.tagline}</p>
                  </div>

                  <div className="archive-ledger-row__mobile-media">
                    {coverSrc ? (
                      <img src={coverSrc} alt={project.title} loading="lazy" decoding="async" />
                    ) : (
                      <PaperPosterFallback project={project} compact />
                    )}
                  </div>

                  <div className="archive-ledger-row__foot mono">
                    <div className="archive-ledger-row__tags">
                      {project.tags.slice(0, 4).map((tag) => (
                        <span key={tag}>#{tag}</span>
                      ))}
                    </div>
                    <div className="archive-ledger-row__links">
                      <button
                        type="button"
                        className="archive-inline-action"
                        onClick={() => onOpenProject(project.slug, { sharedSlug: project.slug })}
                      >
                        자세히 →
                      </button>
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="archive-inline-action archive-inline-action--ext"
                      >
                        {project.externalLabel} ↗
                      </a>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>

          {activePreview && (
            <aside className="archive-sticky-preview" aria-label="선택된 작품 포스터 미리보기">
              <div
                className="archive-preview-sheet"
                style={
                  {
                    '--preview-paper': activePreview.presentation.palette.paper,
                    '--preview-accent': activePreview.presentation.palette.accent,
                  } as CSSProperties
                }
              >
                <div className="archive-preview-sheet__bar mono">
                  <span>FIG. {activePreview.indexLabel}</span>
                  <span>{activePreview.creatorDisplay}</span>
                </div>
                <button
                  type="button"
                  className="archive-preview-sheet__media"
                  style={
                    sharedSlug === activePreview.slug
                      ? { viewTransitionName: `project-plate-${activePreview.slug}` }
                      : undefined
                  }
                  onClick={() => onOpenProject(activePreview.slug, { sharedSlug: activePreview.slug })}
                  aria-label={`${activePreview.title} 상세 전시로 이동`}
                >
                  {activePreview.artwork?.coverSrc || activePreview.screenshots[0]?.src ? (
                    <img
                      src={activePreview.artwork?.coverSrc ?? activePreview.screenshots[0].src}
                      alt={activePreview.artwork?.coverAlt ?? activePreview.title}
                      loading="lazy"
                      decoding="async"
                    />
                  ) : (
                    <PaperPosterFallback project={activePreview} compact />
                  )}
                </button>
                <div className="archive-preview-sheet__body">
                  <strong>{activePreview.title}</strong>
                  <p>{activePreview.description ?? activePreview.tagline}</p>
                </div>
              </div>
            </aside>
          )}
        </div>
      )}

      {compact && onOpenFullArchive && (
        <div className="archive-compact-cta">
          <p className="mono">{PROJECTS.length} WORKS</p>
          <button type="button" className="btn btn--paper-ink" onClick={onOpenFullArchive}>
            <span>전체 작품 검색·필터 열기</span>
            <span aria-hidden="true">→</span>
          </button>
        </div>
      )}
    </div>
  );
}
