import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApprovalProcessCard } from 'src/components/HrTools/SalaryCalculator/SalaryCalculation/ApprovalProcessCard/ApprovalProcessCard';
import { RequestedSalaryCard } from 'src/components/HrTools/SalaryCalculator/SalaryCalculation/RequestedSalaryCard/RequestedSalaryCard';
import { SalaryCalculatorTestWrapper } from 'src/components/HrTools/SalaryCalculator/SalaryCalculatorTestWrapper';
import { AutosaveForm } from 'src/components/Shared/Autosave/AutosaveForm';
import {
  ProgressiveApprovalTierEnum,
  ProgressiveApprovalTierReasonEnum,
} from 'src/graphql/types.generated';

const mutationSpy = jest.fn();

const TestComponent: React.FC = () => (
  <SalaryCalculatorTestWrapper
    salaryRequestMock={{
      salary: 50000,
      spouseSalary: 60000,
      calculations: {
        minimumRequiredSalary: 10002,
        minimumRequestedSalary: 10003,
        effectiveCap: 100000,
      },
      spouseCalculations: {
        minimumRequiredSalary: 20002,
        minimumRequestedSalary: 20003,
        effectiveCap: 100000,
      },
    }}
    hcmUser={{ currentSalary: { grossSalaryAmount: 10001 } }}
    hcmSpouse={{ currentSalary: { grossSalaryAmount: 20001 } }}
    onCall={mutationSpy}
  >
    <AutosaveForm>
      <RequestedSalaryCard />
    </AutosaveForm>
  </SalaryCalculatorTestWrapper>
);

const findLoadedBox = async (
  findByRole: ReturnType<typeof render>['findByRole'],
  name: string,
  value: string,
) => {
  const box = (await findByRole('textbox', { name })) as HTMLInputElement;
  await waitFor(() => expect(box).toHaveValue(value));
  return box;
};

const expectWholeValueSelected = (box: HTMLInputElement) => {
  expect(box.selectionStart).toBe(0);
  expect(box.selectionEnd).toBe(box.value.length);
};

describe('MPDX-10471 requested salary selects on one click', () => {
  beforeEach(() => {
    mutationSpy.mockClear();
  });

  it('1. one click into the requested salary box selects the whole amount', async () => {
    const { findByRole } = render(<TestComponent />);
    const box = await findLoadedBox(findByRole, 'Requested salary', '50000');

    userEvent.click(box);

    expect(box).toHaveFocus();
    expectWholeValueSelected(box);
  });

  it('2. after the click, typing 250 leaves 250 in the box', async () => {
    const { findByRole } = render(<TestComponent />);
    const box = await findLoadedBox(findByRole, 'Requested salary', '50000');

    userEvent.click(box);
    userEvent.keyboard('250');

    expect(box).toHaveValue('250');
  });

  it('3. after the click, typing 60000 and leaving the box saves 60000', async () => {
    const { findByRole } = render(<TestComponent />);
    const box = await findLoadedBox(findByRole, 'Requested salary', '50000');

    userEvent.click(box);
    userEvent.keyboard('60000');
    expect(box).toHaveValue('60000');
    userEvent.tab();

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation('UpdateSalaryCalculation', {
        input: { attributes: { salary: 60000 } },
      }),
    );
  });

  it('4. one click into the spouse box selects its whole amount, and typing 250 leaves 250', async () => {
    const { findByRole } = render(<TestComponent />);
    const box = await findLoadedBox(
      findByRole,
      'Spouse requested salary',
      '60000',
    );

    userEvent.click(box);
    expectWholeValueSelected(box);

    userEvent.keyboard('250');
    expect(box).toHaveValue('250');
  });

  it('5. tabbing into the box works as today', async () => {
    const { findByRole } = render(<TestComponent />);
    const box = await findLoadedBox(findByRole, 'Requested salary', '50000');

    for (let i = 0; i < 50 && document.activeElement !== box; i++) {
      userEvent.tab();
    }
    expect(box).toHaveFocus();
    // Keyboard focus is left to the browser. Real browsers select the value on
    // Tab by themselves; jsdom does not, so nothing here should select it.
    expect(box.selectionStart).toBe(box.selectionEnd);

    userEvent.keyboard('7');
    expect(box.value).toContain('7');
  });

  it('6. a second click while already in the box only places the cursor', async () => {
    const { findByRole } = render(<TestComponent />);
    const box = await findLoadedBox(findByRole, 'Requested salary', '50000');

    userEvent.click(box);
    expectWholeValueSelected(box);

    // Stand in for the browser placing the caret where the second click lands
    box.setSelectionRange(2, 2);
    userEvent.click(box);

    expect(box.selectionStart).toBe(2);
    expect(box.selectionEnd).toBe(2);
  });

  it('7. dragging across part of the amount while entering the box keeps only that part selected', async () => {
    const { findByRole } = render(<TestComponent />);
    const box = await findLoadedBox(findByRole, 'Requested salary', '50000');

    fireEvent.mouseDown(box);
    // Stand in for the browser selecting the dragged-over digits
    box.setSelectionRange(1, 3);
    fireEvent.mouseUp(box);
    fireEvent.click(box);

    expect(box.selectionStart).toBe(1);
    expect(box.selectionEnd).toBe(3);
  });

  it('1b. leaving the box and clicking back in selects the whole amount again', async () => {
    const { findByRole } = render(<TestComponent />);
    const box = await findLoadedBox(findByRole, 'Requested salary', '50000');

    userEvent.click(box);
    expectWholeValueSelected(box);
    userEvent.tab();
    expect(box).not.toHaveFocus();

    box.setSelectionRange(5, 5);
    userEvent.click(box);

    expectWholeValueSelected(box);
  });

  it('1c. a click on the edge of the box, outside the text, selects the whole amount', async () => {
    const { findByRole } = render(<TestComponent />);
    const box = await findLoadedBox(findByRole, 'Requested salary', '50000');

    userEvent.click(box.parentElement as HTMLElement);

    expect(box).toHaveFocus();
    expectWholeValueSelected(box);
  });

  it('6b. a click after tabbing into the box only places the cursor', async () => {
    const { findByRole } = render(<TestComponent />);
    const box = await findLoadedBox(findByRole, 'Requested salary', '50000');

    for (let i = 0; i < 50 && document.activeElement !== box; i++) {
      userEvent.tab();
    }
    expect(box).toHaveFocus();

    box.setSelectionRange(2, 2);
    userEvent.click(box);

    expect(box.selectionStart).toBe(2);
    expect(box.selectionEnd).toBe(2);
  });
});

describe('MPDX-10471 out of scope: other Salary Calculator boxes', () => {
  it('a click into the Additional info box does not select its text', async () => {
    const { findByRole } = render(
      <SalaryCalculatorTestWrapper
        salaryRequestMock={{
          additionalInfo: 'Some reason',
          calculations: { effectiveCap: 30000 },
          spouseCalculations: { requestedYtdGross: 50000, effectiveCap: 50000 },
          progressiveApprovalTier: {
            tier: ProgressiveApprovalTierEnum.DivisionHead,
          },
          progressiveApprovalTierReason:
            ProgressiveApprovalTierReasonEnum.OverUserCap,
        }}
      >
        <AutosaveForm>
          <ApprovalProcessCard />
        </AutosaveForm>
      </SalaryCalculatorTestWrapper>,
    );
    const box = await findLoadedBox(
      findByRole,
      'Additional info',
      'Some reason',
    );

    userEvent.click(box);

    expect(box).toHaveFocus();
    expect(box.selectionStart).toBe(box.selectionEnd);
  });
});
