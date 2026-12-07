import { getLocalizedMinistryName } from './getLocalizedMinistryName';

const t = (key: string) => key;

describe('getLocalizedMinistryName', () => {
  it.each([
    ['Field', 'Field (Campus Ministry)'],
    ['Office', 'Office (Capacity)'],
  ])(
    'labels the OneApp Campus Ministry "%s" ministry as "%s"',
    (name, expected) => {
      expect(getLocalizedMinistryName(t, name)).toBe(expected);
    },
  );

  it('returns any other ministry name unchanged', () => {
    expect(getLocalizedMinistryName(t, 'Athletes in Action')).toBe(
      'Athletes in Action',
    );
  });

  it('returns an empty string for a missing name', () => {
    expect(getLocalizedMinistryName(t, null)).toBe('');
    expect(getLocalizedMinistryName(t, undefined)).toBe('');
  });
});
