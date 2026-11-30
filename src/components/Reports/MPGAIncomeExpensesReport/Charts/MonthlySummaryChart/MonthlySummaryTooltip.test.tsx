import { ThemeProvider } from '@mui/material/styles';
import { render } from '__tests__/util/testingLibraryReactMock';
import theme from 'src/theme';
import { MonthlySummaryTooltip } from './MonthlySummaryTooltip';

const renderTooltip = (net: number) =>
  render(
    <ThemeProvider theme={theme}>
      <MonthlySummaryTooltip
        label="Jul 2026"
        month={{ income: 5000, expenses: 5000 - net, net }}
        incomeName="Contributions"
        formatAmount={(value) => `$${value}`}
      />
    </ThemeProvider>,
  );

describe('MonthlySummaryTooltip', () => {
  it('shows the month, income, expenses and net', () => {
    const { getByText } = renderTooltip(200);

    expect(getByText('Jul 2026')).toBeInTheDocument();
    expect(getByText('Contributions: $5000')).toBeInTheDocument();
    expect(getByText('Expenses: $4800')).toBeInTheDocument();
    expect(getByText('Net: $200')).toBeInTheDocument();
  });

  it.each([
    [200, theme.palette.success.main],
    [-200, theme.palette.error.main],
    [0, 'inherit'],
  ])('colors a net of %s', (net, color) => {
    const { getByText } = renderTooltip(net);

    expect(getByText(`Net: $${net}`)).toHaveStyle({ color });
  });
});
