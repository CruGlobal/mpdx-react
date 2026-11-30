import i18n from 'src/lib/i18n';
import translation from '../../../../../../public/locales/en/translation.json';
import { averagesNote, monthlyAverages, toChartData } from './chartData';

i18n.addResourceBundle('en', 'translation', translation);

describe('toChartData', () => {
  it('labels each month and charts missing amounts as zero', () => {
    expect(
      toChartData(
        [
          { month: '2023-01', contributions: 4000, expenses: 3500, net: 500 },
          { month: '2023-02', contributions: null, expenses: null, net: null },
        ],
        'en-US',
      ),
    ).toEqual([
      {
        month: 'Jan 2023',
        isoMonth: '2023-01',
        income: 4000,
        expenses: 3500,
        net: 500,
      },
      {
        month: 'Feb 2023',
        isoMonth: '2023-02',
        income: 0,
        expenses: 0,
        net: 0,
      },
    ]);
  });

  it('charts no amounts for the empty months before the staff member started', () => {
    expect(
      toChartData(
        [
          { month: '2023-01', contributions: 0, expenses: 0, net: 0 },
          { month: '2023-02', contributions: null, expenses: null, net: null },
          { month: '2023-03', contributions: 4000, expenses: 3500, net: 500 },
          { month: '2023-04', contributions: 0, expenses: 0, net: 0 },
        ],
        'en-US',
      ),
    ).toEqual([
      {
        month: 'Jan 2023',
        isoMonth: '2023-01',
        income: null,
        expenses: null,
        net: null,
      },
      {
        month: 'Feb 2023',
        isoMonth: '2023-02',
        income: null,
        expenses: null,
        net: null,
      },
      {
        month: 'Mar 2023',
        isoMonth: '2023-03',
        income: 4000,
        expenses: 3500,
        net: 500,
      },
      {
        month: 'Apr 2023',
        isoMonth: '2023-04',
        income: 0,
        expenses: 0,
        net: 0,
      },
    ]);
  });

  it('charts no amounts when no month has activity', () => {
    expect(
      toChartData(
        [{ month: '2023-01', contributions: 0, expenses: 0, net: 0 }],
        'en-US',
      ),
    ).toEqual([
      {
        month: 'Jan 2023',
        isoMonth: '2023-01',
        income: null,
        expenses: null,
        net: null,
      },
    ]);
  });
});

describe('averagesNote', () => {
  // Intl puts thin spaces around the dash in a month range
  const note = (months: Parameters<typeof averagesNote>[1]) =>
    averagesNote(i18n.t, months, 'en-US').replace(/\s/g, ' ');
  const month = (iso: string, amount = 1000) => ({
    month: iso,
    contributions: amount,
    expenses: amount,
  });
  const year = [
    '2025-12',
    '2026-01',
    '2026-02',
    '2026-03',
    '2026-04',
    '2026-05',
    '2026-06',
    '2026-07',
    '2026-08',
    '2026-09',
    '2026-10',
    '2026-11',
  ];

  it('names the last full months and the month in progress', () => {
    expect(note(year.map((iso) => month(iso)))).toBe(
      'Monthly averages for the last 11 full months (Dec 2025 – Oct 2026). November is still in progress.',
    );
  });

  it('names the months on record for someone who started this year', () => {
    expect(
      note(year.map((iso) => month(iso, iso < '2026-07' ? 0 : 1000))),
    ).toBe(
      'Monthly averages for the 4 full months on record (Jul – Oct 2026). November is still in progress.',
    );
  });

  it('names a single month on record', () => {
    expect(
      note(year.map((iso) => month(iso, iso < '2026-10' ? 0 : 1000))),
    ).toBe(
      'Monthly average for the 1 full month on record (Oct 2026). November is still in progress.',
    );
  });

  it('says there is no data when the API returns no months', () => {
    expect(note([])).toBe('No data available.');
  });

  it('says averages will show after the first full month', () => {
    expect(
      note(year.map((iso) => month(iso, iso < '2026-11' ? 0 : 1000))),
    ).toBe('Averages will show after your first full month.');
  });

  it('leaves the dates out when the API leaves a month unnamed', () => {
    expect(
      note([
        { contributions: 1000, expenses: 1000 },
        { contributions: 1000, expenses: 1000 },
      ]),
    ).toMatch(/^Monthly average for the last full month \(\)\./);
  });
});

describe('monthlyAverages', () => {
  // The API's last row is always the current month, still in progress.
  const currentMonth = { contributions: 900, expenses: 500 };

  it('averages contributions and expenses across the finished months', () => {
    expect(
      monthlyAverages([
        { contributions: 4000, expenses: 3500 },
        { contributions: 4200, expenses: 4500 },
        { contributions: 3200, expenses: 3100 },
        currentMonth,
      ]),
    ).toEqual({ income: 3800, expenses: 3700 });
  });

  it('leaves out the last row, even when its date is not this month', () => {
    expect(
      monthlyAverages([
        { month: '2019-11', contributions: 4000, expenses: 3000 },
        { month: '2019-12', contributions: 5000, expenses: 4000 },
        { month: '2019-12', ...currentMonth },
      ]),
    ).toEqual({ income: 4500, expenses: 3500 });
  });

  it('skips months with no amount but counts months reported as zero', () => {
    expect(
      monthlyAverages([
        { contributions: null, expenses: null },
        { contributions: 0, expenses: 1000 },
        { contributions: 3000, expenses: null },
        currentMonth,
      ]),
    ).toEqual({ income: 1500, expenses: 1000 });
  });

  it('has no average for a field with no amounts', () => {
    expect(
      monthlyAverages([
        { contributions: null, expenses: 200 },
        { contributions: undefined, expenses: 400 },
        currentMonth,
      ]),
    ).toEqual({ income: undefined, expenses: 300 });
  });

  it('leaves out the empty months before the staff member started', () => {
    // The API sends months before someone joined as $0, not null
    expect(
      monthlyAverages([
        { contributions: 0, expenses: 0 },
        { contributions: 0, expenses: 0 },
        { contributions: 4000, expenses: 3000 },
        { contributions: 5000, expenses: 3600 },
        currentMonth,
      ]),
    ).toEqual({ income: 4500, expenses: 3300 });
  });

  it('counts an empty month once activity has started', () => {
    expect(
      monthlyAverages([
        { contributions: 0, expenses: 0 },
        { contributions: 4000, expenses: 3000 },
        { contributions: 0, expenses: 0 },
        { contributions: 5000, expenses: 3600 },
        currentMonth,
      ]),
    ).toEqual({ income: 3000, expenses: 2200 });
  });

  it('has no averages when no month is finished or active', () => {
    const none = { income: undefined, expenses: undefined };
    expect(monthlyAverages([])).toEqual(none);
    expect(monthlyAverages([currentMonth])).toEqual(none);
    expect(
      monthlyAverages([{ contributions: 0, expenses: 0 }, currentMonth]),
    ).toEqual(none);
  });
});
