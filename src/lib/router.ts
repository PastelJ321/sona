import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

export type RouteMatch =
  | { view: 'home' }
  | { view: 'project'; slug: string }
  | { view: 'archive' }
  | { view: 'about' };

export type TransitionMood = 'daylight' | 'arcade' | 'asterism' | 'archive' | 'about';

export interface NavigateOptions {
  hash?: string;
  sharedSlug?: string;
}

type ViewTransitionDocument = Document & {
  startViewTransition?: (callback: () => void) => {
    finished: Promise<void>;
    ready: Promise<void>;
  };
};

export function parseRoute(pathname: string): RouteMatch {
  const clean = pathname.replace(/\/+$/, '') || '/';

  if (clean === '/' || clean === '/index.html') {
    return { view: 'home' };
  }
  if (clean === '/archive') {
    return { view: 'archive' };
  }
  if (clean === '/about') {
    return { view: 'about' };
  }
  if (clean.startsWith('/works/')) {
    const slug = decodeURIComponent(clean.slice('/works/'.length));
    if (slug) {
      return { view: 'project', slug };
    }
  }
  return { view: 'home' };
}

function resolveTransitionMood(to: string): TransitionMood {
  const match = parseRoute(to);
  if (match.view === 'project') {
    return match.slug === 'seojun-arcade' ? 'arcade' : 'asterism';
  }
  if (match.view === 'archive') return 'archive';
  if (match.view === 'about') return 'about';
  return 'daylight';
}

/**
 * Spatial Continuity Router — SONA Creative Direction 3.0.
 *
 * Replaces generic timer-based full-screen gradient wipes with:
 * - Native View Transitions API (`document.startViewTransition`) for shared-element image/title morphs
 * - Graceful, interruptible optical aperture dissolve fallback for non-supporting browsers
 * - Per-route scroll memory on browser back/forward (`popstate`)
 * - Rapid navigation safety via sequence counter & accessible main-landmark focus management
 */
export function useRouter() {
  const [pathname, setPathname] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/',
  );
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [transitionMood, setTransitionMood] = useState<TransitionMood>('daylight');
  const [sharedSlug, setSharedSlug] = useState<string | null>(null);

  const navSeqRef = useRef(0);
  const scrollHistoryRef = useRef<Map<string, number>>(new Map());
  const timersRef = useRef<number[]>([]);

  const clearPendingTimers = useCallback(() => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
  }, []);

  const focusMainLandmark = useCallback(() => {
    requestAnimationFrame(() => {
      const main = document.getElementById('main-content');
      if (main) main.focus({ preventScroll: true });
    });
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      clearPendingTimers();
      navSeqRef.current++;
      const nextPath = window.location.pathname;
      const savedY = scrollHistoryRef.current.get(nextPath) ?? 0;

      const doc = document as ViewTransitionDocument;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const commit = () => {
        flushSync(() => {
          setPathname(nextPath);
          setIsTransitioning(false);
          setSharedSlug(null);
        });
        window.scrollTo({ top: savedY, behavior: 'instant' as ScrollBehavior });
      };

      if (!reduced && typeof doc.startViewTransition === 'function') {
        try {
          doc.startViewTransition(commit);
        } catch {
          commit();
        }
      } else {
        commit();
      }
      focusMainLandmark();
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      clearPendingTimers();
      window.removeEventListener('popstate', handlePopState);
    };
  }, [clearPendingTimers, focusMainLandmark]);

  // Handle initial deep-link hash scroll cleanly on first load
  useEffect(() => {
    if (window.location.hash) {
      const hashId = window.location.hash.slice(1);
      requestAnimationFrame(() => {
        document.getElementById(hashId)?.scrollIntoView({ behavior: 'auto', block: 'start' });
      });
    }
  }, []);

  const navigate = useCallback(
    (to: string, options?: NavigateOptions) => {
      const targetUrl = options?.hash ? `${to}#${options.hash}` : to;
      const currentFull = `${window.location.pathname}${window.location.hash}`;
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      // Same-page hash navigation
      if (to === window.location.pathname && options?.hash) {
        const el = document.getElementById(options.hash);
        if (el) {
          el.scrollIntoView({
            behavior: prefersReduced ? 'auto' : 'smooth',
            block: 'start',
          });
          window.history.replaceState(null, '', targetUrl);
        }
        return;
      }

      if (currentFull === targetUrl) {
        window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
        return;
      }

      // Preserve current scroll position for back-button restoration
      scrollHistoryRef.current.set(window.location.pathname, window.scrollY);
      clearPendingTimers();
      const seq = ++navSeqRef.current;

      const finishScrollAndFocus = () => {
        if (options?.hash) {
          requestAnimationFrame(() => {
            document.getElementById(options.hash!)?.scrollIntoView({
              behavior: prefersReduced ? 'auto' : 'smooth',
              block: 'start',
            });
          });
        } else {
          window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
        }
        focusMainLandmark();
      };

      if (prefersReduced) {
        window.history.pushState(null, '', targetUrl);
        setPathname(to);
        setSharedSlug(null);
        setIsTransitioning(false);
        finishScrollAndFocus();
        return;
      }

      const mood = resolveTransitionMood(to);
      setTransitionMood(mood);

      // Mark shared element slug synchronously before View Transition snapshot
      if (options?.sharedSlug) {
        flushSync(() => setSharedSlug(options.sharedSlug!));
      }

      const doc = document as ViewTransitionDocument;
      if (typeof doc.startViewTransition === 'function') {
        try {
          const vt = doc.startViewTransition(() => {
            window.history.pushState(null, '', targetUrl);
            flushSync(() => {
              setPathname(to);
            });
            finishScrollAndFocus();
          });
          void vt.finished.finally(() => {
            if (navSeqRef.current === seq) {
              setSharedSlug(null);
              setIsTransitioning(false);
            }
          });
          return;
        } catch {
          // Fall through cleanly to optical aperture dissolve
        }
      }

      // Graceful interruptible optical aperture dissolve (no rainbow curtain!)
      setIsTransitioning(true);
      const t1 = window.setTimeout(() => {
        if (navSeqRef.current !== seq) return;
        window.history.pushState(null, '', targetUrl);
        setPathname(to);
        finishScrollAndFocus();

        const t2 = window.setTimeout(() => {
          if (navSeqRef.current !== seq) return;
          setIsTransitioning(false);
          setSharedSlug(null);
        }, 170);
        timersRef.current.push(t2);
      }, 140);
      timersRef.current.push(t1);
    },
    [clearPendingTimers, focusMainLandmark],
  );

  return {
    pathname,
    route: parseRoute(pathname),
    navigate,
    isTransitioning,
    transitionMood,
    sharedSlug,
  };
}
