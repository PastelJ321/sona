import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { getProjectBySlug } from '../data/projects/registry';

export type RouteMatch =
  | { view: 'home' }
  | { view: 'project'; slug: string }
  | { view: 'archive' }
  | { view: 'about' }
  | { view: 'not-found'; path: string };

export interface TransitionTheme {
  surface: string;
  accent: string;
  label: string;
}

export interface NavigateOptions {
  hash?: string;
  search?: string;
  sharedSlug?: string;
}

type ViewTransitionDocument = Document & {
  startViewTransition?: (callback: () => void | Promise<void>) => {
    finished: Promise<void>;
    ready: Promise<void>;
  };
};

// Wait for a lazy route to replace its Suspense fallback before the browser
// captures the second poster. Bound the wait on a stalled connection.
function waitForRoute() {
  const main = document.getElementById('main-content');
  if (!main?.querySelector('.route-loading')) return;
  return new Promise<void>((resolve) => {
    const done = () => {
      observer.disconnect();
      clearTimeout(timer);
      resolve();
    };
    const observer = new MutationObserver(() => {
      if (!main.querySelector('.route-loading')) done();
    });
    const timer = window.setTimeout(done, 700);
    observer.observe(main, { childList: true, subtree: true });
  });
}

export function parseRoute(pathname: string): RouteMatch {
  const pathOnly = pathname.split(/[?#]/)[0] || '/';
  const clean = pathOnly.replace(/\/+$/, '') || '/';

  if (clean === '/' || clean === '/index.html') {
    return { view: 'home' };
  }
  if (clean === '/archive' || clean === '/works') {
    return { view: 'archive' };
  }
  if (clean === '/about') {
    return { view: 'about' };
  }
  if (clean.startsWith('/works/')) {
    const rawSlug = clean.slice('/works/'.length);
    try {
      const slug = decodeURIComponent(rawSlug).trim();
      if (slug && !slug.includes('/')) {
        return { view: 'project', slug };
      }
    } catch {
      return { view: 'not-found', path: clean };
    }
  }
  return { view: 'not-found', path: clean };
}

function resolveTransitionTheme(to: string): TransitionTheme {
  const match = parseRoute(to);
  if (match.view === 'project') {
    const project = getProjectBySlug(match.slug);
    if (project) {
      return {
        surface: project.presentation.palette.paper,
        accent: project.presentation.palette.accent,
        label: project.shortTitle,
      };
    }
  }
  if (match.view === 'archive') {
    return { surface: '#F4F1E8', accent: '#426EAA', label: 'ARCHIVE' };
  }
  if (match.view === 'about') {
    return { surface: '#F6F1E6', accent: '#E7A29A', label: 'ABOUT' };
  }
  return { surface: '#EDF5F8', accent: '#397E9B', label: 'SONA' };
}

/**
 * Spatial Continuity Router — SONA Creative Direction 4.0.
 *
 * - Zero hardcoded project slugs: derives transition palette dynamically from Project Registry
 * - Preserves query string state (for Archive search/filter URL sync)
 * - Uses native View Transitions API for shared-element paper/poster morphs
 * - Provides graceful paper-fold veil fallback when View Transitions are unsupported
 * - Handles browser back/forward scroll memory, deep links, hashes, rapid clicks & keyboard focus
 */
export function useRouter() {
  const [locationState, setLocationState] = useState<{ pathname: string; search: string }>(() =>
    typeof window !== 'undefined'
      ? { pathname: window.location.pathname, search: window.location.search }
      : { pathname: '/', search: '' },
  );
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [transitionTheme, setTransitionTheme] = useState<TransitionTheme>({
    surface: '#F4F1E8',
    accent: '#397E9B',
    label: 'SONA',
  });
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
    const initialRestoration = history.scrollRestoration;
    history.scrollRestoration = 'manual';
    const handlePopState = () => {
      clearPendingTimers();
      const seq = ++navSeqRef.current;
      const nextPath = window.location.pathname;
      const nextSearch = window.location.search;
      const savedY = scrollHistoryRef.current.get(nextPath) ?? 0;

      const doc = document as ViewTransitionDocument;
      const reduced =
        window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
        new URLSearchParams(nextSearch).get('reduced') === '1';

      const commit = () => {
        if (navSeqRef.current !== seq) return;
        flushSync(() => {
          setLocationState({ pathname: nextPath, search: nextSearch });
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
      history.scrollRestoration = initialRestoration;
      window.removeEventListener('popstate', handlePopState);
    };
  }, [clearPendingTimers, focusMainLandmark]);

  useEffect(() => {
    if (window.location.hash) {
      const hashId = window.location.hash.slice(1);
      requestAnimationFrame(() => {
        document.getElementById(hashId)?.scrollIntoView({ behavior: 'auto', block: 'start' });
      });
    }
  }, []);

  const replaceSearch = useCallback((nextSearch: string) => {
    const normalized = nextSearch ? (nextSearch.startsWith('?') ? nextSearch : `?${nextSearch}`) : '';
    const nextUrl = `${window.location.pathname}${normalized}${window.location.hash}`;
    window.history.replaceState(null, '', nextUrl);
    setLocationState((prev) => ({ ...prev, search: normalized }));
  }, []);

  const navigate = useCallback(
    (to: string, options?: NavigateOptions) => {
      const [rawPath, inlineQuery] = to.split('?');
      const targetPath = rawPath || '/';
      const rawSearch = options?.search ?? (inlineQuery ? `?${inlineQuery}` : '');
      const targetSearch = rawSearch ? (rawSearch.startsWith('?') ? rawSearch : `?${rawSearch}`) : '';
      const targetHash = options?.hash ? `#${options.hash}` : '';
      const targetUrl = `${targetPath}${targetSearch}${targetHash}`;

      const currentFull = `${window.location.pathname}${window.location.search}${window.location.hash}`;
      const prefersReduced =
        window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
        new URLSearchParams(window.location.search).get('reduced') === '1';

      if (targetPath === window.location.pathname && options?.hash && !targetSearch) {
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
        setLocationState({ pathname: targetPath, search: targetSearch });
        setSharedSlug(null);
        setIsTransitioning(false);
        finishScrollAndFocus();
        return;
      }

      setTransitionTheme(resolveTransitionTheme(targetPath));

      if (options?.sharedSlug) {
        flushSync(() => setSharedSlug(options.sharedSlug!));
      }

      const doc = document as ViewTransitionDocument;
      if (typeof doc.startViewTransition === 'function') {
        try {
          const vt = doc.startViewTransition(() => {
            if (navSeqRef.current !== seq) return;
            window.history.pushState(null, '', targetUrl);
            flushSync(() => {
              setLocationState({ pathname: targetPath, search: targetSearch });
            });
            finishScrollAndFocus();
            return waitForRoute();
          });
          void vt.ready.catch(() => {});
          void vt.finished
            .catch(() => {})
            .finally(() => {
              if (navSeqRef.current === seq) {
                setSharedSlug(null);
                setIsTransitioning(false);
              }
            });
          return;
        } catch {
          // Graceful fallback below
        }
      }

      setIsTransitioning(true);
      const t1 = window.setTimeout(() => {
        if (navSeqRef.current !== seq) return;
        window.history.pushState(null, '', targetUrl);
        setLocationState({ pathname: targetPath, search: targetSearch });
        finishScrollAndFocus();

        const t2 = window.setTimeout(() => {
          if (navSeqRef.current !== seq) return;
          setIsTransitioning(false);
          setSharedSlug(null);
        }, 180);
        timersRef.current.push(t2);
      }, 150);
      timersRef.current.push(t1);
    },
    [clearPendingTimers, focusMainLandmark],
  );

  return {
    pathname: locationState.pathname,
    search: locationState.search,
    route: parseRoute(locationState.pathname),
    navigate,
    replaceSearch,
    isTransitioning,
    transitionTheme,
    sharedSlug,
  };
}
