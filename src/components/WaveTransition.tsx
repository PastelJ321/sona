import type { TransitionMood } from '../lib/router';

interface WaveTransitionProps {
  visible: boolean;
  mood: TransitionMood;
}

/**
 * Fallback Optical Aperture Dissolve (used only when native View Transitions API is unavailable).
 * Replaces the old 3-layer full-screen rainbow wipe with an understated atmospheric chromatic veil
 * carrying the destination's light temperature without jarring visual interruption.
 */
export function WaveTransition({ visible, mood }: WaveTransitionProps) {
  return (
    <div
      className={`optical-transition optical-transition--${mood} ${visible ? 'is-visible' : ''}`}
      aria-hidden="true"
    >
      <span className="optical-transition__veil" />
      <span className="optical-transition__horizon" />
    </div>
  );
}
