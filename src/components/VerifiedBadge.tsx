import React from 'react';

interface VerifiedBadgeProps {
  size?: 'xs' | 'sm' | 'md';
  className?: string;
  label?: string;
}

export const VerifiedBadge: React.FC<VerifiedBadgeProps> = ({
  size = 'sm',
  className = '',
  label = 'Verified Creator',
}) => {
  const dim =
    size === 'xs' ? 'h-3.5 w-3.5' : size === 'md' ? 'h-5 w-5' : 'h-4 w-4';

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center ${className}`}
      title={label}
      aria-label={label}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={`${dim} drop-shadow-[0_2px_6px_rgba(10,132,255,0.45)]`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="milaap-verified-grad" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="55%" stopColor="#0A84FF" />
            <stop offset="100%" stopColor="#2563EB" />
          </linearGradient>
        </defs>
        <path
          d="M12 1.75L14.68 3.63L17.92 3.31L19.04 6.38L21.75 8.15L20.89 11.3L22.25 14.28L19.86 16.51L19.44 19.74L16.25 20.43L14.08 22.88L11.08 21.64L7.92 22.69L5.92 20.11L2.78 19.22L2.58 15.96L0.35 13.59L1.89 10.7L1.24 7.5L4.06 5.9L5.37 2.91L8.58 3.43L12 1.75Z"
          transform="translate(0.7 0.2) scale(0.95)"
          fill="url(#milaap-verified-grad)"
        />
        <path
          d="M8.6 12.2L10.85 14.45L15.65 9.65"
          stroke="#FFFFFF"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
};
