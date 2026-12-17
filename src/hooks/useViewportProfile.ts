import { useEffect, useState } from 'react';

export type DeviceClass = 'mobile' | 'tablet-portrait' | 'tablet-landscape' | 'desktop';

export interface ViewportProfile {
  width: number;
  height: number;
  deviceClass: DeviceClass;
  input: { touch: boolean; coarse: boolean; fine: boolean; hover: boolean };
  isTouch: boolean;
  isCoarsePointer: boolean;
  prefersReducedMotion: boolean;
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
}

function readViewportProfile(): ViewportProfile {
  if (typeof window === 'undefined') {
    return {
      width: 1440,
      height: 900,
      deviceClass: 'desktop',
      input: { touch: false, coarse: false, fine: true, hover: true },
      isTouch: false,
      isCoarsePointer: false,
      prefersReducedMotion: false,
      isMobile: false,
      isTablet: false,
      isDesktop: true,
    };
  }

  const width = window.innerWidth;
  const height = window.innerHeight;
  const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
  const isTouch = isCoarsePointer || navigator.maxTouchPoints > 0;
  const prefersReducedMotion =
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    new URLSearchParams(window.location.search).get('reduced') === '1';

  const fine = matchMedia('(any-pointer:fine)').matches;
  const hover = matchMedia('(any-hover:hover)').matches;
  const deviceClass: DeviceClass =
    width < 600 || height < 500
      ? 'mobile'
      : height >= width && width <= 1100
        ? 'tablet-portrait'
        : width <= 1220 || (width <= 1366 && width / height < 1.48)
          ? 'tablet-landscape'
          : 'desktop';

  return {
    input: { touch: isTouch, coarse: isCoarsePointer, fine, hover },
    width,
    height,
    deviceClass,
    isTouch,
    isCoarsePointer,
    prefersReducedMotion,
    isMobile: deviceClass === 'mobile',
    isTablet: deviceClass === 'tablet-portrait' || deviceClass === 'tablet-landscape',
    isDesktop: deviceClass === 'desktop',
  };
}

export function useViewportProfile(): ViewportProfile {
  const [profile, setProfile] = useState<ViewportProfile>(() => readViewportProfile());

  useEffect(() => {
    let rafId = 0;
    const handleChange = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        setProfile(readViewportProfile());
      });
    };

    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const inputs = ['(pointer: coarse)', '(any-pointer:fine)', '(any-hover:hover)'].map((q) =>
      matchMedia(q),
    );

    window.addEventListener('resize', handleChange, { passive: true });
    window.addEventListener('orientationchange', handleChange, { passive: true });
    motionMq.addEventListener('change', handleChange);
    inputs.forEach((m) => m.addEventListener('change', handleChange));

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleChange);
      window.removeEventListener('orientationchange', handleChange);
      motionMq.removeEventListener('change', handleChange);
      inputs.forEach((m) => m.removeEventListener('change', handleChange));
    };
  }, []);

  return profile;
}
