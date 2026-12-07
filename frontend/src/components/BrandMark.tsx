import React, { useId } from 'react';

/**
 * Meet Find symbol, redrawn as SVG from assets/logo-meetfind.png so it stays
 * sharp and works on light and dark backgrounds. Decorative: label the parent.
 */
export function BrandMark({ className }: { className?: string }) {
  const gradientId = useId();

  return (
    <svg viewBox="100 148 556 460" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gradientId} x1="211" x2="554" y1="0" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#52E4BC" />
          <stop offset="1" stopColor="#80A7FF" />
        </linearGradient>
      </defs>
      <path
        d="M128.5 563V343C128.5 251 203 176.5 295 176.5H462C552 176.5 625.5 250 625.5 340V385C625.5 471 556 541 470 541H315C285 541 265 533 244 524C233 519 222 519 212 526L152 570C141 578 128.5 575 128.5 563Z"
        fill="none"
        stroke="#52E4BC"
        strokeWidth="51"
        strokeLinejoin="round"
      />
      <g fill={`url(#${gradientId})`}>
        <rect x="211" y="339" width="46" height="58" rx="23" />
        <rect x="289" y="302" width="46" height="130" rx="23" />
        <rect x="364" y="259" width="46" height="205" rx="23" />
        <rect x="440" y="302" width="46" height="130" rx="23" />
        <rect x="508" y="338" width="46" height="64" rx="23" />
      </g>
    </svg>
  );
}
