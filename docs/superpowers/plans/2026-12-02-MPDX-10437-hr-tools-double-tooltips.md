# MPDX-10437 One Tooltip on HR Tools Icons Implementation Plan

**Goal:** The PDS Goal Calculator breakdown info icon and the Additional Salary
Request available balance icon show one tooltip on hover and keep their screen
reader names.

**Architecture:** Move #2333's `iconLabelProps` helper from
`MpdSupervisorReport/helpers.ts` to `HrTools/Shared/iconLabelProps.ts`. Replace
`titleAccess` with `{...iconLabelProps(label)}` on the two icons. Point the
Supervisor Report's four imports at the new file.

**Tech Stack:** React, MUI v7 (`SvgIcon`, `Tooltip`), MUI X DataGrid, Jest +
Testing Library.

Spec: `docs/superpowers/specs/2026-12-02-MPDX-10437-hr-tools-double-tooltips-design.md`
Answer keys: `src/answer-key/MPDX-10437/` (commit 6ecbaf3c2)

Builders write app code only. They never write or edit a test, and touch
nothing in `src/answer-key/MPDX-10437/`. The checker writes the unit tests
after the build.

---

### Task 1: Move `iconLabelProps` to HrTools/Shared

**Files:**

- Create: `src/components/HrTools/Shared/iconLabelProps.ts`
- Modify: `src/components/HrTools/MpdSupervisorReport/helpers.ts` (remove the
  helper and its doc comment, about lines 21-27)
- Modify the imports in:
  - `src/components/HrTools/MpdSupervisorReport/StaffMemberRow/GrossSalaryMarker.tsx:4`
  - `src/components/HrTools/MpdSupervisorReport/StaffMemberRow/QuickGlance.tsx:19`
  - `src/components/HrTools/MpdSupervisorReport/StaffMemberDrawer/StaffMemberDrawer.tsx:48`
  - `src/components/HrTools/MpdSupervisorReport/StaffDetailsTabs/Quarterly/Quarterly.tsx:35`

**Step 1:** Create `Shared/iconLabelProps.ts` with the helper and its doc
comment moved as is:

```ts
/**
 * Names an icon that sits inside a Tooltip. Use this, not `titleAccess`: its
 * SVG <title> shows a second, native tooltip. Without `titleAccess` SvgIcon
 * sets `aria-hidden`, so the role and `aria-hidden={false}` keep the name.
 */
export const iconLabelProps = (label: string) =>
  ({ role: 'img', 'aria-hidden': false, 'aria-label': label }) as const;
```

**Step 2:** Delete the helper from `MpdSupervisorReport/helpers.ts`. Do not
re-export it from there.

**Step 3:** In each of the four Supervisor Report files, drop `iconLabelProps`
from the `../helpers` (or `../../helpers`) import and add:

```ts
import { iconLabelProps } from 'src/components/HrTools/Shared/iconLabelProps';
```

**Step 4:** Run `yarn eslint --fix` on the changed files and
`yarn jest src/components/HrTools/MpdSupervisorReport src/answer-key/MPDX-10437/iconLabelPropsLocation.test.ts`.
Expected: the Supervisor Report suites pass and both AC6 answer keys pass.

### Task 2: PDS Goal Calculator breakdown icon

**Files:**

- Modify: `src/components/HrTools/PdsGoalCalculator/SupportItem/supportItemBreakdown.tsx:186-192`

**Step 1:** Replace `titleAccess={params.row.tooltip}` with
`{...iconLabelProps(params.row.tooltip)}` and import the helper from
`src/components/HrTools/Shared/iconLabelProps`.

```tsx
<Tooltip title={params.row.tooltip}>
  <InfoIcon
    color="action"
    fontSize="small"
    tabIndex={0}
    {...iconLabelProps(params.row.tooltip)}
  />
</Tooltip>
```

**Step 2:** Run
`yarn jest src/answer-key/MPDX-10437/SupportItemBreakdownIcon.test.tsx src/components/HrTools/PdsGoalCalculator/SupportItem`.
Expected: all pass.

### Task 3: Additional Salary Request available balance icon

**Files:**

- Modify: `src/components/HrTools/AdditionalSalaryRequest/SharedComponents/AvailableBalanceTooltip.tsx:83-101`

**Step 1:** Replace the `titleAccess={t('How the amount available for this request is calculated')}`
prop with
`{...iconLabelProps(t('How the amount available for this request is calculated'))}`.
Keep `describeChild`, `tabIndex={0}` and the touch screen `onClick`. Update
the comment above the `Tooltip` to say `iconLabelProps` (not `titleAccess`)
stays the icon's accessible name. Import the helper from
`src/components/HrTools/Shared/iconLabelProps`.

**Step 2:** Run
`yarn jest src/answer-key/MPDX-10437/AvailableBalanceIcon.test.tsx src/components/HrTools/AdditionalSalaryRequest`.
Expected: all pass.

### Task 4: Checks

Run `yarn lint:ts`, `yarn eslint` on the changed files, and
`yarn jest src/answer-key/MPDX-10437`. Commit the app code (subject only, 10
words or less).

Not in this plan (spec Out of scope): the "What is HCM?" icon in
`Shared/HcmSyncStatus/HcmSyncStatus.tsx`, the ASR Total Salary table icons, and
icons with `titleAccess` and no `Tooltip`.
