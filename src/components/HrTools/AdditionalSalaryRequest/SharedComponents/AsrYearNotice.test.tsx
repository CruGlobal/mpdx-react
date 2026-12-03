import { ThemeProvider } from '@mui/material/styles';
import { render } from '@testing-library/react';
import theme from 'src/theme';
import {
  AdditionalSalaryRequestType,
  useAdditionalSalaryRequest,
} from '../Shared/AdditionalSalaryRequestContext';
import { AsrYearNotice } from './AsrYearNotice';

jest.mock('../Shared/AdditionalSalaryRequestContext', () => ({
  ...jest.requireActual('../Shared/AdditionalSalaryRequestContext'),
  useAdditionalSalaryRequest: jest.fn(),
}));

const mockUseAdditionalSalaryRequest =
  useAdditionalSalaryRequest as jest.MockedFunction<
    typeof useAdditionalSalaryRequest
  >;

// The test setup pins Luxon's clock to 2020
const renderNotice = (
  requestData: AdditionalSalaryRequestType['requestData'],
) => {
  mockUseAdditionalSalaryRequest.mockReturnValue({
    requestData,
  } as unknown as AdditionalSalaryRequestType);

  return render(
    <ThemeProvider theme={theme}>
      <AsrYearNotice />
    </ThemeProvider>,
  );
};

const withAsrYear = (asrYear: number | undefined) =>
  ({
    latestAdditionalSalaryRequest: { asrYear },
  }) as AdditionalSalaryRequestType['requestData'];

describe('AsrYearNotice', () => {
  it('shows the request year when it is past the calendar year', () => {
    const { getByRole } = renderNotice(withAsrYear(2023));

    expect(getByRole('alert')).toHaveTextContent(
      'Requests submitted after December 28 count toward 2023.',
    );
  });

  it.each([
    ['the same as', 2020],
    ['before', 2019],
  ])('hides when the request year is %s the calendar year', (_name, year) => {
    const { queryByRole } = renderNotice(withAsrYear(year));

    expect(queryByRole('alert')).not.toBeInTheDocument();
  });

  it('hides when the request has no year', () => {
    const { queryByRole } = renderNotice(withAsrYear(undefined));

    expect(queryByRole('alert')).not.toBeInTheDocument();
  });

  it('hides when there is no request', () => {
    const { queryByRole } = renderNotice(undefined);

    expect(queryByRole('alert')).not.toBeInTheDocument();
  });
});
