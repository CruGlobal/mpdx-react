# MPDX-10459: show the International form's lines on the ASR for international staff

Ticket: [MPDX-10459](https://jira.cru.org/browse/MPDX-10459). Source: HelpScout 1839469 (Payroll).
API: CruGlobal/mpdx_api#3896 (new private school field). SAA: CruGlobal/staff_accounting_app#761 (labels).

## Why

International staff fill out a different Additional Salary Request (ASR) paper form than US staff, but MPDX shows
everyone the US list. The International form has three lines the US form does not:

- Non-College Private School Expenses (new; one international staff member could not request private school
  tuition)
- Approved Graduate Studies, in place of the US "Seminary (for full-time seminary staff)"
- Settling-in expenses/moving, in place of the US "Moving Expense"

Everything else on the two forms is the same: the limits, the approval levels and the 403(b) choices.

Payroll was asked on 12/9 how these lines should work and has not answered yet. Until they do, this follows the
defaults below. Each default lives in one place so a different answer is a small change.

- **D1:** Private school is for international staff only, with no maximum.
- **D2:** "Approved Graduate Studies" is the Seminary line with a new name, with the same limit (none). Seminary
  does not show for international staff.
- **D3:** "Settling-in expenses/moving" is the Moving Expense line with a new name.
- **D4:** "International" means what MPDX already uses for the international ASR maximums: HCM marks the person as
  international (on assignment, in preparation, or on furlough).

## What changes for people who use MPDX

**International staff** see the International form's list on the Additional Salary Request step, in the
International form's order:

1. Current year's salary not received (as today)
2. Previous year's salary not received (as today)
3. Additional salary not exceeding your Maximum Allowable Salary level (as today)
4. Adoption (as today)
5. Counseling (as today)
6. Healthcare expenses (as today)
7. Babysitting (as today)
8. Children's expenses on a ministry trip (as today)
9. Children's college education (as today)
10. **Non-College Private School Expenses** (new)
11. **Approved Graduate Studies** (was Seminary)
12. Housing Down Payment (as today)
13. Auto purchase (as today)
14. **Settling-in expenses/moving** (was Moving Expense, and moves down to here)
15. Reimbursable expenses that were not approved within 90 days (as today)

The new private school amount counts in the request's total, saves as they type like every other line, and is sent
with the request.

The read-only view of a submitted request shows the same list.

When an amount is wrong (too high, below zero, or not a number), the error message names the line the way that
person sees it (for example "Graduate Studies must be positive", not "Seminary must be positive").

The help text under Adoption, Children's college education, Housing Down Payment and Auto purchase shows the
international maximum for international staff. Today it always shows the US maximum, even though the check uses the
international one. US staff still see the US maximum.

**US staff** see the same list as today, in the same order, with the same names. They do not see the private school
line, with one exception: if their saved request already has a private school amount above $0 when they open it
(for example, they were international when they entered it), the line shows so they can see it and clear it, and
the lines still add up to the total. The line stays for the rest of that visit even after they clear it, so it does
not vanish while they are working; it is gone the next time they open the request.

## In scope

- The new private school line for international staff.
- The two renamed lines for international staff.
- The International form's line order for international staff.
- International maximums in the help text for international staff.
- The same, on the spouse's request: it follows the spouse's own international status, as the maximums do today.

## Out of scope

- Any maximum or extra approval for private school (D1). If Payroll asks for one, that is new work.
- Separate fields for graduate studies or settling-in. They reuse the Seminary and Moving Expense amounts (D2, D3).
- The approver's view and PDF in the staff accounting app (its own PR) and the API field (its own PR).
- Changing who counts as international (D4).
- The 403(b) line item, Section B, marital status and the other paper-form-only items. MPDX already handles those its
  own way on both forms.
- The "paper version" link on the first step. It points to one form for everyone (likely the US one). Showing
  international staff the International paper form needs a link from Payroll; that can be a small follow-up.

## Acceptance criteria

1. An international staff member sees a "Non-College Private School Expenses" line on the Additional Salary Request
   step, right after "Children's college education".
2. An international staff member sees "Approved Graduate Studies" and does not see "Seminary" or "For full-time
   seminary staff".
3. An international staff member sees "Settling-in expenses/moving" and does not see "Moving Expense".
4. An international staff member sees the 15 lines in the order listed under "What changes", with Settling-in
   between Auto purchase and Reimbursable expenses.
5. A US staff member sees the same 14 lines as today, in today's order and with today's names, and no private school
   line.
6. A US staff member whose saved request has a private school amount above $0 when they open it sees the private
   school line with that amount. After they change it to $0, the line is still there for that visit.
7. Entering $500 in private school saves $500 for the private school field, and the total goes up by $500.
8. The total counts the private school amount for every staff member (so a US request that has one still adds up).
9. For an international staff member: an Adoption amount over the international maximum gets a limit error that
   names "Adoption"; any amount in Approved Graduate Studies or private school gets no limit error (no maximum); and
   a negative amount in Approved Graduate Studies gets the error "Graduate Studies must be positive".
10. The help text under Adoption, Children's college education, Housing Down Payment and Auto purchase shows the
    international maximum for an international staff member and the US maximum for a US staff member, when the two
    differ.
11. The read-only view of an international staff member's request shows the international lines and names, with the
    saved amounts.
12. On the spouse's request, the lines follow the spouse's international status, not the primary person's.

Risky: no

## Questions for the BA

None for this spec. Payroll's open questions are tracked on the ticket, and the defaults D1-D4 above stand until
they answer.

## Design notes

For the agents. The API field comes from mpdx_api#3896 (`nonCollegePrivateSchool: PositiveFloat` on both the
`AdditionalSalaryRequest` type and `AdditionalSalaryRequestAttributesInput`). Until it is on staging, generate types
locally against the API branch's schema:
`API_URL=$HOME/github/mpdx_api-worktrees/MPDX-10459-international-asr-lines/app/graphql/schema.graphql yarn gql`.
CI needs the `Staging API` label once #3896 is on staging (Jeff adds it).

All files below are under `src/components/HrTools/AdditionalSalaryRequest/`.

**Where the defaults live (one place):** a new `Shared/internationalAsrFields.ts` holds D1-D3:

- the international-only keys (`nonCollegePrivateSchool`),
- the international short and long labels for `seminary` and `movingExpense` (and that `seminary` has no
  description for international staff),
- the international line order (an array of keys).

D4 is already one place: `isInternational` in `Shared/AdditionalSalaryRequestContext.tsx` (from
`user?.staffInfo?.isInternational`, where `user` is the spouse on the spouse's request). Both hooks below read it
from context.

**Changes:**

- `AdditionalSalaryRequest.graphql`: add `nonCollegePrivateSchool` to `AdditionalSalaryRequestDetailsFields`, after
  `childrenCollegeEducation`. Run `yarn gql` (see above).
- `AdditionalSalaryRequest.tsx`: add `nonCollegePrivateSchool: string` to `CompleteFormValues`.
- `Shared/Helper/getTotal.ts`: add `nonCollegePrivateSchool` to `numericFields` (criterion 8: everyone).
- `Shared/AdditionalSalaryRequestContext.tsx`: `getFieldConfig(t, isInternational)`. Add
  `{ key: 'nonCollegePrivateSchool', label: t('Private School') }` with no salaryInfo keys (D1: no max). For
  international staff, the `seminary` label is `t('Graduate Studies')` and the `movingExpense` label is
  `t('Settling-in/Moving')`. The field list itself keeps every key for everyone, so form values, initial values,
  autosave and the update mutation always carry `nonCollegePrivateSchool` (as `'0'` by default). Memo on
  `[t, isInternational]`. Make `isInternational` optional, default `false`, so the existing callers of
  `getFieldConfig(i18n.t)` keep working: `AdditionalSalaryRequestTestWrapper.tsx:67`, `FormVersions/testUtils.tsx:91`,
  `Shared/useAdditionalSalaryRequestForm.test.tsx:37`, `Shared/useAdditionalSalaryRequestFormBackpayWindow.test.tsx:69`,
  `SharedComponents/ValidationAlert.test.tsx:132`, `SharedComponents/ValidationAlertBackpayWindow.test.tsx:60`,
  `SharedComponents/CurrentRequest.test.tsx:113`, `SharedComponents/StepList.test.tsx:87`.
  `Shared/useAdditionalSalaryRequestForm.test.tsx:210` expects `toHaveLength(14)`; it becomes 15.
- `Shared/useCompleteFormCategories.tsx`: add the private school category
  (`t('Non-College Private School Expenses')`). For international staff, relabel `seminary`
  (`t('Approved Graduate Studies')`, no description) and `movingExpense` (`t('Settling-in expenses/moving')`), and
  return categories in the international order. For US staff, keep today's order and drop `nonCollegePrivateSchool`
  unless the amount the form opened with is above 0 (criterion 6). Use the form's initial value, not the live value
  or the refetched request: `useAdditionalSalaryRequestForm` keeps initial values in a ref, so Formik's
  `initialValues.nonCollegePrivateSchool` stays put for the visit, and the row does not vanish after an autosave of 0. The caller (`CompleteForm/AdditionalSalaryRequest/AdditionalSalaryRequest.tsx`, which already has
  `useFormikContext`) passes it in. Side fix (criterion 10): each max in a description uses
  `isInternational ? salaryInfo.max*Int : salaryInfo.max*Uss`.
- Mocks and fixtures: add `nonCollegePrivateSchool` to `Shared/CompleteForm.mock.ts`,
  `AdditionalSalaryRequestTestWrapper.tsx` and any other `CompleteFormValues` literal that `yarn lint:ts` flags.
- `yarn extract` for the new strings: "Non-College Private School Expenses", "Approved Graduate Studies",
  "Settling-in expenses/moving", "Private School", "Graduate Studies", "Settling-in/Moving".

**Side effect, accepted:** the request page's percent-complete counts string values in the form, so one more field
nudges that number down by a point or so for everyone. Not worth special handling.

**Not touched:** `ValidationAlert.tsx` and `useAdditionalSalaryRequestForm.ts` already pick Int vs Uss maximums by
`isInternational` and read labels from `fieldConfig`, so they pick up the new labels with no code change.

**Test setup.** `AdditionalSalaryRequestTestWrapper.tsx` has no `isInternational` or `isSpouse` prop and its Hcm
mock has no `staffInfo` (lines 162-174); it and `FormVersions/testUtils.tsx` also build their own schema from
`getFieldConfig(i18n.t)` at module level. So:

- Rendered-table criteria (1-6, 10, 11): add an optional `isInternational` prop to the test wrapper that sets
  `staffInfo.isInternational` on the Hcm mock (or the context value), and a `nonCollegePrivateSchool` initial value.
- Criterion 9's message: test in `Shared/useAdditionalSalaryRequestForm.test.tsx` with
  `fieldConfig: getFieldConfig(i18n.t, true)` and `isInternational: true` in the mocked context.
- Criterion 12: in `Shared/AdditionalSalaryRequestContext.test.tsx`, with a primary and spouse set up the way lines
  340-360 already do, and assert `fieldConfig`'s `seminary` label.

**Test inputs:**

- International: `isInternational: true`, salaryInfo with `maxAdoptionInt: 30000`, `maxAdoptionUss: 25000`,
  `maxCollegeInt: 22000`, `maxCollegeUss: 21000`, `maxHousingDownPaymentInt: 60000`,
  `maxHousingDownPaymentUss: 50000`, `maxAutoPurchaseInt: 26000`, `maxAutoPurchaseUss: 25000`. Expect "$30,000
  Maximum, per adoption, not per year" for international and "$25,000 ..." for US (criterion 10).
- Order (criterion 4): the row labels, top to bottom, equal the 15-item list above.
- US with `nonCollegePrivateSchool: 0` (no row) and `nonCollegePrivateSchool: 250` (row shows $250); then type 0
  in it and the row is still there (criteria 5, 6).
- Autosave (criterion 7): type 500 in "Non-College Private School Expenses"; expect `UpdateAdditionalSalaryRequest`
  with `attributes.nonCollegePrivateSchool: 500`, and the total row up by $500.
- `getTotal` (criterion 8): `{ nonCollegePrivateSchool: '100', adoption: '50' }` totals 150.
- Limit (criterion 9): international, adoption 30001 with `maxAdoptionInt: 30000` -> alert lists "Adoption";
  seminary 999999 and nonCollegePrivateSchool 999999 -> no limit error; seminary -5 -> "Graduate Studies must be
  positive" (from `amount()` in `src/lib/yupHelpers.ts`, which builds messages from the `fieldConfig` label).
- Spouse (criterion 12): primary `isInternational: false`, spouse `isInternational: true`, `isSpouse` set ->
  `fieldConfig` labels `seminary` "Graduate Studies"; without `isSpouse` -> "Seminary".
