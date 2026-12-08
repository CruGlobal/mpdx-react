import { StatusEnum } from 'src/graphql/types.generated';
import { Contact } from './Layout/Table/TableHead/TableHead';

const SOLID_MONTHLY_SUPPORT_MONTHS = 12;

interface InHandMonthlyEquivalent {
  amount: number;
  months: Contact['months'];
  numMonths: number;
}

const isFinancialPartner = (contact: Contact): boolean =>
  contact.status?.toUpperCase() === StatusEnum.PartnerFinancial;

const getCommitment = (contact: Contact): number | null => {
  if (!isFinancialPartner(contact)) {
    return null;
  }
  const { pledgeAmount, pledgeFrequency } = contact;
  if (!pledgeAmount || !pledgeFrequency) {
    return null;
  }
  return pledgeAmount / parseFloat(pledgeFrequency);
};

export const getCommittedMonthlyEquivalent = (
  contact: Contact,
): number | null => {
  const commitment = getCommitment(contact);
  return commitment === null ? null : Math.round(commitment);
};

// The rate gifts in giftCurrency were converted to the report currency at, from the
// months whose gifts were all in that currency
const getConversionRate = (
  contacts: Contact[],
  giftCurrency: string,
): number | null => {
  let amount = 0;
  let converted = 0;
  contacts.forEach((contact) =>
    contact.months.forEach(({ donations, total }) => {
      if (donations.length === 0) {
        return;
      }
      if (donations.some((gift) => gift.currency !== giftCurrency)) {
        return;
      }
      amount += donations.reduce((sum, gift) => sum + gift.amount, 0);
      converted += total;
    }),
  );
  return amount > 0 && converted > 0 ? converted / amount : null;
};

// The rate other contacts on the report got for a currency, worked out once per currency
type ReportRate = (giftCurrency: string) => number | null;

const makeReportRate = (reportContacts: Contact[]): ReportRate => {
  const rates = new Map<string, number | null>();
  return (giftCurrency) => {
    if (!rates.has(giftCurrency)) {
      rates.set(giftCurrency, getConversionRate(reportContacts, giftCurrency));
    }
    return rates.get(giftCurrency) ?? null;
  };
};

// The rate to convert the commitment to the report's currency at: the contact's own
// gifts' rate, else the rate other contacts on the report got for that currency
const getCommitmentRate = (
  contact: Contact,
  currency: string,
  reportRate: ReportRate,
): number | null => {
  const { pledgeCurrency } = contact;
  if (!pledgeCurrency || pledgeCurrency === currency) {
    return 1;
  }
  return (
    getConversionRate([contact], pledgeCurrency) ?? reportRate(pledgeCurrency)
  );
};

/*
 * Average the gifts over the most recent minMonths months, or over the commitment
 * frequency when it is longer. contact.months is newest first.
 */
export const getInHandMonthlyEquivalent = (
  contact: Contact,
  minMonths: number,
): InHandMonthlyEquivalent | null => {
  if (!isFinancialPartner(contact) || !contact.pledgeFrequency) {
    return null;
  }

  const numMonths = Math.max(minMonths, parseInt(contact.pledgeFrequency));
  // Skip the first month because it is the current month and monthly partners may
  // not have given yet.
  const months = contact.months.slice(1, numMonths + 1);
  const total = months.reduce((sum, month) => sum + month.total, 0);

  return { amount: Math.round(total / numMonths), months, numMonths };
};

interface ContactSolidMonthlySupport {
  amount: number;
  // Counted at 0 because the commitment could not be converted to the report's currency
  unconverted: boolean;
}

const getContactSolidMonthlySupport = (
  contact: Contact,
  currency: string,
  reportRate: ReportRate,
): ContactSolidMonthlySupport => {
  const commitment = getCommitment(contact);
  const inHand = getInHandMonthlyEquivalent(
    contact,
    SOLID_MONTHLY_SUPPORT_MONTHS,
  );
  if (commitment === null || inHand === null) {
    return { amount: 0, unconverted: false };
  }
  const rate = getCommitmentRate(contact, currency, reportRate);
  if (rate === null) {
    return { amount: 0, unconverted: true };
  }
  // Refunds can make the in-hand amount negative; a partner never counts below 0
  return {
    amount: Math.max(0, Math.min(Math.round(commitment * rate), inHand.amount)),
    unconverted: false,
  };
};

/*
 * The In Hand Monthly Equivalent over 12 months, capped at the commitment and floored
 * at 0, in the report's currency. Anyone who is not a financial partner counts 0.
 */
export const getSolidMonthlySupport = (
  contact: Contact,
  currency: string,
): number =>
  getContactSolidMonthlySupport(contact, currency, makeReportRate([contact]))
    .amount;

export interface SolidMonthlySupport {
  amount: number;
  // Financial partners counted at 0 because no exchange rate for their commitment
  // currency could be worked out from the report's gifts
  unconvertedPartners: string[];
}

export const calculateSolidMonthlySupport = (
  contacts: Contact[],
  currency: string,
): SolidMonthlySupport => {
  const reportRate = makeReportRate(contacts);
  return contacts.reduce<SolidMonthlySupport>(
    (total, contact) => {
      const { amount, unconverted } = getContactSolidMonthlySupport(
        contact,
        currency,
        reportRate,
      );
      return {
        amount: total.amount + amount,
        unconvertedPartners: unconverted
          ? [...total.unconvertedPartners, contact.name]
          : total.unconvertedPartners,
      };
    },
    { amount: 0, unconvertedPartners: [] },
  );
};
