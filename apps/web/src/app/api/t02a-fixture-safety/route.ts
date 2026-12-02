import { NextResponse } from 'next/server';
import { createDatabaseClient } from '@studdy/database';
import { resolveIdentity } from '@/lib/identity/resolve';
import { resolveDrainConfiguration } from '@/lib/jobs/drain-outbox';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

// Temporary read-only development diagnostic. Remove before release.
const project = 'klocfukykunxiggwpohg';
const origin = 'https://studdy-git-development-darsha-waterhouses-projects.vercel.app';

function targetMatches(value: string | undefined): boolean {
  if (!value) return false;
  try {
    const url = new URL(value);
    return (
      ['postgres:', 'postgresql:'].includes(url.protocol) &&
      (url.hostname === `db.${project}.supabase.co` ||
        (url.hostname.endsWith('.pooler.supabase.com') &&
          decodeURIComponent(url.username).endsWith(`.${project}`)))
    );
  } catch {
    return false;
  }
}

export async function GET(request: Request) {
  if (
    process.env.VERCEL_ENV !== 'preview' ||
    process.env.VERCEL_GIT_COMMIT_REF !== 'development' ||
    process.env.STUDDY_ENVIRONMENT !== 'development' ||
    new URL(request.url).origin !== origin
  ) {
    return new NextResponse(null, { status: 404 });
  }
  const identity = await resolveIdentity();
  if (
    identity === null ||
    identity.studdyUserId === null ||
    !identity.databaseAvailable ||
    !identity.workspaces.includes('tutor')
  ) {
    return new NextResponse(null, { status: 404 });
  }

  const databaseTargetMatches = targetMatches(process.env.DATABASE_URL);
  let databaseReachable = false;
  if (databaseTargetMatches) {
    try {
      const { sql } = createDatabaseClient();
      try {
        const rows = await sql`select 1 as ok`;
        databaseReachable = rows.length === 1;
      } finally {
        await sql.end({ timeout: 2 });
      }
    } catch {
      // Never expose connection errors or credentials.
    }
  }
  const stripe = process.env.STRIPE_SECRET_KEY?.trim() ?? '';
  const publishable = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.trim() ?? '';
  const stripeDisabled = stripe === '' && publishable === '';
  const stripeTestKeys = /^(sk|rk)_test_/.test(stripe) && publishable.startsWith('pk_test_');
  const transactionalEmailDisabled = resolveDrainConfiguration().providerName === 'local';
  return NextResponse.json(
    {
      databaseTargetMatches,
      databaseReachable,
      stripeDisabled,
      stripeTestKeys,
      transactionalEmailDisabled,
      siteOriginMatches: process.env.NEXT_PUBLIC_SITE_URL === origin,
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
