import { partition } from 'lodash';
import { TFunction } from 'react-i18next';
import {
  AddressChangeMadeByEnum,
  ContactFilterPartnerEnum,
} from 'src/graphql/types.generated';
import { sourceToStr } from 'src/lib/sourceHelper';
import { AddressChangeHistoryQuery } from './AddressChangeHistory.generated';

export const formatPartnerFilter = (
  partner: ContactFilterPartnerEnum,
  t: TFunction,
): string => {
  const labels: Record<ContactFilterPartnerEnum, string> = {
    // Everyone who has given: the API's AddressChangeHistory::ALL_PARTNERS, so this filter adds nothing to it
    [ContactFilterPartnerEnum.GaveOneOrMore]: t('All Partners'),
    [ContactFilterPartnerEnum.GaveLastTwoYears]: t('Gave in the Last 2 Years'),
    [ContactFilterPartnerEnum.Lost]: t('Lost Partners'),
  };
  return labels[partner];
};

export type AddressChangeRow =
  AddressChangeHistoryQuery['addressChangeHistory']['nodes'][number];

export type MadeByOption =
  AddressChangeHistoryQuery['addressChangeHistory']['madeByOptions'][number];

export const formatMadeByOption = (
  option: MadeByOption,
  currentUserId: string | undefined,
  t: TFunction,
): string => {
  if (option.type === AddressChangeMadeByEnum.Source) {
    return sourceToStr(t, option.label);
  }
  if (option.type === AddressChangeMadeByEnum.UnknownUser) {
    return t('Not recorded (before Nov 2026)');
  }
  if (option.user && option.user.id === currentUserId) {
    return t('You');
  }
  return option.label;
};

interface MadeByMenuOption {
  value: string;
  label: string;
  tooltip?: string;
}

export const groupMadeByOptions = (
  options: MadeByOption[],
  currentUserId: string | undefined,
  t: TFunction,
): { automatic: MadeByMenuOption[]; mpdx: MadeByMenuOption[] } => {
  const toMenuItem = (option: MadeByOption): MadeByMenuOption => ({
    value: option.id,
    label: formatMadeByOption(option, currentUserId, t),
    ...(option.type === AddressChangeMadeByEnum.UnknownUser && {
      tooltip: t(
        "MPDX started saving who made each change in Nov 2026. Changes made in MPDX before then don't have a name.",
      ),
    }),
  });
  const [sourceOptions, mpdxOptions] = partition(
    options,
    (option) => option.type === AddressChangeMadeByEnum.Source,
  );

  return {
    automatic: sourceOptions.map(toMenuItem),
    mpdx: mpdxOptions.map(toMenuItem),
  };
};
