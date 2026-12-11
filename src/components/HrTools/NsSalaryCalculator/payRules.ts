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

type RequestFields = Pick<
  NsSalaryRequestFieldsFragment,
  | 'previouslyHired'
  | 'payOption'
  | 'spousePreviouslyHired'
  | 'spousePayOption'
  | 'effectiveDate'
  | 'newStaffCalculations'
  | 'spouseNewStaffCalculations'
>;

/** One joining person's own answers. A joining spouse answers for themselves (Payroll, 12/11). */
export interface PersonPay {
  isSpouse: boolean;
  previouslyHired: boolean | null | undefined;
  payOption: PayOption;
  calculations: NsCalculationFieldsFragment;
}

/** The people joining staff in this request with their own answers: the user, then a joining spouse */
export const joiningPeople = (request: RequestFields): PersonPay[] => {
  const people: PersonPay[] = [];
  if (request.newStaffCalculations) {
    people.push({
      isSpouse: false,
      previouslyHired: request.previouslyHired,
      payOption: request.payOption,
      calculations: request.newStaffCalculations,
    });
  }
  if (request.spouseNewStaffCalculations) {
    people.push({
      isSpouse: true,
      previouslyHired: request.spousePreviouslyHired,
      payOption: request.spousePayOption,
      calculations: request.spouseNewStaffCalculations,
    });
  }
  return people;
};

/** The person's pay choice, or undefined when there is none or it is no longer allowed for them */
export const allowedChoice = (
  person: Pick<PersonPay, 'previouslyHired' | 'payOption'>,
): SalaryRequestPayOption | undefined =>
  allowedPayOptions(person.previouslyHired).find(
    (option) => option === person.payOption,
  );

/** Each joining person's pay choice. The user counts even before their calculations load. */
const joiningPayOptions = (
  request: Pick<
    RequestFields,
    'payOption' | 'spousePayOption' | 'spouseNewStaffCalculations'
  >,
): PayOption[] =>
  request.spouseNewStaffCalculations
    ? [request.payOption, request.spousePayOption]
    : [request.payOption];

/**
 * Delayed Payroll pays nothing until the person is fully hired, so the request needs a pay start
 * date unless every joining person chose it
 */
export const needsEffectiveDate = (
  request:
    | Pick<
        RequestFields,
        'payOption' | 'spousePayOption' | 'spouseNewStaffCalculations'
      >
    | null
    | undefined,
): boolean =>
  !request ||
  !joiningPayOptions(request).every(
    (payOption) => payOption === SalaryRequestPayOption.Delayed,
  );

const isAnswered = (value: boolean | null | undefined): boolean =>
  value !== null && value !== undefined;

/** Step 1 is done once each joining person has answered the hired-before question */
export const isInfoComplete = (
  request:
    | Pick<
        RequestFields,
        | 'previouslyHired'
        | 'spousePreviouslyHired'
        | 'spouseNewStaffCalculations'
      >
    | null
    | undefined,
): boolean => {
  if (!request || !isAnswered(request.previouslyHired)) {
    return false;
  }
  return (
    !request.spouseNewStaffCalculations ||
    isAnswered(request.spousePreviouslyHired)
  );
};

const isPartialSaved = (calculations: NsCalculationFieldsFragment): boolean => {
  const { tempSalary } = calculations;
  if (tempSalary === null || tempSalary === undefined) {
    return false;
  }
  return (
    tempSalary >= PARTIAL_MINIMUM && tempSalary <= partialMaximum(calculations)
  );
};

/** A line 11 salary that rounds to $0.00 */
const isZeroSalary = (calculations: NsCalculationFieldsFragment): boolean =>
  Math.round(calculations.salary * 100) <= 0;

/** True when the person's salary is $0 and their pay choice is not Delayed Payroll */
export const personHasZeroSalary = (person: PersonPay): boolean =>
  !!person.payOption &&
  person.payOption !== SalaryRequestPayOption.Delayed &&
  isZeroSalary(person.calculations);

/** True when any joining person's salary is $0 and their pay choice is not Delayed Payroll */
export const hasZeroSalary = (
  request: RequestFields | null | undefined,
): boolean => !!request && joiningPeople(request).some(personHasZeroSalary);

/** An allowed choice, a valid partial salary for Partial Pay, and no $0 salary unless Delayed */
const isPersonPayComplete = (person: PersonPay): boolean => {
  const payOption = allowedChoice(person);
  if (!payOption) {
    return false;
  }
  if (
    payOption === SalaryRequestPayOption.Partial &&
    !isPartialSaved(person.calculations)
  ) {
    return false;
  }
  return !personHasZeroSalary(person);
};

/**
 * Step 3 is done once each joining person's own pay choice is complete and a pay start date is
 * picked (unless everyone chose Delayed Payroll).
 */
export const isPayComplete = (
  request: RequestFields | null | undefined,
): boolean => {
  if (!request) {
    return false;
  }
  const people = joiningPeople(request);
  if (people.length === 0 || !people.every(isPersonPayComplete)) {
    return false;
  }
  return !needsEffectiveDate(request) || !!request.effectiveDate;
};

/** A partial salary maximum as currency, with cents only when the value has cents */
export const formatMax = (amount: number, locale: string): string =>
  currencyFormat(amount, 'USD', locale);
