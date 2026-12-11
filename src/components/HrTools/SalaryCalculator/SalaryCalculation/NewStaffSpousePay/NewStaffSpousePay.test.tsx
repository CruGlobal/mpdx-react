import { RenderResult, render, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AutosaveForm } from 'src/components/Shared/Autosave/AutosaveForm';
import { SalaryRequestPayOption } from 'src/graphql/types.generated';
import {
  HcmLoaded,
  SalaryCalculatorTestWrapper,
  SalaryCalculatorTestWrapperProps,
  SalaryRequestMock,
} from '../../SalaryCalculatorTestWrapper';
import { StepNavigation } from '../../StepNavigation/StepNavigation';
import { NewStaffSpousePay } from './NewStaffSpousePay';

const { Full, Partial, Delayed } = SalaryRequestPayOption;

const notHiredYet = {
  payOptions: [Full, Partial, Delayed],
  payOption: Full,
  delayedPayroll: false,
  previouslyHiredRequired: true,
  fullSalary: 42000,
  salary: 42000,
};

// Every answer the form asks for is in, so Continue starts enabled
const answered: SalaryRequestMock = {
  newStaffSpouse: notHiredYet,
  spousePayOption: Full,
  spousePreviouslyHired: false,
  spousePartialSalary: null,
};

interface TestComponentProps extends SalaryCalculatorTestWrapperProps {
  salaryRequest?: SalaryRequestMock;
}

const TestComponent: React.FC<TestComponentProps> = ({
  salaryRequest = answered,
  ...props
}) => (
  <SalaryCalculatorTestWrapper
    salaryRequestMock={salaryRequest}
    hcmSpouse={{ salaryRequestEligible: false }}
    {...props}
  >
    <HcmLoaded />
    <AutosaveForm>
      <NewStaffSpousePay />
      <StepNavigation />
    </AutosaveForm>
  </SalaryCalculatorTestWrapper>
);

const payQuestion = /How will your spouse be paid/;
const hiredQuestion = 'Has Cru hired your spouse before?';

const updateAttributes = (onCall: jest.Mock) =>
  onCall.mock.calls
    .map(([{ operation }]) => operation)
    .filter(({ operationName }) => operationName === 'UpdateSalaryCalculation')
    .map(({ variables }) => variables.input.attributes);

// Continue starts disabled until the form's fields report in, so a disabled check right after
// render proves nothing. Wait long enough for a valid form to enable it.
const expectContinueStaysDisabled = async (
  getByRole: RenderResult['getByRole'],
) => {
  await expect(
    waitFor(
      () => expect(getByRole('button', { name: 'Continue' })).toBeEnabled(),
      { timeout: 1000 },
    ),
  ).rejects.toThrow();
};

describe('NewStaffSpousePay', () => {
  it('renders nothing without a new staff spouse', async () => {
    const { findByText, queryByRole } = render(
      <TestComponent salaryRequest={{ newStaffSpouse: null }} />,
    );

    await findByText('HCM loaded');
    expect(
      queryByRole('radiogroup', { name: payQuestion }),
    ).not.toBeInTheDocument();
  });

  it('checks the stored choice', async () => {
    const { findByRole } = render(
      <TestComponent
        salaryRequest={{
          ...answered,
          newStaffSpouse: { ...notHiredYet, payOption: Partial },
          spousePayOption: Partial,
          spousePartialSalary: 20000,
        }}
      />,
    );

    expect(await findByRole('radio', { name: /Partial Pay/ })).toBeChecked();
  });

  it('asks for the partial amount only on Partial Pay', async () => {
    const { findByRole, queryByRole, rerender } = render(<TestComponent />);

    expect(await findByRole('radio', { name: /Full Pay/ })).toBeChecked();
    expect(
      queryByRole('textbox', { name: /partial salary/i }),
    ).not.toBeInTheDocument();

    rerender(
      <TestComponent
        salaryRequest={{ ...answered, spousePayOption: Partial }}
      />,
    );
    expect(
      await findByRole('textbox', { name: /partial salary/i }),
    ).toBeInTheDocument();
  });

  it('saves the pay choice without a spouse salary', async () => {
    const onCall = jest.fn();
    const { findByRole } = render(<TestComponent onCall={onCall} />);

    userEvent.click(await findByRole('radio', { name: /Partial Pay/ }));

    await waitFor(() =>
      expect(onCall).toHaveGraphqlOperation('UpdateSalaryCalculation', {
        input: { attributes: { spousePayOption: Partial } },
      }),
    );
    updateAttributes(onCall).forEach((attributes) =>
      expect(attributes).not.toHaveProperty('spouseSalary'),
    );
  });

  it('keeps a Full Pay choice when the hired-before answer becomes yes', async () => {
    const onCall = jest.fn();
    const { findByRole } = render(<TestComponent onCall={onCall} />);

    const question = await findByRole('radiogroup', { name: hiredQuestion });
    userEvent.click(within(question).getByRole('radio', { name: 'Yes' }));

    await waitFor(() =>
      expect(onCall).toHaveGraphqlOperation('UpdateSalaryCalculation', {
        input: { attributes: { spousePreviouslyHired: true } },
      }),
    );
    expect(updateAttributes(onCall)[0]).not.toHaveProperty('spousePayOption');
  });

  it('treats a stored Delayed Payroll choice as no choice once Cru hired the spouse before', async () => {
    const { findByRole, getByText, getByRole } = render(
      <TestComponent
        salaryRequest={{
          ...answered,
          newStaffSpouse: { ...notHiredYet, payOption: Delayed },
          spousePayOption: Delayed,
          spousePreviouslyHired: true,
        }}
      />,
    );

    expect(
      await findByRole('radio', { name: /Delayed Payroll/ }),
    ).toBeDisabled();
    expect(
      getByText('Choose how your spouse will be paid.'),
    ).toBeInTheDocument();
    await expectContinueStaysDisabled(getByRole);
  });

  it('explains Delayed Payroll the senior chose and still lets them change it', async () => {
    const { findByRole, getByRole } = render(
      <TestComponent
        salaryRequest={{
          ...answered,
          newStaffSpouse: {
            ...notHiredYet,
            payOption: Delayed,
            delayedPayroll: true,
            salary: 0,
          },
          spousePayOption: Delayed,
          spouseCalculations: null,
          calculations: { combinedCap: 85000 },
        }}
      />,
    );

    expect(await findByRole('alert')).toHaveTextContent(
      'paid $0 until HR hires them',
    );
    expect(getByRole('alert')).toHaveTextContent('$85,000.00');
    expect(getByRole('radio', { name: /Delayed Payroll/ })).toBeChecked();
    expect(getByRole('radio', { name: /Full Pay/ })).toBeEnabled();
    expect(getByRole('radio', { name: /Partial Pay/ })).toBeEnabled();
  });

  it('locks Delayed Payroll set by HR and tells the senior how to come off it', async () => {
    const { findByRole, getByRole } = render(
      <TestComponent
        salaryRequest={{
          newStaffSpouse: {
            ...notHiredYet,
            payOptions: [Delayed],
            payOption: Delayed,
            delayedPayroll: true,
            previouslyHiredRequired: false,
            salary: 0,
          },
          spousePayOption: null,
          spouseCalculations: null,
        }}
      />,
    );

    expect(await findByRole('alert')).toHaveTextContent('HR@cru.org');
    expect(getByRole('radio', { name: /Delayed Payroll/ })).toBeChecked();
    expect(getByRole('radio', { name: /Delayed Payroll/ })).toBeDisabled();
    await waitFor(() =>
      expect(getByRole('button', { name: 'Continue' })).toBeEnabled(),
    );
  });

  it('shows the choices read-only in view mode', async () => {
    const { findByRole, getByRole, queryByText } = render(
      <TestComponent
        editing={false}
        salaryRequest={{ ...answered, spousePayOption: null }}
      />,
    );

    expect(await findByRole('radio', { name: /Full Pay/ })).toBeDisabled();
    const question = getByRole('radiogroup', { name: hiredQuestion });
    expect(within(question).getByRole('radio', { name: 'Yes' })).toBeDisabled();
    expect(
      queryByText('Choose how your spouse will be paid.'),
    ).not.toBeInTheDocument();
  });

  describe('AC12: Continue waits for the spouse’s answers', () => {
    it('is enabled once every answer is in', async () => {
      const { findByRole } = render(<TestComponent />);

      await findByRole('radio', { name: /Full Pay/ });
      await waitFor(async () =>
        expect(await findByRole('button', { name: 'Continue' })).toBeEnabled(),
      );
    });

    it('is disabled without a pay choice', async () => {
      const { findByRole, getByText, getByRole } = render(
        <TestComponent
          salaryRequest={{ ...answered, spousePayOption: null }}
        />,
      );

      await findByRole('radio', { name: /Full Pay/ });
      await expectContinueStaysDisabled(getByRole);
      expect(
        getByText('Choose how your spouse will be paid.'),
      ).toBeInTheDocument();
    });

    it('is disabled until the hired-before question is answered', async () => {
      const { findByRole, getByRole } = render(
        <TestComponent
          salaryRequest={{ ...answered, spousePreviouslyHired: null }}
        />,
      );

      const question = await findByRole('radiogroup', { name: hiredQuestion });
      expect(
        within(question).getByRole('radio', { name: 'Yes' }),
      ).not.toBeChecked();
      expect(
        within(question).getByRole('radio', { name: 'No' }),
      ).not.toBeChecked();
      await expectContinueStaysDisabled(getByRole);
    });

    it('does not wait for the hired-before answer when it is not asked', async () => {
      const { findByRole, queryByRole } = render(
        <TestComponent
          salaryRequest={{
            ...answered,
            newStaffSpouse: {
              ...notHiredYet,
              payOptions: [Full, Partial],
              previouslyHiredRequired: false,
            },
            spousePreviouslyHired: null,
          }}
        />,
      );

      await findByRole('radio', { name: /Full Pay/ });
      expect(
        queryByRole('radiogroup', { name: hiredQuestion }),
      ).not.toBeInTheDocument();
      await waitFor(async () =>
        expect(await findByRole('button', { name: 'Continue' })).toBeEnabled(),
      );
    });

    it('is disabled on Partial Pay until the amount is in, and shows the field’s error', async () => {
      const { findByRole, findByText, getByRole } = render(
        <TestComponent
          salaryRequest={{ ...answered, spousePayOption: Partial }}
        />,
      );

      const field = await findByRole('textbox', { name: /partial salary/i });
      await expectContinueStaysDisabled(getByRole);

      userEvent.click(field);
      userEvent.tab();
      expect(
        await findByText(/Partial salary is required/i),
      ).toBeInTheDocument();
    });

    describe('each field shows its own error', () => {
      const hiredError = 'Answer whether Cru has hired your spouse before.';
      const payError = 'Choose how your spouse will be paid.';

      it('marks the unanswered hired-before question and clears it once answered', async () => {
        const { findByRole, getByRole, getByText, queryByText, rerender } =
          render(
            <TestComponent
              salaryRequest={{ ...answered, spousePreviouslyHired: null }}
            />,
          );

        const question = await findByRole('radiogroup', {
          name: hiredQuestion,
        });
        expect(getByText(hiredError)).toBeInTheDocument();
        expect(question).toHaveAccessibleDescription(hiredError);
        expect(getByText(hiredQuestion)).toHaveClass('Mui-error');

        rerender(<TestComponent />);
        await waitFor(() =>
          expect(
            within(getByRole('radiogroup', { name: hiredQuestion })).getByRole(
              'radio',
              { name: 'No' },
            ),
          ).toBeChecked(),
        );
        expect(queryByText(hiredError)).not.toBeInTheDocument();
        expect(
          getByRole('radiogroup', { name: hiredQuestion }),
        ).not.toHaveAttribute('aria-describedby');
        expect(getByText(hiredQuestion)).not.toHaveClass('Mui-error');
      });

      it('does not mark the unanswered hired-before question in view mode', async () => {
        const { findByRole, getByText, queryByText } = render(
          <TestComponent
            editing={false}
            salaryRequest={{ ...answered, spousePreviouslyHired: null }}
          />,
        );

        const question = await findByRole('radiogroup', {
          name: hiredQuestion,
        });
        expect(queryByText(hiredError)).not.toBeInTheDocument();
        expect(question).not.toHaveAttribute('aria-describedby');
        expect(getByText(hiredQuestion)).not.toHaveClass('Mui-error');
      });

      it('describes the pay question by its error until a choice is in', async () => {
        const { findByRole, getByRole, queryByText, rerender } = render(
          <TestComponent
            salaryRequest={{ ...answered, spousePayOption: null }}
          />,
        );

        expect(
          await findByRole('radiogroup', { name: payQuestion }),
        ).toHaveAccessibleDescription(payError);

        rerender(<TestComponent />);
        await waitFor(() =>
          expect(getByRole('radio', { name: /Full Pay/ })).toBeChecked(),
        );
        expect(queryByText(payError)).not.toBeInTheDocument();
        expect(
          getByRole('radiogroup', { name: payQuestion }),
        ).not.toHaveAttribute('aria-describedby');
      });
    });

    it('stays enabled for an ordinary couple', async () => {
      const { findByRole } = render(
        <TestComponent
          salaryRequest={{ newStaffSpouse: null }}
          hcmSpouse={{ salaryRequestEligible: true }}
        />,
      );

      await waitFor(async () =>
        expect(await findByRole('button', { name: 'Continue' })).toBeEnabled(),
      );
    });
  });
});
