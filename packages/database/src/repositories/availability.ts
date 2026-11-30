import {
  and,
  asc,
  eq,
  gt,
  gte,
  inArray,
  isNotNull,
  isNull,
  lt,
  lte,
  ne,
  notExists,
  or,
} from 'drizzle-orm';
import {
  DEFAULT_MINIMUM_GAP_MINUTES,
  bookableSlots,
  type AvailabilityException as DomainException,
  type Interval,
  type LessonFormat,
  type LessonFormatScope,
  type RecurringRule,
} from '@studdy/domain/availability';
import { createDatabaseClient, type DatabaseClient } from '../client';
import {
  availabilityExceptions,
  availabilityRules,
  intendedLessonRequests,
  payments,
  services,
  serviceVersions,
  studentSubjectSections,
  tutorProfiles,
  tutorRequests,
  tutorTimeReservations,
} from '../schema/index';
import { publiclyListedTutor } from './tutor-visibility';

/**
 * Availability repository.
 *
 * TWO AUDIENCES, TWO SHAPES, and the difference is the privacy boundary.
 *
 * 1. The tutor's OWN workspace reads rules and exceptions in full, including
 *    private reasons and notes. Every one of those functions takes a
 *    `tutorProfileId` the caller resolved from the session.
 *
 * 2. Families receive `bookableSlotsForTutors` and nothing else. It returns
 *    derived positive slots — two instants per slot. No rule, no exception, no
 *    block, no reason, and no gap. A caller that never receives a reason cannot
 *    leak one.
 *
 * These tables carry no browser-facing grants, so both paths are server-side.
 */

// ---------------------------------------------------------------------------
// Tutor's own workspace
// ---------------------------------------------------------------------------

export interface AvailabilityRuleRecord {
  readonly id: string;
  readonly dayOfWeek: number;
  readonly localStartTime: string;
  readonly localEndTime: string;
  readonly ianaTimeZone: string;
  readonly effectiveFrom: string;
  readonly effectiveUntil: string | null;
  readonly lessonFormatCode: string;
  readonly minimumNoticeMinutes: number | null;
  readonly maximumAdvanceBookingDays: number | null;
}

export interface AvailabilityExceptionRecord {
  readonly id: string;
  readonly startsAt: Date;
  readonly endsAt: Date;
  readonly effectCode: string;
  /** online | in_person | any. Only meaningful for an `adds`. */
  readonly lessonFormatCode: string;
  /** TUTOR-ONLY. Never selected by any family-facing projection. */
  readonly reasonCode: string | null;
  /** TUTOR-ONLY. */
  readonly privateNote: string | null;
}

export async function listAvailabilityRules(
  tutorProfileId: string,
): Promise<readonly AvailabilityRuleRecord[]> {
  const { sql: client, db } = createDatabaseClient();
  try {
    const rows = await db
      .select({
        id: availabilityRules.id,
        dayOfWeek: availabilityRules.dayOfWeek,
        localStartTime: availabilityRules.localStartTime,
        localEndTime: availabilityRules.localEndTime,
        ianaTimeZone: availabilityRules.ianaTimeZone,
        effectiveFrom: availabilityRules.effectiveFrom,
        effectiveUntil: availabilityRules.effectiveUntil,
        lessonFormatCode: availabilityRules.lessonFormatCode,
        minimumNoticeMinutes: availabilityRules.minimumNoticeMinutes,
        maximumAdvanceBookingDays: availabilityRules.maximumAdvanceBookingDays,
      })
      .from(availabilityRules)
      .where(
        and(
          eq(availabilityRules.tutorProfileId, tutorProfileId),
          eq(availabilityRules.statusCode, 'active'),
        ),
      )
      .orderBy(asc(availabilityRules.dayOfWeek), asc(availabilityRules.localStartTime));
    return rows;
  } finally {
    await client.end();
  }
}

export async function listAvailabilityExceptions(
  tutorProfileId: string,
  from: Date,
): Promise<readonly AvailabilityExceptionRecord[]> {
  const { sql: client, db } = createDatabaseClient();
  try {
    const rows = await db
      .select({
        id: availabilityExceptions.id,
        startsAt: availabilityExceptions.startsAt,
        endsAt: availabilityExceptions.endsAt,
        effectCode: availabilityExceptions.effectCode,
        lessonFormatCode: availabilityExceptions.lessonFormatCode,
        reasonCode: availabilityExceptions.reasonCode,
        privateNote: availabilityExceptions.privateNote,
      })
      .from(availabilityExceptions)
      .where(
        and(
          eq(availabilityExceptions.tutorProfileId, tutorProfileId),
          eq(availabilityExceptions.statusCode, 'active'),
          gte(availabilityExceptions.endsAt, from),
        ),
      )
      .orderBy(asc(availabilityExceptions.startsAt));
    return rows;
  } finally {
    await client.end();
  }
}

export interface CreateAvailabilityRuleInput {
  readonly tutorProfileId: string;
  readonly createdByUserId: string;
  readonly dayOfWeek: number;
  readonly localStartTime: string;
  readonly localEndTime: string;
  readonly ianaTimeZone: string;
  readonly effectiveFrom: string;
  readonly lessonFormatCode?: string;
  readonly minimumNoticeMinutes?: number | null;
  readonly maximumAdvanceBookingDays?: number | null;
}

export interface UpdateAvailabilityRuleChanges {
  readonly dayOfWeek: number;
  readonly localStartTime: string;
  readonly localEndTime: string;
  readonly lessonFormatCode?: string;
}

export async function createAvailabilityRule(input: CreateAvailabilityRuleInput): Promise<string> {
  const { sql: client, db } = createDatabaseClient();
  try {
    const [row] = await db
      .insert(availabilityRules)
      .values({
        tutorProfileId: input.tutorProfileId,
        createdByUserId: input.createdByUserId,
        updatedByUserId: input.createdByUserId,
        dayOfWeek: input.dayOfWeek,
        localStartTime: input.localStartTime,
        localEndTime: input.localEndTime,
        ianaTimeZone: input.ianaTimeZone,
        effectiveFrom: input.effectiveFrom,
        lessonFormatCode: input.lessonFormatCode ?? 'any',
        minimumNoticeMinutes: input.minimumNoticeMinutes ?? null,
        maximumAdvanceBookingDays: input.maximumAdvanceBookingDays ?? null,
      })
      .returning({ id: availabilityRules.id });
    if (row === undefined) throw new Error('Availability rule was not created.');
    return row.id;
  } finally {
    await client.end();
  }
}

/**
 * Archive rather than delete: a rule that produced slots someone was shown is
 * part of the record of what was offered (brief §7, archival over deletion).
 * Ownership is part of the WHERE clause, so another tutor's rule matches zero
 * rows rather than being found and then refused.
 */
export async function archiveAvailabilityRule(
  ruleId: string,
  tutorProfileId: string,
  updatedByUserId: string,
): Promise<boolean> {
  const { sql: client, db } = createDatabaseClient();
  try {
    const rows = await db
      .update(availabilityRules)
      .set({ statusCode: 'archived', archivedAt: new Date(), updatedByUserId })
      .where(
        and(
          eq(availabilityRules.id, ruleId),
          eq(availabilityRules.tutorProfileId, tutorProfileId),
          eq(availabilityRules.statusCode, 'active'),
        ),
      )
      .returning({ id: availabilityRules.id });
    return rows.length === 1;
  } finally {
    await client.end();
  }
}

/**
 * Change a rule in place, keeping its identity.
 *
 * A calendar drag is an EDIT of an existing rule, not a new rule replacing an
 * old one. Archiving and recreating would mint a fresh id on every resize,
 * which breaks the link between a rule and anything already referring to it and
 * fills the tutor's history with rules they never consciously created.
 *
 * Ownership is folded into the WHERE clause exactly as `archiveAvailabilityRule`
 * does, so another tutor's rule matches zero rows and returns false rather than
 * being loaded and then refused. `status_code = 'active'` is part of the match
 * too: an archived rule is history and does not quietly come back to life
 * through an update.
 */
export async function updateAvailabilityRule(
  ruleId: string,
  tutorProfileId: string,
  updatedByUserId: string,
  changes: UpdateAvailabilityRuleChanges,
): Promise<boolean> {
  const { sql: client, db } = createDatabaseClient();
  try {
    const rows = await db
      .update(availabilityRules)
      .set({
        dayOfWeek: changes.dayOfWeek,
        localStartTime: changes.localStartTime,
        localEndTime: changes.localEndTime,
        ...(changes.lessonFormatCode === undefined
          ? {}
          : { lessonFormatCode: changes.lessonFormatCode }),
        updatedByUserId,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(availabilityRules.id, ruleId),
          eq(availabilityRules.tutorProfileId, tutorProfileId),
          eq(availabilityRules.statusCode, 'active'),
        ),
      )
      .returning({ id: availabilityRules.id });
    return rows.length === 1;
  } finally {
    await client.end();
  }
}

export interface CreateAvailabilityExceptionInput {
  readonly tutorProfileId: string;
  readonly createdByUserId: string;
  readonly startsAt: Date;
  readonly endsAt: Date;
  readonly effectCode: 'adds' | 'removes';
  /** Scope of an addition. A `removes` keeps 'any' and blocks every format. */
  readonly lessonFormatCode?: string;
  readonly reasonCode?: string | null;
  readonly privateNote?: string | null;
}

export async function createAvailabilityException(
  input: CreateAvailabilityExceptionInput,
): Promise<string> {
  const { sql: client, db } = createDatabaseClient();
  try {
    const [row] = await db
      .insert(availabilityExceptions)
      .values({
        tutorProfileId: input.tutorProfileId,
        createdByUserId: input.createdByUserId,
        updatedByUserId: input.createdByUserId,
        startsAt: input.startsAt,
        endsAt: input.endsAt,
        effectCode: input.effectCode,
        // A block is never format-scoped, whatever the caller passes.
        lessonFormatCode: input.effectCode === 'adds' ? (input.lessonFormatCode ?? 'any') : 'any',
        reasonCode: input.reasonCode ?? null,
        privateNote: input.privateNote ?? null,
      })
      .returning({ id: availabilityExceptions.id });
    if (row === undefined) throw new Error('Availability exception was not created.');
    return row.id;
  } finally {
    await client.end();
  }
}

export async function archiveAvailabilityException(
  exceptionId: string,
  tutorProfileId: string,
  updatedByUserId: string,
): Promise<boolean> {
  const { sql: client, db } = createDatabaseClient();
  try {
    const rows = await db
      .update(availabilityExceptions)
      .set({ statusCode: 'archived', archivedAt: new Date(), updatedByUserId })
      .where(
        and(
          eq(availabilityExceptions.id, exceptionId),
          eq(availabilityExceptions.tutorProfileId, tutorProfileId),
          eq(availabilityExceptions.statusCode, 'active'),
        ),
      )
      .returning({ id: availabilityExceptions.id });
    return rows.length === 1;
  } finally {
    await client.end();
  }
}

export interface UpdateAvailabilityExceptionChanges {
  readonly startsAt: Date;
  readonly endsAt: Date;
  /** Omitted leaves the stored scope alone. */
  readonly lessonFormatCode?: string;
  /**
   * Omitted leaves the stored value alone. The private reason and note are
   * deliberately separate from the times, so moving a blocked period on the
   * calendar cannot silently erase why it was blocked.
   */
  readonly reasonCode?: string | null;
  readonly privateNote?: string | null;
}

/**
 * Move or resize a one-off exception in place, keeping its identity and — unless
 * explicitly changed — its private reason and note.
 *
 * Same ownership guard as `archiveAvailabilityException`: the tutor profile id
 * is part of the WHERE clause, so a posted id belonging to someone else matches
 * nothing.
 */
export async function updateAvailabilityException(
  exceptionId: string,
  tutorProfileId: string,
  updatedByUserId: string,
  changes: UpdateAvailabilityExceptionChanges,
): Promise<boolean> {
  const { sql: client, db } = createDatabaseClient();
  try {
    const rows = await db
      .update(availabilityExceptions)
      .set({
        startsAt: changes.startsAt,
        endsAt: changes.endsAt,
        ...(changes.lessonFormatCode === undefined
          ? {}
          : { lessonFormatCode: changes.lessonFormatCode }),
        ...(changes.reasonCode === undefined ? {} : { reasonCode: changes.reasonCode }),
        ...(changes.privateNote === undefined ? {} : { privateNote: changes.privateNote }),
        updatedByUserId,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(availabilityExceptions.id, exceptionId),
          eq(availabilityExceptions.tutorProfileId, tutorProfileId),
          eq(availabilityExceptions.statusCode, 'active'),
        ),
      )
      .returning({ id: availabilityExceptions.id });
    return rows.length === 1;
  } finally {
    await client.end();
  }
}

/**
 * The tutor's OWN holds and confirmed lessons, for their own calendar.
 *
 * Tutor-workspace only. This is the counterpart to the derived slots a family
 * receives: it says where time has gone, which is precisely what a family must
 * never learn. A hold carries `expiresAt` so the tutor sees that it is
 * temporary rather than a booking.
 */
export interface TutorReservationRecord {
  readonly id: string;
  readonly startAt: Date;
  readonly endAt: Date;
  readonly reservationTypeCode: string;
  readonly expiresAt: Date | null;
}

/**
 * Read-only counterpart of the scoped expiry lifecycle. Only positively
 * identified releasable holds stop blocking. Unknown states stay protected.
 * Booking transactions still reconcile and enforce the exclusion constraint.
 */
function blockingReservation(db: DatabaseClient['db'], now: Date) {
  const releasableLinked = db
    .select({ id: tutorRequests.id })
    .from(tutorRequests)
    .innerJoin(
      intendedLessonRequests,
      eq(tutorRequests.intendedLessonRequestId, intendedLessonRequests.id),
    )
    .where(
      and(
        eq(tutorRequests.id, tutorTimeReservations.tutorRequestId),
        eq(tutorRequests.tutorProfileId, tutorTimeReservations.tutorProfileId),
        ne(intendedLessonRequests.statusCode, 'fulfilled'),
        or(
          and(
            eq(tutorRequests.statusCode, 'accepted'),
            lte(tutorRequests.acceptanceHoldExpiresAt, now),
          ),
          and(
            eq(tutorRequests.statusCode, 'selected'),
            eq(intendedLessonRequests.statusCode, 'awaiting_payment'),
            or(
              and(
                isNotNull(tutorRequests.paymentDeadlineAt),
                lte(tutorRequests.paymentDeadlineAt, now),
              ),
              and(
                isNull(tutorRequests.paymentDeadlineAt),
                lte(tutorRequests.acceptanceHoldExpiresAt, now),
              ),
            ),
          ),
        ),
        notExists(
          db
            .select({ id: payments.id })
            .from(payments)
            .where(
              and(
                eq(payments.tutorRequestId, tutorRequests.id),
                inArray(payments.statusCode, ['processing', 'succeeded']),
              ),
            ),
        ),
      ),
    );

  return and(
    eq(tutorTimeReservations.statusCode, 'active'),
    or(
      ne(tutorTimeReservations.reservationTypeCode, 'request_hold'),
      and(
        isNull(tutorTimeReservations.tutorRequestId),
        or(
          isNull(tutorTimeReservations.expiresAt),
          gt(tutorTimeReservations.expiresAt, now),
        ),
      ),
      and(isNotNull(tutorTimeReservations.tutorRequestId), notExists(releasableLinked)),
    ),
  );
}

export async function listTutorReservations(
  tutorProfileId: string,
  from: Date,
  to: Date,
  now = new Date(),
): Promise<readonly TutorReservationRecord[]> {
  const { sql: client, db } = createDatabaseClient();
  try {
    const rows = await db
      .select({
        id: tutorTimeReservations.id,
        startAt: tutorTimeReservations.startAt,
        endAt: tutorTimeReservations.endAt,
        reservationTypeCode: tutorTimeReservations.reservationTypeCode,
        expiresAt: tutorTimeReservations.expiresAt,
      })
      .from(tutorTimeReservations)
      .where(
        and(
          eq(tutorTimeReservations.tutorProfileId, tutorProfileId),
          blockingReservation(db, now),
          lte(tutorTimeReservations.startAt, to),
          gte(tutorTimeReservations.endAt, from),
        ),
      )
      .orderBy(asc(tutorTimeReservations.startAt));
    return rows;
  } finally {
    await client.end();
  }
}

// ---------------------------------------------------------------------------
// Derived slots — the ONLY availability shape any family-facing surface receives
// ---------------------------------------------------------------------------

/**
 * A stored format code, narrowed to the scope the domain understands.
 *
 * The column is CHECK-constrained, so an unexpected value cannot normally
 * exist. Falling back to 'any' rather than throwing keeps a bad row from
 * removing a tutor's availability outright — the safe direction for a value
 * that only ever narrows what is offered.
 */
function asFormatScope(value: string): LessonFormatScope {
  return value === 'online' || value === 'in_person' ? value : 'any';
}

/** Two instants. Deliberately nothing else. */
export interface BookableSlot {
  readonly startAt: Date;
  readonly endAt: Date;
}

export interface BookableSlotsQuery {
  readonly tutorProfileIds: readonly string[];
  readonly from: Date;
  readonly to: Date;
  readonly durationMinutes: number;
  readonly now?: Date;
  readonly defaultMinimumNoticeMinutes?: number;
  readonly defaultMaximumAdvanceBookingDays?: number;
  /**
   * Grid the slot starts are aligned to. Defaults to the 30-minute grid a
   * family is offered. A server-side caller asking whether one specific
   * interval is bookable passes 1, which aligns the grid to that interval and
   * turns the question into plain containment.
   */
  readonly stepMinutes?: number;
  /**
   * Narrow to availability deliverable this way. Omitted means the caller is
   * not asking about a format, and everything contributes exactly as before.
   */
  readonly formatCode?: LessonFormat;
}

/**
 * A window bound as a plain 'YYYY-MM-DD', widened by `offsetDays`.
 *
 * `effective_from` and `effective_until` are plain dates read in the rule's own
 * zone, while the window bounds are instants. A Pacific/Auckland rule can sit a
 * calendar day ahead of the same moment in UTC, so the bound is widened a day
 * each way to keep such a rule in the candidate set. This is only a coarse
 * pre-filter — `bookableSlots` clips to the real window afterwards, so a day of
 * slack costs nothing, whereas a day of tightness would silently drop a tutor's
 * first or last day.
 */
function dateOnlyUtc(instant: Date, offsetDays: number): string {
  return new Date(instant.getTime() + offsetDays * 86_400_000).toISOString().slice(0, 10);
}

/**
 * Bookable slots per tutor, keyed by tutor profile id.
 *
 * Everything sensitive is consumed inside this function: rules, exceptions,
 * private reasons and existing reservations go in, and only positive slots come
 * out. A gap in the result is indistinguishable between "already booked",
 * "blocked privately", "on holiday", "held by another family's acceptance" and
 * "outside working hours" — which is exactly the intent, and is asserted by
 * integration test.
 */
export async function bookableSlotsForTutors(
  query: BookableSlotsQuery,
): Promise<Map<string, readonly BookableSlot[]>> {
  const result = new Map<string, readonly BookableSlot[]>();
  if (query.tutorProfileIds.length === 0) return result;

  const now = query.now ?? new Date();
  const window: Interval = { startAt: query.from, endAt: query.to };
  const ids = [...query.tutorProfileIds];

  const { sql: client, db } = createDatabaseClient();
  try {
    const ruleRows = await db
      .select({
        tutorProfileId: availabilityRules.tutorProfileId,
        dayOfWeek: availabilityRules.dayOfWeek,
        localStartTime: availabilityRules.localStartTime,
        localEndTime: availabilityRules.localEndTime,
        ianaTimeZone: availabilityRules.ianaTimeZone,
        effectiveFrom: availabilityRules.effectiveFrom,
        effectiveUntil: availabilityRules.effectiveUntil,
        minimumNoticeMinutes: availabilityRules.minimumNoticeMinutes,
        maximumAdvanceBookingDays: availabilityRules.maximumAdvanceBookingDays,
        lessonFormatCode: availabilityRules.lessonFormatCode,
      })
      .from(availabilityRules)
      .where(
        and(
          inArray(availabilityRules.tutorProfileId, ids),
          eq(availabilityRules.statusCode, 'active'),
          lte(availabilityRules.effectiveFrom, dateOnlyUtc(query.to, 1)),
          or(
            isNull(availabilityRules.effectiveUntil),
            gte(availabilityRules.effectiveUntil, dateOnlyUtc(query.from, -1)),
          ),
        ),
      );

    // Only exceptions overlapping the window matter. `reason_code` and
    // `private_note` are deliberately NOT selected: this path must not be able
    // to leak what it never loaded.
    const exceptionRows = await db
      .select({
        tutorProfileId: availabilityExceptions.tutorProfileId,
        startsAt: availabilityExceptions.startsAt,
        endsAt: availabilityExceptions.endsAt,
        effectCode: availabilityExceptions.effectCode,
        lessonFormatCode: availabilityExceptions.lessonFormatCode,
      })
      .from(availabilityExceptions)
      .where(
        and(
          inArray(availabilityExceptions.tutorProfileId, ids),
          eq(availabilityExceptions.statusCode, 'active'),
          lte(availabilityExceptions.startsAt, query.to),
          gte(availabilityExceptions.endsAt, query.from),
        ),
      );

    // Active reservations of every kind: confirmed bookings and request holds
    // alike. Both make time unbookable, and the difference is not the family's
    // business.
    /**
     * Each tutor's CURRENT minimum gap.
     *
     * The live value, not the one snapshotted on any reservation: this decides
     * what may be taken next, and a tutor who widens their gap should see the
     * effect on what they are offered immediately. The snapshots exist so the
     * change does not reach backwards into holds already given out.
     */
    const gapRows = await db
      .select({ id: tutorProfiles.id, minimumGapMinutes: tutorProfiles.minimumGapMinutes })
      .from(tutorProfiles)
      .where(inArray(tutorProfiles.id, ids));
    const gapByTutor = new Map(gapRows.map((row) => [row.id, row.minimumGapMinutes]));

    const reservationRows = await db
      .select({
        tutorProfileId: tutorTimeReservations.tutorProfileId,
        startAt: tutorTimeReservations.startAt,
        endAt: tutorTimeReservations.endAt,
        effectiveEndAt: tutorTimeReservations.effectiveEndAt,
      })
      .from(tutorTimeReservations)
      .where(
        and(
          inArray(tutorTimeReservations.tutorProfileId, ids),
          blockingReservation(db, now),
          lt(
            tutorTimeReservations.startAt,
            new Date(
              query.to.getTime() +
                Math.max(DEFAULT_MINIMUM_GAP_MINUTES, ...gapByTutor.values()) * 60_000,
            ),
          ),
          gt(tutorTimeReservations.effectiveEndAt, query.from),
        ),
      );

    for (const tutorProfileId of ids) {
      const rules: RecurringRule[] = ruleRows
        .filter((row) => row.tutorProfileId === tutorProfileId)
        .map((row) => ({
          dayOfWeek: row.dayOfWeek,
          localStartTime: row.localStartTime,
          localEndTime: row.localEndTime,
          ianaTimeZone: row.ianaTimeZone,
          effectiveFrom: row.effectiveFrom,
          effectiveUntil: row.effectiveUntil,
          minimumNoticeMinutes: row.minimumNoticeMinutes,
          maximumAdvanceBookingDays: row.maximumAdvanceBookingDays,
          lessonFormatCode: asFormatScope(row.lessonFormatCode),
        }));

      const exceptions: DomainException[] = exceptionRows
        .filter((row) => row.tutorProfileId === tutorProfileId)
        .map((row) => ({
          startAt: row.startsAt,
          endAt: row.endsAt,
          effectCode: row.effectCode === 'adds' ? 'adds' : 'removes',
          lessonFormatCode: asFormatScope(row.lessonFormatCode),
        }));

      const reservations = reservationRows
        .filter((row) => row.tutorProfileId === tutorProfileId)
        .map((row) => ({
          startAt: row.startAt,
          endAt: row.endAt,
          effectiveEndAt: row.effectiveEndAt,
        }));

      const slots = bookableSlots({
        rules,
        exceptions,
        reservations,
        window,
        durationMinutes: query.durationMinutes,
        defaultMinimumNoticeMinutes: query.defaultMinimumNoticeMinutes ?? 120,
        defaultMaximumAdvanceBookingDays: query.defaultMaximumAdvanceBookingDays ?? 60,
        now,
        // The tutor's own gap, so nothing is offered that could not then be
        // accepted: derivation and the exclusion constraint have to agree, or
        // a family is shown a time the database will refuse.
        minimumGapMinutes: gapByTutor.get(tutorProfileId) ?? DEFAULT_MINIMUM_GAP_MINUTES,
        ...(query.stepMinutes === undefined ? {} : { stepMinutes: query.stepMinutes }),
        ...(query.formatCode === undefined ? {} : { formatCode: query.formatCode }),
      });

      // Map explicitly rather than passing the domain object through, so an
      // added field there cannot silently widen what families receive.
      result.set(
        tutorProfileId,
        slots.map((slot) => ({ startAt: slot.startAt, endAt: slot.endAt })),
      );
    }

    return result;
  } finally {
    await client.end();
  }
}

// ---------------------------------------------------------------------------
// Discovery — bookable slots for a real student/subject context
// ---------------------------------------------------------------------------

export interface TutorBookableSlots {
  readonly tutorReference: string;
  readonly tutorProfileId: string;
  /** The tutor's own lesson length for this subject. Tutors may differ. */
  readonly durationMinutes: number;
  readonly slots: readonly BookableSlot[];
}

export interface SubjectSectionSlotsQuery {
  readonly subjectSectionId: string;
  /** Restrict to these tutors. Omitted means every tutor offering the subject. */
  readonly tutorReferences?: readonly string[];
  readonly from: Date;
  readonly to: Date;
  readonly now?: Date;
}

/**
 * Bookable slots for the tutors who teach a subject section's subject.
 *
 * This is the family-facing availability surface (§7). It is scoped to a real
 * student/subject context rather than being an open calendar endpoint: the
 * caller passes a subject section id it has already resolved from the session,
 * and slots come back only for tutors who actually publish that subject.
 *
 * The duration is each tutor's own current published lesson length, not a
 * number from the browser — a caller cannot widen a tutor's apparent
 * availability by asking for shorter lessons than the tutor offers.
 *
 * What comes back is the same two-instants shape as everywhere else. Nothing
 * here can express a reason, a gap or a block.
 */
export async function bookableSlotsForSubjectSection(
  query: SubjectSectionSlotsQuery,
): Promise<readonly TutorBookableSlots[]> {
  const { sql: client, db } = createDatabaseClient();
  try {
    const [section] = await db
      .select({ subjectId: studentSubjectSections.subjectId })
      .from(studentSubjectSections)
      .where(eq(studentSubjectSections.id, query.subjectSectionId));
    if (section === undefined) return [];

    const offerings = await db
      .select({
        tutorProfileId: tutorProfiles.id,
        tutorReference: tutorProfiles.reference,
        durationMinutes: serviceVersions.durationMinutes,
        priceAmountMinor: serviceVersions.priceAmountMinor,
      })
      .from(serviceVersions)
      .innerJoin(services, eq(serviceVersions.serviceId, services.id))
      .innerJoin(tutorProfiles, eq(services.tutorProfileId, tutorProfiles.id))
      .where(
        and(
          eq(services.subjectId, section.subjectId),
          eq(services.statusCode, 'published'),
          eq(serviceVersions.statusCode, 'current'),
          // A tutor who is not openly listed does not appear in discovery, so
          // their calendar must not be reachable through it either — including
          // through a shortlist entry saved while they still were listed.
          publiclyListedTutor(),
          ...(query.tutorReferences === undefined
            ? []
            : [inArray(tutorProfiles.reference, [...query.tutorReferences])]),
        ),
      );
    if (offerings.length === 0) return [];

    /**
     * ONE ENTRY PER TUTOR, at the length discovery advertises.
     *
     * A tutor may publish several lengths for one subject, which arrive here as
     * several rows. Left alone they became several entries with the same tutor
     * reference, so a discovery card derived that tutor twice and rendered
     * whichever arrived last — an arbitrary lesson length, silently.
     *
     * The cheapest wins, because that is the version the card's "from" price
     * and its "per N min" line already name: the calendar a family compares
     * against must be the calendar for the lesson they were quoted. Choosing
     * among the rest is the booking journey's job, not discovery's.
     */
    const cheapestByTutor = new Map<string, (typeof offerings)[number]>();
    for (const offering of offerings) {
      const existing = cheapestByTutor.get(offering.tutorProfileId);
      if (
        existing === undefined ||
        offering.priceAmountMinor < existing.priceAmountMinor ||
        (offering.priceAmountMinor === existing.priceAmountMinor &&
          offering.durationMinutes < existing.durationMinutes)
      ) {
        cheapestByTutor.set(offering.tutorProfileId, offering);
      }
    }

    // One derivation per distinct lesson length rather than one per tutor:
    // tutors overwhelmingly share the standard durations.
    const byDuration = new Map<number, (typeof offerings)[number][]>();
    for (const offering of cheapestByTutor.values()) {
      const existing = byDuration.get(offering.durationMinutes);
      if (existing === undefined) byDuration.set(offering.durationMinutes, [offering]);
      else existing.push(offering);
    }

    const results: TutorBookableSlots[] = [];
    for (const [durationMinutes, group] of byDuration) {
      const slotsByTutor = await bookableSlotsForTutors({
        tutorProfileIds: group.map((offering) => offering.tutorProfileId),
        from: query.from,
        to: query.to,
        durationMinutes,
        ...(query.now === undefined ? {} : { now: query.now }),
      });
      for (const offering of group) {
        results.push({
          tutorReference: offering.tutorReference,
          tutorProfileId: offering.tutorProfileId,
          durationMinutes,
          slots: slotsByTutor.get(offering.tutorProfileId) ?? [],
        });
      }
    }
    return results;
  } finally {
    await client.end();
  }
}

/** The tutor's configured minimum gap between lessons, in minutes. */
export async function tutorMinimumGapMinutes(tutorProfileId: string): Promise<number> {
  const { sql, db } = createDatabaseClient();
  try {
    const [row] = await db
      .select({ minimumGapMinutes: tutorProfiles.minimumGapMinutes })
      .from(tutorProfiles)
      .where(eq(tutorProfiles.id, tutorProfileId));
    return row?.minimumGapMinutes ?? DEFAULT_MINIMUM_GAP_MINUTES;
  } finally {
    await sql.end();
  }
}

/**
 * Change the tutor's minimum gap.
 *
 * Governs what may be taken NEXT and nothing else. Every existing reservation
 * carries its own snapshot, so widening the gap does not reach backwards and
 * invalidate a hold a family already has, nor move the line under a lesson
 * already agreed. Narrowing it does not retroactively free time either.
 */
export async function setTutorMinimumGapMinutes(input: {
  readonly tutorProfileId: string;
  readonly minimumGapMinutes: number;
}): Promise<void> {
  const { sql, db } = createDatabaseClient();
  try {
    await db
      .update(tutorProfiles)
      // `tutor_profiles` carries no updated-by column; the actor is recorded
      // by the caller's audit path rather than invented here.
      .set({ minimumGapMinutes: input.minimumGapMinutes })
      .where(eq(tutorProfiles.id, input.tutorProfileId));
  } finally {
    await sql.end();
  }
}
