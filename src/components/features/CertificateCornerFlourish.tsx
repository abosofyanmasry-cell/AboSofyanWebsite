import React from 'react';

/**
 * Decorative corner flourish (orange filigree), matching the
 * certificate artwork. Rotated per-corner by the caller.
 */
export function CertificateCornerFlourish({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 140 140"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M10 10 H70 M10 10 V70"
        stroke="#F97316"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <circle cx="10" cy="10" r="4" fill="#F97316" />
      <circle cx="70" cy="10" r="3" fill="#F97316" />
      <circle cx="10" cy="70" r="3" fill="#F97316" />
      <path
        d="M10 30 C 30 30, 30 10, 50 10"
        stroke="#F97316"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M10 45 C 40 45, 45 10, 65 10"
        stroke="#F97316"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.7"
      />
      <path
        d="M30 30 C 40 40, 55 40, 60 55"
        stroke="#F97316"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <circle cx="60" cy="55" r="2.5" fill="#F97316" />
      <path
        d="M22 22 C 26 26, 30 26, 33 22"
        stroke="#F97316"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <ellipse
        cx="34"
        cy="15"
        rx="7"
        ry="3"
        fill="#F97316"
        opacity="0.85"
        transform="rotate(-25 34 15)"
      />
      <ellipse
        cx="15"
        cy="34"
        rx="7"
        ry="3"
        fill="#F97316"
        opacity="0.85"
        transform="rotate(-115 15 34)"
      />
    </svg>
  );
}
