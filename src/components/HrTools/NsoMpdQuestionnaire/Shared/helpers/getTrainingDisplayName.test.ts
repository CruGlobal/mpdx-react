import { getTrainingDisplayName } from './getTrainingDisplayName';

describe('getTrainingDisplayName', () => {
  it('drops a trailing "Only"', () => {
    expect(getTrainingDisplayName('Winter 2027 NSO Only')).toBe(
      'Winter 2027 NSO',
    );
    expect(getTrainingDisplayName('Winter 2027 NSO only')).toBe(
      'Winter 2027 NSO',
    );
  });

  it('keeps "Only" that is not at the end', () => {
    expect(getTrainingDisplayName('Only Winter NSO')).toBe('Only Winter NSO');
  });

  it('keeps a name with no suffix', () => {
    expect(getTrainingDisplayName('Winter 2027 NSO')).toBe('Winter 2027 NSO');
  });

  it('passes a missing name through', () => {
    expect(getTrainingDisplayName(null)).toBeUndefined();
    expect(getTrainingDisplayName(undefined)).toBeUndefined();
  });
});
