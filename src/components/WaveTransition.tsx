import type { CSSProperties } from 'react';
import type { TransitionTheme } from '../lib/router';

interface WaveTransitionProps {
  visible: boolean;
  theme: TransitionTheme;
}

/**
 * Fallback Paper-Fold Optical Transition Veil (used only when native View Transitions API is absent).
 * Dynamically takes the destination project's paper stock & print accent — zero hardcoded slugs.
 */
export function WaveTransition({ visible, theme }: WaveTransitionProps) {
  return (
    <div
      className={`paper-transition ${visible ? 'is-visible' : ''}`}
      style={
        {
          '--vt-surface': theme.surface,
          '--vt-accent': theme.accent,
        } as CSSProperties
      }
      aria-hidden="true"
    >
      <span className="paper-transition__sheet" />
      <span className="paper-transition__crease" />
    </div>
  );
}
