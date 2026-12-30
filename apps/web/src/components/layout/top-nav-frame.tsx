import type { ReactNode } from 'react';

/**
 * The frame of a top-navigation workspace: one bar, then the page. No sidebar.
 *
 * Carries the Parent theme scope and the two soft shapes at the page corners.
 * The shapes are decoration and nothing else: fixed to the viewport so they
 * never add scroll, behind everything, low in contrast, and hidden from
 * assistive technology.
 */
export function TopNavFrame({
  bar,
  children,
  mainClassName = 'mx-auto w-full max-w-6xl flex-1 px-4 py-5 md:py-6',
  floating = false,
  bottomNav,
}: {
  bar: ReactNode;
  children: ReactNode;
  mainClassName?: string;
  /** Draw the bar as a rounded card aligned to the content, rather than edge to edge. */
  floating?: boolean;
  bottomNav?: ReactNode;
}): ReactNode {
  return (
    <div
      className={`parent-theme relative isolate flex min-h-screen flex-col ${
        floating
          ? 'pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)] pt-[env(safe-area-inset-top)]'
          : ''
      }`}
    >
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-[90px] -right-[110px] h-[220px] w-[260px] rounded-[58%_42%_47%_53%/52%_45%_55%_48%] bg-parent-sky opacity-50 md:-top-[120px] md:-right-[140px] md:h-[340px] md:w-[400px]" />
        <div className="absolute -bottom-[110px] -left-[120px] h-[220px] w-[260px] rounded-[45%_55%_60%_40%/48%_58%_42%_52%] bg-parent-cream opacity-80 md:-bottom-[170px] md:-left-[180px] md:h-[360px] md:w-[420px]" />
      </div>
      {floating ? (
        <header className="sticky top-0 z-[1020] mx-auto w-full max-w-6xl px-2 pt-2 lg:px-4 lg:pt-3">
          <div className="flex min-h-[60px] items-center rounded-2xl border border-surface-border bg-surface-card shadow-sm">
            {bar}
          </div>
        </header>
      ) : (
        <header className="sticky top-0 z-[1020] flex min-h-[64px] items-center border-b border-surface-border bg-surface-card">
          {bar}
        </header>
      )}
      <main
        className={
          bottomNav === undefined
            ? mainClassName
            : `${mainClassName} max-lg:pb-[calc(6.5rem+env(safe-area-inset-bottom))]!`
        }
      >
        {children}
      </main>
      {bottomNav}
    </div>
  );
}
