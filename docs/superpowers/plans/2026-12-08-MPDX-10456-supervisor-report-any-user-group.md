# MPDX-10456 plan: Supervisor Report for any user group

Spec: `docs/superpowers/specs/2026-12-08-MPDX-10456-supervisor-report-any-user-group-design.md`
Answer keys: `src/answer-key/MPDX-10456/` at `d70c669a8`. Builders never edit tests.

## Task 1: page guard skips the user-type check for the supervisor gate

File: `src/components/Shared/UserTypeAccess/UserTypeAccess.tsx`

- In `limitedAccess`, the user-type part (`userType && !meetsRequiredUserType`) does not apply when
  `requireUserGroups === RequiredUserGroupEnum.MpdSupervisor`. The group part stays as is.
- One short comment: supervision comes from HR's supervisor list, not the user group.
- Covers AC3, AC9, AC11, AC12 (the MPGA and Staff Expense pages pass `MpdSupervisor` only with a
  `staffAccountId` in the URL; no change to those pages).

## Task 2: HR Tools items for people outside US/Hybrid

File: `src/hooks/useHrToolsNavItems.ts`

- Read `userType` from `useIneligibleByGroup()` (it already returns it) and use `isUsStaffLike` from
  `UserTypeAccess.tsx`.
- When `!isUsStaffLike(userType) && !developerBypass`, keep only the `mpdSupervisorReport` item. It
  still obeys its own `hideItem` (`reportsDisabled`, `inMpdSupervisorIneligibleGroup`) and the
  impersonation filter. Add `userType` to the `useMemo` deps.
- Covers AC1, AC2, AC4 (side menu reads this hook), AC5, AC6, AC8, AC10, and the developer case.

## Task 3: top menu tab

File: `src/hooks/useNavPages.tsx`

- `canSeeHrTools` also true when `data?.user.supervisesStaff`. The tab still hides when the item
  list is empty.
- Covers AC1, AC2 (with Task 2), AC7 unchanged.

## Task 4: docs

File: `src/components/HrTools/CLAUDE.md`

- Layer 1 line: the tab also shows for anyone with `supervisesStaff`, holding only the report
  unless US/Hybrid.
- MpdSupervisorReport paragraph: its gate skips the user-group check (`UserTypeAccess`), and so do the
  MPGA and Staff Expense pages when opened for a staff member.

## Not in this plan

Tests (the checker writes unit tests and updates `index.page.test.tsx`'s Non-Cru case), API changes
(separate mpdx_api PR), new strings (none).
