# MPDX-10438 Household Staff Conference and Account Transfers Implementation Plan

**Goal:** The staff conference set-aside and account transfers read as household amounts on the NSO questionnaire, its Summary, and Goal Settings.

**Architecture:** Copy and layout only. Three components change: `VariantQuestions` (question text, help text, info box), `useSummarySections` (two labels) and `FinancialInformationSection` (two rows move under the shared household header and lose the person name). No GraphQL, API, schema, saved field or math changes.

**Tech Stack:** React, MUI, Formik, react-i18next (`t()` strings; `public/locales/` is Crowdin's, do not edit).

**Spec:** `docs/superpowers/specs/2026-12-02-MPDX-10438-nso-household-transfers-design.md`

**Tests:** the answer keys in `src/answer-key/MPDX-10438/` (commit 1729c5f9a) are the failing tests. Builders do not write or edit any test, and nothing in `src/answer-key/`. The checker updates the existing tests that use the old wording (`VariantQuestions.test.tsx`, `FinancialInformationSection.test.tsx`, `GoalSettingsForm.test.tsx`) and adds unit tests.

Run the answer keys with: `yarn test src/answer-key/MPDX-10438`

---

### Task 1: Questionnaire wording (AC1-AC4)

**Files:**

- Modify: `src/components/HrTools/NsoMpdQuestionnaire/FinancialInformation/VariantQuestions.tsx`

**Step 1:** In the info box (`<Alert>`), change the second sentence of the body string only:

```tsx
{
  t(
    "Because you're married or engaged to senior staff, we need {{spouseName}}'s current senior staff salary and benefits. Answer the salary, 403(b) and MHA questions below for {{spouseName}}.",
    { spouseName },
  );
}
```

The `AlertTitle` does not change.

**Step 2:** Replace the `staffConferenceTransfer` question and help text. They no longer take `spouseName`:

```tsx
question={t(
  'How much does your household set aside automatically each month for biannual staff conference?',
)}
helperText={t(
  'Please enter zero if no one in your household has a monthly amount taken out of their staff account for staff conference.',
)}
```

**Step 3:** Replace the `accountTransfers` question and help text:

```tsx
question={t(
  'How much does your household transfer in giving to other staff each month from your staff accounts?',
)}
helperText={t(
  'Please enter zero if no one in your household transfers money from their staff account each month as giving to other staff.',
)}
```

`fieldName`, `schema` and `startAdornment` stay the same, so saving is unchanged (AC4).

**Step 4:** Run `yarn test src/answer-key/MPDX-10438/HouseholdTransferQuestions.test.tsx`. Expected: all pass.

### Task 2: Summary labels (AC5)

**Files:**

- Modify: `src/components/HrTools/NsoMpdQuestionnaire/Summary/useSummarySections.ts` (the `isSpouseSeniorStaff` rows)

**Step 1:** Change the two labels:

```ts
{
  label: t('Household staff conference monthly set-aside'),
  value: formatMoney(staffConferenceTransfer),
},
{
  label: t('Household monthly account transfers'),
  value: formatMoney(accountTransfers),
},
```

**Step 2:** Run `yarn test src/answer-key/MPDX-10438/HouseholdTransferSummary.test.tsx`. Expected: all pass.

### Task 3: Goal Settings rows under the household header (AC6-AC9)

**Files:**

- Modify: `src/components/HrTools/NsGoalCalculator/GoalSettings/Sections/FinancialInformationSection.tsx`

**Step 1:** In the `seniorStaff &&` block above `<ColumnHeaderRow columns={[sharedHeader]} />`, remove the Staff Conference Transfer and Account Transfers `FieldRow`s. MHA Amount and Advocacy stay there, in their current order.

**Step 2:** Right after `<ColumnHeaderRow columns={[sharedHeader]} />` and before the Geographic Location row, add:

```tsx
{
  seniorStaff && (
    <>
      <FieldRow
        label={t('Staff Conference Transfer')}
        helperText={seniorStaffOnly}
      >
        <GoalSettingsNumberField
          name="staffConferenceTransfer"
          label={t('Staff Conference Transfer')}
          adornment="currency"
        />
      </FieldRow>

      <FieldRow label={t('Account Transfers')} helperText={seniorStaffOnly}>
        <GoalSettingsNumberField
          name="accountTransfers"
          label={t('Account Transfers')}
          adornment="currency"
        />
      </FieldRow>
    </>
  );
}
```

No `personName`, so the accessible names are "Staff Conference Transfer" and "Account Transfers" (AC7). The `name` props are unchanged, so the saved values are unchanged (AC9). `seniorStaff` gates them as before (AC8).

**Step 3:** Run `yarn test src/answer-key/MPDX-10438/HouseholdTransferGoalSettings.test.tsx`. Expected: all pass.

### Task 4: Checks

**Step 1:** `yarn test src/answer-key/MPDX-10438` - all 17 pass.
**Step 2:** `yarn eslint` on the three changed files and `yarn lint:ts` - clean.
**Step 3:** Run `yarn extract` and include its `public/locales/en/translation.json` change in the commit (feature PRs do this, e.g. #2326). Never hand-edit `public/locales/`.
**Step 4:** Commit: `MPDX-10438 Household staff conference and transfer amounts`.

Existing tests that still assert the old wording fail after this; that is expected and goes to the checker, not the builder.
