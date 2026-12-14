import type { BookableSlot, TutorReservationRecord, TutorScheduledBooking } from '@studdy/database';
import type { CalendarBlock } from '@studdy/design-system';
import { bookableSlotBlocks } from './calendar-projection';
import { minutesWithinDay, type WeekDay } from './calendar-time';

export function confirmedScheduleBlocks(
  lessons: readonly TutorScheduledBooking[],
  holds: readonly TutorReservationRecord[],
  slots: readonly BookableSlot[],
  days: readonly WeekDay[],
  zone: string,
): CalendarBlock[] {
  const blocks: CalendarBlock[] = [...bookableSlotBlocks(slots, days, zone)];
  for (const [dayIndex, day] of days.entries()) {
    for (const lesson of lessons) {
      const span = minutesWithinDay(
        { startAt: lesson.scheduledStartAt, endAt: lesson.scheduledEndAt },
        day,
        zone,
      );
      if (span === null) continue;
      blocks.push({
        id: `lesson:${lesson.reference}:${day.date}`,
        dayIndex,
        ...span,
        role: 'lesson',
        label: `${lesson.subjectDisplayName} with ${lesson.studentPreferredName}`,
      });
    }
    for (const hold of holds) {
      const span = minutesWithinDay(hold, day, zone);
      if (span === null) continue;
      blocks.push({
        id: `hold:${hold.id}:${day.date}`,
        dayIndex,
        ...span,
        role: 'hold',
        label: 'Request hold',
      });
    }
  }
  return blocks;
}
