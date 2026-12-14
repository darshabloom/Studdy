import Link from 'next/link';
import { notFound } from 'next/navigation';
import { headers } from 'next/headers';
import { WeekCalendar } from '@studdy/design-system';
import { zonedTimeToUtc } from '@studdy/domain/availability';
import type { TutorScheduledBooking } from '@studdy/database';
import { BookingSummary, HomeCalendar } from '@/components/tutors/schedule-presentation';
import { teachingWindow } from '@/lib/availability/calendar-projection';
import { confirmedScheduleBlocks } from '@/lib/availability/confirmed-schedule-blocks';
import { shiftDate, weekDays } from '@/lib/availability/calendar-time';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Synthetic lesson presentation', robots: { index: false } };

const route = '/t02a-presentation';
const zone = 'Pacific/Auckland';
const fixtureWeek = '2026-12-07';

export default async function SyntheticLessonPresentation({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; week?: string }>;
}) {
  // Only the disposable feature preview, protected by project-wide Vercel SSO.
  // No identity resolver, repository, server action, or payment provider is called.
  const hostedPreview =
    process.env.VERCEL_ENV === 'preview' &&
    process.env.VERCEL_GIT_COMMIT_REF === 't02a/synthetic-lesson-presentation';
  const host = (await headers()).get('host');
  const localBrowserTest =
    process.env.VERCEL === undefined &&
    process.env.VERCEL_ENV === undefined &&
    process.env.STUDDY_ENVIRONMENT === 'local' &&
    process.env.STUDDY_PRESENTATION_E2E === '1' &&
    host === 'localhost:3100';
  if (!hostedPreview && !localBrowserTest) {
    notFound();
  }

  const params = await searchParams;
  const calendar = params.view === 'calendar';
  const requested = params.week;
  const parsed =
    typeof requested === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(requested)
      ? new Date(`${requested}T12:00:00Z`)
      : null;
  const week =
    calendar &&
    parsed !== null &&
    Number.isFinite(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === requested &&
    parsed.getUTCDay() === 1 &&
    parsed.getUTCFullYear() >= 2020 &&
    parsed.getUTCFullYear() <= 2100
      ? requested!
      : fixtureWeek;
  const days = weekDays(week, zone);
  const booking: TutorScheduledBooking = {
    reference: 'PRESENTATION-ONLY-01',
    scheduledStartAt: zonedTimeToUtc('2026-12-09', '15:00', zone),
    scheduledEndAt: zonedTimeToUtc('2026-12-09', '16:00', zone),
    timeZone: zone,
    lessonFormatCode: 'online',
    studentPreferredName: 'Example Student',
    subjectDisplayName: 'Mathematics',
  };
  const slots = [
    {
      startAt: zonedTimeToUtc('2026-12-09', '17:00', zone),
      endAt: zonedTimeToUtc('2026-12-09', '18:00', zone),
    },
  ];
  const calendarDays = days.map((day) => ({
    ...day,
    weekday: day.label.split(' ')[0]!,
    dayNumber: Number(day.date.slice(-2)),
    isToday: day.date === fixtureWeek,
    lessons: [booking].filter(
      (lesson) => lesson.scheduledStartAt < day.endAt && lesson.scheduledEndAt > day.startAt,
    ),
    slots: slots.filter((slot) => slot.startAt >= day.startAt && slot.startAt < day.endAt),
  }));
  const label = `${days[0]!.label} – ${days[6]!.label}`;
  const blocks = confirmedScheduleBlocks([booking], [], slots, days, zone);
  const timeLabel = new Intl.DateTimeFormat('en-NZ', {
    timeZone: zone,
    hour: 'numeric',
    minute: '2-digit',
    hour12: false,
  });
  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-4 p-3 md:p-6">
      <div
        role="status"
        className="rounded-lg border border-surface-border bg-parent-gold-pale p-3"
      >
        <p className="font-semibold">Synthetic presentation preview — no real booking</p>
        <p className="text-sm">
          Fixed demonstration week, 7–13 December 2026. No data is saved or submitted.
        </p>
      </div>
      <nav aria-label="Presentation views" className="flex gap-4 text-sm font-semibold underline">
        <Link href={route} aria-current={!calendar ? 'page' : undefined}>
          Home
        </Link>
        <Link href={`${route}?view=calendar`} aria-current={calendar ? 'page' : undefined}>
          Calendar
        </Link>
      </nav>
      {calendar ? (
        <>
          <h1 className="font-display text-2xl font-semibold">Calendar</h1>
          <nav aria-label="Calendar week" className="flex flex-wrap items-center gap-4 text-sm">
            <Link href={`${route}?view=calendar&week=${shiftDate(week, -7)}`}>← Previous week</Link>
            <h2 className="font-semibold">{label}</h2>
            <Link href={`${route}?view=calendar&week=${shiftDate(week, 7)}`}>Next week →</Link>
            <Link href={`${route}?view=calendar`}>This week</Link>
          </nav>
          <WeekCalendar
            compactMobile
            blocks={blocks}
            window={teachingWindow(blocks)}
            mode="read"
            dayLabels={days.map((day) => day.label)}
            ariaLabel={`Tutor schedule, ${label}`}
          />
          {blocks.every((block) => block.role !== 'lesson') ? (
            <p className="text-sm text-text-secondary">No confirmed lessons this week.</p>
          ) : null}
        </>
      ) : (
        <>
          <h1 className="font-display text-2xl font-semibold">Tutor Home</h1>
          <section className="rounded-xl border border-surface-border bg-surface-card p-3 sm:p-4">
            <h2 className="font-display text-lg font-semibold">Lessons</h2>
            <div className="mt-2 rounded-lg bg-parent-cream px-3 py-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
                Next lesson
              </p>
              <BookingSummary booking={booking} />
            </div>
          </section>
          <HomeCalendar
            calendarDays={calendarDays}
            weekLabel={label}
            timeZone={zone}
            timeLabel={timeLabel}
            hasRules
            calendarHref={`${route}?view=calendar`}
          />
        </>
      )}
    </main>
  );
}
