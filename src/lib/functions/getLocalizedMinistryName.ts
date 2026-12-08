import { TFunction } from 'react-i18next';

/**
 * Maps a OneApp ministry name to its display label. OneApp names Campus
 * Ministry's field and office sub-ministries plain "Field" and "Office", so
 * those get the same labels as the Field and Office goal calculation roles.
 * Display only: the saved ministry name stays the OneApp name.
 */
export const getLocalizedMinistryName = (
  t: TFunction,
  name: string | null | undefined,
): string => {
  switch (name) {
    case 'Field':
      return t('Field (Campus Ministry)');
    case 'Office':
      return t('Office (Capacity)');
    default:
      return name ?? '';
  }
};
