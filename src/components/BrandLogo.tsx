import { memo, useId } from 'react';

export interface BrandLogoProps {
  size?: number;
  className?: string;
}

export const BrandLogo = memo(function BrandLogo({ size = 24, className }: BrandLogoProps) {
  const idPrefix = useId();
  const bodyGradId = `${idPrefix}-falcon-grad`;
  const traceGradId = `${idPrefix}-falcon-trace`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 128 128"
      width={size}
      height={size}
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id={bodyGradId}
          x1="118"
          y1="14"
          x2="12"
          y2="112"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#22d3ee" />
          <stop offset="46%" stopColor="#3b82f6" />
          <stop offset="100%" stopColor="#7c3aed" />
        </linearGradient>
        <linearGradient
          id={traceGradId}
          x1="56"
          y1="74"
          x2="12"
          y2="114"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#60a5fa" />
          <stop offset="100%" stopColor="#22d3ee" />
        </linearGradient>
      </defs>

      <path
        d="M11 44 L62 16 L88 15 L103 22 L110 29 C116 33 119 40 116 48 L107 40 L99 42 L92 50 L80 61 L74 53 L86 38 L75 32 L49 38 Z"
        fill={`url(#${bodyGradId})`}
      />
      <path d="M74 37 L15 67 L54 54 L81 42 Z" fill={`url(#${bodyGradId})`} />
      <path d="M80 47 L26 86 L56 68 L84 53 Z" fill={`url(#${bodyGradId})`} />
      <path d="M86 58 L46 101 L72 78 L93 54 Z" fill={`url(#${bodyGradId})`} />

      <path
        d="M62.5 17 L87.5 16 L102 22.8 L109 29.5"
        stroke="#e0f2fe"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      <path
        d="M32 82 L20 91 L15 91"
        stroke={`url(#${traceGradId})`}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="13" cy="91" r="3.2" fill="#22d3ee" />

      <path
        d="M52 95 L38 111 L28 111"
        stroke={`url(#${traceGradId})`}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="26" cy="111" r="3.2" fill="#22d3ee" />

      <circle cx="92" cy="27.5" r="4.6" fill="#22d3ee" />
      <circle cx="93.4" cy="27.5" r="2.2" fill="#0b1220" />
    </svg>
  );
});
