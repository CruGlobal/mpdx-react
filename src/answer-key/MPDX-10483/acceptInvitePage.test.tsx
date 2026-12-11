import React from 'react';
import { render, waitFor } from '@testing-library/react';
import { SnackbarProvider } from 'notistack';
import TestRouter from '__tests__/util/TestRouter';
import AcceptInvitePage from 'pages/acceptInvite.page';

// MPDX-10483: the accept-invite page drops the invite code from the address bar

const mockEnqueue = jest.fn();
jest.mock('notistack', () => ({
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  ...jest.requireActual('notistack'),
  useSnackbar: () => {
    return {
      enqueueSnackbar: mockEnqueue,
    };
  },
}));

const code = 'secret-code-1';
const dashboardLink = '/accountLists/_/';
const orgSettingsLink = `${dashboardLink}settings/integrations?selectedTab=organization`;

// The global test setup swaps window.location for a frozen copy of
// http://localhost/, so history changes would not show in it. Read the real
// address bar instead.
const setupLocation = window.location;
beforeAll(() => {
  Object.defineProperty(window, 'location', {
    value: document.location,
    configurable: true,
  });
});
afterAll(() => {
  Object.defineProperty(window, 'location', {
    value: setupLocation,
    configurable: true,
  });
});

const push = jest.fn();
const replace = jest.fn();

beforeEach(() => {
  global.fetch = jest.fn();
});

afterEach(() => {
  window.history.replaceState(null, '', '/');
  jest.clearAllMocks();
});

// Put an address in the address bar with the history state Next's router keeps
const seedAddress = (address: string) => {
  const seed = {
    url: address,
    as: address,
    options: { locale: undefined },
    __N: true,
    key: 'k',
  };
  window.history.replaceState(seed, '', address);
  return seed;
};

const currentAddress = () =>
  window.location.pathname + window.location.search + window.location.hash;

// A fetch that stays open until the test settles it
const holdFetch = () => {
  let settle: (response: unknown) => void = () => undefined;
  (global.fetch as jest.Mock).mockImplementation(
    () =>
      new Promise((resolve) => {
        settle = resolve;
      }),
  );
  return (response: unknown) => settle(response);
};

const renderPage = (query: Record<string, string>) =>
  render(
    <TestRouter
      router={{
        isReady: true,
        pathname: '/acceptInvite',
        query,
        push,
        replace,
      }}
    >
      <SnackbarProvider>
        <AcceptInvitePage />
      </SnackbarProvider>
    </TestRouter>,
  );

const sentCode = (call: number) =>
  JSON.parse((global.fetch as jest.Mock).mock.calls[call][1].body).data
    .attributes.code;

describe('MPDX-10483 accept-invite page', () => {
  it('AC7, AC8: account invite drops the code from the address, accepts once, then leaves by replacing itself', async () => {
    const seed = seedAddress(
      '/acceptInvite?accountListId=al-1&accountInviteId=inv-1&inviteCode=secret-code-1',
    );
    const settle = holdFetch();

    renderPage({
      accountListId: 'al-1',
      accountInviteId: 'inv-1',
      inviteCode: code,
    });

    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1));

    const clean = '/acceptInvite?accountListId=al-1&accountInviteId=inv-1';
    expect(window.location.search).toBe(
      '?accountListId=al-1&accountInviteId=inv-1',
    );
    expect(window.location.href).not.toContain(code);
    expect(window.history.state).toEqual({ ...seed, url: clean, as: clean });
    expect(sentCode(0)).toBe(code);
    expect((global.fetch as jest.Mock).mock.calls[0][1].method).toBe('PUT');

    // Nothing navigates while the accept is still out
    expect(push).not.toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();

    settle({ ok: true, json: async () => ({}) });

    await waitFor(() =>
      expect(mockEnqueue).toHaveBeenCalledWith(
        'Accepted invite successfully.',
        { variant: 'success' },
      ),
    );
    await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));
    expect(replace.mock.calls[0][0]).toBe(dashboardLink);
    expect(push).not.toHaveBeenCalled();
    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect(window.location.href).not.toContain(code);
  });

  it('AC7, AC8: organization invite keeps the rest of the address, including the #part', async () => {
    const seed = seedAddress(
      '/acceptInvite?orgId=org-1&orgInviteId=inv-1&inviteCode=secret-code-1#top',
    );
    const settle = holdFetch();

    renderPage({ orgId: 'org-1', orgInviteId: 'inv-1', inviteCode: code });

    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1));

    const clean = '/acceptInvite?orgId=org-1&orgInviteId=inv-1#top';
    expect(window.location.search).toBe('?orgId=org-1&orgInviteId=inv-1');
    expect(window.location.hash).toBe('#top');
    expect(window.location.href).not.toContain(code);
    expect(window.history.state).toEqual({ ...seed, url: clean, as: clean });
    expect(sentCode(0)).toBe(code);
    expect(push).not.toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();

    settle({ ok: true, json: async () => ({}) });

    await waitFor(() =>
      expect(mockEnqueue).toHaveBeenCalledWith(
        'Accepted invite successfully.',
        { variant: 'success' },
      ),
    );
    await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));
    expect(replace.mock.calls[0][0]).toBe(orgSettingsLink);
    expect(push).not.toHaveBeenCalled();
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it("AC8: a failed accept shows today's error and the address still has no code", async () => {
    const seed = seedAddress(
      '/acceptInvite?accountListId=al-1&accountInviteId=inv-1&inviteCode=secret-code-1',
    );
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: false,
      json: async () => ({}),
    });

    renderPage({
      accountListId: 'al-1',
      accountInviteId: 'inv-1',
      inviteCode: code,
    });

    await waitFor(() =>
      expect(mockEnqueue).toHaveBeenCalledWith(
        'Unable to accept invite. Try asking the account holder to resend the invite.',
        { variant: 'error' },
      ),
    );
    const clean = '/acceptInvite?accountListId=al-1&accountInviteId=inv-1';
    expect(window.location.href).not.toContain(code);
    expect(window.history.state).toEqual({ ...seed, url: clean, as: clean });
    expect(sentCode(0)).toBe(code);
    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect(push).not.toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();
  });

  it("AC7, AC9: a link missing a part shows today's error, drops the code, and leaves by replacing itself", async () => {
    const seed = seedAddress('/acceptInvite?inviteCode=secret-code-1');

    renderPage({ inviteCode: code });

    await waitFor(() =>
      expect(mockEnqueue).toHaveBeenCalledWith(
        'Invalid invite URL. Try asking the inviter to resend the invite.',
        { variant: 'error' },
      ),
    );
    await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));
    expect(replace.mock.calls[0][0]).toBe(dashboardLink);
    expect(push).not.toHaveBeenCalled();
    expect(global.fetch).not.toHaveBeenCalled();

    expect(window.location.pathname).toBe('/acceptInvite');
    expect(window.location.href).not.toContain(code);
    expect(window.location.href).not.toContain('inviteCode');
    const clean = currentAddress();
    expect(window.history.state).toEqual({ ...seed, url: clean, as: clean });
  });

  it('AC7: a code at the start of the address leaves the rest of the address whole', async () => {
    const seed = seedAddress(
      '/acceptInvite?inviteCode=secret-code-1&orgId=org-1&orgInviteId=inv-1',
    );
    holdFetch();

    renderPage({ orgId: 'org-1', orgInviteId: 'inv-1', inviteCode: code });

    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1));

    const clean = '/acceptInvite?orgId=org-1&orgInviteId=inv-1';
    expect(window.location.pathname).toBe('/acceptInvite');
    expect(window.location.search).toBe('?orgId=org-1&orgInviteId=inv-1');
    expect(window.history.state).toEqual({ ...seed, url: clean, as: clean });
    expect(sentCode(0)).toBe(code);
  });

  it('AC10: reloading after the code is gone does not try the invite again', async () => {
    seedAddress(
      '/acceptInvite?accountListId=al-1&accountInviteId=inv-1&inviteCode=secret-code-1',
    );
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: false,
      json: async () => ({}),
    });

    const first = renderPage({
      accountListId: 'al-1',
      accountInviteId: 'inv-1',
      inviteCode: code,
    });
    await waitFor(() =>
      expect(mockEnqueue).toHaveBeenCalledWith(
        'Unable to accept invite. Try asking the account holder to resend the invite.',
        { variant: 'error' },
      ),
    );
    first.unmount();
    mockEnqueue.mockClear();

    // A reload loads the cleaned address, so the query has no code
    renderPage({ accountListId: 'al-1', accountInviteId: 'inv-1' });

    await waitFor(() =>
      expect(mockEnqueue).toHaveBeenCalledWith(
        'Invalid invite URL. Try asking the inviter to resend the invite.',
        { variant: 'error' },
      ),
    );
    await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));
    expect(replace.mock.calls[0][0]).toBe(dashboardLink);
    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect(window.location.href).not.toContain(code);
  });

  it('leaves history alone when the address has no code', async () => {
    const replaceState = jest.spyOn(window.history, 'replaceState');
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({}),
    });

    renderPage({
      accountListId: 'al-1',
      accountInviteId: 'inv-1',
      inviteCode: code,
    });

    await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));
    expect(replaceState).not.toHaveBeenCalled();
    expect(sentCode(0)).toBe(code);
    replaceState.mockRestore();
  });
});
