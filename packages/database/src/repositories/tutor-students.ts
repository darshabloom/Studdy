import { TUTOR_WORKSPACE_PROFILE_STATUSES } from '@studdy/domain/tutors';
import { createDatabaseClient, type DatabaseClient } from '../client';

type Sql = DatabaseClient['sql'];

export type TutorStudentSummary = {
  readonly reference: string;
  readonly preferredName: string;
  readonly subjects: readonly string[];
  readonly bookingCount: number;
  readonly nextBookingReference: string | null;
  readonly nextStartAt: Date | null;
  readonly nextTimeZone: string | null;
};

export type TutorStudentBooking = {
  readonly reference: string;
  readonly subject: string;
  readonly statusCode: 'confirmed' | 'completed';
  readonly scheduledStartAt: Date;
  readonly scheduledEndAt: Date;
  readonly timeZone: string;
};

export const TUTOR_STUDENT_PAGE_SIZE = 25;

function pageOffset(page: number): number {
  if (!Number.isSafeInteger(page) || page < 0 || page > 10000) {
    throw new RangeError('Invalid student page');
  }
  return page * TUTOR_STUDENT_PAGE_SIZE;
}

/**
 * Server-only projection. The caller must supply the authenticated Studdy
 * user ID, never a browser-supplied user or tutor ID. Recheck role, account
 * and profile eligibility in the same statement as each private read.
 */
function eligibleBookings(sql: Sql, actorUserId: string) {
  return sql`
    select b.reference, b.student_profile_id, sp.reference as student_reference,
           sp.preferred_name, s.display_name as subject, b.status_code,
           b.scheduled_start_at, b.scheduled_end_at, b.iana_time_zone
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

/** Stable, bounded, deduplicated list; no family or other tutor attributes. */
export async function listTutorStudents(
  actorUserId: string,
  now: Date,
  page = 0,
): Promise<readonly TutorStudentSummary[]> {
  const offset = pageOffset(page);
  const { sql } = createDatabaseClient();
  try {
    return await sql<TutorStudentSummary[]>`
      with eligible as (${eligibleBookings(sql, actorUserId)}),
      students as (
        select student_profile_id, student_reference, preferred_name,
               array_agg(distinct subject order by subject) as subjects,
               count(*)::integer as booking_count
        from eligible
        group by student_profile_id, student_reference, preferred_name
        order by preferred_name, student_reference
        limit ${TUTOR_STUDENT_PAGE_SIZE} offset ${offset}
      )
      select st.student_reference as reference, st.preferred_name as "preferredName",
             st.subjects, st.booking_count as "bookingCount",
             nxt.reference as "nextBookingReference", nxt.scheduled_start_at as "nextStartAt",
             nxt.iana_time_zone as "nextTimeZone"
      from students st
      left join lateral (
        select reference, scheduled_start_at, iana_time_zone
        from eligible
        where student_profile_id = st.student_profile_id
          and status_code = 'confirmed' and scheduled_start_at > ${now.toISOString()}::timestamptz
        order by scheduled_start_at, reference
        limit 1
      ) nxt on true
      order by st.preferred_name, st.student_reference
    `;
  } finally {
    await sql.end();
  }
}

/** Unknown and out-of-scope references both return no records. */
export async function listTutorStudentBookings(
  actorUserId: string,
  studentReference: string,
  page = 0,
): Promise<readonly TutorStudentBooking[]> {
  const offset = pageOffset(page);
  const { sql } = createDatabaseClient();
  try {
    return await sql<TutorStudentBooking[]>`
      with eligible as (${eligibleBookings(sql, actorUserId)})
      select reference, subject, status_code as "statusCode",
             scheduled_start_at as "scheduledStartAt", scheduled_end_at as "scheduledEndAt",
             iana_time_zone as "timeZone"
      from eligible
      where student_reference = ${studentReference}
      order by scheduled_start_at desc, reference
      limit ${TUTOR_STUDENT_PAGE_SIZE} offset ${offset}
    `;
  } finally {
    await sql.end();
  }
}
