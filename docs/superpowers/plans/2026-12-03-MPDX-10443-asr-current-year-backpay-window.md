# MPDX-10443 Current-Year Backpay Window Implementation Plan

**Goal:** On the Additional Salary Request form, gray out the current-year
salary-not-received field with a note while the API says
`currentYearBackpayAllowed: false`, keep it editable with a move message while
a draft still holds a current-year amount, block Submit until that amount is
$0, and take the label years from the API's `asrYear`.

**Architecture:** Read two new API fields in the ASR fragment. A small hook in
`AdditionalSalaryRequest/Shared/` turns the request and the typed value into
`blocked`, `leftover` and `mustMove`. The Complete Form card uses it to set
`disabled` on the autosave field and to show a note or a move message under
it. The form schema gets an object-level test, so Submit is blocked but the
field's own autosave validation is not. `ValidationAlert` adds one line.

**Tech Stack:** React, MUI v7, Formik + yup, Apollo, Jest + Testing Library.

Spec: `docs/superpowers/specs/2026-12-03-MPDX-10443-asr-current-year-backpay-window-design.md`
Answer keys: `src/answer-key/MPDX-10443/` (commit 9c91ad406)

Builders write app code only. They never write or edit a test, and touch
nothing in `src/answer-key/MPDX-10443/`. The checker writes the unit tests
after the build. No `public/locales` edits: strings go through `t()` only.

Text (exact):

- NOTE: "From 12/29 through the end of February, put last year's short pay in
  Previous Year's Salary Not Received. This field opens again March 1."
- MOVE: "Move this amount to Previous Year's Salary Not Received. This year's
  salary not received can't be requested from 12/29 through the end of
  February."
- ALERT: "Move this year's salary not received to Previous Year's Salary Not
  Received."

---

### Task 1: Ask for the new fields

**Files:** `src/components/HrTools/AdditionalSalaryRequest/AdditionalSalaryRequest.graphql`

Add `asrYear` and `currentYearBackpayAllowed` to
`AdditionalSalaryRequestDetailsFields` (after `changesRequestedAt`). The
session regenerates types; generated files are already built from the API
branch's schema, so do not run `yarn gql` yourself.

### Task 2: Window hook

**Files:** Create `src/components/HrTools/AdditionalSalaryRequest/Shared/useCurrentYearBackpayWindow.ts`

```ts
export const useCurrentYearBackpayWindow = (
  value: string | number | null | undefined,
) => {
  const { requestData } = useAdditionalSalaryRequest();
  const request = requestData?.latestAdditionalSalaryRequest;
  const blocked = request?.currentYearBackpayAllowed === false;
  // Judged by the saved amount so the field does not lock while typing
  const leftover = blocked && !!request?.currentYearSalaryNotReceived;
  const mustMove = blocked && !!Number(value);
  return { blocked, leftover, mustMove };
};
```

`undefined` (no request, or an older API) counts as allowed, so nothing
changes outside the window.

### Task 3: Let the autosave field be disabled by its caller

**Files:** `Shared/AutoSave/AutosaveCustomTextField.tsx`

Stop omitting `disabled` from the props. Pass
`disabled: pageType === PageEnum.View || !!disabled` to `useCustomAutoSave`.

### Task 4: Note and move message on the Complete Form card

**Files:**

- Create `CompleteForm/AdditionalSalaryRequest/CurrentYearBackpayNote.tsx`:
  takes `id` and `mustMove`; renders MOVE as `Typography variant="body2"
color="error"` when `mustMove`, else NOTE as `body2` `text.secondary`. Both
  with `id` and a small top margin.
- Modify `CompleteForm/AdditionalSalaryRequest/AdditionalSalaryRequest.tsx`:
  call the hook with `values.currentYearSalaryNotReceived`. For the
  `currentYearSalaryNotReceived` row in edit mode, when `blocked`: pass
  `disabled={!leftover}`, add `'aria-describedby': noteId` to `htmlInput`, and
  render `<CurrentYearBackpayNote id={noteId} mustMove={mustMove} />` under
  the field. Other rows and View mode unchanged. Keep the map callback small
  (CodeScene): put the row's extra props in a helper or the note component.

### Task 5: Label years from `asrYear`

**Files:** `Shared/useCompleteFormCategories.tsx`

`const labelYear = requestData?.latestAdditionalSalaryRequest?.asrYear ?? currentYear ?? DateTime.now().year;`
Current label uses `labelYear`. Previous label becomes
"Previous year's ({{year}}) salary not received due to inadequate support"
with `labelYear - 1`. `currentYear` stays as is for the salary info query.

### Task 6: Block Submit in the form

**Files:** `Shared/useAdditionalSalaryRequestForm.ts`

Chain `.test('current-year-backpay-window', ...)` on the `yup.object(...)`:
when `requestData?.latestAdditionalSalaryRequest?.currentYearBackpayAllowed === false`
and `Number(values.currentYearSalaryNotReceived)` is not 0, return
`this.createError({ path: 'currentYearSalaryNotReceived', message: ALERT })`.
It must be object-level: `useCustomAutoSave` validates the field alone with
`validateSyncAt`, so typing $0 still autosaves.

### Task 7: Alert line

**Files:** `SharedComponents/ValidationAlert.tsx`

Use the hook with `values.currentYearSalaryNotReceived`. Count `mustMove` in
`hasErrors` and add `<li>{ALERT}</li>`.

### Task 8: Verify

Run `yarn jest src/answer-key/MPDX-10443` and the tests next to each changed
file, `yarn lint:ts`, `yarn eslint` on changed files, and
`yarn node ~/.claude/skills/mpdx-code-change/codescene-precheck.js`.
