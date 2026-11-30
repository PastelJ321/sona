interface ResonantFieldSignatureProps {
  variant?: 'bridge' | 'footer';
  className?: string;
}

/**
 * SONA's Original Graphic Signature — The Resonant Field.
 * Two phase-shifted wave sources interfering constructively & destructively across
 * a sculpted optical horizon (distinct from plain concentric circles or generic sine lines).
 */
export function ResonantFieldSignature({
  variant = 'bridge',
  className = '',
}: ResonantFieldSignatureProps) {
  return (
    <svg
      className={`resonant-signature resonant-signature--${variant} ${className}`.trim()}
      viewBox="0 0 360 72"
      fill="none"
      aria-hidden="true"
    >
      {/* Primary propagating phase wavefront */}
      <path
        className="resonant-signature__curve resonant-signature__curve--a"
        d="M4 38 C 46 8, 92 62, 146 34 C 196 8, 248 58, 304 28 C 326 17, 342 22, 356 32"
        stroke="currentColor"
        strokeOpacity="0.82"
        strokeWidth="1.65"
        strokeLinecap="round"
      />
      {/* Phase-shifted counter-interfering optical curve (Warm Rose -> Sky gradient) */}
      <path
        className="resonant-signature__curve resonant-signature__curve--b"
        d="M12 46 C 64 68, 112 12, 174 42 C 232 68, 280 14, 348 40"
        stroke={`url(#sona-sig-grad-${variant})`}
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      {/* Harmonic dissipation crest */}
      <path
        className="resonant-signature__curve resonant-signature__curve--c"
        d="M28 24 C 88 54, 154 6, 214 36 C 266 60, 310 24, 344 26"
        stroke="currentColor"
        strokeOpacity="0.28"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
      {/* Nodal phase interference points */}
      <circle className="resonant-signature__node" cx="146" cy="34" r="3.2" fill="#274B79" />
      <circle className="resonant-signature__node" cx="256" cy="40" r="2.5" fill="#E8A295" />
      <defs>
        <linearGradient
          id={`sona-sig-grad-${variant}`}
          x1="12"
          y1="36"
          x2="348"
          y2="36"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#F0A899" />
          <stop offset="38%" stopColor="#C9A8EA" />
          <stop offset="72%" stopColor="#7BB8EA" />
          <stop offset="100%" stopColor="#83C9C0" />
        </linearGradient>
      </defs>
    </svg>
  );
}
