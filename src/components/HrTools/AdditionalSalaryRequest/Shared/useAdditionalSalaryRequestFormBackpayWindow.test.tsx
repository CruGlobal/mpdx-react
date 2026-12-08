import { act, renderHook, waitFor } from '@testing-library/react';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import i18n from 'src/lib/i18n';
import { CompleteFormValues } from '../AdditionalSalaryRequest';
import { AdditionalSalaryRequestQuery } from '../AdditionalSalaryRequest.generated';
import {
  AdditionalSalaryRequestType,
  getFieldConfig,
  useAdditionalSalaryRequest,
} from './AdditionalSalaryRequestContext';
import { defaultCompleteFormValues } from './CompleteForm.mock';
import { useAdditionalSalaryRequestForm } from './useAdditionalSalaryRequestForm';

jest.mock('./AdditionalSalaryRequestContext', () => ({
  ...jest.requireActual('./AdditionalSalaryRequestContext'),
  useAdditionalSalaryRequest: jest.fn(),
}));

const mutationSpy = jest.fn();

const moveMessage =
  "Move this year's salary not received to Previous Year's Salary Not Received.";

const validateWindow = async (
  currentYearBackpayAllowed: boolean,
  currentYearSalaryNotReceived: string,
) => {
  const values: CompleteFormValues = {
    ...defaultCompleteFormValues,
    currentYearSalaryNotReceived,
    phoneNumber: '555-123-4567',
    emailAddress: 'staff@cru.org',
  };
  const { result } = renderHook(() => useAdditionalSalaryRequestForm(values), {
    wrapper: ({ children }) => (
      <GqlMockedProvider<{
        AdditionalSalaryRequest: AdditionalSalaryRequestQuery;
      }>
        mocks={{
          AdditionalSalaryRequest: {
            latestAdditionalSalaryRequest: {
              id: 'test-request-id',
              currentYearBackpayAllowed,
              calculations: { currentSalaryCap: 100000 },
            },
          },
        }}
        onCall={mutationSpy}
      >
        {children}
      </GqlMockedProvider>
    ),
  });

  await waitFor(() =>
    expect(mutationSpy).toHaveGraphqlOperation('AdditionalSalaryRequest'),
  );

  let errors: Record<string, string> = {};
  await act(async () => {
    errors = await result.current.validateForm();
  });
  return { errors, schema: result.current.validationSchema };
};

describe('useAdditionalSalaryRequestForm current-year backpay window', () => {
  beforeEach(() => {
    (useAdditionalSalaryRequest as jest.Mock).mockReturnValue({
      fieldConfig: getFieldConfig(i18n.t),
      handleNextStep: jest.fn(),
      isInternational: false,
      isSpouse: false,
      requestId: 'test-request-id',
    } as Partial<AdditionalSalaryRequestType>);
  });

  it('flags a current-year amount while the window is closed', async () => {
    const { errors } = await validateWindow(false, '500');

    expect(errors.currentYearSalaryNotReceived).toBe(moveMessage);
  });

  it.each(['0', ''])(
    'allows a current-year amount of "%s" while the window is closed',
    async (amount) => {
      const { errors } = await validateWindow(false, amount);

      expect(errors.currentYearSalaryNotReceived).toBeUndefined();
    },
  );

  it('allows a current-year amount while the window is open', async () => {
    const { errors } = await validateWindow(true, '500');

    expect(errors.currentYearSalaryNotReceived).toBeUndefined();
  });

  it('lets autosave check the field alone while the window is closed', async () => {
    const { schema } = await validateWindow(false, '500');

    expect(
      schema.validateSyncAt('currentYearSalaryNotReceived', {
        currentYearSalaryNotReceived: 1000,
      }),
    ).toBe(1000);
  });
});
