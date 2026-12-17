import Link from 'next/link';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import type { TutorLesson } from '@studdy/database';
import { TutorLessonsPresentation } from '@/components/tutors/lessons-presentation';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Synthetic Lessons presentation', robots: { index: false } };

const route = '/t04-lessons-presentation';
const now = new Date('2026-12-16T00:00:00Z');
const lessons: readonly TutorLesson[] = [
  {
    reference: 'SYNTHETIC-LESSON-01',
    studentPreferredName: 'Example Alex',
    subject: 'Mathematics',
    statusCode: 'confirmed',
    scheduledStartAt: new Date('2026-12-16T02:00:00Z'),
    scheduledEndAt: new Date('2026-12-16T03:00:00Z'),
    timeZone: 'Pacific/Auckland',
    lessonFormatCode: 'online',
  },
  {
    reference: 'SYNTHETIC-LESSON-02',
    studentPreferredName: 'Example Sam',
    subject: 'English',
    statusCode: 'confirmed',
    scheduledStartAt: new Date('2026-12-15T01:00:00Z'),
    scheduledEndAt: new Date('2026-12-15T02:00:00Z'),
    timeZone: 'Pacific/Auckland',
    lessonFormatCode: 'in_person',
  },
  {
    reference: 'SYNTHETIC-LESSON-03',
    studentPreferredName: 'Example Riley',
    subject: 'Science',
    statusCode: 'completed',
    scheduledStartAt: new Date('2026-12-09T02:00:00Z'),
    scheduledEndAt: new Date('2026-12-09T03:00:00Z'),
    timeZone: 'Pacific/Auckland',
    lessonFormatCode: 'online',
  },
];

export default async function LessonsFixture({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // Local browser fixture only; never resolve identity or query the database.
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

  const params = await searchParams;
  const { view } = params;
  if (
    Object.keys(params).some((key) => key !== 'view') ||
    (view !== undefined && view !== 'empty' && view !== 'loading' && view !== 'error')
  ) {
    notFound();
  }

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-4 p-3 md:p-6">
      <div
        role="status"
        className="rounded-lg border border-surface-border bg-parent-gold-pale p-3"
      >
        <p className="font-semibold">Synthetic Lessons preview</p>
        <p className="text-sm">Fictional records only. No data is read, saved or submitted.</p>
      </div>
      <nav aria-label="Fixture states" className="flex flex-wrap gap-4 text-sm underline">
        <Link href={route} aria-current={!view ? 'page' : undefined}>
          Lessons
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
      <TutorLessonsPresentation
        now={now}
        state={
          view === 'loading' || view === 'error'
            ? { status: view }
            : { status: 'ready', lessons: view === 'empty' ? [] : lessons }
        }
      />
    </main>
  );
}
