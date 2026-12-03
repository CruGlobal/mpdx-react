import { ThemeProvider } from '@mui/material/styles';
import { render } from '@testing-library/react';
import { Settings } from 'luxon';
import theme from 'src/theme';
import {
  AdditionalSalaryRequestType,
  useAdditionalSalaryRequest,
} from '../../Shared/AdditionalSalaryRequestContext';
import { CurrentYearBackpayNote } from './CurrentYearBackpayNote';

jest.mock('../../Shared/AdditionalSalaryRequestContext', () => ({
  ...jest.requireActual('../../Shared/AdditionalSalaryRequestContext'),
  useAdditionalSalaryRequest: jest.fn(),
}));

const mockUseAdditionalSalaryRequest =
  useAdditionalSalaryRequest as jest.MockedFunction<
    typeof useAdditionalSalaryRequest
  >;

const note =
  "Opens March 1, 2021. Put any 2020 short pay in Previous year's (2020) salary not received, below.";
const moveMessage =
  "Move this amount to Previous Year's Salary Not Received. This year's salary not received can't be requested from 12/29 through the end of February.";

const renderNote = (mustMove: boolean, asrYear = 2021) => {
  mockUseAdditionalSalaryRequest.mockReturnValue({
    requestData: { latestAdditionalSalaryRequest: { asrYear } },
  } as unknown as AdditionalSalaryRequestType);

  return render(
    <ThemeProvider theme={theme}>
      <CurrentYearBackpayNote id="backpay-note" mustMove={mustMove} />
    </ThemeProvider>,
  );
};

describe('CurrentYearBackpayNote', () => {
  it('shows the window note when nothing needs to move', () => {
    const { getByText, queryByText } = renderNote(false);

    expect(getByText(note)).toHaveAttribute('id', 'backpay-note');
    expect(queryByText(moveMessage)).not.toBeInTheDocument();
  });

  it('shows the move message instead when an amount must move', () => {
    const { getByText, queryByText } = renderNote(true);

    expect(getByText(moveMessage)).toHaveAttribute('id', 'backpay-note');
    expect(queryByText(note)).not.toBeInTheDocument();
  });

  // MPDX-10443: on 12/29-12/31 the calendar year lags the request year, so the
  // note must name the request's years, not the browser's
  describe('years follow the request year, not the date', () => {
    const originalNow = Settings.now;

    afterEach(() => {
      Settings.now = originalNow;
    });

    it.each([
      ['on 12/30', new Date(2026, 11, 30)],
      ['in January', new Date(2027, 0, 15)],
    ])('names the request years %s', (_when, date) => {
      Settings.now = () => date.valueOf();

      const { getByText } = renderNote(false, 2027);

      expect(
        getByText(
          "Opens March 1, 2027. Put any 2026 short pay in Previous year's (2026) salary not received, below.",
        ),
      ).toBeInTheDocument();
    });
  });
});
