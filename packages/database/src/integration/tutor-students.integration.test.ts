import { randomUUID } from 'node:crypto';
import { afterEach, describe, expect, it } from 'vitest';
import { createDatabaseClient, databaseUrl } from '../client';
import { listTutorStudentBookings, listTutorStudents } from '../repositories/tutor-students';
import { tutorStudentFixtures, type StudentBookingFixture } from './helpers/tutor-student-fixtures';

// Fail closed before any fixture mutation; never use a shared hosted database.
const localDatabase = ['127.0.0.1', 'localhost', '[::1]'].includes(new URL(databaseUrl()).hostname);
const fixtures = tutorStudentFixtures();

async function owner(fixture: StudentBookingFixture) {
  const { sql } = createDatabaseClient();
  try {
    const [row] = await sql`
      select tp.user_id::text as actor, sp.reference, sp.id::text as student,
             b.reference as booking, b.scheduled_start_at as starts
      from bookings.bookings b
      join tutors.tutor_profiles tp on tp.id = b.tutor_profile_id
      join students.student_profiles sp on sp.id = b.student_profile_id
      where b.intended_lesson_request_id = ${fixture.ilrId}::uuid
    `;
    return {
      actor: row!['actor'] as string,
      reference: row!['reference'] as string,
      student: row!['student'] as string,
      booking: row!['booking'] as string,
      starts: row!['starts'] as Date,
    };
  } finally {
    await sql.end();
  }
}

describe('Tutor student access (isolated integration)', () => {
  afterEach(async () => {
    if (localDatabase) await fixtures.cleanup();
  });

  it('deduplicates bookings, selects the next lesson and denies other actors', async () => {
    expect(localDatabase).toBe(true);
    const first = await fixtures.confirmed();
    const second = await fixtures.confirmed();
    const identity = await owner(first);
    const other = await owner(second);
    expect(other.actor).toBe(identity.actor);
    expect(other.reference).toBe(identity.reference);
    const rows = await listTutorStudents(identity.actor, new Date());
    const student = rows.find((row) => row.reference === identity.reference);
    expect(student).toBeDefined();
    expect(rows.filter((row) => row.reference === identity.reference)).toHaveLength(1);
    expect(student!.bookingCount).toBe(2);
    expect(student!.subjects.length).toBeGreaterThan(0);
    expect(student!.nextTimeZone).toBe('Pacific/Auckland');
    expect(student!.nextStartAt).toEqual(identity.starts);
    expect(student!.nextBookingReference).toBe(identity.booking);
    expect(await listTutorStudents(identity.actor, new Date(), 10000)).toEqual([]);
    expect(await listTutorStudentBookings(identity.actor, identity.reference, 10000)).toEqual([]);
    expect(Object.keys(student!).sort()).toEqual([
      'bookingCount',
      'nextBookingReference',
      'nextStartAt',
      'nextTimeZone',
      'preferredName',
      'reference',
      'subjects',
    ]);
    const history = await listTutorStudentBookings(identity.actor, identity.reference);
    expect(history.map((row) => row.reference)).toEqual(
      expect.arrayContaining([identity.booking, other.booking]),
    );
    expect(Object.keys(history[0]!).sort()).toEqual([
      'reference',
      'scheduledEndAt',
      'scheduledStartAt',
      'statusCode',
      'subject',
      'timeZone',
    ]);
    expect(await listTutorStudentBookings(identity.actor, 'missing-reference')).toEqual([]);
    expect(await listTutorStudents(randomUUID(), new Date())).toEqual([]);
    const { sql } = createDatabaseClient();
    try {
      const actors = await sql`
        select id::text as id from identity.users where id <> ${identity.actor}::uuid
      `;
      for (const actor of actors) {
        const bookings = await listTutorStudentBookings(actor['id'] as string, identity.reference);
        expect(bookings.map((row) => row.reference)).not.toContain(identity.booking);
        const students = await listTutorStudents(actor['id'] as string, new Date());
        expect(students.map((row) => row.reference)).not.toContain(identity.reference);
      }
    } finally {
      await sql.end();
    }
  });

  it('excludes cancelled, pending, archived and inactive records; retains completed history', async () => {
    expect(localDatabase).toBe(true);
    const fixture = await fixtures.confirmed();
    const identity = await owner(fixture);
    const history = () => listTutorStudentBookings(identity.actor, identity.reference);
    const includes = async () =>
      (await history()).some((row) => row.reference === identity.booking);
    const { sql } = createDatabaseClient();
    try {
      expect(await includes()).toBe(true);
      await sql`
        update bookings.bookings set status_code = 'completed', completed_at = now()
        where intended_lesson_request_id = ${fixture.ilrId}::uuid
      `;
      expect((await history()).find((row) => row.reference === identity.booking)?.statusCode).toBe(
        'completed',
      );
      await sql`
        update bookings.bookings set status_code = 'cancelled', cancelled_at = now()
        where intended_lesson_request_id = ${fixture.ilrId}::uuid
      `;
      expect(await includes()).toBe(false);
      await sql`
        update bookings.bookings set status_code = 'pending_payment'
        where intended_lesson_request_id = ${fixture.ilrId}::uuid
      `;
      expect(await includes()).toBe(false);
      await sql`
        update bookings.bookings set status_code = 'confirmed', archived_at = now()
        where intended_lesson_request_id = ${fixture.ilrId}::uuid
      `;
      expect(await includes()).toBe(false);
      await sql`
        update bookings.bookings set archived_at = null
        where intended_lesson_request_id = ${fixture.ilrId}::uuid
      `;
      expect(await includes()).toBe(true);
      await sql`update students.student_profiles set archived_at = now() where id = ${identity.student}::uuid`;
      try {
        expect(await history()).toEqual([]);
        expect(
          (await listTutorStudents(identity.actor, new Date())).some(
            (row) => row.reference === identity.reference,
          ),
        ).toBe(false);
      } finally {
        await sql`update students.student_profiles set archived_at = null where id = ${identity.student}::uuid`;
      }
    } finally {
      await sql.end();
    }
  });

  it('rechecks revoked tutor role, suspended profile and disabled account on every read', async () => {
    expect(localDatabase).toBe(true);
    const fixture = await fixtures.confirmed();
    const identity = await owner(fixture);
    const { sql } = createDatabaseClient();
    const denied = async () => {
      expect(await listTutorStudents(identity.actor, new Date())).toEqual([]);
      expect(await listTutorStudentBookings(identity.actor, identity.reference)).toEqual([]);
    };
    try {
      expect(await listTutorStudentBookings(identity.actor, identity.reference)).not.toEqual([]);
      const [assignment] = await sql`
        select a.id::text as id, a.workspace_enabled, a.effective_until::text as effective_until,
               a.effective_from::text as effective_from, a.archived_at::text as archived_at
        from identity.user_role_assignments a
        join permissions.role_definitions r on r.id = a.role_definition_id
        where a.user_id = ${identity.actor}::uuid and r.code = 'tutor' and a.status_code = 'active'
      `;
      const assignmentId = assignment!['id'] as string;
      try {
        await sql`update identity.user_role_assignments set workspace_enabled = false where id = ${assignmentId}::uuid`;
        await denied();
        await sql`
          update identity.user_role_assignments set workspace_enabled = true, effective_until = now()
          where id = ${assignmentId}::uuid
        `;
        await denied();
        await sql`
          update identity.user_role_assignments
          set effective_until = null, effective_from = now() + interval '1 day'
          where id = ${assignmentId}::uuid
        `;
        await denied();
        await sql`
          update identity.user_role_assignments
          set effective_from = now() - interval '1 day', archived_at = now()
          where id = ${assignmentId}::uuid
        `;
        await denied();
      } finally {
        await sql`
          update identity.user_role_assignments
          set workspace_enabled = ${assignment!['workspace_enabled'] as boolean},
              effective_until = ${assignment!['effective_until'] as string | null}::timestamptz,
              effective_from = ${assignment!['effective_from'] as string}::timestamptz,
              archived_at = ${assignment!['archived_at'] as string | null}::timestamptz
          where id = ${assignmentId}::uuid
        `;
      }
      const [profile] = await sql`
        select status_code, visibility_state_code from tutors.tutor_profiles where id = ${fixture.tutorProfileId}::uuid
      `;
      try {
        await sql`update tutors.tutor_profiles set status_code = 'suspended' where id = ${fixture.tutorProfileId}::uuid`;
        await denied();
        await sql`
          update tutors.tutor_profiles
          set status_code = ${profile!['status_code'] as string}, visibility_state_code = 'suspended'
          where id = ${fixture.tutorProfileId}::uuid
        `;
        await denied();
      } finally {
        await sql`
          update tutors.tutor_profiles
          set status_code = ${profile!['status_code'] as string},
              visibility_state_code = ${profile!['visibility_state_code'] as string}
          where id = ${fixture.tutorProfileId}::uuid
        `;
      }
      try {
        await sql`update identity.users set archived_at = now() where id = ${identity.actor}::uuid`;
        await denied();
      } finally {
        await sql`update identity.users set archived_at = null where id = ${identity.actor}::uuid`;
      }
      expect(await listTutorStudentBookings(identity.actor, identity.reference)).not.toEqual([]);
    } finally {
      await sql.end();
    }
  });

  it('denies inactive student records and direct browser booking reads', async () => {
    expect(localDatabase).toBe(true);
    const fixture = await fixtures.confirmed();
    const identity = await owner(fixture);
    const { sql } = createDatabaseClient();
    try {
      const [student] = await sql`
        select status_code from students.student_profiles where id = ${identity.student}::uuid
      `;
      const [link] = await sql`
        select provider_subject_id from identity.auth_identity_links
        where user_id = ${identity.actor}::uuid
      `;
      expect(link).toBeDefined();
      expect(await listTutorStudentBookings(identity.actor, identity.reference)).not.toEqual([]);
      try {
        await sql`
          update students.student_profiles set status_code = 'inactive'
          where id = ${identity.student}::uuid
        `;
        expect(await listTutorStudentBookings(identity.actor, identity.reference)).toEqual([]);
        const rows = await listTutorStudents(identity.actor, new Date());
        expect(rows.map((row) => row.reference)).not.toContain(identity.reference);
      } finally {
        await sql`
          update students.student_profiles set status_code = ${student!['status_code'] as string}
          where id = ${identity.student}::uuid
        `;
      }
      const claims = JSON.stringify({
        sub: link!['provider_subject_id'],
        role: 'authenticated',
      });
      await expect(
        sql.begin(async (tx) => {
          await tx`select set_config('request.jwt.claims', ${claims}, true)`;
          await tx`set local role authenticated`;
          return await tx`select reference from bookings.bookings`;
        }),
      ).rejects.toThrow(/permission denied/);
      await expect(
        sql.begin(async (tx) => {
          await tx`set local role anon`;
          return await tx`select reference from bookings.bookings`;
        }),
      ).rejects.toThrow(/permission denied/);
    } finally {
      await sql.end();
    }
  });

  it('rejects invalid pagination without opening a database connection', async () => {
    for (const page of [-1, 0.5, Infinity, 10001]) {
      await expect(listTutorStudents(randomUUID(), new Date(), page)).rejects.toThrow(RangeError);
      await expect(listTutorStudentBookings(randomUUID(), 'missing', page)).rejects.toThrow(
        RangeError,
      );
    }
  });
});
