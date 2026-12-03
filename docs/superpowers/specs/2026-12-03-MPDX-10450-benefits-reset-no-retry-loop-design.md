# MPDX-10450: Goal Calculator benefits plan reset retries forever when its save fails

Ticket: [MPDX-10450](https://jira.cru.org/browse/MPDX-10450)

## Why

On the Goal Calculator Information step, `InformationCategoryPersonalForm`
clears the saved benefits plan when it no longer fits the family size
(`saveField({ benefitsPlan: null })` in an effect). The save is optimistic:
the cache shows the plan as cleared right away. If the save fails, Apollo rolls
the optimistic update back, the plan comes back, the effect sees the same
plan that doesn't fit, and it starts the same save again. That loops for as
long as the server keeps failing. In a local test a failed save ran 42 times in
3 seconds, and every failure showed the user another error snackbar from the
global Apollo error link.

Found while building MPDX-10394 (mpdx-react#2343), which adds a
`.catch(() => {})` to that call but does not stop the loop.

## In scope

1. `InformationCategoryPersonalForm`'s benefits plan reset effect: try a given
   reset (this family size and this saved plan) once. If it fails, don't start
   it again on its own.
2. Catch the reset's rejection with the same comment MPDX-10394 uses, so the
   failed save doesn't also become an unhandled promise rejection. #2343 makes
   the same change on that line; whichever merges second takes the identical
   text.

## Out of scope

- `useSaveField` and its optimistic response: other callers keep today's
  behavior.
- What the error link shows.
- The other saves on this form (geographic location, SECA). #2343 covers them.

## Decided

- A failed reset is tried again only when something changes it: the family
  size or the saved plan changes, or the user leaves the step and comes back
  (the form mounts again). That is not a retry "on its own"; it's one save per
  user action, like any other field.
- A reset that succeeds clears the plan, so nothing is left to retry. If the
  user later picks a plan and changes the family size so it no longer fits, the
  reset runs again as it does today.

## Acceptance criteria

1. Goal with a saved plan that doesn't fit its family size, and the save fails:
   `UpdateGoalCalculation` with `benefitsPlan: null` is sent exactly once, even
   after the failure settles.
2. The failed reset leaves no unhandled promise rejection.
3. Same goal, and the save succeeds: the reset is sent once and the plan is
   cleared, as today.
4. A plan that fits the family size is never reset (no `benefitsPlan: null`
   save), as today.
5. Read-only goals and goals whose constants are loading or unavailable never
   reset the plan, as today.

Risky: no

## Questions for the BA

None.
