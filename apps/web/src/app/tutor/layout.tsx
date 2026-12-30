import type { Viewport } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { TutorBottomNav } from '@/components/layout/tutor-bottom-nav';
import { TutorNavLinks } from '@/components/layout/tutor-nav-links';
import { WorkspaceChrome } from '@/components/workspace/chrome';
import { TUTOR_NAV, TUTOR_TOOLS } from '@/lib/tutor/nav';

export const metadata = { title: 'Tutor workspace' };

/** Lets the bottom navigation read the phone's safe-area insets. */
export const viewport: Viewport = { viewportFit: 'cover' };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <WorkspaceChrome
      accepts={['tutor']}
      navItems={[]}
      topNav={TUTOR_NAV}
      navigation={<TutorNavLinks />}
      bottomNav={<TutorBottomNav />}
      homeHref="/tutor"
    >
      <nav
        aria-label="Tutor tools"
        className="mb-4 hidden flex-wrap items-center gap-x-4 gap-y-2 border-b border-surface-border pb-3 text-sm lg:flex"
      >
        <span className="font-semibold text-parent-navy">Tutor tools</span>
        {TUTOR_TOOLS.map((tool) => (
          <Link
            key={tool.href}
            href={tool.href}
            className="font-medium text-text-secondary underline-offset-4 hover:text-parent-navy hover:underline focus-visible:underline"
          >
            {tool.label}
          </Link>
        ))}
      </nav>
      {children}
    </WorkspaceChrome>
  );
}
