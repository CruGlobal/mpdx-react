import React from 'react';
import { render, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SalaryRequestPayOption } from 'src/graphql/types.generated';
import {
  NsHcmLoaded,
  NsSalaryCalculatorTestWrapper,
  NsSalaryCalculatorTestWrapperProps,
  hcmPerson,
} from '../NsSalaryCalculatorTestWrapper';
import { NsYourInformationStep } from './NsYourInformationStep';

const AVERY_QUESTION =
  'Has Cru ever hired you before, for example as an intern or part-time field staff?';
const JORDAN_QUESTION =
  'Has Cru ever hired Jordan before, for example as an intern or part-time field staff?';

const mutationSpy = jest.fn();

const renderStep = (props: NsSalaryCalculatorTestWrapperProps = {}) =>
  render(
    <NsSalaryCalculatorTestWrapper onCall={mutationSpy} {...props}>
      <NsHcmLoaded />
      <NsYourInformationStep />
    </NsSalaryCalculatorTestWrapper>,
  );

/** The update variables for a save of these attributes */
const saved = (attributes: Record<string, unknown>) => ({
  input: { attributes: { id: 'ns-request-1', ...attributes } },
});

describe('NsYourInformationStep', () => {
  it.each(['single', 'senior'] as const)(
    'asks only about the user in a %s household',
    async (household) => {
      const { findByText, getAllByRole } = renderStep({ household });
      await findByText('HCM loaded');

      const groups = getAllByRole('radiogroup');
      expect(groups).toHaveLength(1);
      expect(groups[0]).toHaveAccessibleName(AVERY_QUESTION);
    },
  );

  it('asks a joining spouse their own question', async () => {
    const { findByText, getByRole } = renderStep({
      household: 'joining',
      request: { previouslyHired: false, spousePreviouslyHired: true },
    });
    await findByText('HCM loaded');

    expect(
      within(getByRole('radiogroup', { name: AVERY_QUESTION })).getByRole(
        'radio',
        { name: 'No' },
      ),
    ).toBeChecked();
    expect(
      within(getByRole('radiogroup', { name: JORDAN_QUESTION })).getByRole(
        'radio',
        { name: 'Yes' },
      ),
    ).toBeChecked();
  });

  it("saves the spouse's answer as their own", async () => {
    const { findByText, getByRole } = renderStep({
      household: 'joining',
      request: { spousePreviouslyHired: null },
    });
    await findByText('HCM loaded');

    userEvent.click(
      within(getByRole('radiogroup', { name: JORDAN_QUESTION })).getByRole(
        'radio',
        { name: 'No' },
      ),
    );

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation(
        'UpdateNsSalaryCalculation',
        saved({ spousePreviouslyHired: false }),
      ),
    );
  });

  it("clears only the spouse's Delayed Payroll when the spouse was hired before", async () => {
    const { findByText, getByRole } = renderStep({
      household: 'joining',
      request: {
        payOption: SalaryRequestPayOption.Delayed,
        spousePayOption: SalaryRequestPayOption.Delayed,
      },
    });
    await findByText('HCM loaded');

    userEvent.click(
      within(getByRole('radiogroup', { name: JORDAN_QUESTION })).getByRole(
        'radio',
        { name: 'Yes' },
      ),
    );

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation(
        'UpdateNsSalaryCalculation',
        saved({ spousePreviouslyHired: true, spousePayOption: null }),
      ),
    );
    expect(mutationSpy).not.toHaveGraphqlOperation(
      'UpdateNsSalaryCalculation',
      { input: { attributes: { payOption: null } } },
    );
  });

  it('names the spouse "your spouse" when HCM has no spouse record', async () => {
    const { findByText, getByRole } = renderStep({
      household: 'joining',
      hcm: [hcmPerson('Avery')],
    });
    await findByText('HCM loaded');

    expect(
      getByRole('radiogroup', {
        name: 'Has Cru ever hired your spouse before, for example as an intern or part-time field staff?',
      }),
    ).toBeInTheDocument();
  });
});
