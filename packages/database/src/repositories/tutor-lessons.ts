import { TUTOR_WORKSPACE_PROFILE_STATUSES } from '@studdy/domain/tutors';
import { createDatabaseClient, type DatabaseClient } from '../client';

type Sql = DatabaseClient['sql'];

export type TutorLesson = {
  readonly reference: string;
  readonly studentPreferredName: string;
  readonly subject: string;
  readonly statusCode: 'confirmed' | 'completed';
  readonly scheduledStartAt: Date;
  readonly scheduledEndAt: Date;
  readonly timeZone: string;
  readonly lessonFormatCode: 'online' | 'in_person';
};

type TutorLessonRow = Omit<TutorLesson, 'scheduledStartAt' | 'scheduledEndAt'> & {
  readonly scheduledStartAt: string | Date;
  readonly scheduledEndAt: string | Date;
};

function normaliseLesson(row: TutorLessonRow): TutorLesson {
  return {
    ...row,
    scheduledStartAt: new Date(row.scheduledStartAt),
    scheduledEndAt: new Date(row.scheduledEndAt),
  };
}

export const TUTOR_LESSON_PAGE_SIZE = 25;

function pageOffset(page: number): number {
  if (!Number.isSafeInteger(page) || page < 0 || page > 10000) {
    throw new RangeError('Invalid lesson page');
  }
  return page * TUTOR_LESSON_PAGE_SIZE;
}

/** Server-only, session-verified Studdy actor; no caller-supplied tutor profile. */
function eligibleLessons(sql: Sql, actorUserId: string) {
  return sql`
    select b.reference, sp.preferred_name, s.display_name as subject, b.status_code,
           b.scheduled_start_at, b.scheduled_end_at, b.iana_time_zone, b.lesson_format_code
    from bookings.bookings b
    join students.student_profiles sp on sp.id = b.student_profile_id
    join platform.subjects s on s.id = b.subject_id
    join tutors.tutor_profiles tp on tp.id = b.tutor_profile_id
    join identity.users u on u.id = tp.user_id
    where u.id = ${actorUserId}::uuid
      and u.account_status_code = 'active' and u.archived_at is null
      and tp.status_code = any(${[...TUTOR_WORKSPACE_PROFILE_STATUSES]}::text[])
      and tp.archived_at is null and tp.visibility_state_code <> 'suspended'
      and sp.status_code = 'active' and sp.archived_at is null
      and b.status_code in ('confirmed', 'completed') and b.archived_at is null
      and exists (
        select 1 from identity.user_role_assignments a
        join permissions.role_definitions r on r.id = a.role_definition_id
        where a.user_id = u.id and r.code = 'tutor' and r.workspace_code = 'tutor'
          and r.status_code = 'active' and r.archived_at is null
          and a.status_code = 'active' and a.workspace_enabled and a.archived_at is null
          and a.effective_from <= now()
          and (a.effective_until is null or a.effective_until > now())
          and a.scope_type is null and a.scope_id is null
      )
  `;
}

function projection(sql: Sql) {
  return sql`reference, preferred_name as "studentPreferredName", subject,
    status_code as "statusCode", scheduled_start_at as "scheduledStartAt",
    scheduled_end_at as "scheduledEndAt", iana_time_zone as "timeZone",
    lesson_format_code as "lessonFormatCode"`;
}

/** Read agreed bookings without inferring attendance or changing their state. */
export async function listTutorLessons(
  actorUserId: string,
  page = 0,
): Promise<readonly TutorLesson[]> {
  const offset = pageOffset(page);
  const { sql } = createDatabaseClient();
  try {
    const rows = await sql<TutorLessonRow[]>`
      with eligible as (${eligibleLessons(sql, actorUserId)})
      select ${projection(sql)} from eligible
      order by scheduled_start_at desc, reference
      limit ${TUTOR_LESSON_PAGE_SIZE} offset ${offset}
    `;
    return rows.map(normaliseLesson);
  } finally {
    await sql.end();
  }
}

/** Unknown and unrelated booking references are indistinguishable. */
export async function findTutorLesson(
  actorUserId: string,
  reference: string,
): Promise<TutorLesson | null> {
  const { sql } = createDatabaseClient();
  try {
    const rows = await sql<TutorLessonRow[]>`
      with eligible as (${eligibleLessons(sql, actorUserId)})
      select ${projection(sql)} from eligible
      where reference = ${reference}
      limit 1
    `;
    return rows[0] === undefined ? null : normaliseLesson(rows[0]);
  } finally {
    await sql.end();
  }
}
