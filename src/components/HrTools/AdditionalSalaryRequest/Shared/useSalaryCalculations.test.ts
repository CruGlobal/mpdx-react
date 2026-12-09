import React, { createElement } from 'react';
import { renderHook } from '@testing-library/react';
import { Formik } from 'formik';
import { ElectionType403bEnum } from 'src/graphql/types.generated';
import { CompleteFormValues } from '../AdditionalSalaryRequest';
import { useAdditionalSalaryRequest } from './AdditionalSalaryRequestContext';
import { AT_CAP_TOLERANCE } from './Helper/getSplitAsr';
import { useSalaryCalculations } from './useSalaryCalculations';

jest.mock('./AdditionalSalaryRequestContext');

const eligibleSpouse = { asrEit: { asrEligibility: true } };
const ineligibleSpouse = { asrEit: { asrEligibility: false } };

const mockUseAdditionalSalaryRequest =
  useAdditionalSalaryRequest as jest.MockedFunction<
    typeof useAdditionalSalaryRequest
  >;

beforeEach(() => {
  mockUseAdditionalSalaryRequest.mockReturnValue({
    traditional403bPercentage: 0.12,
    roth403bPercentage: 0.1,
    user: undefined,
  } as ReturnType<typeof useAdditionalSalaryRequest>);
});

const FormikWrapper = ({
  children,
  values,
}: {
  children: React.ReactNode;
  values: CompleteFormValues;
}) =>
  createElement(
    Formik,
    { initialValues: values, onSubmit: () => {} },
    children,
  );

describe('useSalaryCalculations', () => {
  const baseValues: CompleteFormValues = {
    currentYearSalaryNotReceived: '0',
    previousYearSalaryNotReceived: '0',
    additionalSalaryWithinMax: '0',
    adoption: '0',
    counselingNonMedical: '0',
    healthcareExpensesExceedingLimit: '0',
    babysittingMinistryEvents: '0',
    childrenMinistryTripExpenses: '0',
    childrenCollegeEducation: '0',
    nonCollegePrivateSchool: '0',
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

  it('calculates all salary values correctly with default percentage enabled', () => {
    const values: CompleteFormValues = {
      ...baseValues,
      currentYearSalaryNotReceived: '5000',
      previousYearSalaryNotReceived: '3000',
      adoption: '2000',
      electionType403b: ElectionType403bEnum.Standard,
    };

    const { result } = renderHook(() => useSalaryCalculations({ values }), {
      wrapper: ({ children }) => FormikWrapper({ children, values }),
    });

    expect(result.current.total).toBe(10000); // 5000 + 3000 + 2000
    expect(result.current.calculatedTraditionalDeduction).toBe(1200); // 10000 * 0.12
    expect(result.current.calculatedRothDeduction).toBe(1000); // 10000 * 0.10
    expect(result.current.totalDeduction).toBe(2200); // 1200 + 1000
    expect(result.current.netSalary).toBe(7800); // 10000 - 2200
    expect(result.current.nonBackpayTotal).toBe(5000); // 10000 - 5000 current-year backpay
    expect(result.current.requestedAnnualSalary).toBe(5000); // No calculations data, so just non-backpaytotal
  });

  it('calculates all salary values correctly with default percentage disabled', () => {
    const values: CompleteFormValues = {
      ...baseValues,
      currentYearSalaryNotReceived: '10000',
    };

    const { result } = renderHook(() => useSalaryCalculations({ values }), {
      wrapper: ({ children }) => FormikWrapper({ children, values }),
    });

    expect(result.current.total).toBe(10000); // 10000
    expect(result.current.calculatedTraditionalDeduction).toBe(0);
    expect(result.current.calculatedRothDeduction).toBe(0);
    expect(result.current.totalDeduction).toBe(0);
    expect(result.current.netSalary).toBe(10000); // 10000 - 0
  });

  it('calculates traditional deduction when radio selected', () => {
    const values: CompleteFormValues = {
      ...baseValues,
      currentYearSalaryNotReceived: '5000',
      electionType403b: ElectionType403bEnum.Pretax,
    };

    const { result } = renderHook(() => useSalaryCalculations({ values }), {
      wrapper: ({ children }) => FormikWrapper({ children, values }),
    });

    expect(result.current.total).toBe(5000);
    expect(result.current.calculatedTraditionalDeduction).toBe(5000); // 100% of total
    expect(result.current.totalDeduction).toBe(5000);
    expect(result.current.netSalary).toBe(0); // 5000 - 5000
  });

  it('calculates roth deduction when radio selected', () => {
    const values: CompleteFormValues = {
      ...baseValues,
      currentYearSalaryNotReceived: '5000',
      electionType403b: ElectionType403bEnum.Roth,
    };

    const { result } = renderHook(() => useSalaryCalculations({ values }), {
      wrapper: ({ children }) => FormikWrapper({ children, values }),
    });

    expect(result.current.total).toBe(5000);
    expect(result.current.calculatedRothDeduction).toBe(5000); // 100% of total
    expect(result.current.totalDeduction).toBe(5000);
    expect(result.current.netSalary).toBe(0); // 5000 - 5000
  });

  it('excludes roth deduction from total calculation', () => {
    const values: CompleteFormValues = {
      ...baseValues,
      currentYearSalaryNotReceived: '1000',
      previousYearSalaryNotReceived: '2000',
      electionType403b: ElectionType403bEnum.Pretax,
    };

    const { result } = renderHook(() => useSalaryCalculations({ values }), {
      wrapper: ({ children }) => FormikWrapper({ children, values }),
    });

    // Should not include pretax deduction in total
    expect(result.current.total).toBe(3000); // 1000 + 2000
  });

  it('excludes pretax deduction from total calculation', () => {
    const values: CompleteFormValues = {
      ...baseValues,
      currentYearSalaryNotReceived: '1000',
      previousYearSalaryNotReceived: '2000',
      electionType403b: ElectionType403bEnum.Roth,
    };

    const { result } = renderHook(() => useSalaryCalculations({ values }), {
      wrapper: ({ children }) => FormikWrapper({ children, values }),
    });

    // Should not include pretax deduction in total
    expect(result.current.total).toBe(3000); // 1000 + 2000
  });

  it('handles all fields with values', () => {
    const values: CompleteFormValues = {
      currentYearSalaryNotReceived: '1000',
      previousYearSalaryNotReceived: '1000',
      additionalSalaryWithinMax: '1000',
      adoption: '1000',
      counselingNonMedical: '1000',
      healthcareExpensesExceedingLimit: '1000',
      babysittingMinistryEvents: '1000',
      childrenMinistryTripExpenses: '1000',
      childrenCollegeEducation: '1000',
      nonCollegePrivateSchool: '0',
      movingExpense: '1000',
      seminary: '1000',
      housingDownPayment: '1000',
      autoPurchase: '1000',
      expensesNotApprovedWithin90Days: '1000',
      electionType403b: ElectionType403bEnum.None,
      phoneNumber: '',
      emailAddress: '',
      totalAdditionalSalaryRequested: '15000',
      additionalInfo: '',
    };

    const { result } = renderHook(() => useSalaryCalculations({ values }), {
      wrapper: ({ children }) => FormikWrapper({ children, values }),
    });

    expect(result.current.total).toBe(14000); // 14 fields * 1000
    expect(result.current.calculatedTraditionalDeduction).toBe(0);
    expect(result.current.calculatedRothDeduction).toBe(0);
    expect(result.current.totalDeduction).toBe(0);
    expect(result.current.netSalary).toBe(14000); // 14000 - 0
  });

  it('handles zero values correctly', () => {
    const values: CompleteFormValues = {
      ...baseValues,
    };

    const { result } = renderHook(() => useSalaryCalculations({ values }), {
      wrapper: ({ children }) => FormikWrapper({ children, values }),
    });

    expect(result.current.total).toBe(0);
    expect(result.current.calculatedTraditionalDeduction).toBe(0);
    expect(result.current.calculatedRothDeduction).toBe(0);
    expect(result.current.totalDeduction).toBe(0);
    expect(result.current.netSalary).toBe(0);
    expect(result.current.requestedAnnualSalary).toBe(0);
  });

  it('calculates requestedAnnualSalary and exceedsCap under cap with calculations data', () => {
    mockUseAdditionalSalaryRequest.mockReturnValue({
      traditional403bPercentage: 0.12,
      roth403bPercentage: 0.1,
      requestData: {
        latestAdditionalSalaryRequest: {
          calculations: {
            grossAnnualSalary: 1000,
            currentSalaryCap: 5000,
            ytdAsrAmount: 1000,
          },
        },
      },
    } as unknown as ReturnType<typeof useAdditionalSalaryRequest>);

    const values: CompleteFormValues = {
      ...baseValues,
      additionalSalaryWithinMax: '2000',
    };

    const { result } = renderHook(
      () =>
        useSalaryCalculations({
          values,
        }),
      {
        wrapper: ({ children }) => FormikWrapper({ children, values }),
      },
    );

    expect(result.current.total).toBe(2000);
    // requestedAnnualSalary = grossAnnualSalary + additionalSalaryRequestedThisYear + total
    // = 1000 + 1000 + 2000 = 4000
    expect(result.current.requestedAnnualSalary).toBe(4000);
    // requestedAnnualSalary (4000) <= individualCap (5000)
    expect(result.current.exceedsCap).toBe(false);
  });

  it('handles exceedsCap when over max', () => {
    mockUseAdditionalSalaryRequest.mockReturnValue({
      traditional403bPercentage: 0.12,
      roth403bPercentage: 0.1,
      requestData: {
        latestAdditionalSalaryRequest: {
          calculations: {
            grossAnnualSalary: 50000,
            currentSalaryCap: 10000,
            ytdAsrAmount: 10000,
          },
        },
      },
    } as unknown as ReturnType<typeof useAdditionalSalaryRequest>);

    const values: CompleteFormValues = {
      ...baseValues,
      additionalSalaryWithinMax: '30000',
    };

    const { result } = renderHook(
      () =>
        useSalaryCalculations({
          values,
        }),
      {
        wrapper: ({ children }) => FormikWrapper({ children, values }),
      },
    );

    expect(result.current.total).toBe(30000);
    // requestedAnnualSalary = 50000 + 10000 + 30000 = 90000
    expect(result.current.requestedAnnualSalary).toBe(90000);
    // total (30000) > individualCap (10000)
    expect(result.current.exceedsCap).toBe(true);
  });

  it('uses the calculated gross annual salary', () => {
    mockUseAdditionalSalaryRequest.mockReturnValue({
      traditional403bPercentage: 0.12,
      roth403bPercentage: 0.1,
      requestData: {
        latestAdditionalSalaryRequest: {
          calculations: {
            grossAnnualSalary: 72000,
            currentSalaryCap: 80000,
            ytdAsrAmount: 0,
          },
        },
      },
    } as unknown as ReturnType<typeof useAdditionalSalaryRequest>);

    const values: CompleteFormValues = {
      ...baseValues,
      additionalSalaryWithinMax: '10000',
    };

    const { result } = renderHook(() => useSalaryCalculations({ values }), {
      wrapper: ({ children }) => FormikWrapper({ children, values }),
    });

    // 72000 + 0 + 10000 = 82000, over the 80000 cap
    expect(result.current.requestedAnnualSalary).toBe(82000);
    expect(result.current.exceedsCap).toBe(true);
  });

  it('excludes current-year backpay from requestedAnnualSalary but not from total', () => {
    mockUseAdditionalSalaryRequest.mockReturnValue({
      traditional403bPercentage: 0.12,
      roth403bPercentage: 0.1,
      requestData: {
        latestAdditionalSalaryRequest: {
          calculations: {
            grossAnnualSalary: 50000,
            currentSalaryCap: 60000,
            ytdAsrAmount: 0,
          },
        },
      },
    } as unknown as ReturnType<typeof useAdditionalSalaryRequest>);

    const values: CompleteFormValues = {
      ...baseValues,
      currentYearSalaryNotReceived: '15000',
      previousYearSalaryNotReceived: '2000',
      additionalSalaryWithinMax: '3000',
    };

    const { result } = renderHook(() => useSalaryCalculations({ values }), {
      wrapper: ({ children }) => FormikWrapper({ children, values }),
    });

    expect(result.current.total).toBe(20000); // 15000 + 2000 + 3000
    expect(result.current.nonBackpayTotal).toBe(5000); // 2000 + 3000
    expect(result.current.requestedAnnualSalary).toBe(55000); // 50000 + 0 + 5000
    expect(result.current.exceedsCap).toBe(false);
  });

  describe('Married - Staff Member under cap', () => {
    // Cases 1-4: Staff Member under cap — nothing triggers regardless of spouse status
    const setupUnderCap = (
      spouseCalculations: {
        currentSalaryCap: number;
        ytdAsrAmount: number;
      },
      spouse: object = eligibleSpouse,
    ) => {
      mockUseAdditionalSalaryRequest.mockReturnValue({
        traditional403bPercentage: 0.12,
        roth403bPercentage: 0.1,
        spouse,
        requestData: {
          latestAdditionalSalaryRequest: {
            calculations: {
              grossAnnualSalary: 50000,
              currentSalaryCap: 70000,
            },
            spouseCalculations: {
              grossAnnualSalary: 40000,
              ...spouseCalculations,
            },
          },
        },
      } as unknown as ReturnType<typeof useAdditionalSalaryRequest>);
    };

    it('Staff Member under cap, spouse has no pending ASR', () => {
      setupUnderCap({ currentSalaryCap: 50000, ytdAsrAmount: 0 });

      const values: CompleteFormValues = {
        ...baseValues,
        additionalSalaryWithinMax: '5000',
      };

      const { result } = renderHook(() => useSalaryCalculations({ values }), {
        wrapper: ({ children }) => FormikWrapper({ children, values }),
      });

      // Staff Member: 50000 + 0 + 5000 = 55000 < 70000
      expect(result.current.exceedsCap).toBe(false);
      expect(result.current.splitAsr).toBe(false);
      expect(result.current.splitAsrType).toBeNull();
      expect(result.current.additionalApproval).toBe(false);
    });

    it('Staff Member under cap, spouse has ASR under their cap', () => {
      setupUnderCap({ currentSalaryCap: 50000, ytdAsrAmount: 5000 });

      const values: CompleteFormValues = {
        ...baseValues,
        additionalSalaryWithinMax: '5000',
      };

      const { result } = renderHook(() => useSalaryCalculations({ values }), {
        wrapper: ({ children }) => FormikWrapper({ children, values }),
      });

      // Staff Member: 55000 < 70000, Spouse: 45000 < 50000
      expect(result.current.exceedsCap).toBe(false);
      expect(result.current.splitAsr).toBe(false);
      expect(result.current.splitAsrType).toBeNull();
      expect(result.current.additionalApproval).toBe(false);
    });

    it('Staff Member under cap, spouse is over their cap', () => {
      setupUnderCap({ currentSalaryCap: 50000, ytdAsrAmount: 15000 });

      const values: CompleteFormValues = {
        ...baseValues,
        additionalSalaryWithinMax: '5000',
      };

      const { result } = renderHook(() => useSalaryCalculations({ values }), {
        wrapper: ({ children }) => FormikWrapper({ children, values }),
      });

      // Staff Member: 55000 < 70000, Spouse: 55000 > 50000
      expect(result.current.exceedsCap).toBe(false);
      expect(result.current.splitAsr).toBe(true);
      expect(result.current.splitAsrType).toBe('spouse');
      expect(result.current.additionalApproval).toBe(false);
    });

    it('Staff Member under cap, ineligible spouse is over their cap — no split', () => {
      setupUnderCap(
        { currentSalaryCap: 50000, ytdAsrAmount: 15000 },
        ineligibleSpouse,
      );

      const values: CompleteFormValues = {
        ...baseValues,
        additionalSalaryWithinMax: '5000',
      };

      const { result } = renderHook(() => useSalaryCalculations({ values }), {
        wrapper: ({ children }) => FormikWrapper({ children, values }),
      });

      expect(result.current.exceedsCap).toBe(false);
      expect(result.current.splitAsr).toBe(false);
      expect(result.current.splitAsrType).toBeNull();
    });

    it('Staff Member under cap, spouse is at their cap', () => {
      setupUnderCap({ currentSalaryCap: 40003, ytdAsrAmount: 0 });

      const values: CompleteFormValues = {
        ...baseValues,
        additionalSalaryWithinMax: '5000',
      };

      const { result } = renderHook(() => useSalaryCalculations({ values }), {
        wrapper: ({ children }) => FormikWrapper({ children, values }),
      });

      // Staff Member: 55000 < 70000, Spouse: 40000 within $5 of 40003 (at cap)
      expect(result.current.exceedsCap).toBe(false);
      expect(result.current.splitAsr).toBe(false);
      expect(result.current.splitAsrType).toBeNull();
      expect(result.current.additionalApproval).toBe(false);
    });
  });

  describe('Married - gross salary already over cap', () => {
    beforeEach(() => {
      mockUseAdditionalSalaryRequest.mockReturnValue({
        traditional403bPercentage: 0.12,
        roth403bPercentage: 0.1,
        spouse: eligibleSpouse,
        requestData: {
          latestAdditionalSalaryRequest: {
            calculations: {
              grossAnnualSalary: 96234.65,
              currentSalaryCap: 67500,
              ytdAsrAmount: 0,
            },
            spouseCalculations: {
              grossAnnualSalary: 60190.57,
              currentSalaryCap: 67500,
              ytdAsrAmount: 0,
            },
            progressiveApprovalTier: null,
          },
        },
      } as unknown as ReturnType<typeof useAdditionalSalaryRequest>);
    });

    it('does not exceed the cap or split a backpay-only request', () => {
      const values: CompleteFormValues = {
        ...baseValues,
        currentYearSalaryNotReceived: '1424.53',
      };

      const { result } = renderHook(() => useSalaryCalculations({ values }), {
        wrapper: ({ children }) => FormikWrapper({ children, values }),
      });

      expect(result.current.exceedsCap).toBe(false);
      expect(result.current.splitAsr).toBe(false);
      expect(result.current.splitAsrType).toBeNull();
    });

    it('splits a request that adds non-backpay salary', () => {
      const values: CompleteFormValues = {
        ...baseValues,
        currentYearSalaryNotReceived: '1424.53',
        additionalSalaryWithinMax: '1000',
      };

      const { result } = renderHook(() => useSalaryCalculations({ values }), {
        wrapper: ({ children }) => FormikWrapper({ children, values }),
      });

      expect(result.current.exceedsCap).toBe(true);
      expect(result.current.splitAsr).toBe(true);
      expect(result.current.splitAsrType).toBe('user');
    });
  });

  describe('Married - backpay only with spouse over cap', () => {
    it('does not ask to split onto the spouse', () => {
      mockUseAdditionalSalaryRequest.mockReturnValue({
        traditional403bPercentage: 0.12,
        roth403bPercentage: 0.1,
        spouse: eligibleSpouse,
        requestData: {
          latestAdditionalSalaryRequest: {
            calculations: {
              grossAnnualSalary: 50000,
              currentSalaryCap: 70000,
              ytdAsrAmount: 0,
            },
            spouseCalculations: {
              grossAnnualSalary: 60000,
              currentSalaryCap: 50000,
              ytdAsrAmount: 0,
            },
          },
        },
      } as unknown as ReturnType<typeof useAdditionalSalaryRequest>);

      const values: CompleteFormValues = {
        ...baseValues,
        currentYearSalaryNotReceived: '2000',
      };

      const { result } = renderHook(() => useSalaryCalculations({ values }), {
        wrapper: ({ children }) => FormikWrapper({ children, values }),
      });

      expect(result.current.splitAsr).toBe(false);
      expect(result.current.splitAsrType).toBeNull();
    });
  });

  describe('Married - Staff Member over cap', () => {
    const setupOverCap = (
      spouseCalculations: {
        currentSalaryCap: number;
        ytdAsrAmount: number;
      },
      progressiveApprovalTier: unknown = null,
      spouse: object = eligibleSpouse,
    ) => {
      mockUseAdditionalSalaryRequest.mockReturnValue({
        traditional403bPercentage: 0.12,
        roth403bPercentage: 0.1,
        spouse,
        requestData: {
          latestAdditionalSalaryRequest: {
            calculations: {
              grossAnnualSalary: 50000,
              currentSalaryCap: 60000,
            },
            spouseCalculations: {
              grossAnnualSalary: 40000,
              ...spouseCalculations,
            },
            progressiveApprovalTier,
          },
        },
      } as unknown as ReturnType<typeof useAdditionalSalaryRequest>);
    };

    it('Staff Member over cap, spouse has no pending ASR — splitAsr', () => {
      setupOverCap({ currentSalaryCap: 50000, ytdAsrAmount: 0 });

      const values: CompleteFormValues = {
        ...baseValues,
        additionalSalaryWithinMax: '15000',
      };

      const { result } = renderHook(() => useSalaryCalculations({ values }), {
        wrapper: ({ children }) => FormikWrapper({ children, values }),
      });

      // Staff Member: 50000 + 0 + 15000 = 65000 > 60000 (exceeds)
      // Spouse: 40000 + 0 = 40000 < 50000 (under cap)
      expect(result.current.exceedsCap).toBe(true);
      expect(result.current.splitAsr).toBe(true);
      expect(result.current.splitAsrType).toBe('user');
      expect(result.current.additionalApproval).toBe(false);
    });

    it('Staff Member over cap, spouse has ASR under their cap — splitAsr', () => {
      setupOverCap({ currentSalaryCap: 50000, ytdAsrAmount: 5000 });

      const values: CompleteFormValues = {
        ...baseValues,
        additionalSalaryWithinMax: '15000',
      };

      const { result } = renderHook(() => useSalaryCalculations({ values }), {
        wrapper: ({ children }) => FormikWrapper({ children, values }),
      });

      // Staff Member: 65000 > 60000 (exceeds)
      // Spouse: 40000 + 5000 = 45000 < 50000 (under cap)
      expect(result.current.exceedsCap).toBe(true);
      expect(result.current.splitAsr).toBe(true);
      expect(result.current.splitAsrType).toBe('user');
      expect(result.current.additionalApproval).toBe(false);
    });

    it('Staff Member over cap, spouse is over their cap — additionalApproval', () => {
      setupOverCap(
        { currentSalaryCap: 50000, ytdAsrAmount: 15000 },
        { id: 'tier-1' },
      );

      const values: CompleteFormValues = {
        ...baseValues,
        additionalSalaryWithinMax: '15000',
      };

      const { result } = renderHook(() => useSalaryCalculations({ values }), {
        wrapper: ({ children }) => FormikWrapper({ children, values }),
      });

      // Staff Member: 65000 > 60000 (exceeds)
      // Spouse: 40000 + 15000 = 55000 > 50000 (exceeds)
      expect(result.current.exceedsCap).toBe(true);
      expect(result.current.splitAsr).toBe(false);
      expect(result.current.splitAsrType).toBeNull();
      expect(result.current.additionalApproval).toBe(true);
    });

    it('Staff Member over cap, spouse is at their cap — additionalApproval', () => {
      setupOverCap(
        { currentSalaryCap: 40003, ytdAsrAmount: 0 },
        { id: 'tier-1' },
      );

      const values: CompleteFormValues = {
        ...baseValues,
        additionalSalaryWithinMax: '15000',
      };

      const { result } = renderHook(() => useSalaryCalculations({ values }), {
        wrapper: ({ children }) => FormikWrapper({ children, values }),
      });

      // Staff Member: 65000 > 60000 (exceeds)
      // Spouse: 40000 within $5 of 40003 (at cap)
      expect(result.current.exceedsCap).toBe(true);
      expect(result.current.splitAsr).toBe(false);
      expect(result.current.splitAsrType).toBeNull();
      expect(result.current.additionalApproval).toBe(true);
    });

    it('Staff Member over cap, spouse exactly $5 below cap — treated as at cap', () => {
      const currentSalaryCap = 40000 + AT_CAP_TOLERANCE;
      setupOverCap({ currentSalaryCap, ytdAsrAmount: 0 }, { id: 'tier-1' });

      const values: CompleteFormValues = {
        ...baseValues,
        additionalSalaryWithinMax: '15000',
      };

      const { result } = renderHook(() => useSalaryCalculations({ values }), {
        wrapper: ({ children }) => FormikWrapper({ children, values }),
      });

      // Staff Member: 65000 > 60000 (exceeds)
      // Spouse: 40000, cap = 40005, difference = $5 (inclusive boundary — at cap)
      expect(result.current.exceedsCap).toBe(true);
      expect(result.current.splitAsr).toBe(false);
      expect(result.current.splitAsrType).toBeNull();
      expect(result.current.additionalApproval).toBe(true);
    });

    it('Staff Member over cap, spouse $6 below cap — not at cap, splitAsr', () => {
      const currentSalaryCap = 40000 + AT_CAP_TOLERANCE + 1;
      setupOverCap({ currentSalaryCap, ytdAsrAmount: 0 });

      const values: CompleteFormValues = {
        ...baseValues,
        additionalSalaryWithinMax: '15000',
      };

      const { result } = renderHook(() => useSalaryCalculations({ values }), {
        wrapper: ({ children }) => FormikWrapper({ children, values }),
      });

      // Staff Member: 65000 > 60000 (exceeds)
      // Spouse: 40000, cap = 40006, difference = $6 (outside tolerance — not at cap)
      expect(result.current.exceedsCap).toBe(true);
      expect(result.current.splitAsr).toBe(true);
      expect(result.current.splitAsrType).toBe('user');
      expect(result.current.additionalApproval).toBe(false);
    });

    it('Staff Member over cap, ineligible spouse under their cap — additionalApproval', () => {
      setupOverCap(
        { currentSalaryCap: 50000, ytdAsrAmount: 0 },
        { id: 'tier-1' },
        ineligibleSpouse,
      );

      const values: CompleteFormValues = {
        ...baseValues,
        additionalSalaryWithinMax: '15000',
      };

      const { result } = renderHook(() => useSalaryCalculations({ values }), {
        wrapper: ({ children }) => FormikWrapper({ children, values }),
      });

      expect(result.current.exceedsCap).toBe(true);
      expect(result.current.splitAsr).toBe(false);
      expect(result.current.splitAsrType).toBeNull();
      expect(result.current.additionalApproval).toBe(true);
    });
  });

  describe('Married - Staff Member at cap', () => {
    // Cases 9-12: Staff Member at cap (not over) — nothing triggers
    const setupAtCap = (
      spouseCalculations: {
        currentSalaryCap: number;
        ytdAsrAmount: number;
      },
      progressiveApprovalTier: unknown = null,
    ) => {
      mockUseAdditionalSalaryRequest.mockReturnValue({
        traditional403bPercentage: 0.12,
        roth403bPercentage: 0.1,
        spouse: eligibleSpouse,
        requestData: {
          latestAdditionalSalaryRequest: {
            calculations: {
              grossAnnualSalary: 50000,
              currentSalaryCap: 55000,
            },
            spouseCalculations: {
              grossAnnualSalary: 40000,
              ...spouseCalculations,
            },
            progressiveApprovalTier,
          },
        },
      } as unknown as ReturnType<typeof useAdditionalSalaryRequest>);
    };

    it('Staff Member at cap, spouse has no pending ASR', () => {
      setupAtCap({ currentSalaryCap: 50000, ytdAsrAmount: 0 });

      const values: CompleteFormValues = {
        ...baseValues,
        additionalSalaryWithinMax: '5000',
      };

      const { result } = renderHook(() => useSalaryCalculations({ values }), {
        wrapper: ({ children }) => FormikWrapper({ children, values }),
      });

      // Staff Member: 50000 + 0 + 5000 = 55000 = 55000 (at cap, not over)
      expect(result.current.exceedsCap).toBe(false);
      expect(result.current.splitAsr).toBe(false);
      expect(result.current.splitAsrType).toBeNull();
      expect(result.current.additionalApproval).toBe(false);
    });

    it('Staff Member at cap, spouse has ASR under their cap', () => {
      setupAtCap({ currentSalaryCap: 50000, ytdAsrAmount: 5000 });

      const values: CompleteFormValues = {
        ...baseValues,
        additionalSalaryWithinMax: '5000',
      };

      const { result } = renderHook(() => useSalaryCalculations({ values }), {
        wrapper: ({ children }) => FormikWrapper({ children, values }),
      });

      // Staff Member: 55000 = 55000 (at cap), Spouse: 45000 < 50000
      expect(result.current.exceedsCap).toBe(false);
      expect(result.current.splitAsr).toBe(false);
      expect(result.current.splitAsrType).toBeNull();
      expect(result.current.additionalApproval).toBe(false);
    });

    it('Staff Member at cap, spouse is over their cap', () => {
      setupAtCap(
        { currentSalaryCap: 50000, ytdAsrAmount: 15000 },
        { id: 'tier-1' },
      );

      const values: CompleteFormValues = {
        ...baseValues,
        additionalSalaryWithinMax: '5000',
      };

      const { result } = renderHook(() => useSalaryCalculations({ values }), {
        wrapper: ({ children }) => FormikWrapper({ children, values }),
      });

      // Staff Member: 55000 = 55000 (at cap), Spouse: 55000 > 50000
      // No room to increase — needs approval, not split
      expect(result.current.exceedsCap).toBe(false);
      expect(result.current.splitAsr).toBe(false);
      expect(result.current.splitAsrType).toBeNull();
      expect(result.current.additionalApproval).toBe(true);
    });

    it('Staff Member at cap, spouse is at their cap', () => {
      setupAtCap({ currentSalaryCap: 40003, ytdAsrAmount: 0 });

      const values: CompleteFormValues = {
        ...baseValues,
        additionalSalaryWithinMax: '5000',
      };

      const { result } = renderHook(() => useSalaryCalculations({ values }), {
        wrapper: ({ children }) => FormikWrapper({ children, values }),
      });

      // Staff Member: 55000 = 55000 (at cap), Spouse: 40000 within $5 of 40003
      expect(result.current.exceedsCap).toBe(false);
      expect(result.current.splitAsr).toBe(false);
      expect(result.current.splitAsrType).toBeNull();
      expect(result.current.additionalApproval).toBe(false);
    });
  });

  describe('Single staff member', () => {
    const setupSingle = (
      cap: number,
      progressiveApprovalTier: unknown = null,
    ) => {
      mockUseAdditionalSalaryRequest.mockReturnValue({
        traditional403bPercentage: 0.12,
        roth403bPercentage: 0.1,
        spouse: undefined,
        requestData: {
          latestAdditionalSalaryRequest: {
            calculations: { grossAnnualSalary: 50000, currentSalaryCap: cap },
            progressiveApprovalTier,
          },
        },
      } as unknown as ReturnType<typeof useAdditionalSalaryRequest>);
    };

    it('Staff Member under cap — nothing triggers', () => {
      setupSingle(70000);

      const values: CompleteFormValues = {
        ...baseValues,
        additionalSalaryWithinMax: '5000',
      };

      const { result } = renderHook(() => useSalaryCalculations({ values }), {
        wrapper: ({ children }) => FormikWrapper({ children, values }),
      });

      // Staff Member: 50000 + 0 + 5000 = 55000 < 70000
      expect(result.current.exceedsCap).toBe(false);
      expect(result.current.splitAsr).toBe(false);
      expect(result.current.splitAsrType).toBeNull();
      expect(result.current.additionalApproval).toBe(false);
    });

    it('Staff Member at cap — nothing triggers', () => {
      setupSingle(55000);

      const values: CompleteFormValues = {
        ...baseValues,
        additionalSalaryWithinMax: '5000',
      };

      const { result } = renderHook(() => useSalaryCalculations({ values }), {
        wrapper: ({ children }) => FormikWrapper({ children, values }),
      });

      // Staff Member: 50000 + 0 + 5000 = 55000 = 55000 (at cap, not over)
      expect(result.current.exceedsCap).toBe(false);
      expect(result.current.splitAsr).toBe(false);
      expect(result.current.splitAsrType).toBeNull();
      expect(result.current.additionalApproval).toBe(false);
    });

    it('Staff Member over cap — additionalApproval', () => {
      setupSingle(60000, { id: 'tier-1' });

      const values: CompleteFormValues = {
        ...baseValues,
        additionalSalaryWithinMax: '15000',
      };

      const { result } = renderHook(() => useSalaryCalculations({ values }), {
        wrapper: ({ children }) => FormikWrapper({ children, values }),
      });

      // Staff Member: 50000 + 0 + 15000 = 65000 > 60000 (exceeds)
      expect(result.current.exceedsCap).toBe(true);
      expect(result.current.splitAsr).toBe(false);
      expect(result.current.splitAsrType).toBeNull();
      expect(result.current.additionalApproval).toBe(true);
    });
  });

  describe('spouse cap fields', () => {
    const setupSpouse = (spouseCalculations: object) => {
      mockUseAdditionalSalaryRequest.mockReturnValue({
        traditional403bPercentage: 0.12,
        roth403bPercentage: 0.1,
        spouse: eligibleSpouse,
        requestData: {
          latestAdditionalSalaryRequest: {
            calculations: { grossAnnualSalary: 50000, currentSalaryCap: 60000 },
            spouseCalculations,
          },
        },
      } as unknown as ReturnType<typeof useAdditionalSalaryRequest>);
    };

    const renderCalculations = (values: CompleteFormValues = baseValues) =>
      renderHook(() => useSalaryCalculations({ values }), {
        wrapper: ({ children }) => FormikWrapper({ children, values }),
      }).result.current;

    it("returns spouse total, cap, and the API's remaining when spouse has room", () => {
      setupSpouse({
        grossAnnualSalary: 40000,
        currentSalaryCap: 50000,
        ytdAsrAmount: 2000,
        // cap - gross - ytd would be 8000; the API's figure wins
        remainingAllowableSalary: 7500,
      });

      expect(renderCalculations().spouseCap).toEqual({
        requestedAnnualSalary: 42000, // 40000 + 2000
        individualCap: 50000,
        remainingCap: 7500,
      });
    });

    it("passes the API's 0 through when spouse total exceeds cap", () => {
      setupSpouse({
        grossAnnualSalary: 40000,
        currentSalaryCap: 50000,
        ytdAsrAmount: 15000,
        remainingAllowableSalary: 0,
      });

      expect(renderCalculations().spouseCap).toEqual({
        requestedAnnualSalary: 55000,
        individualCap: 50000,
        remainingCap: 0,
      });
    });

    it('returns a null remaining when the API has none', () => {
      setupSpouse({
        grossAnnualSalary: 40000,
        currentSalaryCap: 50000,
        ytdAsrAmount: 2000,
        remainingAllowableSalary: null,
      });

      expect(renderCalculations().spouseCap).toEqual({
        requestedAnnualSalary: 42000,
        individualCap: 50000,
        remainingCap: null,
      });
    });

    it("never uses the API's remaining to decide the split", () => {
      const values: CompleteFormValues = {
        ...baseValues,
        additionalSalaryWithinMax: '15000',
      };
      const spouseCalculations = {
        grossAnnualSalary: 40000,
        currentSalaryCap: 50000,
        ytdAsrAmount: 2000,
      };
      const splitFields = ({
        splitAsr,
        splitAsrType,
        exceedsCap,
      }: ReturnType<typeof useSalaryCalculations>) => ({
        splitAsr,
        splitAsrType,
        exceedsCap,
      });

      setupSpouse({ ...spouseCalculations, remainingAllowableSalary: 0 });
      const noRoom = splitFields(renderCalculations(values));
      setupSpouse({ ...spouseCalculations, remainingAllowableSalary: 40000 });
      const plentyOfRoom = splitFields(renderCalculations(values));

      expect(noRoom).toEqual({
        splitAsr: true,
        splitAsrType: 'user',
        exceedsCap: true,
      });
      expect(plentyOfRoom).toEqual(noRoom);
    });

    it('returns null for all spouse fields when no spouse', () => {
      mockUseAdditionalSalaryRequest.mockReturnValue({
        traditional403bPercentage: 0.12,
        roth403bPercentage: 0.1,
        spouse: undefined,
        requestData: {
          latestAdditionalSalaryRequest: {
            calculations: { grossAnnualSalary: 50000, currentSalaryCap: 60000 },
          },
        },
      } as unknown as ReturnType<typeof useAdditionalSalaryRequest>);

      const values: CompleteFormValues = { ...baseValues };

      const { result } = renderHook(() => useSalaryCalculations({ values }), {
        wrapper: ({ children }) => FormikWrapper({ children, values }),
      });

      expect(result.current.spouseCap).toBeNull();
    });
  });
});
