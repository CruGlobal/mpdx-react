# MPDX-10393: switching back to Lump Sum restores the right amount and checks the max

Ticket: [MPDX-10393](https://jira.cru.org/browse/MPDX-10393)

## Why

Each Goal Calculator budget category (`GoalCalculatorGrid`) can switch between
"Line Item" and "Lump Sum". Switching to Lump Sum saves a `directInput` for the
category. Switching to Line Item saves `directInput: null`, so the server
forgets the lump sum and only the grid's local `lumpSumValue` remembers it.
Switching back to Lump Sum has three bugs:

1. `lumpSumValue` is set once, from the lump sum saved when the grid first
   loads. Lump sums typed later save through the autosave field and never
   update it. So Lump Sum, type a new amount, Line Item, Lump Sum restores the
   old amount and the new one is lost.
2. The toggle saves `existingValue || totalAmount`. A saved lump sum of 0 counts
   as empty, so the line item total is saved instead.
3. The toggle calls `updateDirectInput` without `directInputSchema`, the check
   the Total field uses ("Total must be positive", and "Total must be less than
   $X" for categories with a max). The max applies to Cell Phone Work Line and
   Internet Service Provider Fee. So the toggle can save a lump sum over the
   max, for example a line item total above it.

## In scope

1. The amount restored on switching to Lump Sum is the category's latest saved
   lump sum, including one typed after the page loaded.
2. A saved lump sum of 0 is restored as 0.
3. When there is no saved lump sum, the line item total is used, as today.
4. Before saving, the toggle runs the amount through `directInputSchema`.
   If a restored lump sum fails, the toggle tries the line item total instead.
   If the amount it would save still fails, nothing is saved and the schema's
   message shows (see Decided).

## Out of scope

- Switching to Line Item (still saves `null`).
- The Total field's own autosave and validation.
- The line item grid's existing "Total must be less than $X" message.

## Decided

- Where the toggle's validation message shows: under the card, in the same
  place and style as the grid's other messages. When the same text is already
  showing (the line item total is over the max), it shows once, not twice.
- When the amount fails the check, the category stays in Line Item and
  nothing is saved (decided 12/3/2026 over saving the max instead). The ticket
  says to "run the same validation the lump sum field uses before saving", and
  the Total field saves nothing when it fails.
- A restored lump sum that fails the check (one saved before the max was
  lowered, for example) falls back to the line item total (decided 12/3/2026
  over blocking every time). Without the fallback the user can't get back to
  Lump Sum until a page reload.
- The toggle's message clears on the next Lump Sum or Line Item click, and
  shows again if that attempt fails too. It also clears when the line item
  total changes, so it never claims an amount is over the max after the user
  has fixed it.
- Screen readers: the toggle's message has `role="alert"`, so a blocked click
  is announced. When the line item "over the max" message has the same text,
  the toggle's message shows in its place (once), so the blocked click still
  announces.
- `directInputSchema` uses `.min(0)`, so a saved 0 passes the check.

## Acceptance criteria

1. Start in Lump Sum with a saved amount. Type a new amount in Total and leave
   the field (it saves). Switch to Line Item, then back to Lump Sum. The Lump
   Sum save sends the new amount, and the Total field shows it. An amount typed
   but not saved (it failed the field's check) is not the one restored; the
   last saved one is.
2. A category whose saved lump sum is 0: switch to Line Item, then back to
   Lump Sum. The Lump Sum save sends 0, not the line item total.
3. A category that never had a lump sum: switching to Lump Sum saves the line
   item total, as today.
4. A category with a max of $100 whose line item total is over $100 and no
   saved lump sum: clicking Lump Sum sends no `UpdatePrimaryBudgetCategory`
   mutation, the category stays in Line Item, and "Total must be less than
   $100" shows once.
5. A category whose restored lump sum is over the max but whose line item
   total is under it: clicking Lump Sum saves the line item total.
6. A category whose restored lump sum and line item total are both over the
   max: clicking Lump Sum saves nothing, the category stays in Line Item, and
   the max message shows once.
7. After a failed click, the message goes away on the next click that saves.
8. A category with a max where the amount is at or under the max (including
   exactly the max): clicking Lump Sum saves it as today.
9. Switching to Line Item still saves `directInput: null`.

Risky: no

## Questions for the BA

None.
