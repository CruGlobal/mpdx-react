import { renderHook } from '@testing-library/react';
import {
  AdditionalSalaryRequestType,
  useAdditionalSalaryRequest,
} from './AdditionalSalaryRequestContext';
import { useCurrentYearBackpayWindow } from './useCurrentYearBackpayWindow';

jest.mock('./AdditionalSalaryRequestContext', () => ({
  ...jest.requireActual('./AdditionalSalaryRequestContext'),
  useAdditionalSalaryRequest: jest.fn(),
}));

const mockUseAdditionalSalaryRequest =
  useAdditionalSalaryRequest as jest.MockedFunction<
    typeof useAdditionalSalaryRequest
  >;

const mockRequest = (
  currentYearBackpayAllowed: boolean | undefined,
  currentYearSalaryNotReceived: number | null,
) => {
  mockUseAdditionalSalaryRequest.mockReturnValue({
    requestData: {
      latestAdditionalSalaryRequest: {
        currentYearBackpayAllowed,
        currentYearSalaryNotReceived,
      },
    },
  } as unknown as AdditionalSalaryRequestType);
};

const renderWindow = (value: string | number | null | undefined) =>
  renderHook(() => useCurrentYearBackpayWindow(value)).result.current;

describe('useCurrentYearBackpayWindow', () => {
  it('is open when the API allows current-year backpay', () => {
    mockRequest(true, 1500);

    expect(renderWindow('1500')).toEqual({
      blocked: false,
      leftover: false,
      mustMove: false,
    });
  });

  it('is open when there is no request yet', () => {
    mockUseAdditionalSalaryRequest.mockReturnValue({
      requestData: undefined,
    } as unknown as AdditionalSalaryRequestType);

    expect(renderWindow('1500')).toEqual({
      blocked: false,
      leftover: false,
      mustMove: false,
    });
  });

  it('is open when the request has no window flag', () => {
    mockRequest(undefined, 1500);

    expect(renderWindow('1500').blocked).toBe(false);
  });

  it('is blocked with nothing to move when the saved amount is $0', () => {
    mockRequest(false, 0);

    expect(renderWindow('0')).toEqual({
      blocked: true,
      leftover: false,
      mustMove: false,
    });
  });

  it('treats a blank saved amount like $0', () => {
    mockRequest(false, null);

    expect(renderWindow(null)).toEqual({
      blocked: true,
      leftover: false,
      mustMove: false,
    });
  });

  it('flags a leftover saved amount that must move', () => {
    mockRequest(false, 1500);

    expect(renderWindow('1500')).toEqual({
      blocked: true,
      leftover: true,
      mustMove: true,
    });
  });

  it.each([
    ['0', '0'],
    ['blank', ''],
    ['null', null],
  ])(
    'keeps a leftover editable but needs no move once the typed value is %s',
    (_name, value) => {
      mockRequest(false, 1500);

      expect(renderWindow(value)).toEqual({
        blocked: true,
        leftover: true,
        mustMove: false,
      });
    },
  );

  it('follows the typed value, not the saved one, for the move message', () => {
    mockRequest(false, 1500);

    expect(renderWindow(200).mustMove).toBe(true);
  });
});
