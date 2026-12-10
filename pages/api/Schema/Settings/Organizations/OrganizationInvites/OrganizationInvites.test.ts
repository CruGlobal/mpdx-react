import { buildSubgraphSchema } from '@apollo/subgraph';
import { DocumentNode, execute, validate } from 'graphql';
import { CreateOrganizationInvite } from 'pages/api/Schema/Settings/Organizations/CreateOrganizationInvite/datahandler';
import { OrganizationInvites } from 'pages/api/Schema/Settings/Organizations/OrganizationInvites/datahandler';
import { integrationSchema } from 'pages/api/Schema/SubgraphSchema/Integrations';
import { organizationSchema } from 'pages/api/Schema/SubgraphSchema/Organizations';
import {
  CreateOrganizationInviteDocument,
  OrganizationInvitesDocument,
} from 'src/components/Settings/Organization/ManageOrganizationAccess/ManageOrganizationAccess.generated';

// MPDX-10460: the API no longer sends org admin invite codes (mpdx_api#3909), and the
// proxy must keep working whether or not a reply carries one.
const schema = buildSubgraphSchema([
  ...integrationSchema,
  ...organizationSchema,
]);

const baseAttributes = {
  accepted_at: null,
  created_at: '2026-12-01T10:00:00Z',
  updated_at: '2026-12-01T10:00:00Z',
  updated_in_db_at: '2026-12-01T10:00:00Z',
  invite_user_as: 'admin',
  recipient_email: 'new.admin@example.com',
};

const restInvite = (withCode: boolean) => ({
  id: 'invite-1',
  type: 'organization_invites',
  attributes: withCode
    ? { ...baseAttributes, code: 'a'.repeat(64) }
    : baseAttributes,
});

const run = (
  document: DocumentNode,
  variableValues: Record<string, unknown>,
  withCode: boolean,
) => {
  // The real proxy server rejects a request that is not valid for its schema.
  expect(validate(schema, document)).toEqual([]);

  return execute({
    schema,
    document,
    variableValues,
    contextValue: {
      dataSources: {
        mpdxRestApi: {
          organizationInvites: async () =>
            OrganizationInvites({
              data: [restInvite(withCode)],
              meta: {},
            } as unknown as Parameters<typeof OrganizationInvites>[0]),
          createOrganizationInvite: async () =>
            CreateOrganizationInvite(
              restInvite(withCode) as unknown as Parameters<
                typeof CreateOrganizationInvite
              >[0],
            ),
        },
      },
    },
  });
};

describe.each([
  ['without invite codes', false],
  ['with invite codes', true],
])('Manage Organization Access when the server replies %s', (_, withCode) => {
  it('lists pending invites with no error', async () => {
    const result = await run(
      OrganizationInvitesDocument,
      { input: { organizationId: 'org-1' } },
      withCode,
    );

    expect(result.errors).toBeUndefined();
    expect(result.data?.organizationInvites).toEqual([
      expect.objectContaining({
        id: 'invite-1',
        recipientEmail: 'new.admin@example.com',
        inviteUserAs: 'admin',
        acceptedAt: null,
        createdAt: '2026-12-01T10:00:00Z',
      }),
    ]);
  });

  it('sends a new invite with no error', async () => {
    const result = await run(
      CreateOrganizationInviteDocument,
      {
        input: {
          organizationId: 'org-1',
          recipientEmail: 'new.admin@example.com',
        },
      },
      withCode,
    );

    expect(result.errors).toBeUndefined();
    expect(result.data?.createOrganizationInvite).toEqual(
      expect.objectContaining({
        id: 'invite-1',
        recipientEmail: 'new.admin@example.com',
        inviteUserAs: 'admin',
      }),
    );
  });
});
