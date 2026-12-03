import { randomUUID } from 'node:crypto';
import { afterEach, describe, expect, it } from 'vitest';
import { createDatabaseClient } from '../client';
import { listTutorReservations } from '../repositories/availability';
import { listBookingsForStudents, listPaymentsForStudents } from '../repositories/family-overview';
import { expireOverdueRequests } from '../repositories/lesson-requests';
import { listRequestsForStudents } from '../repositories/request-projections';
import {
  listConfirmedBookingsForTutorWeek,
  listUpcomingConfirmedBookingsForTutor,
} from '../repositories/tutor-schedule';
import { paymentFixtures } from './helpers/payment-fixtures';

async function databaseAvailable(): Promise<boolean> {
  const { sql } = createDatabaseClient();
  try {
    await sql`select 1`;
    return true;
  } catch {
    return false;
  } finally {
    await sql.end();
  }
}

describe.skipIf(!(await databaseAvailable()))('Tutor confirmed schedule (integration)', () => {
  const fixtures = paymentFixtures(2400);
  afterEach(async () => {
    await fixtures.cleanup();
  });

  it('returns only the tutor’s own upcoming confirmed bookings with minimal fields', async () => {
    const fixture = await fixtures.confirmed();
    const now = new Date();
    const own = await listUpcomingConfirmedBookingsForTutor(fixture.tutorProfileId, now);
    expect(own.length).toBeGreaterThan(0);
    expect(own[0]!.scheduledEndAt.getTime()).toBeGreaterThan(now.getTime());
    expect(Object.keys(own[0]!).sort()).toEqual([
      'lessonFormatCode',
      'reference',
      'scheduledEndAt',
      'scheduledStartAt',
      'studentPreferredName',
      'subjectDisplayName',
      'timeZone',
    ]);
    expect(await listUpcomingConfirmedBookingsForTutor(randomUUID(), now)).toEqual([]);
    const { sql } = createDatabaseClient();
    try {
      const [row] = await sql`
        select reference from bookings.bookings
        where intended_lesson_request_id = ${fixture.ilrId}::uuid`;
      const reference = row!['reference'] as string;
      expect(own.some((entry) => entry.reference === reference)).toBe(true);
      const booking = own.find((entry) => entry.reference === reference)!;
      const week = await listConfirmedBookingsForTutorWeek(
        fixture.tutorProfileId,
        booking.scheduledStartAt,
        booking.scheduledEndAt,
      );
      expect(week.some((entry) => entry.reference === reference)).toBe(true);
      expect(
        await listConfirmedBookingsForTutorWeek(
          randomUUID(),
          booking.scheduledStartAt,
          booking.scheduledEndAt,
        ),
      ).toEqual([]);
      const others = await sql`
        select id::text as id from tutors.tutor_profiles
        where id <> ${fixture.tutorProfileId}::uuid`;
      for (const other of others) {
        const schedule = await listUpcomingConfirmedBookingsForTutor(other['id'] as string, now);
        expect(schedule.some((entry) => entry.reference === reference)).toBe(false);
      }
      // PostgreSQL timestamps retain microseconds; JS Date retains milliseconds.
      // Align the fixture's end to milliseconds before testing the exact boundary.
      await sql`
        update bookings.bookings
        set scheduled_end_at = date_trunc('milliseconds', scheduled_end_at)
        where intended_lesson_request_id = ${fixture.ilrId}::uuid`;
      const future = own.find((entry) => entry.reference === reference)!.scheduledEndAt;
      const beforeEnd = new Date(future.getTime() - 1);
      const ongoing = await listUpcomingConfirmedBookingsForTutor(
        fixture.tutorProfileId,
        beforeEnd,
      );
      expect(ongoing.some((entry) => entry.reference === reference)).toBe(true);
      const elapsed = await listUpcomingConfirmedBookingsForTutor(fixture.tutorProfileId, future);
      expect(elapsed.some((entry) => entry.reference === reference)).toBe(false);
      await sql`
        update bookings.bookings set status_code = 'cancelled', cancelled_at = now()
        where intended_lesson_request_id = ${fixture.ilrId}::uuid`;
      const cancelled = await listUpcomingConfirmedBookingsForTutor(fixture.tutorProfileId, now);
      expect(cancelled.some((entry) => entry.reference === reference)).toBe(false);
      await sql`
        update bookings.bookings set status_code = 'pending_payment'
        where intended_lesson_request_id = ${fixture.ilrId}::uuid`;
      const unpaid = await listUpcomingConfirmedBookingsForTutor(fixture.tutorProfileId, now);
      expect(unpaid.some((entry) => entry.reference === reference)).toBe(false);
    } finally {
      await sql.end();
    }
  });

  it('moves the same selected request from a hold to a confirmed family and tutor schedule', async () => {
    const fixture = await fixtures.awaitingPayment();
    const now = new Date();
    const { sql } = createDatabaseClient();
    try {
      const [owner] = await sql`
        select sss.student_profile_id::text as student_id, ilr.reference
        from bookings.intended_lesson_requests ilr
        join students.student_subject_sections sss on sss.id = ilr.student_subject_section_id
        where ilr.id = ${fixture.ilrId}::uuid`;
      const studentId = owner!['student_id'] as string;
      const requestReference = owner!['reference'] as string;
      const [interval] = await sql`
        select floor(extract(epoch from start_at) * 1000)::text as start_ms,
               floor(extract(epoch from end_at) * 1000)::text as end_ms
        from availability.tutor_time_reservations
        where id = ${fixture.reservationId}::uuid`;
      const from = new Date(Number(interval!['start_ms']) - 60_000);
      const to = new Date(Number(interval!['end_ms']) + 60_000);
      const reservations = () => listTutorReservations(fixture.tutorProfileId, from, to, now);
      const week = () => listConfirmedBookingsForTutorWeek(fixture.tutorProfileId, from, to);
      const familyBookings = () => listBookingsForStudents([studentId]);
      const familyRequest = async () =>
        (await listRequestsForStudents([studentId])).find(
          (entry) => entry.reference === requestReference,
        );
      const familyPayment = async () =>
        (await listPaymentsForStudents([studentId])).find(
          (entry) => entry.reference === fixture.paymentReference,
        );

      expect((await familyRequest())?.statusCode).toBe('awaiting_payment');
      expect((await familyPayment())?.statusCode).toBe('requires_payment');
      expect(
        (await familyBookings()).some((entry) => entry.requestReference === requestReference),
      ).toBe(false);
      expect(await week()).toEqual([]);
      const beforePayment = await listUpcomingConfirmedBookingsForTutor(
        fixture.tutorProfileId,
        from,
      );
      expect(beforePayment.some((entry) => entry.scheduledStartAt < to)).toBe(false);
      expect(
        (await reservations()).find((entry) => entry.id === fixture.reservationId),
      ).toMatchObject({ reservationTypeCode: 'request_hold' });

      expect(await fixtures.deliverSuccess(fixture)).toBe('fulfilled');
      const booking = (await familyBookings()).find(
        (entry) => entry.requestReference === requestReference,
      );
      expect(booking?.statusCode).toBe('confirmed');
      expect((await familyRequest())?.statusCode).toBe('fulfilled');
      expect(await familyPayment()).toMatchObject({
        statusCode: 'succeeded',
        bookingReference: booking!.reference,
      });
      const calendarEntry = (await week()).find((entry) => entry.reference === booking!.reference);
      expect(calendarEntry).toBeDefined();
      // Restrict Home's four-item projection to a clock near this fixture.
      const upcoming = await listUpcomingConfirmedBookingsForTutor(fixture.tutorProfileId, from);
      expect(upcoming.find((entry) => entry.reference === booking!.reference)).toEqual(
        calendarEntry,
      );
      expect(await listConfirmedBookingsForTutorWeek(randomUUID(), from, to)).toEqual([]);
      expect(
        (await reservations()).find((entry) => entry.id === fixture.reservationId),
      ).toMatchObject({ reservationTypeCode: 'booking_confirmed' });

      // A scoped sweep at a time beyond the payment deadline must not undo a
      // paid booking. This only runs against the isolated synthetic database.
      for (let pass = 0; pass < 2; pass += 1) {
        await expireOverdueRequests({
          correlationId: randomUUID(),
          now: new Date(now.getTime() + 86_400_000),
          reservationConflict: {
            tutorProfileId: fixture.tutorProfileId,
            startAt: from,
            effectiveEndAt: to,
          },
        });
      }
      expect(await week()).toEqual([calendarEntry]);
      expect(
        (await familyBookings()).find((entry) => entry.requestReference === requestReference),
      ).toEqual(booking);
      expect((await familyPayment())?.statusCode).toBe('succeeded');
      expect((await familyRequest())?.statusCode).toBe('fulfilled');
      expect(
        (await reservations()).find((entry) => entry.id === fixture.reservationId),
      ).toMatchObject({ reservationTypeCode: 'booking_confirmed' });
    } finally {
      await sql.end();
    }
  });
});
