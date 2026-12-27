import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

const strokeProps = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  'aria-hidden': true,
} as const;

export const SearchIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" width={24} height={24} {...strokeProps} {...props}>
    <circle cx="11" cy="11" r="8" />
    <path d="m17 17 4 4" />
  </svg>
);

export const CloseIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" width={24} height={24} {...strokeProps} strokeWidth={1.8} {...props}>
    <path d="m4.500 4.500 15 15m0-15-15 15" />
  </svg>
);

export const ChevronIcon = (props: IconProps) => (
  <svg viewBox="0 0 14 14" width={14} height={14} {...strokeProps} {...props}>
    <path d="m1 4 6 6 6-6" />
  </svg>
);

export const HeartIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" aria-hidden {...props}>
    <path d="M12 21.500 2.600 12A6.100 6.100 0 0 1 11.200 3.400l.8.8.8-.8A6.100 6.100 0 0 1 21.400 12z" />
  </svg>
);

export const BookIcon = (props: IconProps) => (
  <svg viewBox="0 0 80 80" width={80} height={80} aria-hidden {...props}>
    <circle cx="40" cy="40" r="40" fill="#71c7cc" />
    <path d="M23 19h6l-3 42h-3.500a5 5 0 0 1-5-5.500z" fill="#294a60" />
    <path d="M29 19h27l6 30H26z" fill="#ffce3b" />
    <path d="M24 49h38q-3 5.500 0 11H24a5.500 5.500 0 0 1 0-11z" fill="#f9fafa" />
  </svg>
);
