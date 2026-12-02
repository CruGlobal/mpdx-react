import { renderHook } from '@testing-library/react-hooks';
import { CurrencyTable } from 'src/components/Reports/FourteenMonthReports/FourteenMonthReport';
import { Contact } from 'src/components/Reports/FourteenMonthReports/Layout/Table/TableHead/TableHead';
import {
  buildContact,
  monthly,
} from 'src/components/Reports/FourteenMonthReports/monthlyEquivalents.mock';
import { useCsvData } from 'src/components/Reports/FourteenMonthReports/useCsvData';

// Gifts are newest first: index 0 is the current month, 1 through 12 are the
// 12 full months the average covers.

const exportRow = (contacts: Contact[], currency = 'USD') => {
  const table: CurrencyTable = {
    currency,
    orderedContacts: contacts,
    totals: [],
  };
  const { result } = renderHook(() => useCsvData([table]), {});
  return result.current[0];
};

const solidMonthlySupport = (contacts: Contact[]) => exportRow(contacts)[1];

describe('MPDX-10439 Solid Monthly Support is a plain 12-month average', () => {
  it('AC1: counts a partner who gave their commitment every month at their commitment', () => {
    expect(
      solidMonthlySupport([buildContact({ gifts: [0, ...monthly(100, 12)] })]),
    ).toBe(100);
  });

  it('AC2: counts a monthly partner who missed 3 months at their 12-month average', () => {
    const contact = buildContact({
      gifts: [0, ...monthly(100, 9), 0, 0, 0],
    });

    // $900 over 12 months
    expect(solidMonthlySupport([contact])).toBe(75);
  });

  it('AC2: counts a monthly partner who missed months scattered through the year', () => {
    const contact = buildContact({
      gifts: [0, 100, 0, 100, 0, 100, 0, 100, 0, 100, 0, 100, 0],
    });

    // $600 over 12 months
    expect(solidMonthlySupport([contact])).toBe(50);
  });

  it('AC3: counts a partner who started giving 3 months ago at their total over 12', () => {
    const contact = buildContact({ gifts: [0, ...monthly(100, 3)] });

    // $300 over 12 months
    expect(solidMonthlySupport([contact])).toBe(25);
  });

  it('AC3: counts a partner who gave only once, in the oldest month, at their total over 12', () => {
    const contact = buildContact({
      pledgeAmount: 120,
      gifts: [0, ...monthly(0, 11), 120],
    });

    // $120 over 12 months, with 11 months missed
    expect(solidMonthlySupport([contact])).toBe(10);
  });

  it('AC2: leaves the current month out of the average', () => {
    const contact = buildContact({
      gifts: [100, ...monthly(100, 9), 0, 0, 0],
    });

    // $900 over the 12 full months
    expect(solidMonthlySupport([contact])).toBe(75);
  });

  it('AC4: counts a weekly partner who stopped 3 months ago at their 12-month average', () => {
    const contact = buildContact({
      pledgeAmount: 25,
      pledgeFrequency: '0.23',
      gifts: [0, 0, 0, 0, ...monthly(108, 9)],
    });

    // $972 over 12 months, under the $109 commitment
    expect(solidMonthlySupport([contact])).toBe(81);
  });

  it('averages over the commitment frequency when it is longer than 12 months', () => {
    const contact = buildContact({
      pledgeAmount: 2400,
      pledgeFrequency: '24.0',
      gifts: [0, 0, 0, 1200],
    });

    // $1,200 over 24 months, under the $100 a month commitment
    expect(solidMonthlySupport([contact])).toBe(50);
  });

  it('AC5: counts a partner who gave nothing in the 12 months at 0', () => {
    const contact = buildContact({ gifts: [0, ...monthly(0, 12), 100] });

    expect(solidMonthlySupport([contact])).toBe(0);
  });

  it('AC6: still caps the average at the commitment', () => {
    const contact = buildContact({
      pledgeAmount: 25,
      gifts: [0, ...monthly(50, 11), 0],
    });

    expect(solidMonthlySupport([contact])).toBe(25);
  });

  it('AC6: averages a month-end slip with other missed months like any other gifts', () => {
    // One gift slipped from month 2 into month 1, and months 9 to 11 are empty
    const contact = buildContact({
      gifts: [0, 200, 0, ...monthly(100, 6), 0, 0, 0, 100],
    });

    // $900 over 12 months
    expect(solidMonthlySupport([contact])).toBe(75);
  });

  it('AC7: counts quarterly and annual partners at their monthly equivalent', () => {
    const quarterly = buildContact({
      name: 'Quarterly',
      pledgeAmount: 300,
      pledgeFrequency: '3.0',
      gifts: [0, 300, 0, 0, 300, 0, 0, 300, 0, 0, 300, 0, 0],
    });
    const annual = buildContact({
      name: 'Annual',
      pledgeAmount: 1200,
      pledgeFrequency: '12.0',
      gifts: [0, 0, 0, 0, 0, 0, 1200],
    });

    expect(solidMonthlySupport([quarterly])).toBe(100);
    expect(solidMonthlySupport([annual])).toBe(100);
  });

  it('AC8: names a partner with no rate for their commitment currency even when they missed months', () => {
    const contact = buildContact({
      name: 'Rivera, Ana',
      pledgeCurrency: 'EUR',
      gifts: [0, ...monthly(100, 9), 0, 0, 0],
    });

    expect(exportRow([contact])).toEqual([
      'Solid Monthly Support',
      0,
      'USD',
      'Not counted, no exchange rate for their commitment currency: Rivera, Ana',
    ]);
  });

  it('AC9 and AC10: the parity fixture totals $325 on the export row', () => {
    // mpdx_api's AccountList::SolidMonthlySupport spec has the same five partners
    const contacts = [
      buildContact({ name: 'Every month', gifts: [0, ...monthly(100, 12)] }),
      buildContact({
        name: 'Nine months',
        gifts: [0, ...monthly(100, 9), 0, 0, 0],
      }),
      buildContact({ name: 'New partner', gifts: [0, ...monthly(100, 3)] }),
      buildContact({
        name: 'Quarterly',
        pledgeAmount: 300,
        pledgeFrequency: '3.0',
        gifts: [0, 300, 0, 0, 300, 0, 0, 300, 0, 0, 300, 0, 0],
      }),
      buildContact({
        name: 'Over commitment',
        pledgeAmount: 25,
        gifts: [0, ...monthly(50, 11), 0],
      }),
    ];

    expect(exportRow(contacts)).toEqual(['Solid Monthly Support', 325, 'USD']);
  });
});
