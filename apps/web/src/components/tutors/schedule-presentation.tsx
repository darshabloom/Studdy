import Link from 'next/link';
import type { TutorScheduledBooking } from '@studdy/database';
import type { WeekDay } from '@/lib/availability/calendar-time';

interface HomeCalendarDay extends WeekDay {
  readonly weekday: string;
  readonly dayNumber: number;
  readonly isToday: boolean;
  readonly lessons: readonly TutorScheduledBooking[];
  readonly slots: readonly { startAt: Date; endAt: Date }[];
}

export function HomeCalendar({
  calendarDays,
  weekLabel,
  timeZone,
  timeLabel,
  hasRules,
  calendarHref = '/tutor/calendar',
}: {
  calendarDays: readonly HomeCalendarDay[];
  weekLabel: string;
  timeZone: string;
  timeLabel: Intl.DateTimeFormat;
  hasRules: boolean;
  calendarHref?: string;
}) {
  return (
    <section className="rounded-xl border border-surface-border bg-surface-card p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold">Your calendar</h2>
          <p className="text-xs text-text-secondary">
            {weekLabel} · {timeZone}
          </p>
        </div>
        <Link
          href={calendarHref}
          className="text-sm font-semibold text-brand-purple hover:underline"
        >
          Open full calendar →
        </Link>
      </div>
      <div
        className="mt-2 grid grid-cols-7 overflow-hidden rounded-lg border border-surface-border"
        aria-label="Monday to Sunday calendar showing confirmed lessons and bookable times"
      >
        {calendarDays.map((day) => (
          <div key={day.date} className="min-w-0 border-r border-surface-border last:border-r-0">
            <div
              className={
                day.isToday
                  ? 'bg-parent-gold-pale px-1 py-2 text-center'
                  : 'bg-surface-card-secondary px-1 py-2 text-center'
              }
            >
              <p className="text-xs font-semibold">{day.weekday}</p>
              <p className="font-display text-lg font-semibold tabular-nums">{day.dayNumber}</p>
            </div>
            <div className="flex min-h-24 flex-col gap-1 border-t border-surface-border p-1 sm:min-h-28 sm:p-2">
              {day.lessons.map((lesson) => (
                <span
                  key={lesson.reference}
                  className="block min-w-0 overflow-hidden rounded-md bg-parent-gold-pale px-0.5 py-1 text-center text-[10px] font-semibold leading-tight sm:px-1 sm:text-xs"
                  title={`${timeLabel.format(lesson.scheduledStartAt)} · Confirmed`}
                  aria-label={`${timeLabel.format(lesson.scheduledStartAt)} · Confirmed lesson`}
                >
                  <span className="block truncate">
                    {timeLabel.format(lesson.scheduledStartAt)}
                  </span>
                  <span className="hidden sm:block">Confirmed</span>
                </span>
              ))}
              {day.slots.length === 0 && day.lessons.length === 0 ? (
                <span className="py-2 text-center text-xs text-text-muted">—</span>
              ) : (
                <>
                  {day.slots.slice(0, 3).map((slot) => (
                    <span
                      key={slot.startAt.toISOString()}
                      className="rounded-md bg-parent-sky px-1 py-1 text-center text-[10px] font-medium text-brand-purple-deep sm:text-xs"
                    >
                      {timeLabel.format(slot.startAt)}
                    </span>
                  ))}
                  {day.slots.length > 3 ? (
                    <span className="text-center text-[10px] text-text-secondary sm:text-xs">
                      +{day.slots.length - 3} more
                    </span>
                  ) : null}
                </>
              )}
            </div>
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-text-secondary">
        Gold shows confirmed lessons; blue shows available one-hour openings. Open the full calendar
        for your schedule.
      </p>
      {!hasRules ? (
        <p className="mt-1 text-xs text-text-secondary">
          Your available times will appear once regular hours are set.
        </p>
      ) : null}
    </section>
  );
}

export function BookingSummary({ booking }: { booking: TutorScheduledBooking }) {
  const date = new Intl.DateTimeFormat('en-NZ', {
    timeZone: booking.timeZone,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  });
  return (
    <div className="mt-1">
      <p className="font-semibold">
        {booking.subjectDisplayName} with {booking.studentPreferredName}
      </p>
      <p className="text-sm text-text-secondary">{date.format(booking.scheduledStartAt)}</p>
      <p className="text-xs text-text-secondary">
        {booking.lessonFormatCode === 'in_person' ? 'In person' : 'Online'} · Confirmed
      </p>
    </div>
  );
}
