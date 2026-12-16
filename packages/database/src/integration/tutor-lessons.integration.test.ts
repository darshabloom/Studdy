import { randomUUID } from 'node:crypto';
import { afterEach, describe, expect, it } from 'vitest';
import { createDatabaseClient, databaseUrl } from '../client';
import {
  findTutorLesson,
  listTutorLessons,
  TUTOR_LESSON_PAGE_SIZE,
} from '../repositories/tutor-lessons';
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
      starts: new Date(row!['starts'] as string),
    };
  } finally {
    await sql.end();
  }
}

describe('Tutor lesson access (isolated integration)', () => {
  afterEach(async () => {
    if (localDatabase) await fixtures.cleanup();
  });

  it('returns only owned bookings with exact minimal fields and deterministic order', async () => {
    expect(localDatabase).toBe(true);
    const first = await owner(await fixtures.confirmed());
    const second = await owner(await fixtures.confirmed());
    const rows = await listTutorLessons(first.actor);
    expect(rows.map((row) => row.reference)).toEqual([second.booking, first.booking]);
    const detail = await findTutorLesson(first.actor, first.booking);
    expect(detail).toEqual(rows[1]);
    expect(detail?.scheduledStartAt).toBeInstanceOf(Date);
    expect(detail?.scheduledEndAt).toBeInstanceOf(Date);
    expect(detail).toMatchObject({
      scheduledStartAt: first.starts,
      timeZone: 'Pacific/Auckland',
      statusCode: 'confirmed',
      lessonFormatCode: 'online',
      studentPreferredName: 'Synthetic Student',
    });
    expect(Object.keys(detail!).sort()).toEqual([
      'lessonFormatCode',
      'reference',
      'scheduledEndAt',
      'scheduledStartAt',
      'statusCode',
      'studentPreferredName',
      'subject',
      'timeZone',
    ]);
    expect(await findTutorLesson(first.actor, 'missing-reference')).toBeNull();
    expect(await listTutorLessons(randomUUID())).toEqual([]);
    const { sql } = createDatabaseClient();
    try {
      const actors = await sql`
        select id::text as id from identity.users where id <> ${first.actor}::uuid
      `;
      for (const actor of actors) {
        const id = actor['id'] as string;
        expect(await findTutorLesson(id, first.booking)).toBeNull();
        expect((await listTutorLessons(id)).map((row) => row.reference)).not.toContain(
          first.booking,
        );
      }
    } finally {
      await sql.end();
    }
  });

  it('retains completed status and excludes pending, cancelled and archived bookings', async () => {
    expect(localDatabase).toBe(true);
    const fixture = await fixtures.confirmed();
    const identity = await owner(fixture);
    const { sql } = createDatabaseClient();
    const detail = () => findTutorLesson(identity.actor, identity.booking);
    const denied = async () => {
      expect(await detail()).toBeNull();
      expect(await listTutorLessons(identity.actor)).toEqual([]);
    };
    try {
      expect((await detail())?.statusCode).toBe('confirmed');
      await sql`
        update bookings.bookings set status_code = 'completed', completed_at = now()
        where intended_lesson_request_id = ${fixture.ilrId}::uuid
      `;
      expect((await detail())?.statusCode).toBe('completed');
      await sql`
        update bookings.bookings set status_code = 'cancelled', cancelled_at = now()
        where intended_lesson_request_id = ${fixture.ilrId}::uuid
      `;
      await denied();
      await sql`
        update bookings.bookings set status_code = 'pending_payment'
        where intended_lesson_request_id = ${fixture.ilrId}::uuid
      `;
      await denied();
      await sql`
        update bookings.bookings set status_code = 'confirmed', archived_at = now()
        where intended_lesson_request_id = ${fixture.ilrId}::uuid
      `;
      await denied();
      await sql`
        update bookings.bookings set archived_at = null
        where intended_lesson_request_id = ${fixture.ilrId}::uuid
      `;
      expect((await detail())?.statusCode).toBe('confirmed');
      await sql`update students.student_profiles set archived_at = now() where id = ${identity.student}::uuid`;
      await denied();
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
      expect(await listTutorLessons(identity.actor)).toEqual([]);
      expect(await findTutorLesson(identity.actor, identity.booking)).toBeNull();
    };
    try {
      expect(await listTutorLessons(identity.actor)).not.toEqual([]);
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
      expect(await listTutorLessons(identity.actor)).not.toEqual([]);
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
      expect(await listTutorLessons(identity.actor)).not.toEqual([]);
      try {
        await sql`
          update students.student_profiles set status_code = 'inactive'
          where id = ${identity.student}::uuid
        `;
        expect(await findTutorLesson(identity.actor, identity.booking)).toBeNull();
        const rows = await listTutorLessons(identity.actor);
        expect(rows.map((row) => row.reference)).not.toContain(identity.booking);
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

  it('bounds pages and rejects invalid offsets', async () => {
    expect(localDatabase).toBe(true);
    const identity = await owner(await fixtures.confirmed());
    expect(TUTOR_LESSON_PAGE_SIZE).toBe(25);
    expect(await listTutorLessons(identity.actor, 1)).toEqual([]);
    for (const page of [-1, 0.5, Infinity, 10001]) {
      await expect(listTutorLessons(identity.actor, page)).rejects.toThrow(RangeError);
    }
  });

  it('returns every owned lesson across the full page boundary without duplicates', async () => {
    expect(localDatabase).toBe(true);
    const records = [];
    for (let index = 0; index < TUTOR_LESSON_PAGE_SIZE + 2; index += 1) {
      records.push(await owner(await fixtures.confirmed()));
    }
    const actor = records[0]!.actor;
    const expected = records
      .sort((left, right) => right.starts.getTime() - left.starts.getTime())
      .map((row) => row.booking);
    const first = await listTutorLessons(actor, 0);
    const second = await listTutorLessons(actor, 1);
    expect(first).toHaveLength(TUTOR_LESSON_PAGE_SIZE);
    expect(second).toHaveLength(2);
    expect(await listTutorLessons(actor, 2)).toEqual([]);
    const references = [...first, ...second].map((row) => row.reference);
    expect(references).toEqual(expected);
    expect(new Set(references).size).toBe(expected.length);
    expect(await listTutorLessons(actor, 0)).toEqual(first);
    expect(await listTutorLessons(actor, 1)).toEqual(second);
  }, 60_000);
});
