interface WaveTransitionProps {
  visible: boolean;
}

/**
 * Translucent Luminous Optical Wave Curtain for route transitions.
 * Sweeps layered Warm Rose, Lavender Mist, Sky Reflection, and Deep Ocean bands smoothly.
 */
export function WaveTransition({ visible }: WaveTransitionProps) {
  return (
    <div
      className={`wave-transition ${visible ? 'is-visible' : ''}`}
      aria-hidden="true"
    >
      <span className="wave-transition__layer wave-transition__layer--rose" />
      <span className="wave-transition__layer wave-transition__layer--sky" />
      <span className="wave-transition__layer wave-transition__layer--ink" />
    </div>
  );
}
