import React from 'react';
import { render } from '@testing-library/react';
import { getStyleAtWidth, phoneWidth } from '__tests__/util/styleAtWidth';
import { SalaryRequestPayOption } from 'src/graphql/types.generated';
import {
  NsHcmLoaded,
  NsSalaryCalculatorTestWrapper,
  NsSalaryCalculatorTestWrapperProps,
  hcmPerson,
} from '../NsSalaryCalculatorTestWrapper';
import { NsSummaryStep } from './NsSummaryStep';

const YOU_OR_SPOUSE =
  'Has Cru ever hired you or your spouse before, for example as an intern or part-time field staff?';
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

  it('asks about the spouse when the spouse joins, even if HCM has no spouse', async () => {
    const { findByText, findByRole, queryByText } = renderSummary({
      household: 'joining',
      hcm: [hcmPerson('Avery')],
    });
    await findByText('HCM loaded');

    expect(
      await findByRole('rowheader', { name: YOU_OR_SPOUSE }),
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
    expect(queryByText(YOU_OR_SPOUSE)).not.toBeInTheDocument();
  });
});
