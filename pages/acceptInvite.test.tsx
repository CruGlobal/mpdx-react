import React from 'react';
import { render, waitFor } from '@testing-library/react';
import { SnackbarProvider } from 'notistack';
import TestRouter from '__tests__/util/TestRouter';
import AcceptInvitePage from './acceptInvite.page';

const mockPush = jest.fn();
const mockReplace = jest.fn();
const dashboardLink = '/accountLists/_/';
const invalidUrlMessage =
  'Invalid invite URL. Try asking the inviter to resend the invite.';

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

// The global test setup swaps window.location for a frozen copy, so history
// changes would not show in it. Read the live address bar instead.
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

// Put an address in the address bar with the history state Next's router keeps
const seedAddress = (address: string) => {
  const state = {
    url: address,
    as: address,
    options: { locale: undefined },
    __N: true,
    key: 'key-1',
  };
  window.history.replaceState(state, '', address);
  return state;
};

const currentAddress = () =>
  window.location.pathname + window.location.search + window.location.hash;

const sentCode = () =>
  JSON.parse((fetch as jest.Mock).mock.calls[0][1].body).data.attributes.code;

const orgQuery = {
  inviteCode: 'test-invite-code',
  orgId: 'test-org-id',
  orgInviteId: 'test-org-invite-id',
};

describe('AcceptInvitePage', () => {
  beforeEach(() => {
    global.fetch = jest.fn();
  });

  afterEach(() => {
    // Restore spies even when a test fails, so they can't leak into later tests
    jest.restoreAllMocks();
    window.history.replaceState(null, '', '/');
    jest.clearAllMocks();
    (fetch as jest.Mock).mockClear();
  });

  it('renders the page and accepts an invite', async () => {
    const replaceState = jest.spyOn(window.history, 'replaceState');
    const router = {
      isReady: true,
      query: {
        accountListId: 'test-account-list-id',
        inviteCode: 'test-invite-code',
        accountInviteId: 'test-invite-id',
      },
      push: mockPush,
      replace: mockReplace,
    };
    (fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: jest.fn().mockResolvedValueOnce({}),
    });

    const { getByText } = render(
      <TestRouter router={router}>
        <SnackbarProvider>
          <AcceptInvitePage />
        </SnackbarProvider>
      </TestRouter>,
    );

    expect(getByText(/You will be redirected soon.../i)).toBeInTheDocument();

    await waitFor(() => {
      expect(mockEnqueue).toHaveBeenCalledWith(
        'Accepted invite successfully.',
        { variant: 'success' },
      );
      expect(mockReplace).toHaveBeenCalledWith(dashboardLink);
    });
    expect(mockPush).not.toHaveBeenCalled();
    // The address bar holds no code, so the page leaves it alone
    expect(replaceState).not.toHaveBeenCalled();
  });

  it('redirects to preferences settings for organization invites', async () => {
    const router = {
      isReady: true,
      query: {
        accountListId: 'test-account-list-id',
        inviteCode: 'test-invite-code',
        orgInviteId: 'test-org-invite-id',
        orgId: 'test-org-id',
      },
      push: mockPush,
      replace: mockReplace,
    };

    (fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: jest.fn().mockResolvedValueOnce({}),
    });

    const { getByText } = render(
      <TestRouter router={router}>
        <SnackbarProvider>
          <AcceptInvitePage />
        </SnackbarProvider>
      </TestRouter>,
    );

    expect(getByText(/You will be redirected soon/i)).toBeInTheDocument();

    await waitFor(() => {
      expect(mockEnqueue).toHaveBeenCalledWith(
        'Accepted invite successfully.',
        { variant: 'success' },
      );
      expect(mockReplace).toHaveBeenCalledWith(
        `${dashboardLink}settings/integrations?selectedTab=organization`,
      );
    });
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('handles invite acceptance error', async () => {
    const router = {
      isReady: true,
      query: {
        accountListId: 'test-account-list-id',
        inviteCode: 'test-invite-code',
        accountInviteId: 'another-invite-id',
      },
      push: mockPush,
      replace: mockReplace,
    };
    (fetch as jest.Mock).mockResolvedValueOnce({
      ok: false,
      json: jest.fn().mockResolvedValueOnce({}),
    });

    render(
      <TestRouter router={router}>
        <SnackbarProvider>
          <AcceptInvitePage />
        </SnackbarProvider>
      </TestRouter>,
    );

    await waitFor(() => {
      expect(mockEnqueue).toHaveBeenCalledWith(
        'Unable to accept invite. Try asking the account holder to resend the invite.',
        { variant: 'error' },
      );
    });
    expect(mockReplace).not.toHaveBeenCalled();
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('handles the accept request failing to send', async () => {
    seedAddress(
      '/acceptInvite?accountListId=test-account-list-id&accountInviteId=test-invite-id&inviteCode=test-invite-code',
    );
    const router = {
      isReady: true,
      query: {
        accountListId: 'test-account-list-id',
        inviteCode: 'test-invite-code',
        accountInviteId: 'test-invite-id',
      },
      push: mockPush,
      replace: mockReplace,
    };
    (fetch as jest.Mock).mockRejectedValueOnce(
      new TypeError('Failed to fetch'),
    );

    render(
      <TestRouter router={router}>
        <SnackbarProvider>
          <AcceptInvitePage />
        </SnackbarProvider>
      </TestRouter>,
    );

    await waitFor(() => {
      expect(mockEnqueue).toHaveBeenCalledWith(
        'Unable to accept invite. Try asking the account holder to resend the invite.',
        { variant: 'error' },
      );
    });
    expect(mockReplace).not.toHaveBeenCalled();
    expect(mockPush).not.toHaveBeenCalled();
    expect(currentAddress()).toBe(
      '/acceptInvite?accountListId=test-account-list-id&accountInviteId=test-invite-id',
    );
  });

  it('handles invalid url props', async () => {
    seedAddress(
      '/acceptInvite?accountListId=&inviteCode=test-invite-code&accountInviteId=another-invite-id',
    );
    const router = {
      isReady: true,
      query: {
        accountListId: '',
        inviteCode: 'test-invite-code',
        accountInviteId: 'another-invite-id',
      },
      push: mockPush,
      replace: mockReplace,
    };

    render(
      <TestRouter router={router}>
        <SnackbarProvider>
          <AcceptInvitePage />
        </SnackbarProvider>
      </TestRouter>,
    );

    await waitFor(() => {
      expect(mockEnqueue).toHaveBeenCalledWith(invalidUrlMessage, {
        variant: 'error',
      });
    });
    expect(mockReplace).toHaveBeenCalledWith(dashboardLink);
    expect(mockPush).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
    expect(currentAddress()).toBe(
      '/acceptInvite?accountListId=&accountInviteId=another-invite-id',
    );
  });

  describe('invite code in the address bar', () => {
    const router = {
      isReady: true,
      query: orgQuery,
      push: mockPush,
      replace: mockReplace,
    };
    const renderPage = () =>
      render(
        <TestRouter router={router}>
          <SnackbarProvider>
            <AcceptInvitePage />
          </SnackbarProvider>
        </TestRouter>,
      );

    beforeEach(() => {
      (fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: jest.fn().mockResolvedValue({}),
      });
    });

    it('drops the code and keeps the rest of the address and the history state', async () => {
      const state = seedAddress(
        '/acceptInvite?inviteCode=test-invite-code&orgId=test-org-id&orgInviteId=test-org-invite-id#details',
      );

      renderPage();

      await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));
      const clean =
        '/acceptInvite?orgId=test-org-id&orgInviteId=test-org-invite-id#details';
      expect(currentAddress()).toBe(clean);
      // Next restores the address on Back and Forward from url and as
      expect(window.history.state).toEqual({ ...state, url: clean, as: clean });
      expect(sentCode()).toBe('test-invite-code');
    });

    it('drops the code when the history state is empty', async () => {
      window.history.replaceState(
        null,
        '',
        '/acceptInvite?orgId=test-org-id&orgInviteId=test-org-invite-id&inviteCode=test-invite-code',
      );

      renderPage();

      await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));
      const clean =
        '/acceptInvite?orgId=test-org-id&orgInviteId=test-org-invite-id';
      expect(currentAddress()).toBe(clean);
      expect(window.history.state).toEqual({ url: clean, as: clean });
      expect(sentCode()).toBe('test-invite-code');
    });

    it('accepts and cleans up once when the effect runs again', async () => {
      seedAddress(
        '/acceptInvite?orgId=test-org-id&orgInviteId=test-org-invite-id&inviteCode=test-invite-code',
      );
      const replaceState = jest.spyOn(window.history, 'replaceState');

      const { rerender } = renderPage();
      await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));

      // A new query object with the same values runs the effect again
      rerender(
        <TestRouter router={{ ...router, query: { ...orgQuery } }}>
          <SnackbarProvider>
            <AcceptInvitePage />
          </SnackbarProvider>
        </TestRouter>,
      );

      await waitFor(() => expect(mockReplace).toHaveBeenCalledTimes(1));
      expect(fetch).toHaveBeenCalledTimes(1);
      expect(replaceState).toHaveBeenCalledTimes(1);
      expect(mockEnqueue).not.toHaveBeenCalledWith(
        invalidUrlMessage,
        expect.anything(),
      );
    });
  });
});
