import { NewStaffGoalCalculationFieldsFragment } from './NewStaffGoalCalculation.generated';

/** The cohort household behind the calculation; null outside the MPD Goals team. */
export type GoalSettingsAttendee = NonNullable<
  NewStaffGoalCalculationFieldsFragment['newStaffCohortAttendee']
>;

export interface GoalSettingsSectionProps {
  hasSpouse: boolean;
  /**
   * Whether the "Senior Staff Only" rows should be shown. They are hidden when
   * the staff is single/SOSA or the spouse is joining staff.
   */
  seniorStaff: boolean;
  /**
   * Computed worksheet amounts for the saved calculation, used for read-only
   * derived displays (e.g. the 403(b) contribution amount).
   */
  calculations: NewStaffGoalCalculationFieldsFragment['calculations'];
  /** Primary person's first name, e.g. "John". */
  primaryName: string;
  /** Spouse's first name, e.g. "Jane" (empty string when no spouse). */
  spouseName: string;
  /**
   * Visible per-person column headers: both people for a couple, just the
   * primary person otherwise, e.g. ["John (Joining)", "Jane (Senior)"].
   */
  visibleHeaders: string[];
  /** Combined household header, e.g. "John (Joining) & Jane (Senior)". */
  sharedHeader: string;
  /** Attendee-owned read-only values; absent for scenario goals and non-admins. */
  attendee: GoalSettingsAttendee | null;
  /** Whether the household's training offers childcare; false for scenario goals. */
  childcareOffered: boolean;
}
