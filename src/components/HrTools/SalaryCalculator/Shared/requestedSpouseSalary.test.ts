import {
  SalaryRequestPayOption,
  SalaryRequestStatusEnum,
} from 'src/graphql/types.generated';
import {
  NewStaffSpouse,
  SalaryCalculatorContextType,
} from '../SalaryCalculatorContext/SalaryCalculatorContext';
import { requestedSpouseSalary } from './requestedSpouseSalary';

const newStaffSpouse: NewStaffSpouse = {
  payOptions: [SalaryRequestPayOption.Full],
  payOption: SalaryRequestPayOption.Full,
  delayedPayroll: false,
  previouslyHiredRequired: false,
  fullSalary: 42000,
  salary: 42000,
};

const calculation = (status: SalaryRequestStatusEnum) =>
  ({
    status,
    spouseSalary: 40000,
  }) as SalaryCalculatorContextType['calculation'];

describe('requestedSpouseSalary', () => {
  describe('with a new staff spouse', () => {
    it.each([
      SalaryRequestStatusEnum.InProgress,
      SalaryRequestStatusEnum.ActionRequired,
    ])('uses the pay choice salary while the request is %s', (status) => {
      expect(requestedSpouseSalary(calculation(status), newStaffSpouse)).toBe(
        42000,
      );
    });

    it.each([
      SalaryRequestStatusEnum.Pending,
      SalaryRequestStatusEnum.Approved,
    ])('uses the salary saved at submit once the request is %s', (status) => {
      expect(requestedSpouseSalary(calculation(status), newStaffSpouse)).toBe(
        40000,
      );
    });
  });

  it("uses the request's spouse salary without a new staff spouse", () => {
    expect(
      requestedSpouseSalary(
        calculation(SalaryRequestStatusEnum.InProgress),
        null,
      ),
    ).toBe(40000);
  });
});
