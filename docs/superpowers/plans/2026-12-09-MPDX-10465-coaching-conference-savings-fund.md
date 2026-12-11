# MPDX-10465 plan: Staff Conference Savings Fund line on the Coaching page

Spec: `docs/superpowers/specs/2026-12-09-MPDX-10465-coaching-conference-savings-fund-design.md`
Answer keys: `src/answer-key/MPDX-10465/` at `f58ecc15d`. Builders never edit tests.

The API field `conferenceSavingsFundBalance: Float` (nullable, USD) is on both `CoachingAccountList` and
`AccountList` in the mpdx_api branch. It is not on staging yet, so run codegen against that branch's
schema (the session gives the `API_URL` to use; never edit `.env` or `codegen.ts`).

## Task 1: ask for the field

Files: `src/components/Coaching/LoadCoachingList.graphql`,
`src/components/Coaching/CoachingDetail/LoadCoachingDetail.graphql`

- Add `conferenceSavingsFundBalance` on the line after `savingsFundBalance` in the `CoachedPerson`
  fragment, the `LoadCoachingDetail` query and the `LoadAccountListCoachingDetail` query.
- Run `yarn gql` with the session's `API_URL`. Generated files are not committed.
- Covers the data for every AC.

## Task 2: Coaching list row

File: `src/components/Coaching/CoachingRow/CoachingRow.tsx`

- Destructure `conferenceSavingsFundBalance` next to `savingsFundBalance`.
- Right after the Staff Savings Fund `Typography`, inside the same `Box`, add the same block:
  `typeof conferenceSavingsFundBalance === 'number' && <Typography variant="body2">` with
  `t('Staff Conference Savings Fund:')`, `' '`, and `currencyFormat(conferenceSavingsFundBalance, 'USD', locale)`.
- Covers AC1-4 and AC9 on the list.

## Task 3: coaching page side panel

File: `src/components/Coaching/CoachingDetail/SidebarBalance.tsx`

- Next to `savingsFundBalance`, compute `conferenceSavingsFundBalance` the same way (gated by
  `showAmounts`).
- Right after the Staff Savings Fund `Typography`, add the same block with
  `data-testid="ConferenceSavingsFundBalance"` and `t('Staff Conference Savings Fund:')`. Extend the
  USD comment above the savings line to cover both lines instead of repeating it.
- Covers AC5-9 on the page. No change to `CoachingDetail.tsx` or `CoachingSidebar.tsx`.

## Not in the build

- Tests: the checker extends `CoachingRow.test.tsx` and `SidebarBalance.test.tsx` (shown, $0, null
  hidden, CAD list, sidebar hidden with `hasNoAccountBalance` and `balanceLoading`, both list types).
- `public/locales/`: left to `yarn extract` and Crowdin.
- Phone width check (375px) of the list row during QA.
