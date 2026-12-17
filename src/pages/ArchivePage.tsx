import { useMemo } from 'react';
import { ArchiveIndex } from '../components/ArchiveIndex';
import { KineticCollageHeading } from '../components/craft/KineticCollageHeading';
import { PROJECTS, getRegistryFacets } from '../data/projects/registry';
import { generateScalabilityFixtures } from '../data/projects/scalability.fixtures';
import type { NavigateOptions } from '../lib/router';

interface ArchivePageProps {
  sharedSlug: string | null;
  searchQueryString: string;
  onSyncSearchParams: (nextSearch: string) => void;
  onNavigate: (to: string, options?: NavigateOptions) => void;
}

/**
 * SONA 4.0 Archive / Works Page — Paper & Collage Collection.
 * Replaces the detached dark wave canvas of 3.0 with sliced kinetic Korean typography,
 * dynamic registry facets, FLIP layout rearrangement, and scalability fixture testing (`?fixture=N`).
 */
export function ArchivePage({
  sharedSlug,
  searchQueryString,
  onSyncSearchParams,
  onNavigate,
}: ArchivePageProps) {
  const fixtureCount = useMemo(() => {
    const raw = new URLSearchParams(searchQueryString).get('fixture');
    if (raw === null) return null;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100) return null;
    return Math.floor(parsed);
  }, [searchQueryString]);

  const activeProjects = useMemo(
    () => (fixtureCount !== null ? generateScalabilityFixtures(fixtureCount) : PROJECTS),
    [fixtureCount],
  );

  const facets = useMemo(() => getRegistryFacets(activeProjects), [activeProjects]);

  return (
    <div className="subpage subpage--archive">
      <section className="paper-opener">
        <div className="container">
          <div className="paper-opener__bar mono">
            <span>SONA ARCHIVE · PLAYFUL COLLECTION</span>
            <span>
              {String(activeProjects.length).padStart(2, '0')} WORKS ·{' '}
              {String(facets.creators.length).padStart(2, '0')} CREATORS
            </span>
          </div>

          <div className="paper-opener__grid">
            <div className="paper-opener__title-col">
              <span className="paper-eyebrow mono">WORKS &amp; INDEX</span>
              <KineticCollageHeading
                as="h1"
                text="프로젝트 기록"
                variant="sliced"
                className="paper-opener__heading"
              />
            </div>

            <div className="paper-opener__aside">
              <svg className="archive-crease" viewBox="0 -14 520 132" aria-hidden>
                {[0, 1, 2, 3, 4].map((i) => (
                  <path
                    key={i}
                    d="M0 24Q94 150 186 62T321 46Q380 160 518 12"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={6 - i}
                    transform={`translate(0 ${i * 8 - 14})`}
                  />
                ))}
              </svg>
              {fixtureCount !== null && (
                <p className="fixture-banner mono">
                  SCALABILITY FIXTURE MODE · {fixtureCount} SYNTHETIC WORKS (TEST ONLY)
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="subpage-body subpage-body--archive">
        <div className="container">
          <ArchiveIndex
            sharedSlug={sharedSlug}
            searchQueryString={searchQueryString}
            sourceProjects={activeProjects}
            onSyncSearchParams={onSyncSearchParams}
            onOpenProject={(slug, opts) => {
              const suffix = fixtureCount !== null ? `?fixture=${fixtureCount}` : '';
              onNavigate(`/works/${slug}${suffix}`, opts);
            }}
          />
        </div>
      </section>
    </div>
  );
}
