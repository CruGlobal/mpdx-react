import { useMemo } from 'react';
import { TFunction, useTranslation } from 'react-i18next';
import { getLocalizedMinistryName } from 'src/lib/functions/getLocalizedMinistryName';
import { MinistriesQuery, useMinistriesQuery } from './Ministries.generated';

export interface MinistryOption {
  id: string;
  /** The OneApp name, which is the value saved on the questionnaire. */
  name: string;
  label: string;
}

interface UseOneAppMinistriesResult {
  ministries: MinistryOption[];
  loading: boolean;
}

/**
 * OneApp root names whose sub-ministries are shown directly in the flat list.
 * These must match the upstream OneApp labels exactly.
 */
const CAMPUS_MINISTRY = 'Campus Ministry';
const EXPANDABLE_ROOT_MINISTRIES = [CAMPUS_MINISTRY, 'Other Ministries'];
/** Catch-all option pinned to the bottom of the list. */
const PINNED_LAST_MINISTRY = 'Other';

/** Alphabetical sort, with "Other" pinned to the end of the list. */
const compareMinistries = (a: MinistryOption, b: MinistryOption): number => {
  const aIsOther = a.name === PINNED_LAST_MINISTRY;
  const bIsOther = b.name === PINNED_LAST_MINISTRY;
  if (aIsOther || bIsOther) {
    return Number(aIsOther) - Number(bIsOther);
  }
  return a.label.localeCompare(b.label);
};

/**
 * Flattens the OneApp ministry tree into the options shown in the
 * questionnaire's ministry dropdown. Roots in {@link EXPANDABLE_ROOT_MINISTRIES}
 * are replaced by their sub-ministries; every other root is kept as a single
 * option. Ministries without a name are dropped. Campus Ministry's
 * sub-ministries get their display labels. Options are sorted alphabetically,
 * with "Other" pinned to the end.
 */
export const flattenMinistries = (
  ministries: MinistriesQuery['ministries'],
  t: TFunction,
): MinistryOption[] =>
  ministries
    .flatMap((root) =>
      EXPANDABLE_ROOT_MINISTRIES.includes(root.name ?? '')
        ? root.children.map((child) => ({
            ...child,
            isCampus: root.name === CAMPUS_MINISTRY,
          }))
        : [{ ...root, isCampus: false }],
    )
    .flatMap(({ id, name, isCampus }) =>
      name
        ? [
            {
              id,
              name,
              label: isCampus ? getLocalizedMinistryName(t, name) : name,
            },
          ]
        : [],
    )
    .sort(compareMinistries);

export const useOneAppMinistries = (): UseOneAppMinistriesResult => {
  const { t } = useTranslation();
  const { data, loading } = useMinistriesQuery({
    fetchPolicy: 'cache-first',
  });

  const ministries = useMemo(
    () => (data ? flattenMinistries(data.ministries, t) : []),
    [data, t],
  );

  return { ministries, loading };
};
