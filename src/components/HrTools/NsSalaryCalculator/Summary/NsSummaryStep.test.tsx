import React from 'react';
import { render, within } from '@testing-library/react';
import { getStyleAtWidth, phoneWidth } from '__tests__/util/styleAtWidth';
import { SalaryRequestPayOption } from 'src/graphql/types.generated';
import {
  NsHcmLoaded,
  NsSalaryCalculatorTestWrapper,
  NsSalaryCalculatorTestWrapperProps,
  hcmPerson,
} from '../NsSalaryCalculatorTestWrapper';
import { NsSummaryStep } from './NsSummaryStep';

const EACH_OF_YOU =
  'Has Cru ever hired each of you before, for example as an intern or part-time field staff?';
const JUST_YOU =
  'Has Cru ever hired you before, for example as an intern or part-time field staff?';

const renderSummary = (props: NsSalaryCalculatorTestWrapperProps = {}) =>
  render(
    <NsSalaryCalculatorTestWrapper {...props}>
      <NsHcmLoaded />
      <NsSummaryStep />
    </NsSalaryCalculatorTestWrapper>,
  );

const whiteSpace = (cell: HTMLElement) =>
  getStyleAtWidth(cell, 'white-space', phoneWidth);

/** The value cells of the row named by its label, one per joining person */
const rowValues = (row: HTMLElement) =>
  within(row)
    .getAllByRole('cell')
    .map((cell) => cell.textContent);

describe('NsSummaryStep', () => {
  it('lets text values wrap on phones so they are not cut off', async () => {
    const { findByText, findByRole } = renderSummary({
      request: { payOption: SalaryRequestPayOption.Delayed },
    });
    await findByText('HCM loaded');

    const noPay = await findByRole('cell', {
      name: 'No pay until you are fully hired',
    });
    const startDate = await findByRole('cell', {
      name: 'None, Delayed Payroll',
    });
    expect(whiteSpace(noPay)).not.toBe('nowrap');
    expect(whiteSpace(startDate)).not.toBe('nowrap');
  });

  it('keeps currency amounts on one line on phones', async () => {
    const { findByText, findByRole } = renderSummary({
      request: {
        payOption: SalaryRequestPayOption.Partial,
        partialSalary: 20000,
      },
    });
    await findByText('HCM loaded');

    expect(whiteSpace(await findByRole('cell', { name: '$20,000' }))).toBe(
      'nowrap',
    );
    expect(whiteSpace(await findByRole('cell', { name: '$56,115' }))).toBe(
      'nowrap',
    );
  });

  it('names a person without a preferred name by their first name', async () => {
    const { findByText, findByRole } = renderSummary({
      household: 'joining',
      hcm: [hcmPerson('Avery', null), hcmPerson('Jordan', null)],
    });
    await findByText('HCM loaded');

    expect(
      await findByRole('columnheader', { name: 'Avery' }),
    ).toBeInTheDocument();
    expect(
      await findByRole('columnheader', { name: 'Jordan' }),
    ).toBeInTheDocument();
  });

  it("shows each joining person's own answers", async () => {
    const { findByText, findByRole, getByRole } = renderSummary({
      household: 'joining',
      request: {
        previouslyHired: false,
        payOption: SalaryRequestPayOption.Partial,
        partialSalary: 20000,
        spousePreviouslyHired: true,
        spousePayOption: SalaryRequestPayOption.Full,
      },
    });
    await findByText('HCM loaded');

    expect(
      rowValues(
        await findByRole('row', { name: new RegExp(`^${EACH_OF_YOU}`) }),
      ),
    ).toEqual(['No', 'Yes']);
    expect(rowValues(getByRole('row', { name: /^Pay choice/ }))).toEqual([
      'Partial Pay',
      'Full Pay',
    ]);
    expect(
      rowValues(getByRole('row', { name: /^Partial salary \(line 16\)/ })),
    ).toEqual(['$20,000', '—']);
    expect(
      rowValues(getByRole('row', { name: /^Yearly gross salary to be sent/ })),
    ).toEqual(['$56,115', '$40,667']);
  });

  it('shows the pay start date unless everyone chose Delayed Payroll', async () => {
    const { findByText, getByRole } = renderSummary({
      household: 'joining',
      request: {
        payOption: SalaryRequestPayOption.Delayed,
        spousePayOption: SalaryRequestPayOption.Full,
      },
    });
    await findByText('HCM loaded');

    expect(
      rowValues(getByRole('row', { name: /^Yearly gross salary to be sent/ })),
    ).toEqual(['No pay until you are fully hired', '$40,667']);
    expect(
      rowValues(getByRole('row', { name: /^Pay start date/ })),
    ).not.toEqual(['None, Delayed Payroll']);
  });

  it('shows no pay start date when both chose Delayed Payroll', async () => {
    const { findByText, findByRole } = renderSummary({
      household: 'joining',
      request: {
        payOption: SalaryRequestPayOption.Delayed,
        spousePayOption: SalaryRequestPayOption.Delayed,
        effectiveDate: null,
      },
    });
    await findByText('HCM loaded');

    expect(
      await findByRole('cell', { name: 'None, Delayed Payroll' }),
    ).toBeInTheDocument();
  });

  it('asks about each joining person, even if HCM has no spouse', async () => {
    const { findByText, findByRole, queryByText } = renderSummary({
      household: 'joining',
      hcm: [hcmPerson('Avery')],
    });
    await findByText('HCM loaded');

    expect(
      await findByRole('rowheader', { name: EACH_OF_YOU }),
    ).toBeInTheDocument();
    expect(queryByText(JUST_YOU)).not.toBeInTheDocument();
  });

  it('asks only about the user when a senior staff spouse is in HCM', async () => {
    const { findByText, findByRole, queryByText } = renderSummary({
      household: 'senior',
    });
    await findByText('HCM loaded');

    expect(
      await findByRole('rowheader', { name: JUST_YOU }),
    ).toBeInTheDocument();
    expect(queryByText(EACH_OF_YOU)).not.toBeInTheDocument();
  });
});
