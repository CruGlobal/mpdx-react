# MPDX-10465: Show the Staff Conference Savings Fund balance on the Coaching page

Ticket: [MPDX-10465](https://jira.cru.org/browse/MPDX-10465) (asked by Tammy Doci, 12/9/2026; follows MPDX-10433)

## Why

MPDX-10433 added each staff member's Staff Savings Fund balance to the
Coaching page, so coaches can see it next to the account balance. Tammy asked
to show the Staff Conference Savings Fund there too. It is a separate fund
with its own purpose, so coaches need to see it on its own line.

## What changes for people who use MPDX

- On the Coaching list, under "Staff Savings Fund: $X", each person now also
  shows "Staff Conference Savings Fund: $Y" on its own line.
- On a person's coaching page, the same new line shows under the Staff Savings
  Fund line in the balance area of the side panel. This holds both when a coach
  opens someone they coach and when staff open their own coaching page.
- The new line follows the same rules as the Staff Savings Fund line: an empty
  fund shows $0, a person with no Staff Conference Savings Fund shows no line,
  and the amount is always in US dollars.

## In scope

1. The Coaching list (one row per person a coach coaches).
2. The balance area of the side panel on a coaching page, for a coach viewing
   someone and for staff viewing their own.

## Out of scope

- Adding the two funds into one total. They stay separate lines (ticket).
- Any other fund (Primary, Return Travel, Re-Entry).
- Who can see the lines. The new line shows to the same people who see the
  Staff Savings Fund line today.
- Looking up the fund balance. The MPDX server does that (a separate server
  change on the same ticket).

## Decided

- The new line goes directly under the Staff Savings Fund line, in the same
  text size and style.
- Each line shows or hides on its own. A person with a Staff Conference
  Savings Fund but no Staff Savings Fund shows only the conference line, and
  the other way around.
- On staff's own coaching page, the new line hides at the same times the
  Staff Savings Fund line hides: when the designation has no staff account
  balance to show, and while the balance is still loading. A coach's view of
  someone has no such check today, for either line, and that stays as it is.
- No throwaway layout mockup. The change adds one text line in the same style
  as the line above it. Phone width is checked during QA instead.

## Acceptance criteria

1. On the Coaching list, a person with a Staff Savings Fund of $2,500.50 and a
   Staff Conference Savings Fund of $310.25 shows "Staff Savings Fund:
   $2,500.50" and, on a separate line, "Staff Conference Savings Fund:
   $310.25".
2. On the Coaching list, a person whose Staff Conference Savings Fund is empty
   shows "Staff Conference Savings Fund: $0".
3. On the Coaching list, a person with no Staff Conference Savings Fund shows
   no "Staff Conference Savings Fund" line, and their Staff Savings Fund line
   still shows.
4. On the Coaching list, a person with a Staff Conference Savings Fund but no
   Staff Savings Fund shows the conference line and no Staff Savings Fund line.
5. On a coaching page a coach opens, the side panel shows "Staff Conference
   Savings Fund: $310.25" on its own line under "Staff Savings Fund:
   $2,500.50".
6. On staff's own coaching page, the side panel shows the same line the same
   way.
7. On either coaching page, an empty fund shows "Staff Conference Savings
   Fund: $0", and no fund shows no line.
8. On staff's own coaching page, the conference line does not show when the
   designation has no staff account balance to show, or while the balance is
   loading.
9. The amount shows in US dollars even when the person's account list uses
   another currency: on both the Coaching list and the coaching page, a list
   in CAD shows its balance in Canadian dollars ("CA$") and still shows
   "Staff Conference Savings Fund: $310.25".

Risky: no

## Questions for the BA

None.

## Design notes

- The API adds `conferenceSavingsFundBalance: Float` (nullable, USD) next to
  `savingsFundBalance` on `CoachingAccountList`. `AccountListType` inherits
  from `Coaching::AccountListType` in mpdx_api, so `AccountList` gets it too.
  `null` means no fund (or the balance lookup failed); a number, including 0,
  means show it.
- Queries: add `conferenceSavingsFundBalance` after `savingsFundBalance` in
  `src/components/Coaching/LoadCoachingList.graphql` (`CoachedPerson`
  fragment) and in both queries in
  `src/components/Coaching/CoachingDetail/LoadCoachingDetail.graphql`
  (`LoadCoachingDetail` and `LoadAccountListCoachingDetail`). Run `yarn gql`.
  Until the API field is on staging, generate against a local schema file that
  has it (`API_URL=<path to schema.graphql> yarn gql`).
- `src/components/Coaching/CoachingRow/CoachingRow.tsx`: one more
  `Typography variant="body2"` after the savings line, shown when
  `typeof conferenceSavingsFundBalance === 'number'`, text
  `t('Staff Conference Savings Fund:')` plus
  `currencyFormat(value, 'USD', locale)`.
- `src/components/Coaching/CoachingDetail/SidebarBalance.tsx`: same as the
  savings line, gated by `showAmounts` (`!hasNoAccountBalance &&
!balanceLoading`), with `data-testid="ConferenceSavingsFundBalance"`.
- Translations: one new key, `Staff Conference Savings Fund:`, added through
  `t()`; `public/locales/` is left to `yarn extract` and Crowdin.
- Tests: extend `CoachingRow.test.tsx` and `SidebarBalance.test.tsx` the same
  way the savings tests are written (shown, $0, null hidden; sidebar also
  hidden with `hasNoAccountBalance` and `balanceLoading`, for both
  `AccountListTypeEnum.Coaching` and `AccountListTypeEnum.Own`). Test inputs:
  savings 2500.5, conference 310.25, 0 and null. For criterion 9, both test
  helpers (which hard-code `currency: 'USD'` today) take a currency input;
  with 'CAD' the balance shows "CA$" and the conference line "$310.25".
  `CoachingDetail.tsx` passes `hasNoAccountBalance` and `balanceLoading` only
  for `AccountListTypeEnum.Own`, so criterion 8 is reachable only there; the
  component tests can still loop over both list types like the savings tests.
- Deploy order: the web queries fail as a whole if they ask for a field the
  API doesn't have. This PR merges only after the mpdx_api change is on
  staging (Staging API label), and reaches production only after the API is
  in production.
- Watch for: the row's balance block floats left beside the Remove Access
  button. The longer label may wrap at phone width; check it at 375px.
