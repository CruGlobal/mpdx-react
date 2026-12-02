# Solid Monthly Support: plain 12-month average, no missed-months rule

Date: 2026-12-02
Ticket: [MPDX-10439](https://jira.cru.org/browse/MPDX-10439)
Branch: `MPDX-10439-solid-support-no-missed-months`

## Why

The 14 Month Report's CSV export starts with a Solid Monthly Support row for each
currency table. Today (MPDX-10193) a partner who gives monthly or more often and
missed more than 2 of the last 12 months counts as $0. An empty month next to a
doubled month counts as given, so a gift that slipped across a month end does not
count as a miss.

Marc Woodruff, 12/2: "I would like it to be the average of the last 12 months for a
partner. Even if they have missed months." A brand-new partner counts low at first
(for example $100 a month for 3 months counts as $25), and that is OK: staff and
coaches can edit the New Staff goal's line 17 amount.

mpdx_api's `AccountList::SolidMonthlySupport` (New Staff goal line 17) must give the
same total as this row. It changes the same way in its own PR under the same ticket.

## In scope

- `src/components/Reports/FourteenMonthReports/monthlyEquivalents.ts`: drop the
  missed-months rule and the month-end slip logic that only exists for it.
- Every financial partner with a commitment amount and frequency counts at their
  average gift over the 12 full months before the current month (or over their
  commitment frequency when it is longer than 12 months), capped at their commitment.
- A partner whose commitment currency cannot be converted is still counted at $0 and
  named on the row, now whether or not they missed months.
- Tests: remove the missed-months and slip tests, update the ones whose answer
  changes, and add one parity fixture whose total the mpdx_api spec repeats.

## Out of scope

- How each part is worked out: the current month and gifts before the window are
  still left out, gifts above the commitment are still left out, commitments are
  still converted the same way, and non-financial partners and partners with no
  commitment amount or frequency still count $0.
- The report's on-screen table and its other columns.
- Any label or note in the export about how the number is worked out.
- The mpdx_api change (its own PR, stacked on the held NSO branch).

## Acceptance criteria

1. A monthly partner who gave their full commitment in all 12 months counts at their
   commitment ($100 commitment, $100 a month: $100).
2. A monthly partner who missed 3 or more of the 12 months counts at their 12-month
   average, not $0 ($100 commitment, gave $100 in 9 months: $75).
3. A monthly partner who started giving recently counts at their total over 12, not
   $0 ($100 commitment, gave $100 in each of the last 3 months: $25).
4. A weekly partner who stopped giving months ago counts at their 12-month average,
   not $0.
5. A partner who gave nothing in the 12 months counts $0.
6. The average is still capped at the commitment ($25 commitment, gave $50 in 11 of
   the 12 months: $25). A month-end slip (one empty month, then a doubled month) no
   longer changes the answer: it is just part of the average.
7. Quarterly and annual partners still count at their monthly equivalent ($300 a
   quarter given 4 times: $100; $1,200 a year given once: $100).
8. A partner whose commitment currency has no rate on the report, and who missed
   more than 2 months, is now named among the partners Solid Monthly Support could
   not convert, and counts $0.
9. Parity fixture: these five partners on one report give a Solid Monthly Support
   of $325, and the mpdx_api spec has the same fixture with the same total:
   - $100 a month, gave $100 in all 12 months: $100
   - $100 a month, gave $100 in 9 months: $75
   - $100 a month, gave $100 in the last 3 months only: $25
   - $300 a quarter, gave $300 four times: $100
   - $25 a month, gave $50 in 11 months: $25
10. The CSV export's Solid Monthly Support row shows the new total (the row's place,
    label and currency do not change).

Risky: no

## Questions for the BA

None. Marc answered the open question on 12/2 (see Why).
