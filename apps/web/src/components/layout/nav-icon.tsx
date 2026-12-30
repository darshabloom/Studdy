import type { ReactNode } from 'react';

const PATHS = {
  home: 'M4 10.5 12 4l8 6.5V20h-5.5v-5.5h-5V20H4z',
  calendar: 'M4 6.5h16V20H4zM4 11h16M8.5 4v4M15.5 4v4',
  students:
    'M9.5 11.5a3.25 3.25 0 1 0 0-6.5 3.25 3.25 0 0 0 0 6.5zM3.5 19.5c0-3 2.5-5 6-5s6 2 6 5M16 5.4a3.25 3.25 0 0 1 0 5.9M17.8 14.9c1.7.7 2.7 2.4 2.7 4.6',
  lessons:
    'M12 7c-1.8-1.5-4.6-2-8-2v13c3.4 0 6.2.5 8 2 1.8-1.5 4.6-2 8-2V5c-3.4 0-6.2.5-8 2zM12 7v13',
  earnings: 'M4 4.5h16v15H4zM7.5 15l3-3.5 2.5 2 3.5-4.5',
  resources: 'M3.5 6h6l2 2.5h9V19h-17z',
  requests: 'M4 13.5 6.5 5h11l2.5 8.5V19H4zM4 13.5h4.5l1.5 2.5h4l1.5-2.5H20',
  availability: 'M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17zM12 7.5V12l3 2',
  services: 'M4 4h7.5l8.5 8.5-7.5 7.5L4 11.5zM8 8h.01',
  payments: 'M3.5 6.5h17v12h-17zM3.5 10.5h17M7 15h3.5',
  profile: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20c0-3.5 3-6 7.5-6s7.5 2.5 7.5 6',
  more: 'M5.5 12h.01M12 12h.01M18.5 12h.01',
  close: 'M6 6l12 12M18 6 6 18',
} as const;

export type NavIconName = keyof typeof PATHS;

/** Decorative only: every use sits beside a visible or accessible label. */
export function NavIcon({ name, size = 20 }: { name: NavIconName; size?: number }): ReactNode {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={name === 'more' ? 3 : 1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
