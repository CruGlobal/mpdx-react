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
