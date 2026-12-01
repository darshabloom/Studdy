import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { getUser, ensureIdentityForAuthUser, cache, createSupabaseServerClient } = vi.hoisted(
  () => ({
    getUser: vi.fn(),
    ensureIdentityForAuthUser: vi.fn(),
    cache: vi.fn((fn: () => unknown) => fn),
    createSupabaseServerClient: vi.fn(),
  }),
);

vi.mock('react', () => ({ cache }));
vi.mock('@studdy/database', () => ({ ensureIdentityForAuthUser }));
vi.mock('../supabase/server', () => ({ createSupabaseServerClient }));

import { resolveIdentity, resolveRenderIdentity } from './resolve';

function user(id: string) {
  return { data: { user: { id, email: `${id}@example.test`, user_metadata: {} } } };
}

function record(id: string) {
  return {
    studdyUserId: id,
    displayName: 'Fictional account',
    roleAssignments: [],
    pendingRoleCodes: [],
    lastActiveWorkspaceCode: null,
    hasAnyRoleAssignment: false,
  };
}

describe('identity resolution boundaries', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('STUDDY_ENVIRONMENT', 'local');
    createSupabaseServerClient.mockResolvedValue({ auth: { getUser } });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('exports a render-specific memoised resolver over the fresh resolver', () => {
    // The mock delegates to the underlying function; React itself owns the
    // per-render cache lifecycle, which cannot be emulated by this unit test.
    expect(resolveRenderIdentity).toBe(resolveIdentity);
  });

  it('reads fresh identity on consecutive imperative calls across accounts', async () => {
    getUser.mockResolvedValueOnce(user('first')).mockResolvedValueOnce(user('second'));
    ensureIdentityForAuthUser
      .mockResolvedValueOnce(record('studdy-first'))
      .mockResolvedValueOnce(record('studdy-second'));

    expect(await resolveIdentity()).toMatchObject({ studdyUserId: 'studdy-first' });
    expect(await resolveIdentity()).toMatchObject({ studdyUserId: 'studdy-second' });
    expect(getUser).toHaveBeenCalledTimes(2);
    expect(ensureIdentityForAuthUser).toHaveBeenCalledTimes(2);
  });

  it('denies an unauthenticated request following an authenticated request', async () => {
    getUser.mockResolvedValueOnce(user('first')).mockResolvedValueOnce({ data: { user: null } });
    ensureIdentityForAuthUser.mockResolvedValueOnce(record('studdy-first'));

    expect(await resolveIdentity()).not.toBeNull();
    expect(await resolveIdentity()).toBeNull();
    expect(ensureIdentityForAuthUser).toHaveBeenCalledTimes(1);
  });

  it('fails closed when identity storage becomes unavailable', async () => {
    getUser.mockResolvedValue(user('first'));
    ensureIdentityForAuthUser.mockRejectedValueOnce(new Error('Unavailable'));

    expect(await resolveIdentity()).toMatchObject({
      databaseAvailable: false,
      studdyUserId: null,
      workspaces: [],
    });
  });
});
