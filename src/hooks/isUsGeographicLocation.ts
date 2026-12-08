import { GEOGRAPHIC_LOCATION_NONE } from './useGoalCalculatorConstants';

const US_LOCATIONS_WITHOUT_STATE = new Set([
  GEOGRAPHIC_LOCATION_NONE,
  'New York City',
]);

/**
 * Whether a geographic constant is a US location. The constants have no country
 * column: US rows are "City, ST" (plus the two names above), and international
 * rows are country or region names with no comma. A new US row needs a comma
 * or an entry above to show in US-only lists.
 */
export const isUsGeographicLocation = (location: string): boolean =>
  location.includes(',') || US_LOCATIONS_WITHOUT_STATE.has(location);
