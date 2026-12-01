import { ReactElement } from 'react';
import { waitFor } from '@testing-library/dom';
import { renderHook } from '@testing-library/react-hooks';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import {
  MpdGoalBenefitsConstantPlanEnum,
  MpdGoalBenefitsConstantSizeEnum,
  MpdGoalMiscConstantCategoryEnum,
  MpdGoalMiscConstantLabelEnum,
} from 'src/graphql/types.generated';
import { GoalCalculatorConstantsQuery } from './goalCalculatorConstants.generated';
import {
  isUsGeographicLocation,
  useGoalCalculatorConstants,
} from './useGoalCalculatorConstants';

const mockData = {
  constant: {
    __typename: 'Constant' as const,
    mpdGoalBenefitsConstants: [
      {
        __typename: 'MpdGoalBenefitsConstant' as const,
        id: '3d0a4925-214c-4e2e-b800-e97e31c727d8',
        size: MpdGoalBenefitsConstantSizeEnum.Single,
        sizeDisplayName: 'Single or spouse not staff',
        plan: MpdGoalBenefitsConstantPlanEnum.Select,
        planDisplayName: 'Select',
        cost: 1204.45,
      },
      {
        __typename: 'MpdGoalBenefitsConstant' as const,
        id: '317a7530-1313-4f6a-a756-00520a3c01a3',
        size: MpdGoalBenefitsConstantSizeEnum.MarriedNoChildren,
        sizeDisplayName: 'Married with no children',
        plan: MpdGoalBenefitsConstantPlanEnum.Base,
        planDisplayName: 'Base',
        cost: 1093.96,
      },
    ],
    mpdGoalGeographicConstants: [
      {
        __typename: 'MpdGoalGeographicConstant' as const,
        id: 'd1097a97-2a16-4c48-9ab5-5121d8ca129e',
        location: 'None',
        percentageMultiplier: 0,
      },
      {
        __typename: 'MpdGoalGeographicConstant' as const,
        id: '32818f68-59f7-4a06-83c6-6d286ec29bbf',
        location: 'Atlanta, GA',
        percentageMultiplier: 0.12,
      },
    ],
    mpdGoalMiscConstants: [
      {
        __typename: 'MpdGoalMiscConstant' as const,
        id: '5a92245c-a6ca-4d97-8e7c-b88203573ebd',
        category: MpdGoalMiscConstantCategoryEnum.Rates,
        categoryDisplayName: 'Rates',
        label: MpdGoalMiscConstantLabelEnum.AdminRate,
        labelDisplayName: 'Administrative Rate',
        fee: 0.12,
      },
      {
        __typename: 'MpdGoalMiscConstant' as const,
        id: '5a92245c-a6ca-4d97-8e7c-b88203573eby',
        category: MpdGoalMiscConstantCategoryEnum.Rates,
        categoryDisplayName: 'Rates',
        label: MpdGoalMiscConstantLabelEnum.AttritionRate,
        labelDisplayName: 'Attrition Rate',
        fee: 0.15,
      },
      {
        __typename: 'MpdGoalMiscConstant' as const,
        id: '8d0d738e-6031-4336-8c27-cb9a52b58b0e',
        category: MpdGoalMiscConstantCategoryEnum.DebtPercentage,
        categoryDisplayName: 'Debt Percentage',
        label: MpdGoalMiscConstantLabelEnum.Seca,
        labelDisplayName: 'Self-Employment Contributions Act',
        fee: 0.22,
      },
    ],
  },
};

const mutationSpy = jest.fn();

describe('useGoalCalculatorConstants', () => {
  it('queries constants for the default year when no year is provided', async () => {
    renderHook(() => useGoalCalculatorConstants(), {
      wrapper: ({ children }: { children: ReactElement }) => (
        <GqlMockedProvider onCall={mutationSpy}>{children}</GqlMockedProvider>
      ),
    });

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation('GoalCalculatorConstants', {
        year: null,
      }),
    );
  });

  it('queries constants for the provided year', async () => {
    renderHook(() => useGoalCalculatorConstants(2027), {
      wrapper: ({ children }: { children: ReactElement }) => (
        <GqlMockedProvider onCall={mutationSpy}>{children}</GqlMockedProvider>
      ),
    });

    await waitFor(() =>
      expect(mutationSpy).toHaveGraphqlOperation('GoalCalculatorConstants', {
        year: 2027,
      }),
    );
  });

  it('should show loading state when no data', () => {
    const { result } = renderHook(() => useGoalCalculatorConstants(), {
      wrapper: ({ children }: { children: ReactElement }) => (
        <GqlMockedProvider>{children}</GqlMockedProvider>
      ),
    });

    expect(result.current).toEqual({
      goalBenefitsPlans: [],
      goalMiscConstants: {},
      // The None geographic option is seeded even before the data loads so
      // that non-clearable dropdowns always have a valid option
      goalGeographicConstantMap: new Map([['None', 0]]),
      loading: true,
      error: undefined,
      unavailable: false,
    });
  });

  it('does not query and stays loading while skipped', async () => {
    const { result } = renderHook(
      () => useGoalCalculatorConstants(2027, { skip: true }),
      {
        wrapper: ({ children }: { children: ReactElement }) => (
          <GqlMockedProvider onCall={mutationSpy}>{children}</GqlMockedProvider>
        ),
      },
    );

    // Give Apollo a chance to fire any operations before asserting that none
    // happened
    await waitFor(() => expect(result.current.loading).toBe(true));
    expect(mutationSpy).not.toHaveGraphqlOperation('GoalCalculatorConstants');
  });

  it('reports unavailable when the year has no constants', async () => {
    const { result } = renderHook(() => useGoalCalculatorConstants(2030), {
      wrapper: ({ children }: { children: ReactElement }) => (
        <GqlMockedProvider<{
          GoalCalculatorConstants: GoalCalculatorConstantsQuery;
        }>
          mocks={{
            GoalCalculatorConstants: {
              constant: {
                mpdGoalBenefitsConstants: [],
                mpdGoalGeographicConstants: [],
                mpdGoalMiscConstants: [],
              },
            },
          }}
        >
          {children}
        </GqlMockedProvider>
      ),
    });

    await waitFor(() => expect(result.current.unavailable).toBe(true));
    expect(result.current.loading).toBe(false);
  });

  it('guarantees a leading None geographic option when the data lacks one', async () => {
    const { result } = renderHook(() => useGoalCalculatorConstants(), {
      wrapper: ({ children }: { children: ReactElement }) => (
        <GqlMockedProvider<{
          GoalCalculatorConstants: GoalCalculatorConstantsQuery;
        }>
          mocks={{
            GoalCalculatorConstants: {
              constant: {
                ...mockData.constant,
                mpdGoalGeographicConstants: [
                  {
                    __typename: 'MpdGoalGeographicConstant' as const,
                    id: '32818f68-59f7-4a06-83c6-6d286ec29bbf',
                    location: 'Atlanta, GA',
                    percentageMultiplier: 0.12,
                  },
                ],
              },
            },
          }}
        >
          {children}
        </GqlMockedProvider>
      ),
    });

    await waitFor(() =>
      expect(result.current.goalGeographicConstantMap).toEqual(
        new Map([
          ['None', 0],
          ['Atlanta, GA', 0.12],
        ]),
      ),
    );
    expect(Array.from(result.current.goalGeographicConstantMap.keys())[0]).toBe(
      'None',
    );
  });

  it('lets a server None row overwrite the seeded value without moving it', async () => {
    const { result } = renderHook(() => useGoalCalculatorConstants(), {
      wrapper: ({ children }: { children: ReactElement }) => (
        <GqlMockedProvider<{
          GoalCalculatorConstants: GoalCalculatorConstantsQuery;
        }>
          mocks={{
            GoalCalculatorConstants: {
              constant: {
                ...mockData.constant,
                mpdGoalGeographicConstants: [
                  {
                    __typename: 'MpdGoalGeographicConstant' as const,
                    id: '32818f68-59f7-4a06-83c6-6d286ec29bbf',
                    location: 'Atlanta, GA',
                    percentageMultiplier: 0.12,
                  },
                  {
                    __typename: 'MpdGoalGeographicConstant' as const,
                    id: 'd1097a97-2a16-4c48-9ab5-5121d8ca129e',
                    location: 'None',
                    percentageMultiplier: 0.05,
                  },
                ],
              },
            },
          }}
        >
          {children}
        </GqlMockedProvider>
      ),
    });

    // The server's multiplier wins over the seeded 0 even though its row
    // arrives second, and None keeps the leading position from the seed
    await waitFor(() =>
      expect(result.current.goalGeographicConstantMap.get('None')).toBe(0.05),
    );
    expect(Array.from(result.current.goalGeographicConstantMap.keys())).toEqual(
      ['None', 'Atlanta, GA'],
    );
  });

  it('sorts geographic locations alphabetically after None', async () => {
    const { result } = renderHook(() => useGoalCalculatorConstants(), {
      wrapper: ({ children }: { children: ReactElement }) => (
        <GqlMockedProvider<{
          GoalCalculatorConstants: GoalCalculatorConstantsQuery;
        }>
          mocks={{
            GoalCalculatorConstants: {
              constant: {
                ...mockData.constant,
                mpdGoalGeographicConstants: [
                  {
                    __typename: 'MpdGoalGeographicConstant' as const,
                    id: 'b6a1f0de-4c1e-4f7a-9d3b-2c8e5f1a7b90',
                    location: 'Seattle, WA',
                    percentageMultiplier: 0.2,
                  },
                  {
                    __typename: 'MpdGoalGeographicConstant' as const,
                    id: '32818f68-59f7-4a06-83c6-6d286ec29bbf',
                    location: 'Atlanta, GA',
                    percentageMultiplier: 0.12,
                  },
                  {
                    __typename: 'MpdGoalGeographicConstant' as const,
                    id: 'd1097a97-2a16-4c48-9ab5-5121d8ca129e',
                    location: 'None',
                    percentageMultiplier: 0,
                  },
                  {
                    __typename: 'MpdGoalGeographicConstant' as const,
                    id: 'e4c7a2b1-8f3d-4a6e-b5c9-1d2f3a4b5c6d',
                    location: 'Boston, MA',
                    percentageMultiplier: 0.18,
                  },
                ],
              },
            },
          }}
        >
          {children}
        </GqlMockedProvider>
      ),
    });
    // None stays first; the rest sort alphabetically
    await waitFor(() =>
      expect(
        Array.from(result.current.goalGeographicConstantMap.keys()),
      ).toEqual(['None', 'Atlanta, GA', 'Boston, MA', 'Seattle, WA']),
    );
  });

  it('should format data correctly', async () => {
    const { result } = renderHook(() => useGoalCalculatorConstants(), {
      wrapper: ({ children }: { children: ReactElement }) => (
        <GqlMockedProvider<{
          GoalCalculatorConstants: GoalCalculatorConstantsQuery;
        }>
          mocks={{
            GoalCalculatorConstants: mockData,
          }}
        >
          {children}
        </GqlMockedProvider>
      ),
    });

    await waitFor(() => {
      expect(result.current).toEqual({
        goalBenefitsPlans: [
          {
            __typename: 'MpdGoalBenefitsConstant',
            id: '3d0a4925-214c-4e2e-b800-e97e31c727d8',
            size: 'SINGLE',
            sizeDisplayName: 'Single or spouse not staff',
            plan: 'SELECT',
            planDisplayName: 'Select',
            cost: 1204.45,
          },
          {
            __typename: 'MpdGoalBenefitsConstant',
            id: '317a7530-1313-4f6a-a756-00520a3c01a3',
            size: 'MARRIED_NO_CHILDREN',
            sizeDisplayName: 'Married with no children',
            plan: 'BASE',
            planDisplayName: 'Base',
            cost: 1093.96,
          },
        ],
        goalMiscConstants: {
          [MpdGoalMiscConstantCategoryEnum.Rates]: {
            [MpdGoalMiscConstantLabelEnum.AdminRate]: {
              __typename: 'MpdGoalMiscConstant',
              id: '5a92245c-a6ca-4d97-8e7c-b88203573ebd',
              category: MpdGoalMiscConstantCategoryEnum.Rates,
              categoryDisplayName: 'Rates',
              labelDisplayName: 'Administrative Rate',
              label: MpdGoalMiscConstantLabelEnum.AdminRate,
              fee: 0.12,
            },
            [MpdGoalMiscConstantLabelEnum.AttritionRate]: {
              __typename: 'MpdGoalMiscConstant',
              id: '5a92245c-a6ca-4d97-8e7c-b88203573eby',
              category: MpdGoalMiscConstantCategoryEnum.Rates,
              categoryDisplayName: 'Rates',
              labelDisplayName: 'Attrition Rate',
              label: MpdGoalMiscConstantLabelEnum.AttritionRate,
              fee: 0.15,
            },
          },
          [MpdGoalMiscConstantCategoryEnum.DebtPercentage]: {
            [MpdGoalMiscConstantLabelEnum.Seca]: {
              __typename: 'MpdGoalMiscConstant',
              id: '8d0d738e-6031-4336-8c27-cb9a52b58b0e',
              category: MpdGoalMiscConstantCategoryEnum.DebtPercentage,
              categoryDisplayName: 'Debt Percentage',
              labelDisplayName: 'Self-Employment Contributions Act',
              label: MpdGoalMiscConstantLabelEnum.Seca,
              fee: 0.22,
            },
          },
        },
        goalGeographicConstantMap: new Map([
          ['None', 0],
          ['Atlanta, GA', 0.12],
        ]),
        loading: false,
        error: undefined,
        unavailable: false,
      });
    });
  });
});

// Every location in the production constants table as of 12/1/2026 (MPDX-10430)
describe('isUsGeographicLocation', () => {
  it.each([
    'Amherst, MA',
    'Anchorage, AK',
    'Atlanta, GA',
    'Austin, TX',
    'Beaufort, SC',
    'Bellingham, WA',
    'Bend, OR',
    'Berkeley, CA',
    'Boston, MA',
    'Boulder, CO',
    'Bozeman, MT',
    'Buffalo, NY',
    'Burlington, VT',
    'Chapel Hill, NC',
    'Charleston, SC',
    'Charlottesville, VA',
    'Chicago, IL',
    'Chico, CA',
    'Clovis, CA',
    'Clovis,CA',
    'Colorado Springs, CO',
    'Corvallis, OR',
    'Davis, CA',
    'Denver, CO',
    'Eugene, OR',
    'Fort Collins, CO',
    'Hilo, HI',
    'Honolulu, HI',
    'Ithaca, NY',
    'Long Beach, CA',
    'Los Angeles, CA',
    'Manchester, NH',
    'Miami, FL',
    'Minneapolis, MN',
    'Monterey, CA',
    'Naples, FL',
    'New Haven, CT',
    'New York City',
    'Newark, NJ',
    'None',
    'Orange Co, CA',
    'Orange, CA',
    'Orlando, FL',
    'Philadelphia, PA',
    'Phoenix, AZ',
    'Plano, TX',
    'Portland, ME',
    'Portland, OR',
    'Providence, RI',
    'Riverside, CA',
    'Sacramento, CA',
    'Salt Lake City, UT',
    'San Diego, CA',
    'San Francisco, CA',
    'San Jose, CA',
    'San Luis Obispo, CA',
    'Santa Barbara, CA',
    'Santa Fe, NM',
    'Seattle, WA',
    'Washington, D.C.',
    'West Chester, PA',
  ])('keeps the US location %s', (location) => {
    expect(isUsGeographicLocation(location)).toBe(true);
  });

  it.each([
    'Albania',
    'Australia',
    'Belarus',
    'Bosnia',
    'Croatia',
    'Czech Republic',
    'East Asia',
    'Estonia',
    'France',
    'Germany',
    'Greece',
    'Hungary',
    'Ireland',
    'Italy',
    'Japan',
    'Lithuania',
    'Netherlands',
    'New Zealand',
    'Orange Grove',
    'Poland',
    'Portugal',
    'Russia',
    'Singapore',
    'Slovakia',
    'Spain',
    'Sweden',
    'UK',
    'Ukraine',
  ])('drops the international location %s', (location) => {
    expect(isUsGeographicLocation(location)).toBe(false);
  });
});
