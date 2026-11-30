import type { TransitionMood } from '../lib/router';

interface WaveTransitionProps {
  visible: boolean;
  mood: TransitionMood;
}

/**
 * Interaction J — Destination-Aware Optical Wave Route Transition.
 * Adapts sweep direction, geometry, and chromatic palette to the destination scene:
 * - arcade: Diagonal Chromatic Pulse (Cobalt -> Vibrant Pink -> Sun Yellow)
 * - asterism: Quiet Daylight Folio Veil (Sea Glass -> Sky -> Porcelain Ivory)
 * - archive: Editorial Horizontal Hairline Sweep (Warm Rose -> Porcelain)
 * - luminous / about: Resonant Horizon Wave Curve (Warm Rose -> Lavender -> Sky)
 */
export function WaveTransition({ visible, mood }: WaveTransitionProps) {
  return (
    <div
      className={`wave-transition wave-transition--${mood} ${visible ? 'is-visible' : ''}`}
      aria-hidden="true"
    >
      <span className="wave-transition__layer wave-transition__layer--primary" />
      <span className="wave-transition__layer wave-transition__layer--secondary" />
      <span className="wave-transition__layer wave-transition__layer--core" />
    </div>
  );
}
