import { StatusEnum } from 'src/graphql/types.generated';
import { calculateSolidMonthlySupport } from './monthlyEquivalents';
import { buildContact, monthly } from './monthlyEquivalents.mock';

describe('calculateSolidMonthlySupport', () => {
  it('adds up every contact', () => {
    const contacts = [
      buildContact({ gifts: [0, ...monthly(100, 12)] }),
      buildContact({
        pledgeAmount: 1200,
        pledgeFrequency: '12.0',
        gifts: [0, 1200],
      }),
      buildContact({ gifts: [0, ...monthly(100, 9), 0, 0, 0] }),
      buildContact({
        status: StatusEnum.PartnerPray,
        gifts: [0, ...monthly(100, 12)],
      }),
    ];

    // $100 + $100 + $75 (missed 3 months) + $0 (not a financial partner)
    expect(calculateSolidMonthlySupport(contacts, 'USD')).toEqual({
      amount: 275,
      unconvertedPartners: [],
    });
  });

  // mpdx_api's AccountList::SolidMonthlySupport spec ("matches the web export on the
  // parity fixture") has the same five partners and the same total. Change both together.
  it('totals $325 on the parity fixture', () => {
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

    // $100 + $75 + $25 + $100 + $25
    expect(calculateSolidMonthlySupport(contacts, 'USD')).toEqual({
      amount: 325,
      unconvertedPartners: [],
    });
  });

  // mpdx_api's AccountList::SolidMonthlySupport spec has the same refund fixture and total.
  it('counts a partner whose refunds outweigh their gifts as $0, not less', () => {
    const contacts = [
      buildContact({ name: 'Steady', gifts: [0, ...monthly(100, 12)] }),
      buildContact({ name: 'Refunded', gifts: [0, 0, 0, [-400], 0, 0, 100] }),
    ];

    expect(calculateSolidMonthlySupport(contacts, 'USD')).toEqual({
      amount: 100,
      unconvertedPartners: [],
    });
  });

  it('is 0 with no contacts', () => {
    expect(calculateSolidMonthlySupport([], 'USD')).toEqual({
      amount: 0,
      unconvertedPartners: [],
    });
  });

  // MPDX-10193 review #9: a commitment currency none of the partner's gifts were in
  it("converts a commitment at the rate other partners' gifts in that currency got", () => {
    const contacts = [
      buildContact({
        name: 'Gives USD',
        pledgeCurrency: 'CAD',
        gifts: [0, ...monthly(100, 12)],
      }),
      buildContact({
        name: 'Gives CAD',
        pledgeCurrency: 'CAD',
        giftCurrency: 'CAD',
        rate: 0.75,
        gifts: [0, ...monthly(100, 12)],
      }),
    ];

    // Both commit CAD $100 a month, which is USD $75
    expect(calculateSolidMonthlySupport(contacts, 'USD')).toEqual({
      amount: 150,
      unconvertedPartners: [],
    });
  });

  it('names the partners whose commitment currency has no rate on the report', () => {
    const contacts = [
      buildContact({
        name: 'Gives USD',
        pledgeCurrency: 'CAD',
        gifts: [0, ...monthly(100, 12)],
      }),
      buildContact({ name: 'Steady', gifts: [0, ...monthly(100, 12)] }),
    ];

    expect(calculateSolidMonthlySupport(contacts, 'USD')).toEqual({
      amount: 100,
      unconvertedPartners: ['Gives USD'],
    });
  });

  it('names a partner whose commitment currency has no rate even when they missed months', () => {
    const contacts = [
      buildContact({
        name: 'Missed months',
        pledgeCurrency: 'CAD',
        gifts: [0, ...monthly(100, 9), 0, 0, 0],
      }),
    ];

    expect(calculateSolidMonthlySupport(contacts, 'USD')).toEqual({
      amount: 0,
      unconvertedPartners: ['Missed months'],
    });
  });
});
