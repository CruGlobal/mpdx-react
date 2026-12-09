import { renderHook } from '@testing-library/react';
import {
  AdditionalSalaryRequestType,
  useAdditionalSalaryRequest,
} from './AdditionalSalaryRequestContext';
import { useCompleteFormCategories } from './useCompleteFormCategories';

jest.mock('./AdditionalSalaryRequestContext', () => ({
  ...jest.requireActual('./AdditionalSalaryRequestContext'),
  useAdditionalSalaryRequest: jest.fn(),
}));

const mockUseAdditionalSalaryRequest =
  useAdditionalSalaryRequest as jest.MockedFunction<
    typeof useAdditionalSalaryRequest
  >;

const mockContext = (
  context: Pick<AdditionalSalaryRequestType, 'currentYear' | 'requestData'>,
) => {
  mockUseAdditionalSalaryRequest.mockReturnValue({
    salaryInfo: undefined,
    ...context,
  } as unknown as AdditionalSalaryRequestType);
};

const yearLabels = () => {
  const { result } = renderHook(() => useCompleteFormCategories());
  const labelFor = (key: string) =>
    result.current.find((category) => category.key === key)?.label;
  return {
    current: labelFor('currentYearSalaryNotReceived'),
    previous: labelFor('previousYearSalaryNotReceived'),
  };
};

describe('useCompleteFormCategories year labels', () => {
  it("uses the request's asrYear and the year before it", () => {
    mockContext({
      currentYear: 2026,
      requestData: {
        latestAdditionalSalaryRequest: { asrYear: 2027 },
      } as AdditionalSalaryRequestType['requestData'],
    });

    expect(yearLabels()).toEqual({
      current:
        "Current year's (2027) salary not received due to inadequate support",
      previous:
        "Previous year's (2026) salary not received due to inadequate support",
    });
  });

  it("falls back to the browser's year when there is no request", () => {
    mockContext({ currentYear: 2026, requestData: undefined });

    expect(yearLabels()).toEqual({
      current:
        "Current year's (2026) salary not received due to inadequate support",
      previous:
        "Previous year's (2025) salary not received due to inadequate support",
    });
  });

  it("falls back to today's year when the context has no year", () => {
    // The test setup pins Luxon's clock to 2020
    mockContext({ currentYear: undefined, requestData: undefined });

    expect(yearLabels()).toEqual({
      current:
        "Current year's (2020) salary not received due to inadequate support",
      previous:
        "Previous year's (2019) salary not received due to inadequate support",
    });
  });
});

const salaryInfo = {
  maxAdoptionInt: 30000,
  maxAdoptionUss: 25000,
  maxCollegeInt: 22000,
  maxCollegeUss: 21000,
  maxHousingDownPaymentInt: 60000,
  maxHousingDownPaymentUss: 50000,
  maxAutoPurchaseInt: 26000,
  maxAutoPurchaseUss: 25000,
};

const categoriesFor = (
  isInternational: boolean,
  openedPrivateSchoolAmount?: string,
) => {
  mockUseAdditionalSalaryRequest.mockReturnValue({
    currentYear: 2026,
    requestData: undefined,
    salaryInfo,
    isInternational,
  } as unknown as AdditionalSalaryRequestType);
  const { result } = renderHook(() =>
    useCompleteFormCategories(openedPrivateSchoolAmount),
  );
  return result.current;
};

const categoryFor = (
  categories: ReturnType<typeof categoriesFor>,
  key: string,
) => categories.find((category) => category.key === key);

describe('useCompleteFormCategories for international staff', () => {
  it("lists the International form's lines in its order", () => {
    expect(categoriesFor(true).map(({ label }) => label)).toEqual([
      "Current year's (2026) salary not received due to inadequate support",
      "Previous year's (2025) salary not received due to inadequate support",
      'Additional salary not exceeding your Maximum Allowable Salary level',
      'Adoption',
      'Counseling that is not for the treatment of a medical condition',
      'Healthcare expenses that exceed the annual reimbursable limit',
      'Babysitting for ministry meetings, training, and retreats',
      "Children's expenses on a ministry trip",
      "Children's college education",
      'Non-College Private School Expenses',
      'Approved Graduate Studies',
      'Housing Down Payment',
      'Auto purchase',
      'Settling-in expenses/moving',
      'Reimbursable expenses that were not approved within 90 days',
    ]);
  });

  it('drops the seminary description from Approved Graduate Studies', () => {
    expect(categoryFor(categoriesFor(true), 'seminary')).toEqual({
      key: 'seminary',
      label: 'Approved Graduate Studies',
    });
  });

  it('shows the international maximums', () => {
    const categories = categoriesFor(true);

    expect(categoryFor(categories, 'adoption')?.description).toBe(
      '$30,000 Maximum, per adoption, not per year',
    );
    expect(
      categoryFor(categories, 'childrenCollegeEducation')?.description,
    ).toBe('$22,000 Maximum per year, per child');
    expect(categoryFor(categories, 'housingDownPayment')?.description).toBe(
      'Maximum amount is $60,000 for primary home',
    );
    expect(categoryFor(categories, 'autoPurchase')?.description).toBe(
      'Maximum amount is $26,000',
    );
  });
});

describe('useCompleteFormCategories for US staff', () => {
  it('keeps the US lines and hides private school when the form opened at 0', () => {
    const categories = categoriesFor(false, '0');

    expect(categories.map(({ key }) => key)).toEqual([
      'currentYearSalaryNotReceived',
      'previousYearSalaryNotReceived',
      'additionalSalaryWithinMax',
      'adoption',
      'counselingNonMedical',
      'healthcareExpensesExceedingLimit',
      'babysittingMinistryEvents',
      'childrenMinistryTripExpenses',
      'childrenCollegeEducation',
      'movingExpense',
      'seminary',
      'housingDownPayment',
      'autoPurchase',
      'expensesNotApprovedWithin90Days',
    ]);
    expect(categoryFor(categories, 'seminary')).toEqual({
      key: 'seminary',
      label: 'Seminary',
      description: 'For full-time seminary staff',
    });
  });

  it('shows private school after college when the form opened with an amount', () => {
    const keys = categoriesFor(false, '250').map(({ key }) => key);

    expect(keys.indexOf('nonCollegePrivateSchool')).toBe(
      keys.indexOf('childrenCollegeEducation') + 1,
    );
  });

  it('shows the US maximums', () => {
    const categories = categoriesFor(false);

    expect(categoryFor(categories, 'adoption')?.description).toBe(
      '$25,000 Maximum, per adoption, not per year',
    );
    expect(
      categoryFor(categories, 'childrenCollegeEducation')?.description,
    ).toBe('$21,000 Maximum per year, per child');
    expect(categoryFor(categories, 'housingDownPayment')?.description).toBe(
      'Maximum amount is $50,000 for primary home',
    );
    expect(categoryFor(categories, 'autoPurchase')?.description).toBe(
      'Maximum amount is $25,000',
    );
  });
});
