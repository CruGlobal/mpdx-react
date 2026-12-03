# MPDX-10451: two more HR tools saves leave unhandled promise rejections

Ticket: [MPDX-10451](https://jira.cru.org/browse/MPDX-10451)

## Why

When a save fails, the global Apollo error link (`src/lib/apollo/client.ts`)
already shows the user the error. Two more places start a save without
catching its promise, so the same failure also becomes an unhandled promise
rejection, which Datadog RUM counts as user frustration. MPDX-10394
(mpdx-react#2343), #2153 and the shared `useAutosave` hook (#2132) fixed the
same bug elsewhere with `.catch(() => {})` and a comment that the error link
already reports it. Found while building MPDX-10394.

## In scope

1. `src/components/Shared/Autosave/useAutosaveCheckbox.ts`: the `saveValue`
   call in `onChange`. This is the hook behind the Salary Calculator's
   `AutosaveCheckbox`.
2. `src/components/HrTools/AdditionalSalaryRequest/CompleteForm/Deduction/ElectionTypeQuestion.tsx`:
   the `saveField({ electionType403b: value })` call when the 403(b) choice
   changes.

3. `src/components/HrTools/AdditionalSalaryRequest/RequestPage/RequestPage.tsx`:
   `handleDiscard` awaits `handleDeleteRequest` with no catch, and
   `DirectionButtons` calls `handleDiscard()` without awaiting it. Added
   12/3 by Manager after the #2343 review found it (#2343 finding #4).

4. `src/components/HrTools/AdditionalSalaryRequest/MainPages/InProgress/InProgressDisplay.tsx`:
   the "Discard & Start Over" button calls `handleDeleteRequest` with no
   catch. Found by the build's checker while reviewing item 3 (same feature,
   same bug); folded in as a should-fix.

In all four, catch the rejection and do nothing else, with the same comment the
earlier fixes used. Catch at these call sites, not inside the shared save
functions, so other callers that await them still see a rejection.

## Out of scope

- Other saves that already catch, or that await inside a handler that catches.
- What the error link shows.
- Rolling back the checkbox's local checked state or the Formik value after a
  failed save. Today both keep the user's new choice on screen; that stays.

## Acceptance criteria

1. `useAutosaveCheckbox`: when `saveValue` rejects, checking or unchecking the
   box leaves no unhandled promise rejection.
2. `useAutosaveCheckbox` still calls `saveValue` with the new value when it
   differs from the saved value, and not when it matches, as today.
3. ASR 403(b) question: when `UpdateAdditionalSalaryRequest` fails, picking a
   different choice leaves no unhandled promise rejection.
4. ASR 403(b) question: picking a choice still sends
   `UpdateAdditionalSalaryRequest` with that `electionType403b`, as today.
5. ASR Discard: when deleting the request fails, confirming Discard leaves no
   unhandled promise rejection.
6. ASR Discard: confirming Discard still deletes the request
   (`handleDeleteRequest(requestId, false)`), as today.
7. ASR in-progress page: when deleting fails, "Discard & Start Over" leaves no
   unhandled promise rejection, and it still calls
   `handleDeleteRequest(requestId, false)`.

Risky: no

## Questions for the BA

None.
