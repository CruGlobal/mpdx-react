# MPDX-10392: Enter can't save a negative monthly budget override

Ticket: [MPDX-10392](https://jira.cru.org/browse/MPDX-10392)

## Why

On the Goal Calculator Household Expenses page, the user can override the
paycheck amount with their own total monthly budget. When the amount is
negative, the field shows "Amount must be positive" and the Save button is
disabled. Pressing Enter in the field still saves the negative amount.

In `HouseholdExpensesHeader.tsx`, `directInputInvalid` only disables the Save
button. The field's Enter handler calls `handleDirectInputSave`, which never
checks it.

## In scope

1. `handleDirectInputSave` stops early when the amount is invalid, so Enter and
   the Save button follow the same rule.

## Out of scope

- Other ways the field could take a bad value (for example an empty field,
  which already becomes 0).
- Any change to the error text or the Save button.

## Decided

- Pressing Enter on a negative amount does nothing: the field stays open with
  the error showing, so the user can fix the amount. This matches clicking the
  disabled Save button.

## Acceptance criteria

1. With the override field open and a negative amount typed, pressing Enter
   sends no `UpdateHouseholdDirectInput` mutation.
2. After that Enter, the field is still open and still shows "Amount must be
   positive".
3. With a positive amount typed, pressing Enter still saves that amount (the
   mutation is sent with it) and closes the field.
4. The Save button is still disabled for a negative amount.

Risky: no

## Questions for the BA

None.
