# MPDX-10438: NSO staff conference and account transfer amounts are the household's

## Why

In the second round of NSO UAT, Marc (BA) answered whether the staff conference
set-aside and the account transfers belong to the senior staff spouse or the
household: "Household. Most likely only the Senior Staff spouse puts money into
a biannual staff conference or gives to other staff from their staff account
but just in case I think household is best."

Today the questionnaire asks about the spouse by name ("How much does Jane set
aside..."), and Goal Settings shows both amounts in the per-person rows, with
the new staff member's name in their accessible name. Both should read as
household amounts.

The goal math does not change. The API (`NewStaffGoals::GoalCalculator`,
`staff_conference_transfer` and `account_transfers`) adds each amount once to
the household's monthly goal subtotal, on master and on the held NSO branches.
No API change.

## In scope

1. NSO MPD questionnaire, Financial Information step, senior-staff-spouse
   variant (`VariantQuestions`):
   - Staff conference question and help text ask about the household.
   - Account transfers question and help text ask about the household.
   - The info box's last sentence names only the salary, 403(b) and MHA
     questions as the ones to answer for the spouse.
2. NSO MPD questionnaire read-only Summary: the two labels say "Household".
3. NS Goal Calculator, Goal Settings, Financial Information section: the Staff
   Conference Transfer and Account Transfers rows move under the shared
   household column header.

## Out of scope

- The goal math and the API.
- MHA Amount and Advocacy rows on Goal Settings (they stay where they are).
- Any other questionnaire variant or question.
- Review Your Calculation, Presenting Your Goal and the PDF (their labels do
  not name a person).

## Wording

With the spouse's first name "Jane" (falls back to "your spouse" when blank, as
today):

| Where                       | Old                                                                                                             | New                                                                                                                         |
| --------------------------- | --------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Staff conference question   | How much does Jane set aside automatically each month for biannual staff conference?                            | How much does your household set aside automatically each month for biannual staff conference?                              |
| Staff conference help text  | Please enter zero if Jane does not have a monthly amount taken out of their staff account for staff conference. | Please enter zero if no one in your household has a monthly amount taken out of their staff account for staff conference.   |
| Account transfers question  | How much does Jane transfer in giving to other staff each month from their staff account?                       | How much does your household transfer in giving to other staff each month from your staff accounts?                         |
| Account transfers help text | Please enter zero if Jane does not transfer money from their staff account each month as giving to other staff. | Please enter zero if no one in your household transfers money from their staff account each month as giving to other staff. |
| Info box, last sentence     | Answer the questions below for Jane.                                                                            | Answer the salary, 403(b) and MHA questions below for Jane.                                                                 |
| Summary label               | Staff conference monthly set-aside                                                                              | Household staff conference monthly set-aside                                                                                |
| Summary label               | Monthly account transfers                                                                                       | Household monthly account transfers                                                                                         |

The info box's title and first sentence do not change.

## Goal Settings layout rules

- Staff Conference Transfer and Account Transfers render below the shared
  household header ("John (Joining) & Jane (Senior)"), in that order, before
  Geographic Location.
- MHA Amount and Advocacy stay above the shared header, under the per-person
  headers.
- Both moved rows keep the "Senior Staff Only" note and still show only when
  the spouse is senior staff (married, spouse not joining).
- Their accessible names are "Staff Conference Transfer" and "Account
  Transfers", with no person's name.
- What is saved for both fields does not change.

## Acceptance criteria

1. Senior-staff-spouse variant: the staff conference question reads "How much
   does your household set aside automatically each month for biannual staff
   conference?" and its help text reads "Please enter zero if no one in your
   household has a monthly amount taken out of their staff account for staff
   conference." The spouse's name does not appear in either.
2. Senior-staff-spouse variant: the account transfers question reads "How much
   does your household transfer in giving to other staff each month from your
   staff accounts?" and its help text reads "Please enter zero if no one in
   your household transfers money from their staff account each month as
   giving to other staff." The spouse's name does not appear in either.
3. Senior-staff-spouse variant: the info box reads "...Answer the salary,
   403(b) and MHA questions below for Jane." (spouse first name Jane), and
   "your spouse" in place of the name when the spouse's first name is blank.
   The salary, 403(b) and MHA questions still name the spouse.
4. Entering amounts in the two household questions still saves them to
   `staffConferenceTransfer` and `accountTransfers`.
5. Summary, senior-staff-spouse variant: the rows are labeled "Household staff
   conference monthly set-aside" and "Household monthly account transfers"
   and show the saved amounts as money.
6. Goal Settings, senior staff spouse: the Staff Conference Transfer and
   Account Transfers inputs come after the shared household header and before
   Geographic Location; MHA Amount and Advocacy come before the shared header.
7. Goal Settings, senior staff spouse: the two inputs' accessible names are
   exactly "Staff Conference Transfer" and "Account Transfers"; no input is
   named "Staff Conference Transfer — <name>" or "Account Transfers — <name>".
   Both rows still show "Senior Staff Only".
8. Goal Settings, not senior staff (single, or spouse joining): neither input
   shows.
9. Goal Settings: editing either input still updates the form value that is
   saved for that field.

Risky: no

## Questions for the BA

None. Marc answered "household" on 12/2/2026.
