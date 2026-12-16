interface ResonantFieldSignatureProps {
  variant?: 'bridge' | 'footer';
  className?: string;
}

/**
 * SONA 3.0 Graphic Signature — Resonant Horizon Interference.
 * Calibrated strictly to the Resonant Matter chromatic system (Mineral Cobalt, Glacial Blue,
 * Warm Amber / Champagne Light) with zero washed-out pink/lavender strokes.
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
      <path
        className="resonant-signature__curve resonant-signature__curve--a"
        d="M4 38 C 46 10, 94 60, 148 34 C 198 10, 250 56, 304 28 C 326 18, 342 22, 356 32"
        stroke="currentColor"
        strokeOpacity="0.82"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        className="resonant-signature__curve resonant-signature__curve--b"
        d="M12 45 C 64 66, 112 14, 174 41 C 232 66, 280 16, 348 39"
        stroke={`url(#sona-matter-grad-${variant})`}
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        className="resonant-signature__curve resonant-signature__curve--c"
        d="M28 24 C 88 52, 154 8, 214 36 C 266 58, 310 25, 344 27"
        stroke="currentColor"
        strokeOpacity="0.28"
        strokeWidth="1.0"
        strokeLinecap="round"
      />
      <polygon points="148,30 152,34 148,38 144,34" fill="#D69A45" />
      <circle cx="256" cy="39" r="2.4" fill="#91AFBD" />
      <defs>
        <linearGradient
          id={`sona-matter-grad-${variant}`}
          x1="12"
          y1="36"
          x2="348"
          y2="36"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#91AFBD" />
          <stop offset="48%" stopColor="#D69A45" />
          <stop offset="100%" stopColor="#C5DCE7" />
        </linearGradient>
      </defs>
    </svg>
  );
}
