import Link from 'next/link';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import type { TutorStudentSummary } from '@studdy/database';
import { TutorStudentsPresentation } from '@/components/tutors/students-presentation';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Synthetic Students presentation', robots: { index: false } };

const route = '/t03-students-presentation';

const students: readonly TutorStudentSummary[] = [
  {
    reference: 'SYNTHETIC-STUDENT-01',
    preferredName: 'Example Alex',
    subjects: ['Mathematics', 'Science'],
    bookingCount: 4,
    nextBookingReference: 'SYNTHETIC-BOOKING-01',
    nextStartAt: new Date('2026-12-16T02:00:00Z'),
    nextTimeZone: 'Pacific/Auckland',
  },
  {
    reference: 'SYNTHETIC-STUDENT-02',
    preferredName: 'Example Sam',
    subjects: ['English'],
    bookingCount: 1,
    nextBookingReference: null,
    nextStartAt: null,
    nextTimeZone: null,
  },
];

export default async function StudentsFixture({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  // Local browser fixture only. Never resolve identity or query a database.
  const host = (await headers()).get('host');
  if (
    process.env.VERCEL !== undefined ||
    process.env.VERCEL_ENV !== undefined ||
    process.env.STUDDY_ENVIRONMENT !== 'local' ||
    process.env.STUDDY_PRESENTATION_E2E !== '1' ||
    host !== 'localhost:3100'
  ) {
    notFound();
  }

  const { view } = await searchParams;
  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-4 p-3 md:p-6">
      <div
        role="status"
        className="rounded-lg border border-surface-border bg-parent-gold-pale p-3"
      >
        <p className="font-semibold">Synthetic Students preview</p>
        <p className="text-sm">Fictional records only. No data is read, saved or submitted.</p>
      </div>
      <nav aria-label="Fixture states" className="flex flex-wrap gap-4 text-sm underline">
        <Link href={route} aria-current={!view ? 'page' : undefined}>
          Students
        </Link>
        <Link href={`${route}?view=empty`} aria-current={view === 'empty' ? 'page' : undefined}>
          Empty
        </Link>
        <Link href={`${route}?view=loading`} aria-current={view === 'loading' ? 'page' : undefined}>
          Loading
        </Link>
        <Link href={`${route}?view=error`} aria-current={view === 'error' ? 'page' : undefined}>
          Error
        </Link>
      </nav>
      <TutorStudentsPresentation
        state={
          view === 'loading' || view === 'error'
            ? { status: view }
            : { status: 'ready', students: view === 'empty' ? [] : students }
        }
      />
    </main>
  );
}
