import type { SVGProps } from 'react';
import { letters } from '../design/signal';

export function SonaBrandMark({ size = 28, ...rest }: SVGProps<SVGSVGElement> & { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden {...rest}>
      <path d={letters[0]} fill="currentColor" />
      <path d="M1 92Q38 108 67 96L76 73Q53 86 12 67Z" fill="#ff7247" />
    </svg>
  );
}
export function Wordmark() {
  return (
    <svg viewBox="0 0 423 100" fill="currentColor" fillRule="evenodd" aria-hidden>
      {letters.map((d) => (
        <path d={d} key={d} />
      ))}
    </svg>
  );
}
