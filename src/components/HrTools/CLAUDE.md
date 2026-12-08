# HrTools

Staff-facing HR/finance tools: goal calculators, salary and housing-allowance
requests, savings-fund transfers, questionnaires, and admin/supervisor reports.
This file captures the cross-tool "why" — rules and seams you can't see from any
single form's code. It loads whenever you touch anything under `HrTools/`.

Follow the root `CLAUDE.md`, `.claude/review/rules/standards.md` and
`.claude/review/rules/testing.md` for the usual conventions (named exports,
i18n, Formik/Yup, `GqlMockedProvider`, Luxon dates). The financial review agent
(`.claude/review/rules/financial.md`) triggers on this tree, because money math
here is load-bearing.

## How the tools are reached

There is **no** shared HrTools layout, index, or barrel component. Each tool is
exposed only through its own `pages/accountLists/[accountListId]/hrTools/<slug>`
entry, and the nav group `'hr-tools-page'` in `src/hooks/useNavPages.tsx`
(shown whenever `useHrToolsNavItems` returns any item).
Cross-tool cohesion comes only from that nav group plus the shared wizard
framework below.

**URL slugs and native GraphQL names differ from component names** — resolve the
real name before grepping:

| Component                | URL slug             | Native GraphQL root field          |
| ------------------------ | -------------------- | ---------------------------------- |
| MinisterHousingAllowance | `mhaCalculator/`     | `ministryHousingAllowanceRequest*` |
| PdsGoalCalculator        | `pdsGoalCalculator/` | `designationSupport*`              |
| SalaryCalculator         | `salaryCalculator/`  | `salaryRequest*`                   |
| MinistryPartnerReminders | `partnerReminders/`  | `ministryPartnerReminders`         |

`StaffSavingFund/` is not a data tool — it's a context/layout shell whose pages
render **SavingsFundTransfer** components. Don't add transfer logic to it.

## Who can see which tool — two-layer access gating

Two independent client-side layers gate visibility, both driven by the `user`
query (`User/GetUser.graphql`). This is UX gating, **not** the security
boundary — every HrTools operation (query and mutation) requires auth
server-side, and resolvers scope data to the user's own account lists.

- **Layer 1 — user type:** `useHrToolsItemAccess` holds the rule. `userType`
  `UsStaff`/`HybridStaff` get every tool they qualify for; anyone else gets only
  MpdSupervisorReport (`developerBypass` lifts this). Hybrid staff are US-payroll
  global staff. The tab in `useNavPages.tsx` shows whenever `useHrToolsNavItems`
  returns any item. Most tools also hide while `reportsDisabled`
  (`useReportsDisabled.ts`: `DISABLE_NEW_REPORTS`, or the user has not yet
  confirmed their user group in the `user_type_verified` option). The NSO MPD
  Questionnaire skips that confirmation check, because new staff often reach NSO
  before answering it: `useNsoMpdQuestionnaireHidden` reads the
  `DISABLE_NEW_REPORTS` and `DISABLE_NS_GOAL_CALCULATOR` flags directly.
- **Layer 2 — US staff group (per tool):** each tool gates on `usStaffGroup` /
  `spouseUsStaffGroup` via `useIneligibleByGroup.ts` (nav) **and** a page-level
  `UserTypeAccess` guard. The group is resolved server-side from HCM; the client
  only sees the resolved `UsStaffGroupEnum` — don't reintroduce raw HCM codes.

**`SeniorStaff` and `NewStaff` below include their international and stint
variants.** `useIneligibleByGroup.ts` treats `SeniorInternationalStaff` and
`SeniorStaffStint` as `SeniorStaff`, and `NewInternationalStaff` and
`NewStaffStint` as `NewStaff`, before any eligibility check runs.

The table below is an orientation aid — verify against each tool's
`UserTypeAccess` guard, which is authoritative and can lag this list.

| Tool                     | Eligible group (self unless noted)                       |
| ------------------------ | -------------------------------------------------------- |
| AdditionalSalaryRequest  | SeniorStaff / NationalExpat (self **or spouse**)         |
| MinisterHousingAllowance | SeniorStaff / NationalExpat (self **or spouse**)         |
| SalaryCalculator         | SeniorStaff / NationalExpat                              |
| GoalCalculator (MPD)     | SeniorStaff                                              |
| NsGoalCalculator         | NewStaff                                                 |
| NsoMpdQuestionnaire      | none: shown when the API returns one, even submitted     |
| PdsGoalCalculator        | PaidWithDesignation                                      |
| StaffSavingFund          | staff account, not PaidWithDesignation (`StaffAccount`)  |
| MinistryPartnerReminders | any staff account (`requireStaffAccount`, no group gate) |
| MpdSupervisorReport      | `supervisesStaff` (no group gate)                        |

**MpdSupervisorReport gates on supervision, not a staff group.**
`useIneligibleByGroup` derives `inMpdSupervisorIneligibleGroup` from
`user.supervisesStaff` alone, and it reaches both layers through the usual
`RequiredUserGroupEnum` opt-in — `RequiredUserGroupEnum.MpdSupervisor` on the
page's `UserTypeAccess`, and the same flag on the nav item. With that flag,
`UserTypeAccess` skips the user-type check, so the page opens for supervisors
in any user group. The MPGA and Staff Expense report pages pass the same flag
when opened for a staff member (`staffAccountId` in the URL), so they skip it
too; opened for oneself they keep it. Register any future
non-group gate the same way: a standalone check inside `UserTypeAccess` applies
to all ~20 pages that wrap it and skips `developerBypass`.

⚠️ **MpdSupervisorReport**'s page guard is UX-only — it shows _other_ staff's
data, so server-side scoping is what actually protects it, and account-list
scoping alone would be the wrong check.

## GraphQL routing

Every HrTools operation routes to the **primary/native API** — all their root
fields are in `src/graphql/rootFields.generated.ts`, and no HrTools `.graphql`
uses `@rest` or `@client`. None of this tree goes through the REST proxy. When
in doubt, resolve the actual root field (see the table — names differ) before
checking `rootFields.generated.ts`.

## Reuse the shared wizard framework — don't reinvent it

`Shared/CalculationReports/` is a full multi-step "submit a request" framework:
`PanelLayout` (stepper shell) + `StepsList` + `DirectionButtons` + `FormCard` +
`SubmitModal`/`Receipt`/`StatusCard` + `useCustomAutosave`. The request forms
(**AdditionalSalaryRequest, MinisterHousingAllowance, SalaryCalculator**) build on
it, and its `PanelLayout` stepper shell is also what the three goal calculators
and NsoMpdQuestionnaire wrap for their own step navigation. Any new step-based
form should reach here before writing a new stepper.

Other shared pieces worth knowing before you build a local copy:

- `Shared/Adornments.tsx` — `CurrencyAdornment` / `PercentageAdornment`. Use on
  every money/percent input (widest reuse in the tree).
- `Shared/HcmData/Hcm.graphql` — the shared `hcm(effectiveDate:)` query for
  staff/HR data. When HCM is overloaded the API answers with an
  `HCM_UNAVAILABLE` error; render `HcmUnavailableAlert` (heavy-load message +
  Try Again that refetches HCM) from `Shared/HcmData/HcmUnavailableAlert.tsx`.
  Queries whose resolvers call HCM themselves (salary/ASR `calculations`) fail
  with the same code, so pass the `Hcm` query and that query to
  `useHcmUnavailable` (`Shared/HcmData/useHcmUnavailable.ts`) for one
  `hcmUnavailable` flag and a `refetchHcm` that retries only what failed.
  Pages that handle an HCM error themselves must pass the same
  `suppressErrorCodes` to their Hcm query and to both HcmSync status
  components (`HANDLED_HCM_ERROR_CODES` in `Shared/HcmData/hcmPersonNotFound.ts`).
  `StaffInfoCard`,
  `AccountInfoBox`, `EligibilityStatusTable`, `GoalPresentation/`,
  `SummaryHeaderCard`, and `useFormatters` are the other shared leaves. Prefer
  them over one-off equivalents.

## The three goal calculators are independent — and their math can drift

`GoalCalculator`, `PdsGoalCalculator`, and `NsGoalCalculator` are **three parallel
products**, not a base + variants. Each has its own step enum, Context, layout,
and route. Their arithmetic lives in three different places with three different
strategies:

- **GoalCalculator (MPD worksheet)** — client-side math in
  `GoalCalculator/Shared/calculateTotals.ts`.
- **PdsGoalCalculator (Designation Support)** — client-side math in
  `PdsGoalCalculator/calculations/`.
- **NsGoalCalculator (New Staff)** — **no goal-formula math on the client.** It
  reads a server-computed worksheet and recalculates unsaved edits via a server
  round-trip (`previewNewStaffGoalCalculation`); only display-level arithmetic
  (rounding, remaining-need) lives here. Don't add goal math to this tree.

⚠️ **Drift risk:** the same goal-total concepts (admin/assessment gross-up,
attrition) are computed independently in generic (`calculateTotals.ts`), PDS
(`calculations/`), and again on the server for NS — with different step ordering.
Changing the math in one place does **not** update the others. Treat these three
as a set: when you touch goal arithmetic, check whether the other copies need the
same change.

**Constants are year-versioned.** Every goal carries a `calculationsYear` (NS
user-selected, GoalCalculator user-selected within its range, PDS locked to the
creation year). Pass it to `useGoalCalculatorConstants(year, { skip })` so a
goal keeps its own year's rates; calling the hook with no year loads the
current year, which is only right for brand new goals. Inside GoalCalculator
and PdsGoalCalculator, read `constants` from the calculator context instead of
calling the hook yourself; the context already loads the goal's year.

Non-obvious per-calculator rules:

- **PDS reimbursable expenses** are clamped to a minimum; `formType === Simple`
  zeroes reimbursable + 403(b); 403(b) % comes from HCM, not the form.
- **Generic budget fallback:** with no direct input, the monthly budget is
  derived from net pay — that derivation is a load-bearing assumption, not raw
  user entry.
- **Rounding is at submission only** — floats through the calc, rounded at the
  write boundary, currency hardcoded `'USD'`.
- NS has a real-goal vs admin "scenario-goal" split behind one hook (keyed by
  `accountListId` vs `scenarioGoalId`); only scenario goals may edit identity
  fields.

## How forms persist

Three patterns — know which one a form uses before adding a field:

- **Field-level autosave** (most forms) — each field saves on change/blur.
  **Wrap an existing autosave primitive rather than writing your own** `Autosave*`
  fields. Two base hooks cover this:
  - repo-wide `src/components/Shared/Autosave/useAutosave` (currently
    GoalCalculator, PdsGoalCalculator, SalaryCalculator, NsoMpdQuestionnaire; a
    `useAutosaveCheckbox` sibling variant exists for checkbox fields)
  - HrTools-local `Shared/CalculationReports/CustomAutosave/useCustomAutosave`
    (currently AdditionalSalaryRequest, MinisterHousingAllowance)
- **Single submit through a mapping** — NsGoalCalculator collects a Formik form
  and writes once via `goalSettingsApiMapping.ts`, the one place UI-only fields
  are dropped. Adding a field here means updating that mapping, not just the form.
- **Explicit modal CRUD** — SavingsFundTransfer persists through its transfer
  modals + mutations, not autosave.
- **One-off mutation on an explicit Save** — two location pickers, both
  deliberately not autosave because a stray dropdown change must not write:
  - MpdSupervisorReport's `GeographicLocationSelect`: a supervisor picks a
    location for someone else and presses Save, which runs
    `updateManagedStaffGeographicLocation`. The record belongs to another person.
  - AdditionalSalaryRequest's `SetLocationModal`: a user without a location on
    their cap sets their own once, through `updateUserGeographicLocation`. The
    one-time limit needs no flag. With an approved SCR, the cap reports that
    SCR's location, and a blank one reports as "None" (the SCR form shows blank
    as "None"), so the alert never shows. Without one, it reads the primary
    account list's location, so a null `calculations.geographicLocation` means
    there's no SCR and no saved location. Once the modal saves, the refetched
    cap has a location and the alert goes away.

Note the finalize step is separate from persistence: NSO autosaves each field but
has a distinct `Complete` mutation, and the request forms autosave a draft but
`Submit` through the wizard's `SubmitModal`.

## Per-form domain gotchas

- **MinisterHousingAllowance** — the online flow gates new requests on
  `hcmData.mhaNewRequest.mhaEligibility` (IBS certification, or an MHA the board
  already approved); what it shows as approved uses `mhaBoardApproval` and
  `mhaRequest.boardApprovedOverallAmount`. Italian/MHI staff fall out because their
  `mhaEligibility` is false — not via a country check; `staffInfo.country` only
  drives an informational note pointing them to the **paper MHI form**. There is
  no online MHI path. A new request is blocked while the current one is
  unresolved, and separately hidden when a board-approved request is still
  processing. The request list is assumed newest-first; married state is derived
  from the HCM query returning a second record (the spouse).
- **MpdGoalAdmin** — no longer a mock. It runs `NewStaffCohorts.graphql`
  (`NewStaffCohorts`, `NewStaffCohortAttendees`, `UpdateNewStaffCohort`),
  `QuestionnaireOpenSwitch/SetNewStaffCohortQuestionnaireOpen.graphql` (the
  training bar's Questionnaire Open/Closed switch, admins only),
  `QuestionnaireDeadline/` (the training's questionnaire deadline, entered and
  shown in Eastern time through `Shared/questionnaireDeadline.ts`; admins edit
  it), `GoalRowActions/` (the row menu: Run & Send, and Reopen Questionnaire,
  refused by the API once the goal was sent) and
  `ScenarioGoals/ScenarioGoals.graphql`. Rows the deadline locked out before
  submitting show "Not submitted"; reopened rows show "Reopened". `trainingSize` only counts attendees
  the caller can see, so for coordinators (not `mpdSupervisorAdmin`) the context
  **drops cohorts with `trainingSize` 0**, and a coordinator can get an empty
  list while cohorts exist. The list is held empty until GetUser data exists, so
  an admin never auto-selects from the filtered list; a failed GetUser surfaces
  as the context `error` and does not count as coordinator.
  `MpdGoalAdminContext` **auto-selects the first cohort** of the filtered list,
  and a URL `cohortId` naming a hidden cohort falls back to the first remaining
  one. `noVisibleCohorts` (coordinator, loaded, no error, empty list) makes
  `MpdGoalAdmin.tsx` replace both CohortBar and the table with the "No Trainings
  Available" null state; "No Training Selected" is only reached by an admin with
  zero cohorts. Tests that pick a cohort themselves must first wait for the
  auto-select to settle (wait on `selectedCohortId`, not on `cohorts.length`) or
  it will overwrite them.
  **Print All renders server-side**: the button calls
  `printNewStaffCohortGoals`, then fetches the returned single-use `downloadUrl`
  with the Authorization header and saves the blob.
  The search debounce plus `MpdGoalAdminContext`'s deliberate hold on the previous
  result set means a click mid-search would otherwise send the ids the preceding
  search returned. Mutation failures toast through the global Apollo error link;
  only the blob fetch needs its own message.
  The **MPD Coaches** tab (`MpdCoaches/MpdCoaches.graphql`) is the coach list the
  Assign Coach pickers offer. Only `isGoalsAdmin` sees it; a coordinator's
  hand-edited `?tab=mpd-coaches` falls back to Active Goals. Add and remove
  evict the cached picker and candidate-search root fields (`evictCoachLists`).
- **MpdSupervisorReport** — `managedStaff` refuses to grade more than its row
  cap and answers with a `FILTER_REQUIRED` GraphQL error (`count`, `filtered`
  in `extensions`). The context turns it into `filterRequired` guidance and
  the query sets `context: { suppressErrorCodes: ['FILTER_REQUIRED'] }` so only
  that code skips the global toast. **Rule for the whole tree:** suppress
  specific codes with `suppressErrorCodes`, and only when the component renders
  that error itself; a blanket `suppressErrors: true` also drops the Datadog
  report for every error on the operation, so a real failure goes unseen.
  A rejected `fetchMore` never sets the hook's `error`, so the context catches
  it into `loadMoreError` and the report shows an inline Retry above the rows.
- **NsoMpdQuestionnaire** — **no create/upsert exists.** The record is created by
  the OneApp import; the frontend only Updates/Completes, keyed by
  `accountListId` (not a questionnaire id). A null query → render
  `NoOpenQuestionnaire`, not a blank form (so no first-save cache write to worry
  about). `0` and `false` are valid answers (only null/undefined/'' count as
  empty). Required fields are variant-driven (`Sosa`, `SpouseSeniorStaff`); the
  ministry dropdown is a separate OneApp source with brittle string-matched
  labels. A **submitted** questionnaire (`completed`) still comes back while the
  training's questionnaire is open: the context sets `readOnly`, opens on
  Summary ("Submitted on {date}", no Edit/Submit), no-ops `saveField` and
  `completeQuestionnaire`, and every field is disabled, so route any new input
  through `useQuestionnaireAutoSave` or `readOnly`. Past the training's
  deadline the API returns `locked` and refuses saves (`QUESTIONNAIRE_LOCKED`),
  so `readOnly` covers `locked` too and `DeadlineNotice` explains it on every
  step; a reopen clears `deadline` until the household submits again.
  `viewerIsStaffMember` says
  whether the viewer is the staff member or the spouse; it is null when the API
  can't tell, and only then does `useStaffCardViewer` guess from the staff
  group.

## Every tool in this tree is wired to the primary API

No prototypes remain. AdditionalSalaryRequest, SavingsFundTransfer, MHA,
SalaryCalculator, NsoMpdQuestionnaire, the three goal calculators,
MinistryPartnerReminders, **MpdGoalAdmin** and **MpdSupervisorReport** (both see
their per-form gotchas above) all perform real operations.
