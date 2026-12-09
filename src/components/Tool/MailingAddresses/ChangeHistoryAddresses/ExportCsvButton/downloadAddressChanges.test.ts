import i18n from 'src/lib/i18n';
import {
  currentUserId,
  mockAddressChanges,
} from '../ChangeHistoryAddressesMock';
import {
  createAddressChangesCsv,
  downloadAddressChanges,
} from './downloadAddressChanges';

const getStatusLabel = () => 'Partner - Financial';

describe('createAddressChangesCsv', () => {
  it('builds a header and a row per change', () => {
    const rows = createAddressChangesCsv({
      addressChanges: mockAddressChanges,
      currentUserId,
      getStatusLabel,
      t: i18n.t,
      locale: 'en-US',
    });

    expect(rows).toHaveLength(mockAddressChanges.length + 1);
    expect(rows[0]).toEqual([
      'Date',
      'Partner',
      'Donor Account Numbers',
      'Status',
      'Address',
      'Previous Address',
      'Made by',
      'Primary phone (current)',
      'Primary email (current)',
    ]);
    expect(rows[1]).toEqual([
      'Sep 30, 2026',
      'Dalmation, Pongo and Perdita',
      '10001',
      'Partner - Financial',
      '2125 6th Ave W, Seattle, WA 98119',
      '98 Lake St, Seattle, WA 98109',
      'Automatic update from US Donation Services',
      '(206) 555-0100',
      'pongo@example.com',
    ]);
  });

  it('leaves the previous address blank when there is none', () => {
    const rows = createAddressChangesCsv({
      addressChanges: mockAddressChanges,
      currentUserId,
      getStatusLabel,
      t: i18n.t,
      locale: 'en-US',
    });

    expect(rows[6][1]).toBe('Doe, John and Jane');
    expect(rows[6][5]).toBe('');
  });

  it('leaves the phone and email blank when the partner has none', () => {
    const rows = createAddressChangesCsv({
      addressChanges: mockAddressChanges,
      currentUserId,
      getStatusLabel,
      t: i18n.t,
      locale: 'en-US',
    });

    expect(rows[6].slice(-2)).toEqual(['', '']);
  });
});

describe('downloadAddressChanges', () => {
  it('downloads the address change history CSV', () => {
    const link = document.createElement('a');
    const setAttribute = jest.spyOn(link, 'setAttribute');
    const click = jest.spyOn(link, 'click').mockImplementation();
    jest.spyOn(document, 'createElement').mockReturnValue(link);

    downloadAddressChanges({
      addressChanges: mockAddressChanges,
      currentUserId,
      getStatusLabel,
      t: i18n.t,
      locale: 'en-US',
    });

    expect(setAttribute).toHaveBeenCalledWith(
      'download',
      'Address Change History.csv',
    );
    expect(click).toHaveBeenCalled();
  });
});
