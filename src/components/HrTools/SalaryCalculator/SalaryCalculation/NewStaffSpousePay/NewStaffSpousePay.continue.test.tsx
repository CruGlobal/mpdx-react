import { render, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  Full,
  Partial,
  TestComponent,
  answered,
  expectContinueStaysDisabled,
  focusChoice,
  hiredQuestion,
  leaveGroup,
  notHiredYet,
  payQuestion,
} from './newStaffSpousePayTestUtils';

describe('NewStaffSpousePay', () => {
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
      leaveGroup(getByRole('radiogroup', { name: payQuestion }));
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

      it('waits to mark the unanswered questions until the senior leaves them', async () => {
        const { findByRole, getByRole, queryByText } = render(
          <TestComponent
            salaryRequest={{
              ...answered,
              spousePreviouslyHired: null,
              spousePayOption: null,
            }}
          />,
        );

        const question = await findByRole('radiogroup', {
          name: hiredQuestion,
        });
        expect(queryByText(hiredError)).not.toBeInTheDocument();
        expect(queryByText(payError)).not.toBeInTheDocument();
        expect(question).not.toHaveAttribute('aria-describedby');
        expect(
          getByRole('radiogroup', { name: payQuestion }),
        ).not.toHaveAttribute('aria-describedby');
        await expectContinueStaysDisabled(getByRole);
      });

      it('does not mark a question while focus moves between its own choices', async () => {
        const { findByRole, getByRole, queryByText } = render(
          <TestComponent
            salaryRequest={{
              ...answered,
              spousePreviouslyHired: null,
              spousePayOption: null,
            }}
          />,
        );

        const question = await findByRole('radiogroup', {
          name: hiredQuestion,
        });
        focusChoice(question, 'Yes');
        focusChoice(question, 'No');
        expect(queryByText(hiredError)).not.toBeInTheDocument();

        const payGroup = getByRole('radiogroup', { name: payQuestion });
        focusChoice(payGroup, /Full Pay/);
        focusChoice(payGroup, /Partial Pay/);
        expect(queryByText(payError)).not.toBeInTheDocument();
      });

      it('marks the unanswered hired-before question once left and clears it once answered', async () => {
        const { findByRole, getByText, queryByText } = render(
          <TestComponent
            salaryRequest={{ ...answered, spousePreviouslyHired: null }}
          />,
        );

        const question = await findByRole('radiogroup', {
          name: hiredQuestion,
        });
        leaveGroup(question);
        expect(getByText(hiredError)).toBeInTheDocument();
        expect(question).toHaveAccessibleDescription(hiredError);
        expect(getByText(hiredQuestion)).toHaveClass('Mui-error');

        // The save's optimistic response answers it in place, with no remount to reset it
        userEvent.click(within(question).getByRole('radio', { name: 'No' }));
        expect(queryByText(hiredError)).not.toBeInTheDocument();
        expect(question).not.toHaveAttribute('aria-describedby');
        expect(getByText(hiredQuestion)).not.toHaveClass('Mui-error');
      });

      it('does not mark the unanswered hired-before question in view mode', async () => {
        const { findByRole, getByText, queryByText } = render(
          <TestComponent
            editing={false}
            salaryRequest={{ ...answered, spousePreviouslyHired: null }}
          />,
        );

        // The choices are disabled, so the senior can't tab into the question to leave it
        const question = await findByRole('radiogroup', {
          name: hiredQuestion,
        });
        expect(
          within(question).getByRole('radio', { name: 'Yes' }),
        ).toBeDisabled();
        expect(queryByText(hiredError)).not.toBeInTheDocument();
        expect(question).not.toHaveAttribute('aria-describedby');
        expect(getByText(hiredQuestion)).not.toHaveClass('Mui-error');
      });

      it('describes the left pay question by its error until a choice is in', async () => {
        const { findByRole, queryByText } = render(
          <TestComponent
            salaryRequest={{ ...answered, spousePayOption: null }}
          />,
        );

        const question = await findByRole('radiogroup', { name: payQuestion });
        leaveGroup(question);
        expect(question).toHaveAccessibleDescription(payError);

        userEvent.click(
          within(question).getByRole('radio', { name: /Full Pay/ }),
        );
        expect(queryByText(payError)).not.toBeInTheDocument();
        expect(question).not.toHaveAttribute('aria-describedby');
      });

      it('marks the pay question when the senior clicks away from it', async () => {
        const { findByRole, getByText } = render(
          <TestComponent
            salaryRequest={{ ...answered, spousePayOption: null }}
          />,
        );

        const question = await findByRole('radiogroup', { name: payQuestion });
        focusChoice(question, /Full Pay/);
        userEvent.click(document.body);
        expect(getByText(payError)).toBeInTheDocument();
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
