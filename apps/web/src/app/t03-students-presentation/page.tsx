import Link from 'next/link';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import type { TutorStudentBooking, TutorStudentSummary } from '@studdy/database';
import { TutorStudentsPresentation } from '@/components/tutors/students-presentation';

import { TutorStudentDetail } from '@/components/tutors/student-detail';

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

const history: Readonly<Record<string, readonly TutorStudentBooking[]>> = {
  'SYNTHETIC-STUDENT-01': [
    {
      reference: 'SYNTHETIC-BOOKING-01',
      subject: 'Mathematics',
      statusCode: 'confirmed',
      scheduledStartAt: new Date('2026-12-16T02:00:00Z'),
      scheduledEndAt: new Date('2026-12-16T03:00:00Z'),
      timeZone: 'Pacific/Auckland',
    },
    {
      reference: 'SYNTHETIC-BOOKING-02',
      subject: 'Science',
      statusCode: 'completed',
      scheduledStartAt: new Date('2026-12-09T02:00:00Z'),
      scheduledEndAt: new Date('2026-12-09T03:00:00Z'),
      timeZone: 'Pacific/Auckland',
    },
    {
      reference: 'SYNTHETIC-BOOKING-03',
      subject: 'Mathematics',
      statusCode: 'completed',
      scheduledStartAt: new Date('2026-12-02T02:00:00Z'),
      scheduledEndAt: new Date('2026-12-02T03:00:00Z'),
      timeZone: 'Pacific/Auckland',
    },
    {
      reference: 'SYNTHETIC-BOOKING-04',
      subject: 'Science',
      statusCode: 'completed',
      scheduledStartAt: new Date('2026-11-25T02:00:00Z'),
      scheduledEndAt: new Date('2026-11-25T03:00:00Z'),
      timeZone: 'Pacific/Auckland',
    },
  ],
  'SYNTHETIC-STUDENT-02': [
    {
      reference: 'SYNTHETIC-BOOKING-05',
      subject: 'English',
      statusCode: 'completed',
      scheduledStartAt: new Date('2026-12-08T01:00:00Z'),
      scheduledEndAt: new Date('2026-12-08T02:00:00Z'),
      timeZone: 'Pacific/Auckland',
    },
  ],
};

export default async function StudentsFixture({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; student?: string }>;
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

  const { view, student: reference } = await searchParams;
  const student = students.find((entry) => entry.reference === reference);
  // Fixed synthetic actor: only the list's allowlisted references are accessible.
  // Unknown and another synthetic tutor's reference share the same response.
  if (reference !== undefined && (student === undefined || view !== undefined)) {
    notFound();
  }
  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-4 p-3 md:p-6">
      <div
        role="status"
        className="rounded-lg border border-surface-border bg-parent-gold-pale p-3"
      >
        <p className="font-semibold">Synthetic Students preview</p>
        <p className="text-sm">Fictional records only. No data is read, saved or submitted.</p>
      </div>
      {student !== undefined ? (
        <TutorStudentDetail
          student={student}
          bookings={history[student.reference] ?? []}
          backHref={route}
        />
      ) : (
        <>
          <nav aria-label="Fixture states" className="flex flex-wrap gap-4 text-sm underline">
            <Link href={route} aria-current={!view ? 'page' : undefined}>
              Students
            </Link>
            <Link href={`${route}?view=empty`} aria-current={view === 'empty' ? 'page' : undefined}>
              Empty
            </Link>
            <Link
              href={`${route}?view=loading`}
              aria-current={view === 'loading' ? 'page' : undefined}
            >
              Loading
            </Link>
            <Link href={`${route}?view=error`} aria-current={view === 'error' ? 'page' : undefined}>
              Error
            </Link>
          </nav>
          <TutorStudentsPresentation
            detailBaseHref={route}
            state={
              view === 'loading' || view === 'error'
                ? { status: view }
                : { status: 'ready', students: view === 'empty' ? [] : students }
            }
          />
        </>
      )}
    </main>
  );
}
