import { randomUUID } from 'node:crypto';
import { createDatabaseClient, databaseUrl } from '../../client';

export interface StudentBookingFixture {
  readonly ilrId: string;
  readonly tutorProfileId: string;
}

interface FixtureContext {
  readonly tutorUserId: string;
  readonly studentUserId: string;
  readonly tutorProfileId: string;
  readonly studentProfileId: string;
  readonly sectionId: string;
  readonly subjectId: string;
  readonly serviceId: string;
  readonly serviceVersionId: string;
}

/** Dedicated local projection fixtures: no payment or connected-account writes. */
export function tutorStudentFixtures() {
  let context: FixtureContext | undefined;
  let day = 0;
  const requests: string[] = [];

  function assertLocal() {
    if (!['127.0.0.1', 'localhost', '[::1]'].includes(new URL(databaseUrl()).hostname)) {
      throw new Error('Tutor student fixtures require a loopback database');
    }
  }

  async function confirmed(): Promise<StudentBookingFixture> {
    assertLocal();
    const { sql } = createDatabaseClient();
    try {
      if (!context) {
        context = await sql.begin(async (tx) => {
          const tutorUserId = randomUUID();
          const studentUserId = randomUUID();
          const tutorProfileId = randomUUID();
          const studentProfileId = randomUUID();
          const sectionId = randomUUID();
          const serviceId = randomUUID();
          const serviceVersionId = randomUUID();
          const [subject] = await tx`
            select id from platform.subjects where code = 'mathematics'
          `;
          const subjectId = subject!['id'] as string;
          await tx`
            insert into identity.users (id, display_name, country_code, time_zone, locale)
            values (${tutorUserId}, 'Synthetic T03 Tutor', 'NZ', 'Pacific/Auckland', 'en-NZ'),
                   (${studentUserId}, 'Synthetic T03 Student', 'NZ', 'Pacific/Auckland', 'en-NZ')
          `;
          for (const userId of [tutorUserId, studentUserId]) {
            await tx`
              insert into identity.auth_identity_links
                (user_id, provider_subject_id, authentication_email)
              values (${userId}, ${randomUUID()}, ${userId + '@local.studdy.test'})
            `;
          }
          await tx`
            insert into identity.user_role_assignments (user_id, role_definition_id)
            select ${tutorUserId}::uuid, id from permissions.role_definitions where code = 'tutor'
          `;
          await tx`
            insert into identity.user_role_assignments (user_id, role_definition_id)
            select ${studentUserId}::uuid, id
            from permissions.role_definitions where code = 'independent_student'
          `;
          await tx`
            insert into tutors.tutor_profiles (id, user_id, public_first_name)
            values (${tutorProfileId}, ${tutorUserId}, 'Synthetic Tutor')
          `;
          await tx`
            insert into students.student_profiles
              (id, user_id, preferred_name, independence_status_code)
            values (${studentProfileId}, ${studentUserId}, 'Synthetic Student', 'independent')
          `;
          await tx`
            insert into students.student_subject_sections (id, student_profile_id, subject_id)
            values (${sectionId}, ${studentProfileId}, ${subjectId})
          `;
          await tx`
            insert into services.services (id, tutor_profile_id, subject_id, display_name)
            values (${serviceId}, ${tutorProfileId}, ${subjectId}, 'Synthetic Maths')
          `;
          await tx`
            insert into services.service_versions
              (id, service_id, duration_minutes, price_amount_minor, currency_code)
            values (${serviceVersionId}, ${serviceId}, 60, 4000, 'NZD')
          `;
          return {
            tutorUserId,
            studentUserId,
            tutorProfileId,
            studentProfileId,
            sectionId,
            subjectId,
            serviceId,
            serviceVersionId,
          };
        });
      }
      const ctx = context;
      const ilrId = randomUUID();
      const tutorRequestId = randomUUID();
      const reservationId = randomUUID();
      const familyOptionId = randomUUID();
      const tutorOptionId = randomUUID();
      day += 3;
      const start = new Date(Date.now() + day * 86400000);
      const end = new Date(start.getTime() + 3600000);
      const localDate = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Pacific/Auckland',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(start);
      const localTime = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Pacific/Auckland',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
      }).format(start);
      await sql.begin(async (tx) => {
        await tx`
          insert into bookings.intended_lesson_requests
            (id, student_subject_section_id, requested_by_user_id, duration_minutes,
             format_code, time_zone, status_code, decision_deadline_at, deadline_rule_version)
          values (${ilrId}, ${ctx.sectionId}, ${ctx.studentUserId}, 60, 'online',
                  'Pacific/Auckland', 'fulfilled', now() + interval '4 hours', 1)
        `;
        await tx`
          insert into bookings.tutor_requests
            (id, intended_lesson_request_id, tutor_profile_id, service_version_id,
             position, respond_by_at, status_code, deadline_rule_version)
          values (${tutorRequestId}, ${ilrId}, ${ctx.tutorProfileId}, ${ctx.serviceVersionId},
                  1, now() + interval '2 hours', 'selected', 1)
        `;
        await tx`
          insert into bookings.request_time_options
            (id, intended_lesson_request_id, position, starts_at, ends_at, local_date,
             local_start_time, iana_time_zone, status_code)
          values (${familyOptionId}, ${ilrId}, 1, ${start.toISOString()}::timestamptz, ${end.toISOString()}::timestamptz, ${localDate},
                  ${localTime}, 'Pacific/Auckland', 'taken')
        `;
        await tx`
          insert into bookings.tutor_request_time_options
            (id, tutor_request_id, request_time_option_id, starts_at, ends_at,
             status_code, claimed_at)
          values (${tutorOptionId}, ${tutorRequestId}, ${familyOptionId}, ${start.toISOString()}::timestamptz,
                  ${end.toISOString()}::timestamptz, 'claimed', now())
        `;
        await tx`
          update bookings.tutor_requests
          set accepted_time_option_id = ${tutorOptionId},
              acceptance_hold_expires_at = now() + interval '2 hours', hold_rule_version = 1
          where id = ${tutorRequestId}
        `;
        await tx`
          insert into availability.tutor_time_reservations
            (id, tutor_profile_id, tutor_request_id, start_at, end_at, effective_end_at,
             status_code, reservation_type_code)
          values (${reservationId}, ${ctx.tutorProfileId}, ${tutorRequestId}, ${start.toISOString()}::timestamptz,
                  ${end.toISOString()}::timestamptz, ${end.toISOString()}::timestamptz, 'active', 'booking_confirmed')
        `;
        await tx`
          insert into bookings.bookings
            (intended_lesson_request_id, selected_tutor_request_id, reservation_id,
             student_profile_id, student_subject_section_id, tutor_profile_id,
             booked_by_user_id, service_version_id, subject_id, status_code, confirmed_at,
             scheduled_start_at, scheduled_end_at, duration_minutes, iana_time_zone,
             local_date, local_start_time, lesson_format_code, currency_code,
             lesson_amount_minor, total_charged_minor, platform_fee_amount_minor,
             tutor_entitlement_minor)
          values (${ilrId}, ${tutorRequestId}, ${reservationId}, ${ctx.studentProfileId},
                  ${ctx.sectionId}, ${ctx.tutorProfileId}, ${ctx.studentUserId},
                  ${ctx.serviceVersionId}, ${ctx.subjectId}, 'confirmed', now(), ${start.toISOString()}::timestamptz,
                  ${end.toISOString()}::timestamptz, 60, 'Pacific/Auckland', ${localDate}, ${localTime}, 'online',
                  'NZD', 4000, 4000, 400, 3600)
        `;
      });
      requests.push(ilrId);
      return { ilrId, tutorProfileId: ctx.tutorProfileId };
    } finally {
      await sql.end();
    }
  }

  async function cleanup(): Promise<void> {
    assertLocal();
    const ctx = context;
    if (!ctx) return;
    const { sql } = createDatabaseClient();
    try {
      await sql.begin(async (tx) => {
        await tx`delete from bookings.bookings where intended_lesson_request_id = any(${requests}::uuid[])`;
        await tx`
          delete from availability.tutor_time_reservations
          where tutor_profile_id = ${ctx.tutorProfileId}
        `;
        await tx`
          update bookings.tutor_requests
          set accepted_time_option_id = null, acceptance_hold_expires_at = null,
              hold_rule_version = null
          where intended_lesson_request_id = any(${requests}::uuid[])
        `;
        await tx`
          delete from bookings.tutor_request_time_options where tutor_request_id in (
            select id from bookings.tutor_requests
            where intended_lesson_request_id = any(${requests}::uuid[]))
        `;
        await tx`delete from bookings.request_time_options where intended_lesson_request_id = any(${requests}::uuid[])`;
        await tx`delete from bookings.tutor_requests where intended_lesson_request_id = any(${requests}::uuid[])`;
        await tx`delete from bookings.intended_lesson_requests where id = any(${requests}::uuid[])`;
        await tx`delete from services.service_versions where id = ${ctx.serviceVersionId}`;
        await tx`delete from services.services where id = ${ctx.serviceId}`;
        await tx`delete from students.student_subject_sections where id = ${ctx.sectionId}`;
        await tx`delete from students.student_profiles where id = ${ctx.studentProfileId}`;
        await tx`delete from tutors.tutor_profiles where id = ${ctx.tutorProfileId}`;
        for (const userId of [ctx.tutorUserId, ctx.studentUserId]) {
          await tx`delete from identity.user_role_assignments where user_id = ${userId}`;
          await tx`delete from identity.auth_identity_links where user_id = ${userId}`;
          await tx`delete from identity.users where id = ${userId}`;
        }
      });
      requests.length = 0;
      context = undefined;
    } finally {
      await sql.end();
    }
  }

  return { confirmed, cleanup };
}
