import type { SVGProps } from 'react';

interface SonaBrandMarkProps extends SVGProps<SVGSVGElement> {
  size?: number;
}

/**
 * SONA Resonant Wave Emblem — concentric optical wave interference crests around a luminous core.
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
      <path
        d="M8.5 20.5C12 14.5 16.2 14.5 20 20C23.8 25.5 28 25.5 31.5 19.5"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d="M10.5 14.5C14.2 10.6 25.8 10.6 29.5 14.5"
        stroke="#7DAFD9"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M10.5 25.5C14.2 29.4 25.8 29.4 29.5 25.5"
        stroke="#E8A295"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle cx="20" cy="20" r="2.6" fill="#274B79" />
    </svg>
  );
}
