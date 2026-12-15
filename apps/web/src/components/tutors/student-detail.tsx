import Link from 'next/link';
import type { TutorStudentBooking, TutorStudentSummary } from '@studdy/database';
import { Fact, Initial, PageHeader, lessonDay, lessonTime } from '@/components/parent/kit';
import { nextLesson } from './students-presentation';

/** Presentation only: callers must authorise the student and every booking. */
export function TutorStudentDetail({
  student,
  bookings,
  backHref,
}: {
  student: TutorStudentSummary;
  bookings: readonly TutorStudentBooking[];
  backHref: string;
}) {
  return (
    <section className="flex min-w-0 flex-col gap-4">
      <Link href={backHref} className="self-start text-sm font-medium underline">
        Back to Students
      </Link>
      <PageHeader title={student.preferredName} description="Your bookings with this student." />
      <div className="flex min-w-0 flex-col gap-4 rounded-xl border border-surface-border bg-surface-card p-4">
        <Initial name={student.preferredName} />
        <div className="grid min-w-0 gap-3 sm:grid-cols-2">
          <Fact label="Subjects">{student.subjects.join(', ')}</Fact>
          <Fact label="Bookings">{student.bookingCount}</Fact>
          <Fact label="Next confirmed lesson">{nextLesson(student)}</Fact>
        </div>
      </div>
      <section aria-label="Booking history" className="flex min-w-0 flex-col gap-3">
        <h2 className="text-lg font-semibold text-parent-navy">Booking history</h2>
        {bookings.length === 0 ? (
          <p className="text-sm text-text-secondary">No bookings to display.</p>
        ) : (
          <ul
            aria-label="Student bookings"
            className="divide-y divide-surface-border rounded-xl border border-surface-border bg-surface-card"
          >
            {bookings.map((booking) => (
              <li
                key={booking.reference}
                className="flex min-w-0 flex-wrap justify-between gap-3 p-4"
              >
                <div className="min-w-0 break-words">
                  <h3 className="font-semibold">{booking.subject}</h3>
                  <p className="text-sm text-text-secondary">
                    {lessonDay(booking.scheduledStartAt, booking.timeZone)}
                  </p>
                  <p className="text-sm text-text-secondary">
                    {lessonTime(booking.scheduledStartAt, booking.timeZone)} –{' '}
                    {lessonTime(booking.scheduledEndAt, booking.timeZone)} ({booking.timeZone})
                  </p>
                </div>
                <span className="self-start rounded-full bg-parent-sky px-3 py-1 text-sm text-parent-navy">
                  {booking.statusCode === 'confirmed' ? 'Confirmed' : 'Completed'}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  );
}
