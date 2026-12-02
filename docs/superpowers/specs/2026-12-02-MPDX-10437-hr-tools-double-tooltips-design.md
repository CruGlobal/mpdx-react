# MPDX-10437: one tooltip on HR Tools info icons

Ticket: [MPDX-10437](https://jira.cru.org/browse/MPDX-10437)

## Why

Two HR Tools info icons show two tooltips on hover: the MPDX (MUI) tooltip and a
smaller native browser tooltip behind it. The icon sits inside a MUI `Tooltip`
and also has `titleAccess`, which renders an SVG `<title>`. The browser shows
that `<title>` as its own tooltip.

MPDX-10435 (#2333) fixed the same bug on the MPD Supervisor Report. It added
`iconLabelProps(label)` in `MpdSupervisorReport/helpers.ts`, which returns
`role="img"`, `aria-hidden={false}` and `aria-label`. Removing `titleAccess`
alone is not enough: without it MUI's `SvgIcon` sets `aria-hidden="true"` and no
role, so the icon would lose its screen reader name.

## In scope

1. PDS Goal Calculator, Support Item step, breakdown table: the info icon next
   to a category that has a tooltip
   (`PdsGoalCalculator/SupportItem/supportItemBreakdown.tsx`). Drop
   `titleAccess`; name the icon with `iconLabelProps(params.row.tooltip)`.
2. Additional Salary Request: the available balance info icon
   (`AdditionalSalaryRequest/SharedComponents/AvailableBalanceTooltip.tsx`).
   Drop `titleAccess`; name the icon with
   `iconLabelProps(t('How the amount available for this request is calculated'))`.
   Keep `describeChild`, so the breakdown stays the icon's description.
3. Move `iconLabelProps` from `MpdSupervisorReport/helpers.ts` to a new file in
   `src/components/HrTools/Shared/`, and point the Supervisor Report's four
   uses (GrossSalaryMarker, QuickGlance, StaffMemberDrawer, Quarterly) at it.
   Only their imports change.

A scan of `src/components/HrTools` found no other icon that has `titleAccess`
and sits inside a `Tooltip`.

## Out of scope

- Icons with `titleAccess` and no `Tooltip` (print buttons, the HR Tools menu
  icon, Savings Fund Transfer fund icons, Goal Calculator section list circles,
  the Supervisor Report table/chart toggle). They show one tooltip already.
- The "What is HCM?" info icon in `Shared/HcmSyncStatus/HcmSyncStatus.tsx`. It
  shows one tooltip, but it has `aria-label` with no role and no
  `aria-hidden={false}`, so screen readers skip it. Follow-up ticket.
- The two info icons in
  `AdditionalSalaryRequest/SubmitModalAccordions/TotalSalaryRequested/TotalSalaryTable.tsx`.
  They have no accessible name at all. Follow-up ticket.

## Acceptance criteria

1. In the PDS Goal Calculator Support Item breakdown, a category with a tooltip
   shows an info icon that has no SVG `<title>`.
2. That icon is found by role `img` with the category's tooltip text as its
   name, and hovering it shows one tooltip with that text.
3. A category with no tooltip still shows no info icon.
4. The Additional Salary Request available balance icon has no SVG `<title>`.
5. That icon is found by role `img` with the name "How the amount available for
   this request is calculated", and hovering it shows the same breakdown tooltip
   as today.
6. `iconLabelProps` is exported from `src/components/HrTools/Shared/` and no
   longer from `MpdSupervisorReport/helpers.ts`. It returns `role: 'img'`,
   `'aria-hidden': false` and `'aria-label'` set to the label it is given.
7. The Supervisor Report icons fixed in #2333 keep no `<title>` and keep their
   names (their existing tests still pass).

Risky: no

## Questions for the BA

None.
