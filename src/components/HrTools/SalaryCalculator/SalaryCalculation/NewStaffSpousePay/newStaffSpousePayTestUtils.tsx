// Shared setup for the NewStaffSpousePay tests
import { RenderResult, act, waitFor, within } from '@testing-library/react';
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

export const { Full, Partial, Delayed } = SalaryRequestPayOption;

export const notHiredYet = {
  payOptions: [Full, Partial, Delayed],
  payOption: Full,
  delayedPayroll: false,
  previouslyHiredRequired: true,
  fullSalary: 42000,
  salary: 42000,
};

// Every answer the form asks for is in, so Continue starts enabled
export const answered: SalaryRequestMock = {
  newStaffSpouse: notHiredYet,
  spousePayOption: Full,
  spousePreviouslyHired: false,
  spousePartialSalary: null,
};

interface TestComponentProps extends SalaryCalculatorTestWrapperProps {
  salaryRequest?: SalaryRequestMock;
}

export const TestComponent: React.FC<TestComponentProps> = ({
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

export const payQuestion = /How will your spouse be paid/;
export const hiredQuestion = 'Has Cru hired your spouse before?';

export const updateAttributes = (onCall: jest.Mock) =>
  onCall.mock.calls
    .map(([{ operation }]) => operation)
    .filter(({ operationName }) => operationName === 'UpdateSalaryCalculation')
    .map(({ variables }) => variables.input.attributes);

// Continue starts disabled until the form's fields report in, so a disabled check right after
// render proves nothing. Wait long enough for a valid form to enable it.
export const expectContinueStaysDisabled = async (
  getByRole: RenderResult['getByRole'],
) => {
  await expect(
    waitFor(
      () => expect(getByRole('button', { name: 'Continue' })).toBeEnabled(),
      { timeout: 1000 },
    ),
  ).rejects.toThrow();
};

// Tab into the group, then tab past it, like a senior skipping the question
export const leaveGroup = (group: HTMLElement) => {
  for (let i = 0; i < 10 && !group.contains(document.activeElement); i++) {
    userEvent.tab();
  }
  expect(group).toContainElement(document.activeElement as HTMLElement);
  userEvent.tab();
  expect(group).not.toContainElement(document.activeElement as HTMLElement);
};

// user-event 13 can't move focus between a radio group's choices with the arrow keys, so these
// tests move it directly
export const focusChoice = (group: HTMLElement, name: string | RegExp) =>
  act(() => within(group).getByRole('radio', { name }).focus());
