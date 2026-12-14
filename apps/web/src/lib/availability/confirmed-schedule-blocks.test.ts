import { describe, expect, it } from 'vitest';
import { zonedTimeToUtc } from '@studdy/domain/availability';
import type { TutorScheduledBooking } from '@studdy/database';
import { confirmedScheduleBlocks } from './confirmed-schedule-blocks';
import { weekDays } from './calendar-time';

const zone = 'Pacific/Auckland';
const lesson: TutorScheduledBooking = {
  reference: 'PRESENTATION-ONLY-01',
  scheduledStartAt: zonedTimeToUtc('2026-12-09', '15:00', zone),
  scheduledEndAt: zonedTimeToUtc('2026-12-09', '16:00', zone),
  timeZone: zone,
  lessonFormatCode: 'online',
  studentPreferredName: 'Example Student',
  subjectDisplayName: 'Mathematics',
};

describe('confirmed schedule presentation', () => {
  it('projects Wednesday lesson and separate opening into Monday-first columns', () => {
    const slots = [
      {
        startAt: zonedTimeToUtc('2026-12-09', '17:00', zone),
        endAt: zonedTimeToUtc('2026-12-09', '18:00', zone),
      },
    ];
    const blocks = confirmedScheduleBlocks([lesson], [], slots, weekDays('2026-12-07', zone), zone);
    expect(blocks).toHaveLength(2);
    expect(blocks.find((block) => block.role === 'lesson')).toMatchObject({
      dayIndex: 2,
      startMinutes: 900,
      endMinutes: 960,
      label: 'Mathematics with Example Student',
    });
    expect(blocks.filter((block) => block.role !== 'lesson')).toHaveLength(1);
  });

  it('keeps the demonstration lesson out of neighbouring weeks', () => {
    for (const monday of ['2026-11-30', '2026-12-14']) {
      expect(confirmedScheduleBlocks([lesson], [], [], weekDays(monday, zone), zone)).toEqual([]);
    }
  });
});
