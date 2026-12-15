import Link from 'next/link';
import type { TutorStudentSummary } from '@studdy/database';
import { Fact, Initial, PageHeader } from '@/components/parent/kit';

type StudentsState =
  | { readonly status: 'ready'; readonly students: readonly TutorStudentSummary[] }
  | { readonly status: 'loading' }
  | { readonly status: 'error' };

export function nextLesson(student: TutorStudentSummary): string {
  if (student.nextStartAt === null || student.nextTimeZone === null) {
    return 'No upcoming confirmed lesson';
  }
  return new Intl.DateTimeFormat('en-NZ', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: student.nextTimeZone,
    timeZoneName: 'short',
  }).format(student.nextStartAt);
}

/** Read-only presentation; receives only the allowlisted tutor student projection. */
export function TutorStudentsPresentation({
  state,
  detailBaseHref,
}: {
  state: StudentsState;
  detailBaseHref?: string;
}) {
  return (
    <section className="flex min-w-0 flex-col gap-4">
      <PageHeader
        title="Students"
        description="Students you have confirmed or completed bookings with."
      />
      {state.status === 'loading' ? (
        <div
          role="status"
          aria-busy="true"
          className="rounded-xl border border-surface-border bg-surface-card p-5"
        >
          Loading students…
        </div>
      ) : state.status === 'error' ? (
        <div role="alert" className="rounded-xl border border-surface-border bg-surface-card p-5">
          <h2 className="font-semibold">Students could not be loaded</h2>
          <p className="mt-1 text-sm text-text-secondary">Refresh the page to try again.</p>
        </div>
      ) : state.students.length === 0 ? (
        <div className="rounded-xl border border-surface-border bg-surface-card p-5">
          <h2 className="font-semibold">No students yet</h2>
          <p className="mt-1 text-sm text-text-secondary">
            Students appear here after a lesson booking is confirmed.
          </p>
        </div>
      ) : (
        <ul aria-label="Your students" className="grid min-w-0 gap-4 md:grid-cols-2">
          {state.students.map((student) => (
            <li
              key={student.reference}
              className="flex min-w-0 flex-col gap-4 rounded-xl border border-surface-border bg-surface-card p-4"
            >
              <div className="flex min-w-0 items-center gap-3">
                <Initial name={student.preferredName} />
                <h2 className="min-w-0 break-words text-base font-semibold text-parent-navy">
                  {detailBaseHref === undefined ? (
                    student.preferredName
                  ) : (
                    <Link
                      href={`${detailBaseHref}?student=${encodeURIComponent(student.reference)}`}
                      className="underline-offset-4 hover:underline focus-visible:underline"
                    >
                      {student.preferredName}
                    </Link>
                  )}
                </h2>
              </div>
              <div className="grid min-w-0 gap-3 border-t border-surface-border pt-3 sm:grid-cols-2">
                <Fact label="Subjects">
                  <span className="break-words">
                    {student.subjects.join(', ') || 'None recorded'}
                  </span>
                </Fact>
                <Fact label="Bookings">{student.bookingCount}</Fact>
                <div className="min-w-0 sm:col-span-2">
                  <Fact label="Next confirmed lesson">{nextLesson(student)}</Fact>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
