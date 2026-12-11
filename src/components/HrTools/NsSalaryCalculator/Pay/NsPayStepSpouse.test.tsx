import React from 'react';
import { render, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SalaryRequestPayOption } from 'src/graphql/types.generated';
import {
  NsHcmLoaded,
  NsSalaryCalculatorTestWrapper,
  NsSalaryCalculatorTestWrapperProps,
  averyCalculations,
  jordanCalculations,
} from '../NsSalaryCalculatorTestWrapper';
import { NsPayStep } from './NsPayStep';

const { Full, Partial, Delayed } = SalaryRequestPayOption;

const AVERY_QUESTION = 'How do you want to be paid while you raise support?';
const JORDAN_QUESTION =
  'How does Jordan want to be paid while you raise support?';
const ZERO_SALARY = 'Salary cannot be $0 unless you choose Delayed Payroll.';

const mutationSpy = jest.fn();

/** Household B unless the props say otherwise */
const renderPayStep = (props: NsSalaryCalculatorTestWrapperProps = {}) =>
  render(
    <NsSalaryCalculatorTestWrapper
      household="joining"
      onCall={mutationSpy}
      {...props}
    >
      <NsHcmLoaded />
      <NsPayStep />
    </NsSalaryCalculatorTestWrapper>,
  );

const choices = (group: HTMLElement) =>
  within(group)
    .getAllByRole('radio')
    .map((radio) => radio.closest('label')?.textContent);

/** The update variables for a save of these attributes */
const saved = (attributes: Record<string, unknown>) => ({
  input: { attributes: { id: 'ns-request-1', ...attributes } },
});

describe('NsPayStep for a joining spouse', () => {
  it('asks each joining person for their own pay choice', async () => {
    const { findByText, getByRole } = renderPayStep({
      request: { payOption: Partial, spousePayOption: Delayed },
    });
    await findByText('HCM loaded');

    const avery = getByRole('radiogroup', { name: AVERY_QUESTION });
    const jordan = getByRole('radiogroup', { name: JORDAN_QUESTION });
    expect(
      within(avery).getByRole('radio', { name: /^Partial Pay/ }),
    ).toBeChecked();
    expect(
      within(jordan).getByRole('radio', { name: /^Delayed Payroll/ }),
    ).toBeChecked();
  });

  it.each(['single', 'senior'] as const)(
    'asks only the user in a %s household',
    async (household) => {
      const { findByText, getAllByRole } = renderPayStep({ household });
      await findByText('HCM loaded');

      expect(getAllByRole('radiogroup')).toHaveLength(1);
      expect(getAllByRole('radiogroup')[0]).toHaveAccessibleName(
        AVERY_QUESTION,
      );
    },
  );

  it('leaves out Delayed Payroll only for the person Cru hired before', async () => {
    const { findByText, getByRole } = renderPayStep({
      request: { spousePreviouslyHired: true },
    });
    await findByText('HCM loaded');

    const avery = getByRole('radiogroup', { name: AVERY_QUESTION });
    const jordan = getByRole('radiogroup', { name: JORDAN_QUESTION });
    expect(choices(avery)).toHaveLength(3);
    expect(choices(jordan)).toHaveLength(2);
    expect(
      within(jordan).queryByRole('radio', { name: /^Delayed Payroll/ }),
    ).not.toBeInTheDocument();
  });

  it("saves the spouse's choice as their own", async () => {
    const { findByText, getByRole } = renderPayStep();
    await findByText('HCM loaded');

    userEvent.click(
      within(getByRole('radiogroup', { name: JORDAN_QUESTION })).getByRole(
        'radio',
        { name: /^Partial Pay/ },
      ),
    );

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation(
        'UpdateNsSalaryCalculation',
        saved({ spousePayOption: Partial }),
      ),
    );
    expect(mutationSpy).not.toHaveGraphqlOperation(
      'UpdateNsSalaryCalculation',
      { input: { attributes: { payOption: Partial } } },
    );
  });

  it('keeps the pay start date when only one person picks Delayed Payroll', async () => {
    const { findByText, getByRole } = renderPayStep();
    await findByText('HCM loaded');

    userEvent.click(
      within(getByRole('radiogroup', { name: JORDAN_QUESTION })).getByRole(
        'radio',
        { name: /^Delayed Payroll/ },
      ),
    );

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation(
        'UpdateNsSalaryCalculation',
        saved({ spousePayOption: Delayed }),
      ),
    );
    expect(mutationSpy).not.toHaveGraphqlOperation(
      'UpdateNsSalaryCalculation',
      { input: { attributes: { effectiveDate: null } } },
    );
  });

  it('clears the pay start date when the last person picks Delayed Payroll', async () => {
    const { findByText, getByRole } = renderPayStep({
      request: { payOption: Delayed },
    });
    await findByText('HCM loaded');

    userEvent.click(
      within(getByRole('radiogroup', { name: JORDAN_QUESTION })).getByRole(
        'radio',
        { name: /^Delayed Payroll/ },
      ),
    );

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation(
        'UpdateNsSalaryCalculation',
        saved({ spousePayOption: Delayed, effectiveDate: null }),
      ),
    );
  });

  it('shows the pay start date unless everyone picked Delayed Payroll', async () => {
    const mixed = renderPayStep({
      request: { payOption: Delayed, spousePayOption: Full },
    });
    await mixed.findByText('HCM loaded');
    expect(
      mixed.getByRole('combobox', { name: 'Pay start date' }),
    ).toBeInTheDocument();
    mixed.unmount();

    const allDelayed = renderPayStep({
      request: {
        payOption: Delayed,
        spousePayOption: Delayed,
        effectiveDate: null,
      },
    });
    await allDelayed.findByText('HCM loaded');
    expect(
      allDelayed.queryByRole('combobox', { name: 'Pay start date' }),
    ).not.toBeInTheDocument();
  });

  it('shows a partial salary input only for a person who picked Partial Pay', async () => {
    const { findByText, getByRole, queryByRole, getAllByRole } = renderPayStep({
      request: { payOption: Partial, spousePayOption: Full },
    });
    await findByText('HCM loaded');

    expect(
      getByRole('spinbutton', { name: "Avery's partial salary (line 16)" }),
    ).toBeInTheDocument();
    expect(
      queryByRole('spinbutton', { name: "Jordan's partial salary (line 16)" }),
    ).not.toBeInTheDocument();
    // Jordan's Full Pay gross is still shown, under Jordan's own choice
    const gross = getAllByRole('row', {
      name: /Yearly gross salary to be sent/,
    });
    expect(gross.map((row) => row.textContent)).toContain(
      'Yearly gross salary to be sent$40,667',
    );
  });

  it("sends the spouse's partial salary from the spouse's input", async () => {
    const { findByText, getByRole } = renderPayStep({
      request: { payOption: Full, spousePayOption: Partial },
    });
    await findByText('HCM loaded');

    const input = getByRole('spinbutton', {
      name: "Jordan's partial salary (line 16)",
    });
    userEvent.type(input, '10000');
    userEvent.tab();

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation(
        'UpdateNsSalaryCalculation',
        saved({ spousePartialSalary: 10000 }),
      ),
    );
  });

  it("shows the $0 salary error only while that person isn't Delayed", async () => {
    const jordanZero = { ...jordanCalculations, salary: 0 };
    const delayed = renderPayStep({
      request: {
        spousePayOption: Delayed,
        spouseNewStaffCalculations: jordanZero,
      },
    });
    await delayed.findByText('HCM loaded');
    expect(delayed.queryByText(ZERO_SALARY)).not.toBeInTheDocument();
    delayed.unmount();

    const paid = renderPayStep({
      request: {
        payOption: Delayed,
        newStaffCalculations: averyCalculations,
        spousePayOption: Full,
        spouseNewStaffCalculations: jordanZero,
      },
    });
    await paid.findByText('HCM loaded');
    expect(await paid.findByText(ZERO_SALARY)).toBeInTheDocument();
  });
});
