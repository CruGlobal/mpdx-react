import { cohortNodeToCohort } from './mpdGoalAdminHelpers';
import { cohortsMock } from './mpdGoalAdminMocks';

const [cohort] = cohortsMock.newStaffCohorts.nodes;

describe('cohortNodeToCohort childcareOffered', () => {
  it.each([true, false])(
    'carries childcareOffered %s from the training',
    (childcareOffered) => {
      const node = { ...cohort, childcareOffered };
      expect(cohortNodeToCohort(node, 'en-US').childcareOffered).toBe(
        childcareOffered,
      );
    },
  );
});
