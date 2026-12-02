import { Theme } from '@mui/material';
import { TFunction } from 'i18next';
import {
  MpdAssignmentCategoryGroupEnum,
  MpdHealthStatusEnum,
  MpdUserPersonTypeEnum,
  PeopleGroupSupportTypeEnum,
  QuarterlyPayrollHistory,
} from 'src/graphql/types.generated';
import { missingValue } from '../Shared/helpers/missingValue';
import { ManagedStaffQuery } from './ManagedStaff.generated';
import { ManagedStaffTeamSummaryQuery } from './ManagedStaffTeamSummary.generated';
import { ManagedStaffTeamsQuery } from './ManagedStaffTeams.generated';

export type ManagedStaffMember =
  ManagedStaffQuery['managedStaff']['nodes'][number];

/** Rendered in place of a value `managedStaff` returned as null or empty. */
export const pendingField = missingValue;

/**
 * Names an icon that sits inside a Tooltip. Use this, not `titleAccess`: its
 * SVG <title> shows a second, native tooltip. Without `titleAccess` SvgIcon
 * sets `aria-hidden`, so the role and `aria-hidden={false}` keep the name.
 */
export const iconLabelProps = (label: string) =>
  ({ role: 'img', 'aria-hidden': false, 'aria-label': label }) as const;

/**
 * The MPDX-10069 warning for a staff member whose Monthly Gross Salary is
 * below their New Staff Monthly Salary, or null when it is not (or a benchmark
 * is missing). Shared by the staff row and the drawer so both say the same.
 */
export const grossSalaryWarning = (
  t: TFunction,
  formatCurrency: (amount: number) => string,
  member: Pick<
    ManagedStaffMember,
    'newStaffMonthlySalary' | 'quarterlyHealth' | 'userPersonType'
  >,
): string | null => {
  if (!hasNewStaffSalary(member.userPersonType)) {
    return null;
  }
  const gross = member.quarterlyHealth?.monthlyGrossSalary ?? null;
  const newStaff = member.newStaffMonthlySalary ?? null;
  if (gross === null || newStaff === null || gross >= newStaff) {
    return null;
  }
  // Even a fully paid salary cannot reach the New Staff benchmark
  return t(
    "Monthly Gross Salary ({{gross}}) is {{shortfall}} below the New Staff Monthly Salary ({{newStaff}}). Even at full salary, this staff member's payroll cannot reach the New Staff benchmark.",
    {
      gross: formatCurrency(gross),
      newStaff: formatCurrency(newStaff),
      shortfall: formatCurrency(newStaff - gross),
    },
  );
};

// Floored so a percent just under a cutoff never shows as the next grade's
export const floorToTenth = (percent: number) => Math.floor(percent * 10) / 10;

/**
 * Build avatar initials from a person's first and last name.
 * Returns the uppercased first letter of each (e.g. "Jane Doe" -> "JD").
 */
export const getInitials = (firstName?: string, lastName?: string): string =>
  ((firstName?.[0] ?? '') + (lastName?.[0] ?? '')).toUpperCase();

/**
 * Map a quarter's MPD-health status to the chip background/foreground colors.
 * Takes `theme` so callers can pass either the imported theme or the theme
 * provided by an `sx` callback.
 */
export const healthColor = (
  theme: Theme,
  health: MpdHealthStatusEnum,
): { bg: string; color: string } => {
  switch (health) {
    case MpdHealthStatusEnum.Green:
      return {
        bg: theme.palette.chipGreenLight.main,
        color: theme.palette.chipGreenDark.main,
      };
    case MpdHealthStatusEnum.Red:
      return {
        bg: theme.palette.chipRedLight.main,
        color: theme.palette.chipRedDark.main,
      };
    case MpdHealthStatusEnum.Yellow:
      return {
        bg: theme.palette.chipYellowLight.main,
        color: theme.palette.chipYellowDark.main,
      };
    case MpdHealthStatusEnum.Blue:
      return {
        bg: theme.palette.chipBlueLight.main,
        color: theme.palette.chipBlueDark.main,
      };
    case MpdHealthStatusEnum.Gray:
    default:
      return {
        bg: theme.palette.chipGrayLight.main,
        color: theme.palette.chipGrayDark.main,
      };
  }
};

export const getQuarterLabel = (fiscalYear: number, quarter: number): string =>
  `FQ${quarter} ${fiscalYear.toString().slice(-2)}`;

export interface YearMonth {
  year: number;
  /** 1-based calendar month */
  month: number;
}

/**
 * First and last calendar month of a Cru fiscal quarter. The fiscal year runs
 * September–August and is named for the calendar year in which it ends.
 */
export const getQuarterMonthRange = (
  fiscalYear: number,
  quarter: number,
): { start: YearMonth; end: YearMonth } => {
  // 0-based month index counted from January of the previous calendar year; Q1 starts in September
  const startMonthIndex = 8 + (quarter - 1) * 3;
  const toYearMonth = (index: number): YearMonth => ({
    year: fiscalYear - 1 + Math.floor(index / 12),
    month: (index % 12) + 1,
  });
  return {
    start: toYearMonth(startMonthIndex),
    end: toYearMonth(startMonthIndex + 2),
  };
};

/**
 * Map a quarter's MPD-health status to its screen-reader/chip label.
 */
export const healthLabel = (
  t: TFunction,
  health: MpdHealthStatusEnum,
): string => {
  switch (health) {
    case MpdHealthStatusEnum.Green:
      return t('full salary');
    case MpdHealthStatusEnum.Red:
      return t('below New Staff salary');
    case MpdHealthStatusEnum.Yellow:
      return t('below salary');
    case MpdHealthStatusEnum.Blue:
      return t('ungraded');
    case MpdHealthStatusEnum.Gray:
    default:
      return t('no data');
  }
};

interface QuarterAmountArgs {
  t: TFunction;
  status: MpdHealthStatusEnum;
  averagePayroll: number | null;
  /** `formatCurrency` from `useFormatters`, which helpers can't call itself. */
  formatCurrency: (value: number) => string;
}

/**
 * Only the last branch is a real amount — the other two are distinct kinds of
 * absence, and neither is a real $0.00.
 */
export const quarterAmountLabel = ({
  t,
  status,
  averagePayroll,
  formatCurrency,
}: QuarterAmountArgs): string => {
  if (averagePayroll === null) {
    return t('Partial');
  }
  if (status === MpdHealthStatusEnum.Gray && !averagePayroll) {
    return '-';
  }
  return formatCurrency(averagePayroll);
};

export interface QuarterChipData {
  fiscalYear: number;
  quarter: number;
  status: MpdHealthStatusEnum;
  averagePayroll: number | null;
}

/**
 * Build an array of quarter chip data from quarterly payroll history.
 */
export const buildQuarterChips = ({
  completedQuarters,
  startingQuarter,
}: QuarterlyPayrollHistory): QuarterChipData[] =>
  [
    ...completedQuarters.map(
      ({ fiscalYear, quarter, status, averagePayroll }) => ({
        fiscalYear,
        quarter,
        status,
        averagePayroll,
      }),
    ),
    ...(startingQuarter
      ? [
          {
            fiscalYear: startingQuarter.fiscalYear,
            quarter: startingQuarter.quarter,
            status: MpdHealthStatusEnum.Gray,
            averagePayroll: null,
          },
        ]
      : []),
    // Newest quarter first, so the most recent health is what the eye lands on
  ].sort((a, b) => b.fiscalYear - a.fiscalYear || b.quarter - a.quarter);

export const getLocalizedAssignmentCategoryGroup = (
  t: TFunction,
  group: MpdAssignmentCategoryGroupEnum | null | undefined,
): string => {
  switch (group) {
    case MpdAssignmentCategoryGroupEnum.FullTime:
      return t('Full time');
    case MpdAssignmentCategoryGroupEnum.PartTime:
      return t('Part time');
    default:
      return pendingField;
  }
};

// These two lists must match the API's Hcm::UserPersonTypes::INTERN and
// ::UNGRADED, which grade the quarters. If they drift, the drawer, quick
// glance and spouse merging disagree with the chips the API returns.
const internPersonTypes = [
  MpdUserPersonTypeEnum.EmployeeUsIntern,
  MpdUserPersonTypeEnum.EmployeeInternationalIntern,
  MpdUserPersonTypeEnum.PendingUsIntern,
  MpdUserPersonTypeEnum.PendingInternationalIntern,
];

const ungradedPersonTypes = [
  MpdUserPersonTypeEnum.EmployeePtfs,
  MpdUserPersonTypeEnum.PendingPtfs,
  MpdUserPersonTypeEnum.NonworkerVolunteer,
];

export enum GradingGroupEnum {
  Graded = 'Graded',
  GrossSalaryOnly = 'GrossSalaryOnly',
  Ungraded = 'Ungraded',
}

export const gradingGroup = (
  type: MpdUserPersonTypeEnum | null | undefined,
): GradingGroupEnum => {
  if (type && internPersonTypes.includes(type)) {
    return GradingGroupEnum.GrossSalaryOnly;
  }
  if (type && ungradedPersonTypes.includes(type)) {
    return GradingGroupEnum.Ungraded;
  }
  return GradingGroupEnum.Graded;
};

export const hasNewStaffSalary = (
  type: MpdUserPersonTypeEnum | null | undefined,
): boolean => gradingGroup(type) === GradingGroupEnum.Graded;

export const missingBenchmarkMessage = (
  t: TFunction,
  member: Pick<
    ManagedStaffMember,
    'userPersonType' | 'newStaffMonthlySalary' | 'quarterlyHealth'
  >,
): string | null => {
  const gross = member.quarterlyHealth?.monthlyGrossSalary ?? null;
  const newStaff = member.newStaffMonthlySalary ?? null;
  switch (gradingGroup(member.userPersonType)) {
    case GradingGroupEnum.Ungraded:
      return null;
    case GradingGroupEnum.GrossSalaryOnly:
      return gross === null
        ? t('MPD health cannot be graded without the Monthly Gross Salary.')
        : null;
    case GradingGroupEnum.Graded:
      return gross === null || newStaff === null
        ? t('MPD health cannot be graded without both benchmarks.')
        : null;
  }
};

export const getLocalizedUserPersonTypeGroup = (
  t: TFunction,
  type: MpdUserPersonTypeEnum,
): string => {
  switch (type) {
    case MpdUserPersonTypeEnum.EmployeeStaff:
    case MpdUserPersonTypeEnum.EmployeePtfs:
    case MpdUserPersonTypeEnum.EmployeeUsIntern:
    case MpdUserPersonTypeEnum.EmployeeInternationalIntern:
    case MpdUserPersonTypeEnum.EmployeeNationalStaffExpat:
    case MpdUserPersonTypeEnum.EmployeeStaffNonRmoSpouse:
      return t('Employee');
    case MpdUserPersonTypeEnum.NonworkerStaff:
    case MpdUserPersonTypeEnum.NonworkerNationalStaff:
    case MpdUserPersonTypeEnum.NonworkerNmbhr:
    case MpdUserPersonTypeEnum.NonworkerStaffEmeritus:
    case MpdUserPersonTypeEnum.NonworkerVolunteer:
      return t('Non-worker');
    case MpdUserPersonTypeEnum.PendingStaff:
    case MpdUserPersonTypeEnum.PendingPtfs:
    case MpdUserPersonTypeEnum.PendingUsIntern:
    case MpdUserPersonTypeEnum.PendingInternationalIntern:
    case MpdUserPersonTypeEnum.PendingStaffNonRmoSpouse:
      return t('Pending');
  }
};

export const getLocalizedUserPersonType = (
  t: TFunction,
  type: MpdUserPersonTypeEnum,
): string => {
  switch (type) {
    case MpdUserPersonTypeEnum.EmployeeStaff:
    case MpdUserPersonTypeEnum.NonworkerStaff:
    case MpdUserPersonTypeEnum.PendingStaff:
      return t('Staff');
    case MpdUserPersonTypeEnum.EmployeePtfs:
    case MpdUserPersonTypeEnum.PendingPtfs:
      return t('PTFS');
    case MpdUserPersonTypeEnum.EmployeeUsIntern:
    case MpdUserPersonTypeEnum.PendingUsIntern:
      return t('US Intern');
    case MpdUserPersonTypeEnum.EmployeeInternationalIntern:
    case MpdUserPersonTypeEnum.PendingInternationalIntern:
      return t('International Intern');
    case MpdUserPersonTypeEnum.EmployeeNationalStaffExpat:
      return t('National Staff (Expat)');
    case MpdUserPersonTypeEnum.NonworkerNationalStaff:
      return t('National Staff');
    case MpdUserPersonTypeEnum.EmployeeStaffNonRmoSpouse:
    case MpdUserPersonTypeEnum.PendingStaffNonRmoSpouse:
      return t('Staff - non-RMO Spouse');
    case MpdUserPersonTypeEnum.NonworkerNmbhr:
      return t('NMBHR');
    case MpdUserPersonTypeEnum.NonworkerStaffEmeritus:
      return t('Staff Emeritus');
    case MpdUserPersonTypeEnum.NonworkerVolunteer:
      return t('Volunteer');
  }
};

/** The group and type together, for places that show a type on its own */
export const getLocalizedUserPersonTypeName = (
  t: TFunction,
  type: MpdUserPersonTypeEnum,
): string =>
  t('{{group}} - {{type}}', {
    group: getLocalizedUserPersonTypeGroup(t, type),
    type: getLocalizedUserPersonType(t, type),
  });

/**
 * A list row. When both spouses are in the results the second one is folded
 * into the first as `partner`, so the pair takes one row.
 */
export type StaffRow = ManagedStaffMember & { partner?: ManagedStaffMember };

/** Whether two people's household, buffer and month grades all match. */
const sameBalanceGrades = (
  a: ManagedStaffMember,
  b: ManagedStaffMember,
): boolean =>
  a.householdType === b.householdType &&
  a.balanceBuffer === b.balanceBuffer &&
  a.monthEndBalances.length === b.monthEndBalances.length &&
  a.monthEndBalances.every(
    ({ status }, index) => status === b.monthEndBalances[index].status,
  );

/**
 * Fold each couple present in the list into one row, keeping the earlier
 * position. A merged row shows only the first person's grades, so two rows
 * pair only when they share a staff account (a joint account only ever
 * belongs to a couple; HCM does not always carry the spouse link), a grading
 * group, and the same household type, buffer and month statuses, which the
 * API sends per person. Any other spouses stay on their own rows and name
 * each other via `getRowSpouseName`.
 */
export const mergeSpouseRows = (nodes: ManagedStaffMember[]): StaffRow[] => {
  const paired = new Set<string>();
  const rows: StaffRow[] = [];
  for (const node of nodes) {
    if (paired.has(node.personNumber)) {
      continue;
    }
    const partner = nodes.find(
      (other) =>
        other.personNumber !== node.personNumber &&
        !paired.has(other.personNumber) &&
        other.staffAccountId === node.staffAccountId &&
        gradingGroup(other.userPersonType) ===
          gradingGroup(node.userPersonType) &&
        sameBalanceGrades(node, other),
    );
    if (partner) {
      paired.add(node.personNumber);
      paired.add(partner.personNumber);
      rows.push({ ...node, partner });
    } else {
      rows.push(node);
    }
  }
  return rows;
};

/** The spouse's full name: the merged partner, the HCM-linked spouse, or null. */
export const getRowSpouseName = ({
  partner,
  spouseFirstName,
  spouseLastName,
  lastName,
}: StaffRow): string | null => {
  if (partner) {
    return `${partner.firstName} ${partner.lastName}`;
  }
  return spouseFirstName
    ? `${spouseFirstName} ${spouseLastName ?? lastName}`
    : null;
};

/** The row's team names: the member's teams plus a merged partner's, deduplicated. */
export const getRowTeamNames = ({ teams, partner }: StaffRow): string[] => [
  ...new Set([
    ...teams.employee.map(({ name }) => name),
    ...(partner?.teams.employee.map(({ name }) => name) ?? []),
  ]),
];

/** "Anton & Artjola Capo", or both full names when the last names differ. */
export const getRowName = ({
  firstName,
  lastName,
  partner,
}: StaffRow): string => {
  if (!partner) {
    return `${firstName} ${lastName}`;
  }
  return partner.lastName === lastName
    ? `${firstName} & ${partner.firstName} ${lastName}`
    : `${firstName} ${lastName} & ${partner.firstName} ${partner.lastName}`;
};

/** Both first initials for a pair; the usual first + last initials otherwise. */
export const getRowInitials = ({
  firstName,
  lastName,
  partner,
}: StaffRow): string =>
  partner
    ? getInitials(firstName, partner.firstName)
    : getInitials(firstName, lastName);

/** People in the rows, counting a merged pair as two. */
export const countPeople = (rows: StaffRow[]): number =>
  rows.reduce((total, row) => total + (row.partner ? 2 : 1), 0);

type TeamOption = ManagedStaffTeamsQuery['managedStaffTeams'][number];

/** The team filter's options: teams with staff in the department, if one is picked. */
export const teamNamesInDepartment = (
  teams: TeamOption[],
  department: string | null,
): string[] =>
  teams
    .filter(
      ({ departments }) => !department || departments.includes(department),
    )
    .map(({ name }) => name)
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

/** Past this many teams, the picker waits for a department to narrow them. */
export const maxTeamPickerCards = 50;

/** Whether this many team cards are worth offering as a picker. */
export const fitsTeamPicker = (count: number): boolean =>
  count >= 2 && count <= maxTeamPickerCards;

/**
 * The name-only team cards offered when the reach is too large for the API to
 * count. Empty when there is nothing to choose between, or too much to show as
 * cards.
 */
export const teamPickerNames = (
  teams: TeamOption[] | undefined,
  department: string | null,
): string[] => {
  const names = teamNamesInDepartment(teams ?? [], department);
  return fitsTeamPicker(names.length) ? names : [];
};

export interface TeamSummaryRow {
  name: string;
  staffCount: number;
  counts: Record<MpdHealthStatusEnum, number>;
}

const emptyCounts = (): Record<MpdHealthStatusEnum, number> => ({
  [MpdHealthStatusEnum.Red]: 0,
  [MpdHealthStatusEnum.Yellow]: 0,
  [MpdHealthStatusEnum.Green]: 0,
  [MpdHealthStatusEnum.Gray]: 0,
  [MpdHealthStatusEnum.Blue]: 0,
});

/**
 * Each team's people per status of last month's balance, as the API counts
 * them. Worst teams first: most at risk, then most needing attention.
 */
export const teamSummaryRows = (
  teams: ManagedStaffTeamSummaryQuery['managedStaffTeamSummary'],
): TeamSummaryRow[] =>
  teams
    .map(({ name, staffCount, statusCounts }) => {
      const counts = emptyCounts();
      for (const { status, count } of statusCounts) {
        counts[status] = count;
      }
      return { name, staffCount, counts };
    })
    .sort(
      (a, b) =>
        b.counts[MpdHealthStatusEnum.Red] - a.counts[MpdHealthStatusEnum.Red] ||
        b.counts[MpdHealthStatusEnum.Yellow] -
          a.counts[MpdHealthStatusEnum.Yellow] ||
        a.name.localeCompare(b.name),
    );

export const getLocalizedSupportType = (
  t: TFunction,
  value: PeopleGroupSupportTypeEnum | null | undefined,
): string => {
  switch (value) {
    case PeopleGroupSupportTypeEnum.SupportedRmo:
      return t('Supported RMO');
    case PeopleGroupSupportTypeEnum.SupportedNonRmo:
      return t('Supported non-RMO');
    case PeopleGroupSupportTypeEnum.Designation:
      return t('Designation');
    case PeopleGroupSupportTypeEnum.None:
      return t('Not supported');
    default:
      return pendingField;
  }
};
