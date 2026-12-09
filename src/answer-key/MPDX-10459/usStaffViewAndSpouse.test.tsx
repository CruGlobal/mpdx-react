import { ThemeProvider } from '@mui/material/styles';
import { act, render, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SnackbarProvider } from 'notistack';
import TestRouter from '__tests__/util/TestRouter';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import {
  afterTestResizeObserver,
  beforeTestResizeObserver,
} from '__tests__/util/windowResizeObserver';
import { AdditionalSalaryRequestProvider } from 'src/components/HrTools/AdditionalSalaryRequest/Shared/AdditionalSalaryRequestContext';
import { PageEnum } from 'src/components/HrTools/Shared/CalculationReports/Shared/sharedTypes';
import { AsrStatusEnum } from 'src/graphql/types.generated';
import theme from 'src/theme';
import {
  ViewForm,
  expectLines,
  graduateStudies,
  hcmPerson,
  internationalLines,
  lineNames,
  makeRequest,
  mocks,
  mutationSpy,
  openForm,
  privateSchool,
  renderPage,
  settlingIn,
  total,
  usLines,
} from './asrLinesSetup';

// Each test renders the whole ASR page, which is slow when the suite runs
// in parallel
jest.setTimeout(15000);

describe('MPDX-10459 International ASR lines', () => {
  beforeEach(() => {
    beforeTestResizeObserver();
  });

  afterEach(() => {
    afterTestResizeObserver();
  });

  describe('US staff', () => {
    it("shows today's 14 lines, names and order, with no private school line (5)", async () => {
      const utils = renderPage(makeRequest(), { isInternational: false });
      await openForm(utils);

      await waitFor(() => expectLines(lineNames(utils), usLines));
      expect(
        utils.queryByRole('textbox', { name: privateSchool }),
      ).not.toBeInTheDocument();
      expect(
        utils.getByText('For full-time seminary staff'),
      ).toBeInTheDocument();
    });

    it('shows a saved private school amount, and keeps the line after it is cleared (6)', async () => {
      // The server saves $0, so a build that reads the saved request would hide
      // the line once the response lands
      const utils = renderPage(makeRequest({ nonCollegePrivateSchool: 250 }), {
        isInternational: false,
        savedRequest: { nonCollegePrivateSchool: 0 },
      });
      await openForm(utils);

      const input = await utils.findByRole('textbox', { name: privateSchool });
      await waitFor(() => expect(input).toHaveValue('$250.00'));

      userEvent.clear(input);
      userEvent.type(input, '0');
      userEvent.tab();

      await waitFor(() =>
        expect(mutationSpy).toHaveGraphqlOperation(
          'UpdateAdditionalSalaryRequest',
          {
            id: 'asr-1',
            attributes: { nonCollegePrivateSchool: 0 },
          },
        ),
      );
      // Let the save's response reach the cache before checking
      await act(() => new Promise((resolve) => setTimeout(resolve, 200)));
      expect(
        utils.getByRole('textbox', { name: privateSchool }),
      ).toBeInTheDocument();
    });

    it('counts a saved private school amount in the total (8)', async () => {
      const utils = renderPage(makeRequest({ nonCollegePrivateSchool: 250 }), {
        isInternational: false,
      });
      await openForm(utils);

      await waitFor(() => expect(total(utils)).toHaveTextContent('$350'));
    });

    it('shows the US maximums in the help text (10)', async () => {
      const utils = renderPage(makeRequest(), { isInternational: false });
      await openForm(utils);

      expect(
        await utils.findByText('$25,000 Maximum, per adoption, not per year'),
      ).toBeInTheDocument();
      expect(
        utils.getByText('$21,000 Maximum per year, per child'),
      ).toBeInTheDocument();
      expect(
        utils.getByText('Maximum amount is $50,000 for primary home'),
      ).toBeInTheDocument();
      expect(utils.getByText('Maximum amount is $25,000')).toBeInTheDocument();
    });
  });

  describe('read-only view', () => {
    it("shows an international request's lines and saved amounts (11)", async () => {
      const { findByText, getByRole, getByText, queryByText } = render(
        <ThemeProvider theme={theme}>
          <SnackbarProvider>
            <TestRouter router={{ query: { accountListId: 'account-list-1' } }}>
              <GqlMockedProvider
                mocks={mocks(
                  makeRequest(
                    {
                      nonCollegePrivateSchool: 1200,
                      seminary: 700,
                      movingExpense: 450,
                    },
                    AsrStatusEnum.Pending,
                  ),
                  [hcmPerson(true)],
                )}
              >
                <AdditionalSalaryRequestProvider
                  requestId="asr-1"
                  initialPageType={PageEnum.View}
                >
                  <ViewForm />
                </AdditionalSalaryRequestProvider>
              </GqlMockedProvider>
            </TestRouter>
          </SnackbarProvider>
        </ThemeProvider>,
      );

      const rowOf = (label: string) =>
        getByText(label).closest('tr') as HTMLElement;

      expect(await findByText(privateSchool)).toBeInTheDocument();
      await waitFor(() =>
        expect(rowOf(privateSchool)).toHaveTextContent('$1,200'),
      );
      expect(rowOf(graduateStudies)).toHaveTextContent('$700');
      expect(rowOf(settlingIn)).toHaveTextContent('$450');
      expect(queryByText('Seminary')).not.toBeInTheDocument();
      expect(queryByText('Moving Expense')).not.toBeInTheDocument();
      expect(
        queryByText('For full-time seminary staff'),
      ).not.toBeInTheDocument();

      // Same International order as the form: each line's name, top to bottom
      const table = getByRole('columnheader', { name: 'Category' }).closest(
        'table',
      ) as HTMLElement;
      const names = within(table)
        .getAllByRole('row')
        .map((row) => row.querySelector('td p')?.textContent ?? '')
        .filter((name) => name !== '');
      expectLines(names, internationalLines);
      expect(names).toHaveLength(15);
    });
  });

  describe("spouse's request", () => {
    const household = [hcmPerson(false), hcmPerson(true)];

    it("follows the spouse's international status on the spouse's request (12)", async () => {
      const utils = renderPage(makeRequest(), {
        hcm: household,
        isSpouse: true,
      });
      await openForm(utils);

      expect(
        await utils.findByRole('textbox', { name: graduateStudies }),
      ).toBeInTheDocument();
      expect(
        utils.getByRole('textbox', { name: privateSchool }),
      ).toBeInTheDocument();
      expect(
        utils.queryByRole('textbox', { name: 'Seminary' }),
      ).not.toBeInTheDocument();
    });

    it("follows the primary person's US status on their own request (12)", async () => {
      const utils = renderPage(makeRequest(), { hcm: household });
      await openForm(utils);

      expect(
        await utils.findByRole('textbox', { name: 'Seminary' }),
      ).toBeInTheDocument();
      expect(
        utils.queryByRole('textbox', { name: graduateStudies }),
      ).not.toBeInTheDocument();
    });
  });
});
