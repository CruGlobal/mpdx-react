import { render, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TestRouter from '__tests__/util/TestRouter';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import {
  SalaryRequestPayOption,
  SalaryRequestStatusEnum,
} from 'src/graphql/types.generated';
import { HcmQuery } from '../../Shared/HcmData/Hcm.generated';
import { UpdateSalaryCalculationMutation } from '../Autosave/SalaryCalculation.generated';
import { useSaveField } from '../Autosave/useSaveField';
import { SalaryCalculator } from '../SalaryCalculator';
import {
  HcmLoaded,
  SalaryCalculatorTestWrapper,
  SalaryCalculatorTestWrapperProps,
  hcmSpouseMock,
  hcmUserMock,
} from '../SalaryCalculatorTestWrapper';
import { SalaryCalculationQuery } from './SalaryCalculation.generated';
import {
  SalaryCalculatorProvider,
  useSalaryCalculator,
} from './SalaryCalculatorContext';

const mutationSpy = jest.fn();

const TestComponent: React.FC = () => (
  <SalaryCalculatorTestWrapper onCall={mutationSpy}>
    <SalaryCalculator />
  </SalaryCalculatorTestWrapper>
);

describe('SalaryCalculator', () => {
  it('loads HCM data', async () => {
    render(<TestComponent />);

    await waitFor(() => expect(mutationSpy).toHaveGraphqlOperation('Hcm'));
  });

  it('loads salary calculation', async () => {
    render(<TestComponent />);

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation('SalaryCalculation'),
    );
  });

  it('renders individual step items', async () => {
    const { findAllByRole } = render(<TestComponent />);

    expect(await findAllByRole('listitem')).toHaveLength(5);
  });
});

const ContextProbe: React.FC = () => {
  const { calculation, hcmSpouse, hasSpouse, newStaffSpouse } =
    useSalaryCalculator();
  const saveField = useSaveField();

  if (!calculation) {
    return null;
  }
  return (
    <>
      <span data-testid="spouse">
        {hcmSpouse?.staffInfo.firstName ?? 'none'}
      </span>
      <span data-testid="hasSpouse">{String(hasSpouse)}</span>
      <span data-testid="newStaffSpouse">
        {newStaffSpouse ? String(newStaffSpouse.salary) : 'none'}
      </span>
      <button onClick={() => saveField({ salary: 50000 })}>Save</button>
    </>
  );
};

const newStaffSpouse = {
  payOptions: [SalaryRequestPayOption.Full, SalaryRequestPayOption.Partial],
  payOption: SalaryRequestPayOption.Full,
  delayedPayroll: false,
  previouslyHiredRequired: false,
  fullSalary: 42000,
  salary: 42000,
};

describe('SalaryCalculatorProvider spouse', () => {
  const renderProbe = (
    props: Pick<
      SalaryCalculatorTestWrapperProps,
      'salaryRequestMock' | 'hcmSpouse'
    >,
  ) =>
    render(
      <SalaryCalculatorTestWrapper {...props}>
        <HcmLoaded />
        <ContextProbe />
      </SalaryCalculatorTestWrapper>,
    );

  it('includes a spouse who can make a salary request', async () => {
    const { findByText, getByTestId } = renderProbe({
      hcmSpouse: { salaryRequestEligible: true },
    });

    await findByText('HCM loaded');
    expect(getByTestId('spouse')).toHaveTextContent('Jane');
    expect(getByTestId('hasSpouse')).toHaveTextContent('true');
    expect(getByTestId('newStaffSpouse')).toHaveTextContent('none');
  });

  it('leaves out a spouse who can’t make a salary request', async () => {
    const { findByText, getByTestId } = renderProbe({
      hcmSpouse: { salaryRequestEligible: false },
    });

    await findByText('HCM loaded');
    expect(getByTestId('spouse')).toHaveTextContent('none');
    expect(getByTestId('hasSpouse')).toHaveTextContent('false');
  });

  it('includes a new staff spouse, who can’t make a salary request of their own', async () => {
    const { findByText, getByTestId } = renderProbe({
      hcmSpouse: { salaryRequestEligible: false },
      salaryRequestMock: { newStaffSpouse },
    });

    await findByText('HCM loaded');
    expect(getByTestId('spouse')).toHaveTextContent('Jane');
    expect(getByTestId('hasSpouse')).toHaveTextContent('true');
    expect(getByTestId('newStaffSpouse')).toHaveTextContent('42000');
  });

  it('leaves out a new staff spouse on Delayed Payroll but still exposes them', async () => {
    const { findByText, getByTestId } = renderProbe({
      hcmSpouse: { salaryRequestEligible: true },
      salaryRequestMock: {
        newStaffSpouse: {
          ...newStaffSpouse,
          payOptions: [SalaryRequestPayOption.Delayed],
          payOption: SalaryRequestPayOption.Delayed,
          delayedPayroll: true,
          salary: 0,
        },
        spouseCalculations: null,
      },
    });

    await findByText('HCM loaded');
    expect(getByTestId('spouse')).toHaveTextContent('none');
    expect(getByTestId('hasSpouse')).toHaveTextContent('false');
    expect(getByTestId('newStaffSpouse')).toHaveTextContent('0');
  });

  it('picks up a new staff spouse that first arrives in a save response', async () => {
    const { findByText, getByTestId, getByRole } = render(
      <TestRouter router={{ query: { calculationId: 'salary-request-1' } }}>
        <GqlMockedProvider<{
          Hcm: HcmQuery;
          SalaryCalculation: SalaryCalculationQuery;
          UpdateSalaryCalculation: UpdateSalaryCalculationMutation;
        }>
          mocks={{
            Hcm: {
              hcm: [
                hcmUserMock,
                { ...hcmSpouseMock, salaryRequestEligible: false },
              ],
            },
            SalaryCalculation: {
              salaryRequest: {
                id: 'salary-request-1',
                status: SalaryRequestStatusEnum.InProgress,
                effectiveDate: '2025-01-01',
                newStaffSpouse: null,
              },
            },
            UpdateSalaryCalculation: {
              updateSalaryRequest: {
                salaryRequest: {
                  id: 'salary-request-1',
                  status: SalaryRequestStatusEnum.InProgress,
                  effectiveDate: '2025-01-01',
                  newStaffSpouse,
                },
              },
            },
          }}
        >
          <SalaryCalculatorProvider>
            <HcmLoaded />
            <ContextProbe />
          </SalaryCalculatorProvider>
        </GqlMockedProvider>
      </TestRouter>,
    );

    await findByText('HCM loaded');
    expect(getByTestId('newStaffSpouse')).toHaveTextContent('none');
    expect(getByTestId('spouse')).toHaveTextContent('none');

    userEvent.click(getByRole('button', { name: 'Save' }));

    await waitFor(() =>
      expect(getByTestId('newStaffSpouse')).toHaveTextContent('42000'),
    );
    expect(getByTestId('spouse')).toHaveTextContent('Jane');
  });
});
