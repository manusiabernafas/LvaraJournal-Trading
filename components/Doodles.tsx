import React from 'react';

export function BrandLogoMark({ className = 'w-12 h-10' }: { className?: string }) {
  return (
    <div
      className={`${className} rounded-xl border-2 border-[#111111] bg-white shadow-[2px_2px_0px_#111111] flex items-center justify-center shrink-0 overflow-hidden px-1 py-0.5 select-none`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/assets/lvara-lab-logo.png"
        alt="Lvara.Lab"
        className="w-full h-full object-contain"
        referrerPolicy="no-referrer"
      />
    </div>
  );
}

export function SparkleDoodle({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={className}
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M16 3L18.8 12.2L28 15L18.8 17.8L16 27L13.2 17.8L4 15L13.2 12.2L16 3Z"
        fill="#D6F829"
        stroke="#111111"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function HeartDoodle({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      className={className}
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M14 23.5C14 23.5 4.5 17.3 4.5 10.6C4.5 7.4 7 5 9.8 5C11.7 5 13.3 6 14 7.4C14.7 6 16.3 5 18.2 5C21 5 23.5 7.4 23.5 10.6C23.5 17.3 14 23.5 14 23.5Z"
        fill="#FBCFE8"
        stroke="#111111"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function LoopDoodle({ className = 'w-10 h-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 54 32"
      className={className}
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M4 22C12 8 24 6 26 16C27.5 23.5 17.5 25 18 17.5C18.6 9.5 34 5 49 14"
        stroke="#111111"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M44 9.5L50 14.5L43.5 18"
        stroke="#111111"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
