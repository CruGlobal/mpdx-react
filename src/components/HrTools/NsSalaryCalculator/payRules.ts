import { SalaryRequestPayOption } from 'src/graphql/types.generated';
import { currencyFormat } from 'src/lib/intlFormat';
import {
  NsCalculationFieldsFragment,
  NsSalaryRequestFieldsFragment,
} from './NsSalaryCalculation.generated';

/**
 * The pay rules for a new staff salary request, kept in one place so a change to a
 * default (D2, D5) or a ticket rule is a one-file change.
 */

/** The smallest yearly partial salary the API accepts */
export const PARTIAL_MINIMUM = 1200;

type PayOption = SalaryRequestPayOption | null | undefined;

/** Only staff Cru has never hired can choose Delayed Payroll */
export const allowedPayOptions = (
  previouslyHired: boolean | null | undefined,
): SalaryRequestPayOption[] =>
  previouslyHired
    ? [SalaryRequestPayOption.Full, SalaryRequestPayOption.Partial]
    : [
        SalaryRequestPayOption.Full,
        SalaryRequestPayOption.Partial,
        SalaryRequestPayOption.Delayed,
      ];

/** A person's partial salary can't be more than their line 11 salary, to the cent */
export const partialMaximum = (
  calculations: Pick<NsCalculationFieldsFragment, 'salary'>,
): number => calculations.salary;

/** Delayed Payroll pays nothing until the person is fully hired, so it has no start date */
export const needsEffectiveDate = (payOption: PayOption): boolean =>
  payOption !== SalaryRequestPayOption.Delayed;

type RequestFields = Pick<
  NsSalaryRequestFieldsFragment,
  | 'previouslyHired'
  | 'payOption'
  | 'effectiveDate'
  | 'newStaffCalculations'
  | 'spouseNewStaffCalculations'
>;

/** Step 1 is done once the hired-before question has an answer */
export const isInfoComplete = (
  request: Pick<RequestFields, 'previouslyHired'> | null | undefined,
): boolean =>
  request?.previouslyHired !== null && request?.previouslyHired !== undefined;

/** The people joining staff in this request: the user, then a joining spouse */
const joiningCalculations = (request: RequestFields) =>
  [request.newStaffCalculations, request.spouseNewStaffCalculations].filter(
    (calculations): calculations is NsCalculationFieldsFragment =>
      !!calculations,
  );

const isPartialSaved = (calculations: NsCalculationFieldsFragment): boolean => {
  const { tempSalary } = calculations;
  if (tempSalary === null || tempSalary === undefined) {
    return false;
  }
  return (
    tempSalary >= PARTIAL_MINIMUM && tempSalary <= partialMaximum(calculations)
  );
};

const isPayOptionAllowed = (request: RequestFields): boolean =>
  !!request.payOption &&
  allowedPayOptions(request.previouslyHired).includes(request.payOption);

const isPartialComplete = (request: RequestFields): boolean => {
  if (request.payOption !== SalaryRequestPayOption.Partial) {
    return true;
  }
  const people = joiningCalculations(request);
  return people.length > 0 && people.every(isPartialSaved);
};

const isDateComplete = (request: RequestFields): boolean =>
  !needsEffectiveDate(request.payOption) || !!request.effectiveDate;

/** A line 11 salary that rounds to $0.00 */
const isZeroSalary = (calculations: NsCalculationFieldsFragment): boolean =>
  Math.round(calculations.salary * 100) <= 0;

/** True when a joining person's salary is $0 and the pay choice is not Delayed Payroll */
export const hasZeroSalary = (
  request: RequestFields | null | undefined,
): boolean => {
  if (
    !request?.payOption ||
    request.payOption === SalaryRequestPayOption.Delayed
  ) {
    return false;
  }
  return joiningCalculations(request).some(isZeroSalary);
};

const isSalaryAllowed = (request: RequestFields): boolean =>
  !hasZeroSalary(request);

/**
 * Step 3 is done once an allowed pay choice is saved, each joining person has a valid partial
 * salary (Partial Pay), a pay start date is picked (unless Delayed Payroll), and no joining
 * person's salary is $0 (unless Delayed Payroll).
 */
export const isPayComplete = (
  request: RequestFields | null | undefined,
): boolean => {
  if (!request) {
    return false;
  }
  return [
    isPayOptionAllowed,
    isPartialComplete,
    isDateComplete,
    isSalaryAllowed,
  ].every((check) => check(request));
};

/** A partial salary maximum as currency, with cents only when the value has cents */
export const formatMax = (amount: number, locale: string): string =>
  currencyFormat(amount, 'USD', locale);
