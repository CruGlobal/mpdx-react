# MPDX-10460: Manage Organization Access keeps working when the server stops sending invite codes

## Why

When an organization admin invites someone to be an admin, the MPDX server makes
a secret code and emails it to that person as part of a link. Today the server
also shows that code to every organization admin. An admin who copied a code and
was later removed could use it to make themselves an admin again.

The server is going to stop showing these codes to admins (mpdx_api#3909). The
code will reach only the person invited, through the email link.

The Manage Organization Access page still asks the server for each invite's
code, even though it never shows it. Once the server stops sending it, the page
would fail to list pending invites, and sending an invite would show an error
even though the invite went out. This change has to reach production before the
server change does.

## What changes for people who use MPDX

Nothing they can see. The Manage Organization Access page lists pending admin
invites and sends new ones the same way as today, before and after the server
change.

## In scope

- The list of pending organization admin invites on Manage Organization Access.
- Sending a new organization admin invite from that page.

## Out of scope

- The server change itself (mpdx_api#3909), including the other half of the
  ticket: giving a re-sent invite a new code. Only the server does that.
- Accepting an invite from the email link. The code still comes from the link.
- Account list (share access and coaching) invites. They do not ask for a code.

## Acceptance criteria

1. When the server lists pending organization admin invites without their codes,
   the app still gets each invite's email, invite type, and dates, with no error.
2. When an admin sends an organization admin invite and the server's reply has
   no code, the app still gets the new invite's email and type, with no error.
3. Criteria 1 and 2 also hold while the server still sends codes, so this change
   can go out first.

Risky: no

## Questions for the BA

None.

## Decided by the build pane (overrule any of these)

- No plan file: the change only removes one field from two requests and the
  types behind them.
- One builder agent makes the change, not a multi-agent build. The roles stay
  apart: the builder writes no tests, and the checker writes no app code.

## Design notes

- The page's requests are `OrganizationInvites` and `CreateOrganizationInvite`
  in `src/components/Settings/Organization/ManageOrganizationAccess/ManageOrganizationAccess.graphql`.
  Both select `code`. Drop it from both, then `yarn gql`.
- They resolve through the REST proxy's `Invite` type in
  `pages/api/Schema/Settings/Organizations/OrganizationInvites/OrganizationInvites.graphql`,
  which declares `code: String!`. When the REST reply has no `code`, the data
  handlers map it to `undefined`, and GraphQL fails the non-null field: each
  list item becomes null and the create mutation's `Invite!` result fails the
  whole response. Drop `code` from the `Invite` type.
- Drop `code` from `OrganizationInvite` and `OrganizationInviteCamelCase` in
  `pages/api/Schema/Settings/Organizations/helper.ts` and from both data
  handlers (`OrganizationInvites/datahandler.ts`,
  `CreateOrganizationInvite/datahandler.ts`).
- `ManageOrganizationAccessAccordion.test.tsx` mocks `code: 'code'` in two
  places. Drop it once the field is gone, or the mocks will not type-check.
- Nothing displays the code, so no component changes.
- `pages/api/graphql-rest.page.ts` is a CODEOWNERS path. Its
  `organizationInvites` and `createOrganizationInvite` methods only call the
  REST API and pass the reply to the data handlers, so it needs no change.
  `MpdxRestApi` is not exported, so tests stand in for those two methods.
- No file in `.github/CODEOWNERS` is touched, so Risky is no.
- Test approach: build the proxy schema with
  `buildSubgraphSchema([...integrationSchema, ...organizationSchema])` (from
  `pages/api/Schema/SubgraphSchema/Integrations.ts` and `Organizations.ts`; the
  organization schema alone fails on `Unknown type DeletionResponse`, which the
  integration schema defines) and run the app's own
  `OrganizationInvitesDocument` and `CreateOrganizationInviteDocument` against
  it with `execute` from `graphql`. The context is `{ dataSources: { mpdxRestApi } }`,
  whose `organizationInvites` and `createOrganizationInvite` pass a REST-shaped
  reply through the real data handlers. The list reply is
  `{ data: [invite], meta: {} }`; the create reply's data is the invite itself.
- A probe of this approach on today's code (spec check, 2026-12-10) gave
  `Cannot return null for non-nullable field Invite.code` for both requests
  without `code`, and no errors with it.
- Test inputs, REST invite (JSON:API, `type: 'organization_invites'`):
  `id: 'invite-1'`, `accepted_at: null`, `created_at: '2026-12-01T10:00:00Z'`,
  `updated_at` and `updated_in_db_at` the same, `invite_user_as: 'admin'`,
  `recipient_email: 'new.admin@example.com'`. Run each criterion once without
  `code` and once with `code: 'a'.repeat(64)`. Expected: no `errors`, and the
  data carries `id`, `recipientEmail`, `inviteUserAs`, `acceptedAt` and
  `createdAt` with those values.
