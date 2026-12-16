import type { SVGProps } from 'react';

interface SonaBrandMarkProps extends SVGProps<SVGSVGElement> {
  size?: number;
}

/**
 * SONA 3.0 Resonant Matter Emblem — asymmetric split crescent arcs framing an optical resonance node.
 * Mirrors the split dual-face mineral sculpture directly in the 2D graphic identity.
 */
export function SonaBrandMark({ size = 28, ...rest }: SonaBrandMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      {...rest}
    >
      <circle
        cx="20"
        cy="20"
        r="18.25"
        stroke="currentColor"
        strokeOpacity="0.22"
        strokeWidth="1.2"
      />
      {/* Left split architectural arc */}
      <path
        d="M11 28.5C9.5 22.5 11.5 14 17.5 10.2"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {/* Right counter-arc */}
      <path
        d="M29 28.5C30.5 22.2 28.2 13.8 22.2 9.8"
        stroke="currentColor"
        strokeOpacity="0.65"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      {/* Horizon waterline */}
      <path
        d="M8.5 28.5H31.5"
        stroke="currentColor"
        strokeOpacity="0.34"
        strokeWidth="1.15"
        strokeLinecap="round"
      />
      {/* Optical prism core node */}
      <polygon points="20,15.5 24,20 20,24.5 16,20" fill="#D69A45" />
    </svg>
  );
}
