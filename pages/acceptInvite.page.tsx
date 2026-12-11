import Head from 'next/head';
import { useRouter } from 'next/router';
import React, { ReactElement, useEffect, useRef } from 'react';
import { useSnackbar } from 'notistack';
import { useTranslation } from 'react-i18next';
import { SetupPage } from 'src/components/Setup/SetupPage';
import { IntegrationAccordion } from 'src/components/Shared/Forms/Accordions/AccordionEnum';
import { useRequiredSession } from 'src/hooks/useRequiredSession';
import { getAppName } from 'src/lib/getAppName';
import { ensureSessionAndAccountList } from './api/utils/pagePropsHelpers';

interface FetchAcceptInviteProps {
  apiToken: string;
  url: string;
  inviteType: string;
  id: string;
  code: string;
}

export const fetchAcceptInvite = ({
  apiToken,
  url,
  inviteType,
  id,
  code,
}: FetchAcceptInviteProps): Promise<Response> => {
  return fetch(process.env.REST_API_URL + url, {
    method: 'PUT',
    headers: {
      authorization: `Bearer ${apiToken}`,
      'content-type': 'application/vnd.api+json',
    },
    body: JSON.stringify({
      data: {
        type: inviteType,
        id,
        attributes: { code },
      },
    }),
  });
};

const AcceptInvitePage = (): ReactElement => {
  const { t } = useTranslation();
  const appName = getAppName();
  const { enqueueSnackbar } = useSnackbar();
  const router = useRouter();
  const query = router.query;
  const session = useRequiredSession();

  // Ref to track if the API call has already been triggered
  const hasFetchedRef = useRef(false);
  // Since we don't have the user's accountListId, use an invalid accountListId so the page redirects on it's own.
  const dashboardLink = '/accountLists/_/';

  const acceptInvite = async (id: string, code: string, url: string) => {
    const inviteType = url.includes('organizations')
      ? 'organization_invites'
      : 'account_list_invites';

    const apiToken = session.apiToken;
    let response: Response | undefined;
    try {
      response = await fetchAcceptInvite({
        apiToken,
        url,
        inviteType,
        id,
        code,
      });
    } catch {
      response = undefined;
    }

    if (!response?.ok) {
      const inviter = url.includes('organizations')
        ? t('organization admin')
        : t('account holder');
      enqueueSnackbar(
        t(
          'Unable to accept invite. Try asking the {{inviter}} to resend the invite.',
          { inviter },
        ),
        {
          variant: 'error',
        },
      );
      return;
    }

    enqueueSnackbar(t('Accepted invite successfully.'), {
      variant: 'success',
    });

    if (url.includes('organizations')) {
      router.replace(
        dashboardLink +
          'settings/integrations?selectedTab=' +
          IntegrationAccordion.Organization,
      );
    } else {
      router.replace(dashboardLink);
    }
  };

  useEffect(() => {
    if (!router.isReady || hasFetchedRef.current) {
      return;
    }
    const orgInviteId =
      typeof query.orgInviteId === 'string' ? query.orgInviteId : undefined;
    const orgId = typeof query.orgId === 'string' ? query.orgId : undefined;
    const accountInviteId =
      typeof query.accountInviteId === 'string'
        ? query.accountInviteId
        : undefined;
    const inviteCode =
      typeof query.inviteCode === 'string' ? query.inviteCode : undefined;

    const inviterAccountListId = router.query.accountListId || undefined;

    const currentUrl = new URL(window.location.href);
    if (currentUrl.searchParams.has('inviteCode')) {
      currentUrl.searchParams.delete('inviteCode');
      const clean = currentUrl.pathname + currentUrl.search + currentUrl.hash;
      // Next restores the address bar from history.state.as on Back, so it
      // must be cleaned too.
      window.history.replaceState(
        { ...window.history.state, url: clean, as: clean },
        '',
        clean,
      );
    }

    if (accountInviteId && inviteCode && inviterAccountListId) {
      const url = `account_lists/${inviterAccountListId}/invites/${accountInviteId}/accept`;
      acceptInvite(accountInviteId, inviteCode, url);
      hasFetchedRef.current = true;
    } else if (orgInviteId && inviteCode && orgId) {
      const url = `organizations/${orgId}/invites/${orgInviteId}/accept`;
      acceptInvite(orgInviteId, inviteCode, url);
      hasFetchedRef.current = true;
    } else {
      enqueueSnackbar(
        t('Invalid invite URL. Try asking the inviter to resend the invite.'),
        {
          variant: 'error',
        },
      );
      router.replace(dashboardLink);
    }
  }, [router.query]);

  return (
    <>
      <Head>
        <title>{`${appName} | ${t('Accept Invite')}`}</title>
      </Head>
      <SetupPage title={t('Accepting Invite')}>
        <p>{t('You will be redirected soon...')}</p>
      </SetupPage>
    </>
  );
};

export const getServerSideProps = ensureSessionAndAccountList;

export default AcceptInvitePage;
