'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { isActiveNavItem } from '@/lib/parent/nav';
import { TUTOR_BOTTOM_NAV, TUTOR_MORE } from '@/lib/tutor/nav';
import { NavIcon } from './nav-icon';

const TAB =
  'flex min-h-[60px] min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[11px] leading-4';
const FOCUS = 'focus-visible:outline-2 focus-visible:outline-studdy-orange';

/**
 * Phone and tablet Tutor destinations (Figma 16:1709).
 *
 * More is a native modal dialog, so focus containment, Escape and returning
 * focus to the button come from the browser rather than from code here.
 */
export function TutorBottomNav(): ReactNode {
  const pathname = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const moreActive = TUTOR_MORE.some((item) => isActiveNavItem(item, pathname));

  useEffect(() => {
    dialog.current?.close();
  }, [pathname]);

  return (
    <div
      data-bottom-nav
      className="pointer-events-none fixed inset-x-0 bottom-0 z-[1020] pr-[calc(0.5rem+env(safe-area-inset-right))] pb-[calc(0.5rem+env(safe-area-inset-bottom))] pl-[calc(0.5rem+env(safe-area-inset-left))] lg:hidden"
    >
      <nav
        aria-label="Workspace"
        className="pointer-events-auto mx-auto grid max-w-xl grid-cols-5 gap-1 rounded-2xl border border-surface-border bg-surface-card p-1 shadow-lg"
      >
        {TUTOR_BOTTOM_NAV.map((item) => {
          if (item.comingSoon === true) {
            return (
              <span
                key={item.href}
                role="img"
                aria-label={`${item.label}, coming soon`}
                className={`${TAB} relative text-text-muted`}
              >
                <NavIcon name={item.icon} />
                <span>{item.label}</span>
                <span className="absolute inset-x-0 bottom-0.5 text-center text-[10px] leading-none">
                  Soon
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
              className={`${TAB} ${FOCUS} -outline-offset-2 text-parent-navy ${
                active ? 'bg-tutor-nav-active font-semibold' : 'font-medium'
              }`}
            >
              <NavIcon name={item.icon} />
              {item.label}
            </Link>
          );
        })}
        <button
          type="button"
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={() => {
            dialog.current?.showModal();
            setOpen(true);
          }}
          className={`${TAB} ${FOCUS} -outline-offset-2 cursor-pointer text-parent-navy ${
            moreActive ? 'bg-tutor-nav-active font-semibold' : 'font-medium'
          }`}
        >
          <NavIcon name="more" />
          More
        </button>
      </nav>

      <dialog
        ref={dialog}
        aria-labelledby="tutor-more-title"
        onClose={() => setOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        className="pointer-events-auto fixed inset-x-2 top-auto bottom-[calc(0.5rem+env(safe-area-inset-bottom))] m-0 mx-auto max-h-[calc(100dvh-1rem)] w-auto max-w-xl overflow-y-auto rounded-2xl border border-surface-border bg-surface-card p-0 text-parent-navy shadow-lg backdrop:bg-black/30"
      >
        <div className="p-3">
          <div className="flex items-center justify-between pl-2">
            <h2 id="tutor-more-title" className="text-base font-semibold">
              More
            </h2>
            <button
              type="button"
              aria-label="Close"
              onClick={() => dialog.current?.close()}
              className={`${FOCUS} -outline-offset-2 flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl hover:bg-parent-gold-pale`}
            >
              <NavIcon name="close" />
            </button>
          </div>
          <ul className="divide-y divide-surface-border">
            {TUTOR_MORE.map((item) => {
              if (item.comingSoon === true) {
                return (
                  <li
                    key={item.href}
                    className="flex min-h-12 items-center gap-3 px-2 text-sm text-text-muted"
                  >
                    <NavIcon name={item.icon} />
                    <span>{item.label}</span>
                    <span className="ml-auto text-xs">Coming soon</span>
                  </li>
                );
              }
              const active = isActiveNavItem(item, pathname);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    onClick={() => dialog.current?.close()}
                    className={`${FOCUS} -outline-offset-2 flex min-h-12 items-center gap-3 rounded-lg px-2 text-sm font-medium ${
                      active ? 'bg-tutor-nav-active' : 'hover:bg-parent-gold-pale'
                    }`}
                  >
                    <NavIcon name={item.icon} />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </dialog>
    </div>
  );
}
