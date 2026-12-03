import { ThemeProvider } from '@mui/material/styles';
import { act, renderHook, waitFor } from '@testing-library/react';
import {
  DeepPartialMock,
  GqlMockedProvider,
  gqlMock,
} from '__tests__/util/graphqlMocking';
import { PageEnum } from 'src/components/HrTools/Shared/CalculationReports/Shared/sharedTypes';
import {
  HcmDocument,
  HcmQuery,
} from 'src/components/HrTools/Shared/HcmData/Hcm.generated';
import {
  AsrStatusEnum,
  ElectionType403bEnum,
  ProgressiveApprovalTierReasonEnum,
} from 'src/graphql/types.generated';
import i18n from 'src/lib/i18n';
import theme from 'src/theme';
import { CompleteFormValues } from '../AdditionalSalaryRequest';
import {
  AdditionalSalaryRequestDetailsFieldsFragment,
  AdditionalSalaryRequestDetailsFieldsFragmentDoc,
  AdditionalSalaryRequestQuery,
  SubmitAdditionalSalaryRequestMutation,
  UpdateAdditionalSalaryRequestMutation,
} from '../AdditionalSalaryRequest.generated';
import { AdditionalSalaryRequestSectionEnum } from '../AdditionalSalaryRequestHelper';
import { SalaryInfoQuery } from '../SalaryInfo.generated';
import {
  AdditionalSalaryRequestType,
  getFieldConfig,
  useAdditionalSalaryRequest,
} from './AdditionalSalaryRequestContext';
import { useAdditionalSalaryRequestForm } from './useAdditionalSalaryRequestForm';

const fieldConfig = getFieldConfig(i18n.t);

jest.mock('./AdditionalSalaryRequestContext', () => {
  const originalModule = jest.requireActual('./AdditionalSalaryRequestContext');
  return {
    ...originalModule,
    useAdditionalSalaryRequest: jest.fn(),
  };
});

const mockUseAdditionalSalaryRequest =
  useAdditionalSalaryRequest as jest.MockedFunction<
    typeof useAdditionalSalaryRequest
  >;

const mockHandleNextStep = jest.fn();

const defaultMockContextValue = {
  staffAccountId: 'staff-account-1',
  staffAccountIdLoading: false,
  steps: [],
  currentIndex: 1,
  currentStep: AdditionalSalaryRequestSectionEnum.CompleteForm,
  handleNextStep: mockHandleNextStep,
  handlePreviousStep: jest.fn(),
  goToStep: jest.fn(),
  isDrawerOpen: true,
  toggleDrawer: jest.fn(),
  requestData: {
    latestAdditionalSalaryRequest:
      gqlMock<AdditionalSalaryRequestDetailsFieldsFragment>(
        AdditionalSalaryRequestDetailsFieldsFragmentDoc,
        {
          mocks: {
            phoneNumber: '555-123-4567',
            calculations: {
              currentSalaryCap: 100000,
              staffAccountBalance: 50000,
              availableStaffAccountBalance: 50000,
              ytdAsrAmount: 0,
              grossAnnualSalary: 40000,
            },
          },
        },
      ),
  },
  loading: false,
  requestError: undefined,
  hcmLoading: false,
  hcmUnavailable: false,
  refetchHcm: jest.fn(),
  refetchRequest: jest.fn(),
  pageType: PageEnum.New,
  setPageType: jest.fn(),
  pendingPrint: false,
  setPendingPrint: jest.fn(),
  handleDeleteRequest: jest.fn(),
  requestId: 'test-request-id',
  user: gqlMock<HcmQuery>(HcmDocument, {
    mocks: {
      hcm: [
        {
          staffInfo: {
            id: 'staff-1',
            lastName: 'Doe',
            preferredName: 'Doe, John',
            personNumber: '00123456',
            emailAddress: 'john.doe@example.com',
          },
        },
      ],
    },
  }).hcm[0],
  spouse: undefined,
  salaryInfo: {
    id: '1',
    maxAdoptionInt: 15000,
    maxAdoptionUss: 15000,
    maxAutoPurchaseInt: 25000,
    maxAutoPurchaseUss: 25000,
    maxCollegeInt: 21000,
    maxCollegeUss: 21000,
    maxHousingDownPaymentInt: 50000,
    maxHousingDownPaymentUss: 50000,
  },
  isInternational: false,
  isMutating: false,
  trackMutation: jest.fn((mutation) => mutation),
  traditional403bPercentage: 0,
  roth403bPercentage: 0,
  isNewAsr: false,
  setIsNewAsr: jest.fn(),
  isSpouse: false,
  hasSpouse: false,
  isPending: false,
  isApproved: false,
  fieldConfig,
} satisfies AdditionalSalaryRequestType;

const defaultFormValues: CompleteFormValues = {
  currentYearSalaryNotReceived: '0',
  previousYearSalaryNotReceived: '0',
  additionalSalaryWithinMax: '0',
  adoption: '0',
  counselingNonMedical: '0',
  healthcareExpensesExceedingLimit: '0',
  babysittingMinistryEvents: '0',
  childrenMinistryTripExpenses: '0',
  childrenCollegeEducation: '0',
  movingExpense: '0',
  seminary: '0',
  housingDownPayment: '0',
  autoPurchase: '0',
  expensesNotApprovedWithin90Days: '0',
  electionType403b: ElectionType403bEnum.None,
  phoneNumber: '',
  emailAddress: '',
  totalAdditionalSalaryRequested: '0',
  additionalInfo: '',
};

const mutationSpy = jest.fn();

type MocksType = {
  AdditionalSalaryRequest: AdditionalSalaryRequestQuery;
  SalaryInfo: SalaryInfoQuery;
  UpdateAdditionalSalaryRequest: UpdateAdditionalSalaryRequestMutation;
  SubmitAdditionalSalaryRequest: SubmitAdditionalSalaryRequestMutation;
};

const defaultGqlMocks: DeepPartialMock<MocksType> = {
  AdditionalSalaryRequest: {
    latestAdditionalSalaryRequest: {
      id: 'test-request-id',
      currentYearBackpayAllowed: true,
      progressiveApprovalTierReason:
        ProgressiveApprovalTierReasonEnum.OverUserCap,
      // Less than the $60,000 left under a $100,000 cap on $40,000 of salary, as when the combined cap is nearer
      calculations: { currentSalaryCap: 100000, approvalThreshold: 10000 },
    },
  },
};

interface TestComponentProps {
  children: React.ReactElement;
  mocks?: DeepPartialMock<MocksType>;
}

const TestWrapper: React.FC<TestComponentProps> = ({ children, mocks }) => {
  return (
    <ThemeProvider theme={theme}>
      <GqlMockedProvider<{
        AdditionalSalaryRequest: AdditionalSalaryRequestQuery;
        SalaryInfo: SalaryInfoQuery;
        UpdateAdditionalSalaryRequest: UpdateAdditionalSalaryRequestMutation;
        SubmitAdditionalSalaryRequest: SubmitAdditionalSalaryRequestMutation;
      }>
        mocks={mocks ?? defaultGqlMocks}
        onCall={mutationSpy}
      >
        {children}
      </GqlMockedProvider>
    </ThemeProvider>
  );
};

describe('useAdditionalSalaryRequestForm', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseAdditionalSalaryRequest.mockReturnValue(defaultMockContextValue);
  });

  describe('fieldConfig', () => {
    it('should have all expected field configurations', () => {
      expect(fieldConfig).toHaveLength(14);

      const fieldKeys = fieldConfig.map((f) => f.key);
      expect(fieldKeys).toContain('currentYearSalaryNotReceived');
      expect(fieldKeys).toContain('previousYearSalaryNotReceived');
      expect(fieldKeys).toContain('additionalSalaryWithinMax');
      expect(fieldKeys).toContain('adoption');
      expect(fieldKeys).toContain('housingDownPayment');
    });

    it('should have salaryInfo keys for fields with dynamic max values', () => {
      const adoptionConfig = fieldConfig.find((f) => f.key === 'adoption');
      const housingConfig = fieldConfig.find(
        (f) => f.key === 'housingDownPayment',
      );
      const autoConfig = fieldConfig.find((f) => f.key === 'autoPurchase');
      const collegeConfig = fieldConfig.find(
        (f) => f.key === 'childrenCollegeEducation',
      );

      expect(adoptionConfig?.salaryInfoIntKey).toBe('maxAdoptionInt');
      expect(adoptionConfig?.salaryInfoUssKey).toBe('maxAdoptionUss');
      expect(housingConfig?.salaryInfoIntKey).toBe('maxHousingDownPaymentInt');
      expect(housingConfig?.salaryInfoUssKey).toBe('maxHousingDownPaymentUss');
      expect(autoConfig?.salaryInfoIntKey).toBe('maxAutoPurchaseInt');
      expect(autoConfig?.salaryInfoUssKey).toBe('maxAutoPurchaseUss');
      expect(collegeConfig?.salaryInfoIntKey).toBe('maxCollegeInt');
      expect(collegeConfig?.salaryInfoUssKey).toBe('maxCollegeUss');
    });
  });

  describe('initialValues', () => {
    it('should return default initial values when no request data exists', async () => {
      mockUseAdditionalSalaryRequest.mockReturnValue({
        ...defaultMockContextValue,
        user: undefined,
      });

      const { result } = renderHook(() => useAdditionalSalaryRequestForm(), {
        wrapper: TestWrapper,
      });

      expect(result.current.values).toEqual(defaultFormValues);
    });

    it('should use provided initial values when passed', async () => {
      const providedValues: CompleteFormValues = {
        ...defaultFormValues,
        currentYearSalaryNotReceived: '1000',
        phoneNumber: '555-1234',
      };

      const { result } = renderHook(
        () => useAdditionalSalaryRequestForm(providedValues),
        {
          wrapper: TestWrapper,
        },
      );

      expect(result.current.values.currentYearSalaryNotReceived).toBe('1000');
      expect(result.current.values.phoneNumber).toBe('555-1234');
    });

    it('should populate initial values from request data query', async () => {
      const mocks = {
        AdditionalSalaryRequest: {
          latestAdditionalSalaryRequest: {
            id: 'test-request-id',
            status: AsrStatusEnum.InProgress,
            currentYearSalaryNotReceived: 500,
            previousYearSalaryNotReceived: 200,
            additionalSalaryWithinMax: 0,
            adoption: 0,
            counselingNonMedical: 0,
            healthcareExpensesExceedingLimit: 0,
            babysittingMinistryEvents: 0,
            childrenMinistryTripExpenses: 0,
            childrenCollegeEducation: 0,
            movingExpense: 0,
            seminary: 0,
            housingDownPayment: 0,
            autoPurchase: 0,
            expensesNotApprovedWithin90Days: 0,
            electionType403b: ElectionType403bEnum.None,
            phoneNumber: '123-456-7890',
            calculations: {
              currentSalaryCap: 50000,
              staffAccountBalance: 20000,
              availableStaffAccountBalance: 20000,
              ytdAsrAmount: 0,
            },
          },
        },
      };

      const { result } = renderHook(() => useAdditionalSalaryRequestForm(), {
        wrapper: ({ children }) => (
          <TestWrapper mocks={mocks}>{children}</TestWrapper>
        ),
      });

      await waitFor(() => {
        expect(result.current.values.currentYearSalaryNotReceived).toBe('500');
      });

      expect(result.current.values.previousYearSalaryNotReceived).toBe('200');
      expect(result.current.values.phoneNumber).toBe('123-456-7890');
    });

    it('should send isSpouse variable to request query', async () => {
      renderHook(() => useAdditionalSalaryRequestForm(), {
        wrapper: TestWrapper,
      });

      await waitFor(() => {
        expect(mutationSpy).toHaveGraphqlOperation('AdditionalSalaryRequest', {
          isSpouse: false,
        });
      });
    });
  });

  describe('validation', () => {
    it('should require phone number', async () => {
      const { result } = renderHook(
        () =>
          useAdditionalSalaryRequestForm({
            ...defaultFormValues,
            phoneNumber: '',
          }),
        {
          wrapper: TestWrapper,
        },
      );

      let errors: Record<string, string> = {};
      await act(async () => {
        errors = await result.current.validateForm();
      });

      expect(errors.phoneNumber).toBe('Phone Number is required.');
    });

    it('should validate phone number format', async () => {
      const { result } = renderHook(
        () =>
          useAdditionalSalaryRequestForm({
            ...defaultFormValues,
            phoneNumber: 'invalid-phone!@#',
          }),
        {
          wrapper: TestWrapper,
        },
      );

      let errors: Record<string, string> = {};
      await act(async () => {
        errors = await result.current.validateForm();
      });

      expect(errors.phoneNumber).toBe('Invalid phone number');
    });

    it('should accept valid phone number formats', async () => {
      const { result } = renderHook(
        () =>
          useAdditionalSalaryRequestForm({
            ...defaultFormValues,
            phoneNumber: '555-123-4567',
          }),
        {
          wrapper: TestWrapper,
        },
      );

      let errors: Record<string, string> = {};
      await act(async () => {
        errors = await result.current.validateForm();
      });

      expect(errors.phoneNumber).toBeUndefined();
    });

    describe('total within the available account balance', () => {
      beforeEach(() => {
        mockUseAdditionalSalaryRequest.mockReturnValue({
          ...defaultMockContextValue,
          requestData: {
            latestAdditionalSalaryRequest: {
              ...defaultMockContextValue.requestData
                .latestAdditionalSalaryRequest,
              calculations: {
                ...defaultMockContextValue.requestData
                  .latestAdditionalSalaryRequest.calculations,
                staffAccountBalance: 1000,
                availableStaffAccountBalance: 11000,
              },
            },
          },
        } as unknown as ReturnType<typeof useAdditionalSalaryRequest>);
      });

      const validateBackpay = async (amount: string) => {
        const { result } = renderHook(
          () =>
            useAdditionalSalaryRequestForm({
              ...defaultFormValues,
              currentYearSalaryNotReceived: amount,
              phoneNumber: '555-123-4567',
            }),
          { wrapper: TestWrapper },
        );

        let errors: Record<string, string> = {};
        await act(async () => {
          errors = await result.current.validateForm();
        });
        return errors;
      };

      it('allows backpay that dips into the deficit limit', async () => {
        const errors = await validateBackpay('8000');

        expect(errors.totalAdditionalSalaryRequested).toBeUndefined();
      });

      it('rejects a total beyond the balance plus deficit limit', async () => {
        const errors = await validateBackpay('12000');
        expect(errors.totalAdditionalSalaryRequested).toContain('$11,000.00');
      });

      it('rejects a $0 total', async () => {
        const errors = await validateBackpay('0');

        expect(errors.totalAdditionalSalaryRequested).toBe(
          'Enter an amount in at least one category before submitting.',
        );
      });
    });

    describe('current-year backpay window', () => {
      const moveMessage =
        "Move this year's salary not received to Previous Year's Salary Not Received.";

      const validateWindow = async (
        currentYearBackpayAllowed: boolean,
        currentYearSalaryNotReceived: string,
      ) => {
        const mocks = {
          AdditionalSalaryRequest: {
            latestAdditionalSalaryRequest: {
              ...defaultGqlMocks.AdditionalSalaryRequest
                ?.latestAdditionalSalaryRequest,
              currentYearBackpayAllowed,
            },
          },
        };
        const { result } = renderHook(
          () =>
            useAdditionalSalaryRequestForm({
              ...defaultFormValues,
              currentYearSalaryNotReceived,
              phoneNumber: '555-123-4567',
              emailAddress: 'staff@cru.org',
            }),
          {
            wrapper: ({ children }) => (
              <TestWrapper mocks={mocks}>{children}</TestWrapper>
            ),
          },
        );

        await waitFor(() =>
          expect(mutationSpy).toHaveGraphqlOperation('AdditionalSalaryRequest'),
        );

        let errors: Record<string, string> = {};
        await act(async () => {
          errors = await result.current.validateForm();
        });
        return { errors, schema: result.current.validationSchema };
      };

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

    it('should validate adoption max amount of $15,000', async () => {
      const { result } = renderHook(
        () =>
          useAdditionalSalaryRequestForm({
            ...defaultFormValues,
            adoption: '20000',
            phoneNumber: '555-123-4567',
          }),
        {
          wrapper: TestWrapper,
        },
      );

      let errors: Record<string, string> = {};
      await act(async () => {
        errors = await result.current.validateForm();
      });

      expect(errors.adoption).toContain('Exceeds');
      expect(errors.adoption).toContain('$15,000.00');
    });

    it('should validate housing down payment max amount of $50,000', async () => {
      const { result } = renderHook(
        () =>
          useAdditionalSalaryRequestForm({
            ...defaultFormValues,
            housingDownPayment: '60000',
            phoneNumber: '555-123-4567',
          }),
        {
          wrapper: TestWrapper,
        },
      );

      let errors: Record<string, string> = {};
      await act(async () => {
        errors = await result.current.validateForm();
      });

      expect(errors.housingDownPayment).toContain('Exceeds');
      expect(errors.housingDownPayment).toContain('$50,000.00');
    });

    it('should validate auto purchase max amount of $25,000', async () => {
      const { result } = renderHook(
        () =>
          useAdditionalSalaryRequestForm({
            ...defaultFormValues,
            autoPurchase: '30000',
            phoneNumber: '555-123-4567',
          }),
        {
          wrapper: TestWrapper,
        },
      );

      let errors: Record<string, string> = {};
      await act(async () => {
        errors = await result.current.validateForm();
      });

      expect(errors.autoPurchase).toContain('Exceeds');
      expect(errors.autoPurchase).toContain('$25,000.00');
    });

    it('should validate college max amount of $21,000', async () => {
      const { result } = renderHook(
        () =>
          useAdditionalSalaryRequestForm({
            ...defaultFormValues,
            childrenCollegeEducation: '25000',
            phoneNumber: '555-123-4567',
          }),
        {
          wrapper: TestWrapper,
        },
      );

      let errors: Record<string, string> = {};
      await act(async () => {
        errors = await result.current.validateForm();
      });

      expect(errors.childrenCollegeEducation).toContain('Exceeds');
      expect(errors.childrenCollegeEducation).toContain('$21,000.00');
    });

    it('should accept empty string for currency fields', async () => {
      const { result } = renderHook(
        () =>
          useAdditionalSalaryRequestForm({
            ...defaultFormValues,
            adoption: '',
            phoneNumber: '555-123-4567',
            emailAddress: 'test@example.com',
          }),
        { wrapper: TestWrapper },
      );

      let errors: Record<string, string> = {};
      await act(async () => {
        errors = await result.current.validateForm();
      });

      expect(errors.adoption).toBeUndefined();
    });

    it("requires additional info past the API's approval threshold, even under the own cap", async () => {
      const { result } = renderHook(
        () =>
          useAdditionalSalaryRequestForm({
            ...defaultFormValues,
            phoneNumber: '555-123-4567',
            additionalSalaryWithinMax: '20000',
          }),
        {
          wrapper: TestWrapper,
        },
      );

      await waitFor(() => {
        expect(mutationSpy).toHaveGraphqlOperation('AdditionalSalaryRequest');
      });

      let errors: Record<string, string> = {};
      await act(async () => {
        errors = await result.current.validateForm();
      });

      expect(errors.additionalInfo).toBe(
        'Additional info is required for requests exceeding your cap.',
      );
    });

    it('should not require additional info for current year backpay', async () => {
      const { result } = renderHook(
        () =>
          useAdditionalSalaryRequestForm({
            ...defaultFormValues,
            phoneNumber: '555-123-4567',
            currentYearSalaryNotReceived: '120000',
          }),
        {
          wrapper: TestWrapper,
        },
      );

      await waitFor(() => {
        expect(mutationSpy).toHaveGraphqlOperation('AdditionalSalaryRequest');
      });

      let errors: Record<string, string> = {};
      await act(async () => {
        errors = await result.current.validateForm();
      });

      expect(errors.additionalInfo).toBeUndefined();
    });

    it('should not require additional info for backpay when gross salary is already over the cap', async () => {
      const { result } = renderHook(
        () =>
          useAdditionalSalaryRequestForm({
            ...defaultFormValues,
            phoneNumber: '555-123-4567',
            currentYearSalaryNotReceived: '1424.53',
          }),
        {
          wrapper: ({ children }) => (
            <TestWrapper
              mocks={{
                AdditionalSalaryRequest: {
                  latestAdditionalSalaryRequest: {
                    ...defaultGqlMocks.AdditionalSalaryRequest
                      ?.latestAdditionalSalaryRequest,
                    // Salary already over the cap, so the API sends a threshold of 0
                    calculations: { approvalThreshold: 0 },
                  },
                },
              }}
            >
              {children as React.ReactElement}
            </TestWrapper>
          ),
        },
      );

      await waitFor(() => {
        expect(mutationSpy).toHaveGraphqlOperation('AdditionalSalaryRequest');
      });

      let errors: Record<string, string> = {};
      await act(async () => {
        errors = await result.current.validateForm();
      });

      expect(errors.additionalInfo).toBeUndefined();
    });

    it('should not require additional info after clearing a non-backpay amount back to backpay only', async () => {
      const { result } = renderHook(
        () =>
          useAdditionalSalaryRequestForm({
            ...defaultFormValues,
            phoneNumber: '555-123-4567',
            currentYearSalaryNotReceived: '1424.53',
            additionalSalaryWithinMax: '5000',
          }),
        {
          wrapper: ({ children }) => (
            <TestWrapper
              mocks={{
                AdditionalSalaryRequest: {
                  latestAdditionalSalaryRequest: {
                    ...defaultGqlMocks.AdditionalSalaryRequest
                      ?.latestAdditionalSalaryRequest,
                    // Salary already over the cap, so the API sends a threshold of 0
                    calculations: { approvalThreshold: 0 },
                  },
                },
              }}
            >
              {children as React.ReactElement}
            </TestWrapper>
          ),
        },
      );

      let errors: Record<string, string> = {};
      await waitFor(async () => {
        await act(async () => {
          errors = await result.current.validateForm();
        });
        expect(errors.additionalInfo).toBe(
          'Additional info is required for requests exceeding your cap.',
        );
      });

      await act(async () => {
        await result.current.setFieldValue('additionalSalaryWithinMax', '0');
      });
      await act(async () => {
        errors = await result.current.validateForm();
      });

      expect(errors.additionalInfo).toBeUndefined();
    });

    it('should not require additional info when exceedsCap is true and user has board cap exception', async () => {
      const { result } = renderHook(
        () =>
          useAdditionalSalaryRequestForm({
            ...defaultFormValues,
            phoneNumber: '555-123-4567',
            additionalSalaryWithinMax: '70000',
          }),
        {
          wrapper: ({ children }) => (
            <TestWrapper
              mocks={{
                AdditionalSalaryRequest: {
                  latestAdditionalSalaryRequest: {
                    ...defaultGqlMocks.AdditionalSalaryRequest
                      ?.latestAdditionalSalaryRequest,
                    progressiveApprovalTierReason:
                      ProgressiveApprovalTierReasonEnum.BoardCapException,
                  },
                },
              }}
            >
              {children as React.ReactElement}
            </TestWrapper>
          ),
        },
      );

      await waitFor(() => {
        expect(mutationSpy).toHaveGraphqlOperation('AdditionalSalaryRequest');
      });

      let errors: Record<string, string> = {};
      await act(async () => {
        errors = await result.current.validateForm();
      });

      expect(errors.additionalInfo).toBeUndefined();
    });

    it('should not show electionType403b error before submit', () => {
      const { result } = renderHook(
        () =>
          useAdditionalSalaryRequestForm({
            ...defaultFormValues,
            phoneNumber: '555-123-4567',
            electionType403b: null,
          }),
        {
          wrapper: TestWrapper,
        },
      );

      // Before submit, errors should not be surfaced to the user
      expect(result.current.submitCount).toBe(0);
      expect(result.current.errors.electionType403b).toBeUndefined();
    });

    it('should validate electionType403b as required after submit', async () => {
      const { result } = renderHook(
        () =>
          useAdditionalSalaryRequestForm({
            ...defaultFormValues,
            phoneNumber: '555-123-4567',
            electionType403b: null,
          }),
        {
          wrapper: TestWrapper,
        },
      );

      let errors: Record<string, string> = {};
      await act(async () => {
        errors = await result.current.validateForm();
      });

      expect(errors.electionType403b).toBe(
        'Please select how you would like to contribute to your 403(b).',
      );
    });
  });

  describe('onSubmit', () => {
    it('should not submit when requestId is empty', async () => {
      mockUseAdditionalSalaryRequest.mockReturnValue({
        ...defaultMockContextValue,
        requestId: '',
      });
      const { result } = renderHook(() => useAdditionalSalaryRequestForm(), {
        wrapper: TestWrapper,
      });

      await act(async () => {
        result.current.setFieldValue('phoneNumber', '555-123-4567');
        await result.current.submitForm();
      });

      expect(mutationSpy).not.toHaveGraphqlOperation(
        'UpdateAdditionalSalaryRequest',
      );
    });

    it('should call update and submit mutations on form submit', async () => {
      const { result } = renderHook(
        () =>
          useAdditionalSalaryRequestForm({
            ...defaultFormValues,
            phoneNumber: '555-123-4567',
            emailAddress: 'test@example.com',
            currentYearSalaryNotReceived: '100',
          }),
        {
          wrapper: TestWrapper,
        },
      );

      await waitFor(async () => {
        const errors = await result.current.validateForm();
        expect(errors).toEqual({});
      });

      await act(async () => {
        await result.current.submitForm();
      });

      await waitFor(() => {
        expect(mutationSpy).toHaveGraphqlOperation(
          'UpdateAdditionalSalaryRequest',
          {
            id: 'test-request-id',
          },
        );
      });
    });

    it('should not calculate total when submitting', async () => {
      const { result } = renderHook(
        () =>
          useAdditionalSalaryRequestForm({
            ...defaultFormValues,
            currentYearSalaryNotReceived: '100',
            previousYearSalaryNotReceived: '200',
            adoption: '300',
            phoneNumber: '555-123-4567',
            emailAddress: 'test@example.com',
          }),
        {
          wrapper: TestWrapper,
        },
      );

      await waitFor(async () => {
        const errors = await result.current.validateForm();
        expect(errors).toEqual({});
      });

      await act(async () => {
        await result.current.submitForm();
      });

      await waitFor(() => {
        expect(mutationSpy).toHaveBeenCalled();
      });

      const updateCall = mutationSpy.mock.calls.find(
        (call: { operation: { operationName: string } }[]) =>
          call[0]?.operation?.operationName === 'UpdateAdditionalSalaryRequest',
      );
      expect(updateCall).toBeDefined();
      const { attributes } = updateCall[0].operation.variables;
      expect(attributes.currentYearSalaryNotReceived).toBe(100);
      expect(attributes.previousYearSalaryNotReceived).toBe(200);
      expect(attributes.adoption).toBe(300);

      // The total is computed server-side now — the client must not send it
      expect(attributes).not.toHaveProperty('totalAdditionalSalaryRequested');
    });

    it('should call handleNextStep after successful submit', async () => {
      const { result } = renderHook(
        () =>
          useAdditionalSalaryRequestForm({
            ...defaultFormValues,
            phoneNumber: '555-123-4567',
            emailAddress: 'test@example.com',
            currentYearSalaryNotReceived: '100',
          }),
        {
          wrapper: TestWrapper,
        },
      );

      await waitFor(async () => {
        const errors = await result.current.validateForm();
        expect(errors).toEqual({});
      });

      await act(async () => {
        await result.current.submitForm();
      });

      await waitFor(() => {
        expect(mutationSpy).toHaveGraphqlOperation(
          'SubmitAdditionalSalaryRequest',
        );
      });

      await waitFor(() => {
        expect(mockHandleNextStep).toHaveBeenCalled();
      });
    });

    it('should not submit or advance when the update mutation fails', async () => {
      const { result } = renderHook(
        () =>
          useAdditionalSalaryRequestForm({
            ...defaultFormValues,
            phoneNumber: '555-123-4567',
            emailAddress: 'test@example.com',
            currentYearSalaryNotReceived: '100',
          }),
        {
          wrapper: ({ children }) => (
            <TestWrapper
              mocks={{
                ...defaultGqlMocks,
                UpdateAdditionalSalaryRequest: (() => {
                  throw new Error('Server Error');
                }) as unknown as UpdateAdditionalSalaryRequestMutation,
              }}
            >
              {children}
            </TestWrapper>
          ),
        },
      );

      await waitFor(async () => {
        const errors = await result.current.validateForm();
        expect(errors).toEqual({});
      });

      let submitError: unknown;
      await act(async () => {
        submitError = await result.current
          .submitForm()
          .then(() => null)
          .catch((error) => error);
      });

      expect(submitError).toEqual(
        expect.objectContaining({ message: 'Server Error' }),
      );
      expect(mutationSpy).not.toHaveGraphqlOperation(
        'SubmitAdditionalSalaryRequest',
      );
      expect(mockHandleNextStep).not.toHaveBeenCalled();
    });
  });

  describe('formik integration', () => {
    it('should return formik methods', () => {
      const { result } = renderHook(() => useAdditionalSalaryRequestForm(), {
        wrapper: TestWrapper,
      });

      expect(result.current.handleChange).toBeDefined();
      expect(result.current.handleBlur).toBeDefined();
      expect(result.current.handleSubmit).toBeDefined();
      expect(result.current.setFieldValue).toBeDefined();
      expect(result.current.values).toBeDefined();
      expect(result.current.errors).toBeDefined();
      expect(result.current.touched).toBeDefined();
    });

    it('should return validationSchema', () => {
      const { result } = renderHook(() => useAdditionalSalaryRequestForm(), {
        wrapper: TestWrapper,
      });

      expect(result.current.validationSchema).toBeDefined();
    });

    it('should handle field value changes', async () => {
      const { result } = renderHook(
        () =>
          useAdditionalSalaryRequestForm({
            ...defaultFormValues,
            currentYearSalaryNotReceived: '100',
          }),
        {
          wrapper: TestWrapper,
        },
      );

      expect(result.current.values.currentYearSalaryNotReceived).toBe('100');
    });

    it('should enable reinitialize', async () => {
      const mocks = {
        AdditionalSalaryRequest: {
          latestAdditionalSalaryRequest: {
            id: 'test-request-id',
            status: AsrStatusEnum.InProgress,
            currentYearSalaryNotReceived: 999,
            previousYearSalaryNotReceived: 0,
            additionalSalaryWithinMax: 0,
            adoption: 0,
            counselingNonMedical: 0,
            healthcareExpensesExceedingLimit: 0,
            babysittingMinistryEvents: 0,
            childrenMinistryTripExpenses: 0,
            childrenCollegeEducation: 0,
            movingExpense: 0,
            seminary: 0,
            housingDownPayment: 0,
            autoPurchase: 0,
            expensesNotApprovedWithin90Days: 0,
            electionType403b: ElectionType403bEnum.None,
            phoneNumber: '',
            emailAddress: '',
            calculations: {
              currentSalaryCap: 50000,
              staffAccountBalance: 20000,
              availableStaffAccountBalance: 20000,
            },
          },
        },
      };

      const { result } = renderHook(() => useAdditionalSalaryRequestForm(), {
        wrapper: ({ children }) => (
          <TestWrapper mocks={mocks}>{children}</TestWrapper>
        ),
      });

      await waitFor(() => {
        expect(result.current.values.currentYearSalaryNotReceived).toBe('999');
      });
    });
  });
});
