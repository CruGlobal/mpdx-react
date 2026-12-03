# MPDX-10443: gray out current-year backpay on the ASR from 12/29 through February

Ticket: [MPDX-10443](https://jira.cru.org/browse/MPDX-10443)

## Why

Payroll (email, 12/2/2026) asked to turn off "Backpay for Current Year" on the
Additional Salary Request (ASR) until after February, because it is too early
in a year to claim that year's short pay. On the form this is the first row,
"Current year's ({{year}}) salary not received due to inadequate support"
(API field `currentYearSalaryNotReceived`).

The API owns the dates. The mpdx_api side of this ticket adds
`currentYearBackpayAllowed: Boolean!` to the `AdditionalSalaryRequest` type:
`false` from the end of the year-end cutoff (12/28, Eastern) through the end of
February, every year, and `true` the rest of the year. The API also refuses to
submit an ASR with a non-zero current-year amount in that window. Autosave of a
draft is not blocked.

## In scope

1. Ask for `currentYearBackpayAllowed` and `asrYear` in the
   `AdditionalSalaryRequestDetailsFields` fragment
   (`AdditionalSalaryRequest.graphql`) and regenerate.
2. On the ASR form's Additional Salary Request step
   (`CompleteForm/AdditionalSalaryRequest/AdditionalSalaryRequest.tsx`), when
   `currentYearBackpayAllowed` is `false`:
   - The current-year field is grayed out (disabled), not hidden.
   - A note sits directly under the field: "From 12/29 through the end of
     February, put last year's short pay in Previous Year's Salary Not
     Received. This field opens again March 1."
   - Previous Year's field stays open.
3. A leftover draft amount. When `currentYearBackpayAllowed` is `false` and the
   saved request already has a non-zero current-year amount (entered before
   12/29):
   - The field stays editable (not grayed out) while the saved amount is
     non-zero, so the person can clear it.
   - A red message sits under the field instead of the note: "Move this amount
     to Previous Year's Salary Not Received. This year's salary not received
     can't be requested from 12/29 through the end of February."
   - Nothing zeroes the amount for them.
   - Once the field saves as $0 (or blank), it grays out and shows the normal
     note.
4. Submit is blocked in the form, not only by the API: while
   `currentYearBackpayAllowed` is `false` and the current-year value is not $0,
   the form has an error on `currentYearSalaryNotReceived`, so Submit does not
   go through. The form's error alert (`ValidationAlert`) adds a line: "Move
   this year's salary not received to Previous Year's Salary Not Received."
   Autosave of the field is not blocked (the rule is on the whole form, not on
   the field's own schema), so typing $0 still saves.
5. The spouse's request works the same way (it uses the same query with
   `isSpouse`).
6. Label years come from the API, not the browser. The API's new
   `asrYear: Int!` on the ASR type is the year the request counts for (after
   the 12/28 year-end cutoff it is next year). The "Current year's (YYYY)
   salary not received due to inadequate support" label uses `asrYear`, and
   the Previous Year label gains a year too: "Previous year's (YYYY) salary
   not received due to inadequate support", with `asrYear - 1`. These labels
   show on the form and on its read-only view (the same table). When there is
   no request yet, the labels fall back to the browser's year, as today.
7. A year notice near the top of the form. On the New and Edit form pages,
   under the name and cap summary, an info alert shows only when the request's
   `asrYear` is greater than the browser's calendar year (12/29 to 12/31):
   "Requests submitted after December 28 count toward {{year}}." with
   `{{year}}` = `asrYear`. (No salary cap sentence: backpay amounts don't
   count toward the cap.)
   No request, or `asrYear` equal to the calendar year: no notice.

## Out of scope

- The date math. The form never checks the date; it only reads
  `currentYearBackpayAllowed`.
- The read-only view of a request (`PageEnum.View`) and the submit/summary
  modal. They keep showing the saved current-year amount as today, with no note.
- The salary info year (`useSalaryInfoQuery`, which sets the category
  maximums). It still uses the browser's year.
- The short field names in `getFieldConfig` ("Current Year's Salary",
  "Previous Year's Salary"), used in validation messages. They have no year.
- Any change outside the window. With `currentYearBackpayAllowed: true` the form
  is exactly as today.

## Acceptance criteria

1. With `currentYearBackpayAllowed: false` and a saved current-year amount of 0,
   the current-year input is disabled and the note text is shown under it.
2. In that state the note is the input's accessible description
   (`aria-describedby`).
3. In that state the Previous Year's input is enabled.
4. With `currentYearBackpayAllowed: true`, the current-year input is enabled
   and neither the note nor the move message is shown.
5. With `currentYearBackpayAllowed: false` and a saved current-year amount that
   is not 0, the current-year input is enabled, the move message is shown, and
   the note is not.
6. In the state from 5, clicking Submit does not open the submit
   confirmation, and the error alert shows "Move this year's salary not received to Previous
   Year's Salary Not Received."
7. In the state from 5, after the person changes the field to 0, the move
   message is gone, the update mutation saves 0 for
   `currentYearSalaryNotReceived`, and Submit reaches the submit confirmation.
   (Once the saved amount is 0, criterion 1 applies.) Changing it to another
   non-zero amount still autosaves that amount.
8. In the read-only view, a request with `currentYearBackpayAllowed: false` and
   a non-zero current-year amount shows that amount as today, with no note and
   no move message.
9. With `currentYearBackpayAllowed: true`, Submit with a current-year amount
   still reaches the submit confirmation as today.
10. With `asrYear: 2027`, the current-year field is named "Current year's
    (2027) salary not received due to inadequate support" and the
    previous-year field is named "Previous year's (2026) salary not received
    due to inadequate support", whatever the browser's date is.
11. In the read-only view with `asrYear: 2027`, both labels show those same
    years.
12. On the form with the browser date 12/30/2026 and `asrYear: 2027`, the
    notice "Requests submitted after December 28 count toward 2027." is
    shown.
13. With `asrYear` equal to the browser's year (for example both 2026), the
    notice is not shown.

Risky: no

## Decided (pane, Jeff can overrule)

- Wording of the move message and the alert line (above).
- The note and the move message sit in the Amount cell under the input, in
  `body2`. The note is `text.secondary`; the move message is `error` red. A
  grayed-out input's own helper text is too faint to read, so the note is its
  own text, linked with `aria-describedby`.
- Two different values drive two different things. Whether the field is
  editable follows the saved amount (the query), so the field does not lock
  while the person is typing in it. The move message and the Submit block
  follow the value in the form, so they clear as soon as the person types 0.
  Blank counts as $0 everywhere.
- The form blocks Submit itself (criterion 6) so the person sees a clear reason
  before the API's refusal.
- No mockup: the layout reuses the existing table cell; screenshots cover it.
- The year notice is an MUI `Alert severity="info"` on the New and Edit form
  pages only, not the read-only view, since it speaks to a request being
  filled in.

## Decisions (Manager, 12/3/2026)

- A leftover current-year amount: the field stays editable only while it holds
  that non-zero amount, with the red move message; once it is $0 it grays out
  with the normal note. No move button.
- "grayed out" (American spelling) in UI text, specs and the PR.
- (Jeff OK'd) Use the API's `asrYear` for the years in the current and
  previous year salary-not-received labels (previous = `asrYear - 1`) instead
  of the browser date (in scope item 6).
- (Jeff OK'd) The year notice (in scope item 7). Its wording may change after
  Jeff and Payroll review it.

## Questions for the BA

None.
