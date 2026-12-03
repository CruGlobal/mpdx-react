import { ThemeProvider } from '@mui/material/styles';
import { render } from '__tests__/util/testingLibraryReactMock';
import theme from 'src/theme';
import { AverageKey } from './AverageKey';
import { IncomeExpensesAverages } from './IncomeExpensesChart';

interface TestComponentProps {
  averages?: IncomeExpensesAverages;
  note?: string;
}

const TestComponent: React.FC<TestComponentProps> = ({
  averages = { income: 56150 / 11, expenses: 53450 / 11 },
  note = 'Monthly averages for the last 11 full months.',
}) => (
  <ThemeProvider theme={theme}>
    <AverageKey averages={averages} note={note} />
  </ThemeProvider>
);

describe('AverageKey', () => {
  it('lists each series with its average, then the difference', () => {
    const { getByTestId } = render(<TestComponent />);

    const key = getByTestId('MonthlySummaryAverageKey');

    expect(Array.from(key.children).map((item) => item.textContent)).toEqual([
      'Contributionsavg $5,104.55',
      'Expensesavg $4,859.09',
      'Avg. difference+$245.46',
    ]);
  });

  it('shows the amounts at 14px, weight 600', () => {
    const { getByText } = render(<TestComponent />);

    ['$5,104.55', '$4,859.09', '+$245.46'].forEach((amount) =>
      expect(getByText(amount)).toHaveStyle({
        fontSize: '14px',
        fontWeight: 600,
      }),
    );
  });

  it('signs a negative difference', () => {
    const { getByText } = render(
      <TestComponent averages={{ income: 4000, expenses: 4100 }} />,
    );

    expect(getByText('-$100.00')).toBeInTheDocument();
  });

  it('shows no sign on a zero difference', () => {
    const { getByText } = render(
      <TestComponent averages={{ income: 4000, expenses: 4000 }} />,
    );

    expect(getByText('$0.00').previousSibling).toHaveTextContent(
      'Avg. difference',
    );
  });

  it('draws a bar swatch and a line swatch in the same pattern as its line', () => {
    const { getByTestId } = render(<TestComponent />);

    const key = getByTestId('MonthlySummaryAverageKey');

    expect(
      Array.from(key.querySelectorAll('svg[aria-hidden="true"] rect')).map(
        (rect) => rect.getAttribute('fill'),
      ),
    ).toEqual(['#43A047', '#B71C1C']);
    expect(
      Array.from(
        key.querySelectorAll('svg[aria-hidden="true"] line[stroke-width="3"]'),
      ).map((line) => [
        line.getAttribute('stroke'),
        line.getAttribute('stroke-dasharray'),
      ]),
    ).toEqual([
      ['#1B5E20', '12 6'],
      ['#B71C1C', '3 4'],
    ]);
  });

  it('shows the note under the key in small gray text', () => {
    const { getByText, getByTestId } = render(<TestComponent />);

    const note = getByText('Monthly averages for the last 11 full months.');

    expect(
      getByTestId('MonthlySummaryAverageKey').compareDocumentPosition(note) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(note).toHaveStyle({ fontSize: '13px', color: '#757575' });
  });

  it('lists the series without averages or a difference when there are no averages', () => {
    const { getByTestId, getByText } = render(
      <TestComponent
        averages={{}}
        note="Averages will show after your first full month."
      />,
    );

    expect(
      Array.from(getByTestId('MonthlySummaryAverageKey').children).map(
        (item) => item.textContent,
      ),
    ).toEqual(['Contributions', 'Expenses']);
    expect(
      getByText('Averages will show after your first full month.'),
    ).toBeInTheDocument();
  });
});
