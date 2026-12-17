import type { TutorLesson } from '@studdy/database';
import { Fact, Initial, PageHeader } from '@/components/parent/kit';

type LessonsState =
  | { readonly status: 'ready'; readonly lessons: readonly TutorLesson[] }
  | { readonly status: 'loading' }
  | { readonly status: 'error' };

function scheduledTime(lesson: TutorLesson, date: Date): string {
  return new Intl.DateTimeFormat('en-NZ', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: lesson.timeZone,
    timeZoneName: 'short',
  }).format(date);
}

/** Booking status is authoritative; elapsed time never implies completion. */
export function TutorLessonsPresentation({ state, now }: { state: LessonsState; now: Date }) {
  return (
    <section aria-label="Lessons workspace" className="flex min-w-0 flex-col gap-4">
      <PageHeader title="Lessons" description="Your confirmed and completed lesson bookings." />
      {state.status === 'loading' ? (
        <div
          role="status"
          aria-busy="true"
          className="rounded-xl border border-surface-border bg-surface-card p-5"
        >
          Loading lessons…
        </div>
      ) : state.status === 'error' ? (
        <div role="alert" className="rounded-xl border border-surface-border bg-surface-card p-5">
          <h2 className="font-semibold">Lessons could not be loaded</h2>
          <p className="mt-1 text-sm text-text-secondary">Refresh the page to try again.</p>
        </div>
      ) : state.lessons.length === 0 ? (
        <div className="rounded-xl border border-surface-border bg-surface-card p-5">
          <h2 className="font-semibold">No lessons yet</h2>
          <p className="mt-1 text-sm text-text-secondary">
            Lessons appear here after a booking is confirmed.
          </p>
        </div>
      ) : (
        <ul aria-label="Your lessons" className="grid min-w-0 gap-4 md:grid-cols-2">
          {state.lessons.map((lesson) => (
            <li
              key={lesson.reference}
              className="flex min-w-0 flex-col gap-4 rounded-xl border border-surface-border bg-surface-card p-4"
            >
              <div className="flex min-w-0 items-center gap-3">
                <Initial name={lesson.studentPreferredName} />
                <div className="min-w-0">
                  <h2 className="break-words font-semibold text-parent-navy">
                    {lesson.studentPreferredName}
                  </h2>
                  <p className="break-words text-sm text-text-secondary">{lesson.subject}</p>
                </div>
              </div>
              <div className="grid min-w-0 gap-3 border-t border-surface-border pt-3 sm:grid-cols-2">
                <Fact label="Booking status">
                  {lesson.statusCode === 'completed' ? 'Completed' : 'Confirmed'}
                </Fact>
                <Fact label="Format">
                  {lesson.lessonFormatCode === 'online' ? 'Online' : 'In person'}
                </Fact>
                <div className="min-w-0 sm:col-span-2">
                  <Fact label="Scheduled start">
                    {scheduledTime(lesson, lesson.scheduledStartAt)}
                  </Fact>
                  <Fact label="Scheduled end">{scheduledTime(lesson, lesson.scheduledEndAt)}</Fact>
                  <Fact label="Time zone">{lesson.timeZone}</Fact>
                </div>
                <Fact label="Booking reference">
                  <span className="break-all">{lesson.reference}</span>
                </Fact>
                {lesson.statusCode === 'confirmed' && (
                  <Fact label="Schedule">
                    {lesson.scheduledEndAt <= now
                      ? 'Elapsed — still confirmed'
                      : lesson.scheduledStartAt <= now
                        ? 'Scheduled time in progress'
                        : 'Upcoming'}
                  </Fact>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
