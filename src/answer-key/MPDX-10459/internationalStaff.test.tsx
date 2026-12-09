import { fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  afterTestResizeObserver,
  beforeTestResizeObserver,
} from '__tests__/util/windowResizeObserver';
import {
  expectLines,
  graduateStudies,
  internationalLines,
  lineNames,
  makeRequest,
  mutationSpy,
  openForm,
  privateSchool,
  renderPage,
  settlingIn,
  total,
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

  describe('international staff', () => {
    it('shows the private school line right after college (1)', async () => {
      const utils = renderPage(makeRequest(), { isInternational: true });
      await openForm(utils);

      await waitFor(() =>
        expect(
          utils.getByRole('textbox', { name: privateSchool }),
        ).toBeInTheDocument(),
      );
      const names = lineNames(utils);
      expect(names.indexOf(privateSchool)).toBe(
        names.indexOf("Children's college education") + 1,
      );
    });

    it('shows Approved Graduate Studies and no Seminary (2)', async () => {
      const utils = renderPage(makeRequest(), { isInternational: true });
      await openForm(utils);

      expect(
        await utils.findByRole('textbox', { name: graduateStudies }),
      ).toBeInTheDocument();
      expect(
        utils.queryByRole('textbox', { name: 'Seminary' }),
      ).not.toBeInTheDocument();
      expect(utils.queryByText('Seminary')).not.toBeInTheDocument();
      expect(
        utils.queryByText('For full-time seminary staff'),
      ).not.toBeInTheDocument();
    });

    it('shows Settling-in and no Moving Expense (3)', async () => {
      const utils = renderPage(makeRequest(), { isInternational: true });
      await openForm(utils);

      expect(
        await utils.findByRole('textbox', { name: settlingIn }),
      ).toBeInTheDocument();
      expect(
        utils.queryByRole('textbox', { name: 'Moving Expense' }),
      ).not.toBeInTheDocument();
      expect(utils.queryByText('Moving Expense')).not.toBeInTheDocument();
    });

    it("shows the 15 lines in the International form's order (4)", async () => {
      const utils = renderPage(makeRequest(), { isInternational: true });
      await openForm(utils);

      await waitFor(() => expectLines(lineNames(utils), internationalLines));
      expect(lineNames(utils)).toHaveLength(15);
    });

    it('saves a private school amount and adds it to the total (7)', async () => {
      const utils = renderPage(makeRequest(), { isInternational: true });
      await openForm(utils);
      await waitFor(() => expect(total(utils)).toHaveTextContent('$100'));

      const input = await utils.findByRole('textbox', { name: privateSchool });
      userEvent.clear(input);
      userEvent.type(input, '500');
      userEvent.tab();

      await waitFor(() =>
        expect(mutationSpy).toHaveGraphqlOperation(
          'UpdateAdditionalSalaryRequest',
          {
            id: 'asr-1',
            attributes: { nonCollegePrivateSchool: 500 },
          },
        ),
      );
      await waitFor(() => expect(total(utils)).toHaveTextContent('$600'));
    });

    it('flags Adoption over the international maximum by name (9)', async () => {
      const utils = renderPage(makeRequest({ adoption: 30001 }), {
        isInternational: true,
      });
      await openForm(utils);

      userEvent.click(await utils.findByRole('button', { name: /submit/i }));

      expect(
        await utils.findByText(
          'The following fields exceed their limits: Adoption',
        ),
      ).toBeInTheDocument();
    });

    it('keeps Adoption under the international maximum free of a limit error (9)', async () => {
      // $27,000 is over the US maximum but under the international one
      const utils = renderPage(makeRequest({ adoption: 27000 }), {
        isInternational: true,
      });
      await openForm(utils);

      userEvent.click(await utils.findByRole('button', { name: /submit/i }));

      expect(await utils.findByRole('dialog')).toBeInTheDocument();
      expect(utils.queryByText(/exceed their limits/)).not.toBeInTheDocument();
    });

    it('puts no maximum on Graduate Studies or private school (9)', async () => {
      const utils = renderPage(
        makeRequest({ seminary: 999999, nonCollegePrivateSchool: 999999 }),
        { isInternational: true },
      );
      await openForm(utils);

      userEvent.click(await utils.findByRole('button', { name: /submit/i }));

      expect(await utils.findByRole('dialog')).toBeInTheDocument();
      expect(utils.queryByText(/exceed their limits/)).not.toBeInTheDocument();
      expect(utils.queryByText(/Exceeds .* limit/)).not.toBeInTheDocument();
    });

    it('names Graduate Studies in a below-zero error (9)', async () => {
      const utils = renderPage(makeRequest(), { isInternational: true });
      await openForm(utils);

      const input = await utils.findByRole('textbox', {
        name: graduateStudies,
      });
      fireEvent.change(input, { target: { value: '-5' } });
      userEvent.tab();

      expect(
        await utils.findByText('Graduate Studies must be positive'),
      ).toBeInTheDocument();
      expect(
        utils.queryByText('Seminary must be positive'),
      ).not.toBeInTheDocument();
    });

    it('names Settling-in in a below-zero error (9)', async () => {
      const utils = renderPage(makeRequest(), { isInternational: true });
      await openForm(utils);

      const input = await utils.findByRole('textbox', { name: settlingIn });
      fireEvent.change(input, { target: { value: '-5' } });
      userEvent.tab();

      expect(
        await utils.findByText('Settling-in/Moving must be positive'),
      ).toBeInTheDocument();
      expect(
        utils.queryByText('Moving Expense must be positive'),
      ).not.toBeInTheDocument();
    });

    it('shows the international maximums in the help text (10)', async () => {
      const utils = renderPage(makeRequest(), { isInternational: true });
      await openForm(utils);

      expect(
        await utils.findByText('$30,000 Maximum, per adoption, not per year'),
      ).toBeInTheDocument();
      expect(
        utils.getByText('$22,000 Maximum per year, per child'),
      ).toBeInTheDocument();
      expect(
        utils.getByText('Maximum amount is $60,000 for primary home'),
      ).toBeInTheDocument();
      expect(utils.getByText('Maximum amount is $26,000')).toBeInTheDocument();
    });
  });
});
