'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { isActiveNavItem } from '@/lib/parent/nav';
import { TUTOR_NAV } from '@/lib/tutor/nav';
import { NavIcon } from './nav-icon';

const ITEM = 'relative flex h-11 shrink-0 items-center gap-2 rounded-xl px-2.5 text-sm xl:px-3';

/** Desktop Tutor destinations (Figma 16:1535). */
export function TutorNavLinks(): ReactNode {
  const pathname = usePathname();

  return (
    <nav aria-label="Workspace" className="flex items-center gap-0.5">
      {TUTOR_NAV.map((item) => {
        if (item.comingSoon === true) {
          return (
            <span
              key={item.href}
              role="img"
              aria-label={`${item.label}, coming soon`}
              className={`${ITEM} text-text-muted`}
            >
              <NavIcon name={item.icon} />
              <span className="relative">
                {item.label}
                <span className="absolute inset-x-0 top-full text-center text-[10px] leading-none">
                  Soon
                </span>
              </span>
            </span>
          );
        }
        const active = isActiveNavItem(item, pathname);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={`${ITEM} text-parent-navy outline-offset-2 focus-visible:outline-2 focus-visible:outline-studdy-orange ${
              active ? 'bg-tutor-nav-active font-semibold' : 'font-medium hover:bg-parent-gold-pale'
            }`}
          >
            <NavIcon name={item.icon} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
