import { ThemeProvider } from '@mui/material/styles';
import { render } from '@testing-library/react';
import theme from 'src/theme';
import { CurrentYearBackpayNote } from './CurrentYearBackpayNote';

const note =
  "From 12/29 through the end of February, put last year's short pay in Previous Year's Salary Not Received. This field opens again March 1.";
const moveMessage =
  "Move this amount to Previous Year's Salary Not Received. This year's salary not received can't be requested from 12/29 through the end of February.";

const renderNote = (mustMove: boolean) =>
  render(
    <ThemeProvider theme={theme}>
      <CurrentYearBackpayNote id="backpay-note" mustMove={mustMove} />
    </ThemeProvider>,
  );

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
});
