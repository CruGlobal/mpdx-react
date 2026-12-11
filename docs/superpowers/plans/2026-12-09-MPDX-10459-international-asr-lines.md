# MPDX-10459 International ASR Lines Implementation Plan

**Goal:** On the Additional Salary Request form, international staff see the International paper form's list: a new
"Non-College Private School Expenses" line, "Approved Graduate Studies" in place of Seminary, and "Settling-in
expenses/moving" in place of Moving Expense, in that form's order, with international maximums in the help text.

**Architecture:** One new module, `Shared/internationalAsrFields.ts`, holds the three defaults (international-only
keys, international labels, international order). `getFieldConfig` takes `isInternational` and uses the short
labels from that module; `useCompleteFormCategories` uses the long labels and the order. The new API field is read
in the ASR fragment, added to the form values and the total. Everything that already loops over `fieldConfig`
(initial values, yup schema, autosave, the update mutation, `ValidationAlert`) picks up the new key and labels with
no change.

**Tech Stack:** React, MUI v7, Formik + yup, Apollo, Jest + Testing Library, i18next.

Spec: `docs/superpowers/specs/2026-12-09-MPDX-10459-international-asr-lines-design.md`
Answer keys: `src/answer-key/MPDX-10459/` (commit 2df858726)

Builders write app code only. They never write or edit a test or a test fixture (`*.test.ts(x)`,
`AdditionalSalaryRequestTestWrapper.tsx`, `FormVersions/testUtils.tsx`, `Shared/CompleteForm.mock.ts`), and touch
nothing in `src/answer-key/MPDX-10459/`. The checker updates fixtures and writes unit tests after the build. Do not
special-case test inputs.

All paths below are under `src/components/HrTools/AdditionalSalaryRequest/` unless they start with `src/` or
`public/`.

Codegen: the API field is not on staging yet. Generate types from the API branch's schema:
`API_URL=/private/tmp/claude-503/-Users-jeff-clay-github-mpdx-react/7cea5ad7-dffe-4b85-b18d-3ca4d1747500/scratchpad/api-10459-schema.json yarn gql`
(an introspection JSON made from mpdx_api#3896's `app/graphql/schema.graphql`; codegen can't load that SDL file
directly).

Strings (exact):

- Long (form): "Non-College Private School Expenses", "Approved Graduate Studies", "Settling-in expenses/moving"
- Short (error messages): "Private School", "Graduate Studies", "Settling-in/Moving"

---

### Task 1: Read the new field

**Files:**

- Modify: `AdditionalSalaryRequest.graphql` (fragment `AdditionalSalaryRequestDetailsFields`)
- Modify: `AdditionalSalaryRequest.tsx` (`CompleteFormValues`)
- Modify: `Shared/Helper/getTotal.ts` (`numericFields`)

**Step 1:** In the fragment, add `nonCollegePrivateSchool` on its own line right after `childrenCollegeEducation`.

**Step 2:** Run the codegen command above. Expected: `[SUCCESS] Generate outputs`, and
`grep -c nonCollegePrivateSchool src/graphql/schema.graphql` prints 2.

**Step 3:** In `CompleteFormValues`, add `nonCollegePrivateSchool: string;` after `childrenCollegeEducation`.

**Step 4:** In `numericFields`, add `'nonCollegePrivateSchool',` after `'childrenCollegeEducation',`. The total counts
it for everyone (spec criterion 8).

**Step 5:** Commit: `MPDX-10459 Read the private school amount`.

### Task 2: One place for the International form's differences

**Files:**

- Create: `Shared/internationalAsrFields.ts`

**Step 1:** Write the module:

```ts
import { TFunction } from 'react-i18next';

// The International ASR paper form differs from the US form in three lines.
// Defaults until Payroll answers (MPDX-10459): private school is for
// international staff only, with no maximum; Approved Graduate Studies is the
// Seminary amount renamed; Settling-in is the Moving Expense amount renamed.

// Lines only international staff see
export const internationalOnlyFields = ['nonCollegePrivateSchool'];

// The International form's line order
export const internationalFieldOrder = [
  'currentYearSalaryNotReceived',
  'previousYearSalaryNotReceived',
  'additionalSalaryWithinMax',
  'adoption',
  'counselingNonMedical',
  'healthcareExpensesExceedingLimit',
  'babysittingMinistryEvents',
  'childrenMinistryTripExpenses',
  'childrenCollegeEducation',
  'nonCollegePrivateSchool',
  'seminary',
  'housingDownPayment',
  'autoPurchase',
  'movingExpense',
  'expensesNotApprovedWithin90Days',
];

// Short names, used in error messages
export const getInternationalShortLabels = (
  t: TFunction,
): Record<string, string> => ({
  seminary: t('Graduate Studies'),
  movingExpense: t('Settling-in/Moving'),
});

// Names on the form
export const getInternationalLabels = (
  t: TFunction,
): Record<string, string> => ({
  seminary: t('Approved Graduate Studies'),
  movingExpense: t('Settling-in expenses/moving'),
});
```

**Step 2:** `yarn tsc --noEmit` passes. Commit: `MPDX-10459 Keep the International form's differences in one place`.

### Task 3: Field config by staff type

**Files:**

- Modify: `Shared/AdditionalSalaryRequestContext.tsx` (`getFieldConfig`, its `useMemo`)

**Step 1:** Change the signature to `getFieldConfig = (t: TFunction, isInternational = false): FieldConfig`. Add
`{ key: 'nonCollegePrivateSchool', label: t('Private School') }` right after the `childrenCollegeEducation` entry,
with no salaryInfo keys (no maximum). Build the list as today into a local `fields`, then for international staff
replace labels from `getInternationalShortLabels(t)`:

```ts
if (!isInternational) {
  return fields;
}
const labels = getInternationalShortLabels(t);
return fields.map((field) =>
  labels[field.key] ? { ...field, label: labels[field.key] } : field,
);
```

The list keeps every key for everyone, so form values and the update mutation always carry the new field.

**Step 2:** `const fieldConfig = useMemo(() => getFieldConfig(t, isInternational), [t, isInternational]);`
(`isInternational` is already defined above it from `user`, which is the spouse on the spouse's request.)

**Step 3:** `yarn tsc --noEmit` passes for app files. Commit: `MPDX-10459 Field config labels by staff type`.

### Task 4: The form's category list by staff type

**Files:**

- Modify: `Shared/useCompleteFormCategories.tsx`
- Modify: `CompleteForm/AdditionalSalaryRequest/AdditionalSalaryRequest.tsx`

**Step 1:** `useCompleteFormCategories` takes one argument, `openedPrivateSchoolAmount?: string | number` (the amount
the form opened with). Read `isInternational` from `useAdditionalSalaryRequest()`.

**Step 2:** Side fix: each maximum in a description uses the person's maximum. Add a small helper inside the hook:

```ts
const max = (int?: number | null, uss?: number | null) =>
  currencyFormat((isInternational ? int : uss) ?? 0, currency, locale);
```

and use `max(salaryInfo?.maxAdoptionInt, salaryInfo?.maxAdoptionUss)`, and the same pairs for college, housing down
payment and auto purchase.

**Step 3:** Add the category `{ key: 'nonCollegePrivateSchool', label: t('Non-College Private School Expenses') }`
right after `childrenCollegeEducation` in the list (US order otherwise unchanged).

**Step 4:** Return by staff type:

```ts
if (isInternational) {
  const labels = getInternationalLabels(t);
  return internationalFieldOrder.flatMap((key) => {
    const category = categories.find((item) => item.key === key);
    if (!category) {
      return [];
    }
    return labels[key] ? [{ key, label: labels[key] }] : [category];
  });
}
const hasOpenedAmount = Number(openedPrivateSchoolAmount) > 0;
return categories.filter(
  ({ key }) => hasOpenedAmount || !internationalOnlyFields.includes(key),
);
```

The relabeled lines drop their description (Seminary's "For full-time seminary staff" does not show for
international staff). Keep the hook under the CodeScene limits: if it grows past them, move the staff-type step into
a plain function in `internationalAsrFields.ts`.

**Step 5:** In the form card, read `initialValues` from `useFormikContext` and call
`useCompleteFormCategories(initialValues.nonCollegePrivateSchool)`. Formik's initial values come from a ref in
`useAdditionalSalaryRequestForm`, so they don't change after an autosave; the line stays for the visit after a US
person clears it (criterion 6).

**Step 6:** `yarn tsc --noEmit` (app files), then run `yarn test src/answer-key/MPDX-10459`. Expected: all 17 pass.
Commit: `MPDX-10459 Show the International form's lines`.

### Task 5: Strings

**Step 1:** `yarn extract`. Expected: `public/locales/en/translation.json` gains the six new strings and nothing
else changes.

**Step 2:** Commit: `MPDX-10459 Extract new strings`.

### After the build (session and checker, not builders)

- Checker: update fixtures and existing tests the spec changes (`CompleteForm.mock.ts`,
  `AdditionalSalaryRequestTestWrapper.tsx`, `FormVersions/testUtils.tsx`, `toHaveLength(14)` in
  `Shared/useAdditionalSalaryRequestForm.test.tsx`, any `CompleteFormValues` literal `yarn lint:ts` flags), then unit
  tests for `internationalAsrFields.ts`, `getFieldConfig(t, true)` and `useCompleteFormCategories`.
- Run: answer keys, new tests, tests near the change, `yarn lint:ts`, `yarn lint:ci` on changed files,
  `yarn prettier:check`, and the CodeScene precheck.
