# MPDX-10456: Supervisor Report for any supervisor of support-raising staff, whatever their user group

Ticket: [MPDX-10456](https://jira.cru.org/browse/MPDX-10456) (from HS 1845160; Scott approved 12/8/2026)

## Why

Some supervisors of support-raising staff are salaried or hourly employees with
no designation of their own. MPDX shows the HR Tools menu only to people whose
user group is Cru US Staff or Cru Hybrid Staff, and a salaried supervisor with
no designation is usually Non-Cru. So they never reach the MPD Supervisor
Report, even though HR lists them as the supervisor and MPDX already knows
whose data they may see.

## What changes for people who use MPDX

- A person HR lists as supervising support-raising staff, or who holds a
  Supervisor Report access grant, sees the HR Tools menu whatever their user
  group (Non-Cru, Cru Global Staff, or any other). For them the menu holds
  only the MPD Supervisor Report, and the report opens.
- Cru US Staff and Cru Hybrid Staff see exactly what they see today.

## In scope

1. The HR Tools menu at the top of MPDX.
2. The HR Tools list in the side menu on HR Tools pages.
3. The MPD Supervisor Report page's own access check.
4. The staff member's Income/Expense Analysis (MPGA) and Staff Expense reports
   that the Supervisor Report links to, when a supervisor opens them for
   someone on their team.

## Out of scope

- Every other HR tool keeps today's rules, including who can open its page.
- The Additional Salary deadline banner (Scott, 12/8/2026: not needed).
- Making these supervisors MPD coaches.
- Who the report lists, and which people a supervisor can see in it. The
  server decides that today and nothing about it changes.
- The Help Desk's explanation of HR Tools access (a separate mpdx_api PR).

## Decided

- "Whatever their user group" includes Cru Global Staff, not only Non-Cru. The
  ticket names no group, and the report's own rule never looked at the group.
- The "Is this your user group?" pop-up still applies: until a person confirms
  their user group, every HR tool stays out of the menu, as it does for
  everyone today. Non-Cru people get the pop-up on the dashboard like everyone
  else.
- A help desk agent impersonating someone still never sees the report, as
  today. Developers keep today's access.
- The "View MPGA / Staff Expense Report" links inside the Supervisor Report
  open for these supervisors too. Otherwise the report's own links would show
  "limited access". Opening those reports for themselves (not for a staff
  member) keeps today's rule.
- A supervisor who is not US or Hybrid staff sees only the report in the HR
  Tools menu even if HR data would qualify them for another tool. The ticket
  says "only the MPD Supervisor Report", and the other tools keep their
  user-group rule.

## Acceptance criteria

1. A Non-Cru person who supervises staff, with their user group confirmed,
   sees the HR Tools menu at the top of MPDX, and it lists only the MPD
   Supervisor Report.
2. The same for a Cru Global Staff person who supervises staff.
3. That person can open the MPD Supervisor Report page and sees the report,
   not the "limited access" message.
4. On the report page, that person's side menu of HR tools lists only the MPD
   Supervisor Report.
5. A Non-Cru or Cru Global Staff person who supervises staff and also has a
   staff account and a staff group that would qualify them for other tools
   (for example Senior Staff) still sees only the MPD Supervisor Report.
6. A Non-Cru or Cru Global Staff person who does not supervise staff sees no
   HR Tools menu, and the report page shows the "limited access" message, as
   today.
7. A Cru US Staff or Cru Hybrid Staff person sees the same HR tools in the
   menu as today, whether or not they supervise staff.
8. A Non-Cru supervisor who has not confirmed their user group sees no HR
   Tools menu, as today.
9. Every other HR tool's page still shows the "limited access" message to a
   Non-Cru or Cru Global Staff person, including one who supervises staff.
10. A help desk agent impersonating a Non-Cru supervisor (not a developer)
    does not see the MPD Supervisor Report in the menu, as today.
11. A Non-Cru or Cru Global Staff supervisor who opens a staff member's
    Income/Expense Analysis or Staff Expense report from the Supervisor Report
    sees that report, not the "limited access" message.
12. A Non-Cru or Cru Global Staff person who opens the Income/Expense Analysis
    or Staff Expense report for themselves (not for a staff member) still sees
    the "limited access" message, as today.

Risky: no

## Questions for the BA

None.

## Design notes

Today's gating (verified on origin/main e3f2249a9):

- `src/hooks/useNavPages.tsx`: `canSeeHrTools = userType UsStaff || HybridStaff
|| developerBypass`. The `hr-tools-page` tab has
  `hideTab: (!!data && !canSeeHrTools) || hrToolsLoading || hrToolsItems.length === 0`.
- `src/hooks/useHrToolsNavItems.ts`: builds the item list; each item's
  `hideItem` uses `useIneligibleByGroup` flags plus `reportsDisabled`
  (`user_type_verified` option, and `DISABLE_NEW_REPORTS`). It does not look at
  `userType` today, because the tab hides first. It also feeds the side menu
  (`MultiPageMenu` with `NavTypeEnum.HrTools`), so filtering here covers
  criteria 1, 2 and 4.
- `src/hooks/useIneligibleByGroup.ts`: `inMpdSupervisorIneligibleGroup = !supervisesStaff`
  and it already returns `userType`. `supervisesStaff` is the API's
  `User.supervisesStaff` (`MpdSupervisor::StaffAccess#any_manageable?`: HCM
  chain or a Supervisor Report grant). No API change is needed for this PR.
- `src/components/Shared/UserTypeAccess/UserTypeAccess.tsx`:
  `requiredUserType` defaults to `UsStaff` (`isUsStaffLike`), and
  `limitedAccess = (userType && !meetsRequiredUserType) || (requireUserGroups && ineligibleByGroup[requireUserGroups])`.
- The report page (`pages/accountLists/[accountListId]/hrTools/mpdSupervisorReport/index.page.tsx`)
  wraps in `<UserTypeAccess requireUserGroups={RequiredUserGroupEnum.MpdSupervisor} alwaysAllow={developer}>`.

Approach:

1. `useNavPages`: `canSeeHrTools` also true when `data?.user.supervisesStaff`.
   The tab still hides when the item list is empty (unconfirmed group,
   `DISABLE_NEW_REPORTS`, impersonation block), which covers criteria 8 and 10.
2. `useHrToolsNavItems`: when the user is not `isUsStaffLike(userType)` and not
   `developerBypass`, keep only the `mpdSupervisorReport` item (it still obeys
   its own `hideItem` and the impersonation filter). US/Hybrid lists are
   unchanged (criterion 7).
3. `UserTypeAccess`: skip the user-type check when
   `requireUserGroups === RequiredUserGroupEnum.MpdSupervisor`. Supervision is
   the whole rule there. Three pages pass `MpdSupervisor`: the report page, and
   `reports/mpgaIncomeExpenses/index.page.tsx` and
   `reports/staffExpense/index.page.tsx`, which pass it only when the URL has a
   `staffAccountId` (opened from the report's `ViewReportLink`); without one
   they pass `StaffAccount` plus `requireStaffAccount` and keep the user-type
   check (criteria 11, 12). Every other page is unchanged (criterion 9).
   Step 1 is belt and braces: step 2 already empties the list for a
   non-supervisor who is not US/Hybrid, which hides the tab.

Test inputs (GetUser mock `user` fields; `UserOption` `user_type_verified`):

- Non-Cru supervisor: `{ userType: NonCru, supervisesStaff: true, usStaffGroup: null, staffAccountId: null }`, verified `'true'`.
- Global supervisor: same with `userType: GlobalStaff`.
- Non-Cru supervisor with qualifying HR data: `{ userType: NonCru, supervisesStaff: true, usStaffGroup: SeniorStaff, spouseUsStaffGroup: SeniorStaff, staffAccountId: '1000012345', canViewNewStaffCohorts: true }`: items must equal `['mpdSupervisorReport']`.
- Non-Cru non-supervisor: `{ userType: NonCru, supervisesStaff: false }`: tab hidden, page shows limited access.
- US staff supervisor: `{ userType: UsStaff, usStaffGroup: SeniorStaff, staffAccountId: '1000012345', supervisesStaff: true }`: same items as main.
- US staff non-supervisor: same with `supervisesStaff: false`: same items as main (no report).
- Hybrid supervisor: `{ userType: HybridStaff, usStaffGroup: SeniorStaff, staffAccountId: '1000012345', supervisesStaff: true }`: same items as main.
- Global non-supervisor: `{ userType: GlobalStaff, supervisesStaff: false }`: tab hidden, report page shows limited access.
- Criterion 11: MPGA and Staff Expense pages with router query `staffAccountId: 'staff-1'` for the Non-Cru supervisor and the Global supervisor: report renders, no limited access.
- Criterion 12: same pages with no `staffAccountId` for `{ userType: NonCru, supervisesStaff: true, staffAccountId: '1000012345', usStaffGroup: SeniorStaff }`, and the same with `userType: GlobalStaff`: limited access.
- Unverified Non-Cru supervisor: verified `'false'`: tab hidden.
- Impersonation: `mockSession` with `impersonating: true`, `isImpersonatorDeveloper: false` (see the existing impersonation block in `useHrToolsNavItems.test.tsx`).
- Criterion 9: `UserTypeAccess` with `requireUserGroups={RequiredUserGroupEnum.Asr}` (and with no `requireUserGroups`) for a Non-Cru supervisor shows limited access.

Existing tests whose premise changes: `index.page.test.tsx` "should show limited
access if user does not have access to page" renders a Non-Cru user with the
default `supervisesStaff: true`; under this change that user sees the report.
It becomes a Non-Cru user with `supervisesStaff: false`.

Files: `src/hooks/useNavPages.tsx`, `src/hooks/useHrToolsNavItems.ts`,
`src/components/Shared/UserTypeAccess/UserTypeAccess.tsx`, their tests, the
report page test, the MPGA and Staff Expense page tests, and
`src/components/HrTools/CLAUDE.md` (the Layer 1 line, and the supervisor gate
paragraph: it skips the user-group check). None are CODEOWNERS paths. No new strings.
