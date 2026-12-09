import i18n from 'src/lib/i18n';
import { getFieldConfig } from './AdditionalSalaryRequestContext';

const labels = (isInternational?: boolean) =>
  Object.fromEntries(
    getFieldConfig(i18n.t, isInternational).map(({ key, label }) => [
      key,
      label,
    ]),
  );

describe('getFieldConfig', () => {
  it('includes private school with no maximum for everyone', () => {
    [false, true].forEach((isInternational) => {
      const privateSchool = getFieldConfig(i18n.t, isInternational).find(
        ({ key }) => key === 'nonCollegePrivateSchool',
      );

      expect(privateSchool).toEqual({
        key: 'nonCollegePrivateSchool',
        label: 'Private School',
      });
    });
  });

  it('keeps the same keys for US and international staff', () => {
    expect(Object.keys(labels(true))).toEqual(Object.keys(labels(false)));
  });

  it('uses the US names when no staff type is given', () => {
    expect(labels()).toEqual(labels(false));
    expect(labels()).toMatchObject({
      seminary: 'Seminary',
      movingExpense: 'Moving Expense',
    });
  });

  it('uses the international names for international staff', () => {
    expect(labels(true)).toMatchObject({
      seminary: 'Graduate Studies',
      movingExpense: 'Settling-in/Moving',
      adoption: 'Adoption',
    });
  });

  it('keeps the maximum keys for international staff', () => {
    const adoption = getFieldConfig(i18n.t, true).find(
      ({ key }) => key === 'adoption',
    );

    expect(adoption).toMatchObject({
      salaryInfoIntKey: 'maxAdoptionInt',
      salaryInfoUssKey: 'maxAdoptionUss',
    });
  });
});
