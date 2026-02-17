/**
 * Region Utilities
 * Helper functions to determine Yemen city regions (South/North)
 * for CBM rate selection
 */

import type { YemenCity } from '../types';

/**
 * Southern cities of Yemen (7 cities)
 * These cities use CBM rate from column: numeric_mm0gmrys
 */
export const SOUTHERN_CITIES: YemenCity[] = [
  'عدن',
  'لحج',
  'الضالع',
  'أبين',
  'شبوة',
  'حضرموت',
  'المهرة',
];

/**
 * Northern cities of Yemen (13 cities)
 * These cities use CBM rate from column: numeric_mm0g8rk7
 */
export const NORTHERN_CITIES: YemenCity[] = [
  'تعز المدينة',
  'صنعاء',
  'الحديدة',
  'إب',
  'عمران',
  'ذمار',
  'المحويت',
  'صعدة',
  'البيضاء',
  'تعز الحوبان',
  'ريمة',
  'حجة',
  'مأرب',
];

/**
 * Check if a city is in southern region
 * @param city - The Yemeni city name
 * @returns true if city is in southern region
 */
export function isSouthernCity(city: string): boolean {
  return SOUTHERN_CITIES.includes(city as YemenCity);
}

/**
 * Check if a city is in northern region
 * @param city - The Yemeni city name
 * @returns true if city is in northern region
 */
export function isNorthernCity(city: string): boolean {
  return NORTHERN_CITIES.includes(city as YemenCity);
}

/**
 * Get region (south or north) for a given city
 * @param city - The Yemeni city name
 * @returns 'south' | 'north' | undefined
 */
export function getRegionByCity(city: string): 'south' | 'north' | undefined {
  if (isSouthernCity(city)) {
    return 'south';
  }
  if (isNorthernCity(city)) {
    return 'north';
  }
  return undefined;
}

/**
 * Get appropriate CBM rate based on destination city
 * @param city - The Yemeni city name
 * @param cbmRateSouth - CBM rate for southern cities
 * @param cbmRateNorth - CBM rate for northern cities
 * @returns The appropriate CBM rate, or 0 if city is not recognized
 */
export function getAppropriateCBMRate(
  city: string,
  cbmRateSouth: number = 0,
  cbmRateNorth: number = 0
): number {
  const region = getRegionByCity(city);

  if (region === 'south') {
    console.log(`🌴 [Region] ${city} is in SOUTHERN region. Using CBM rate: $${cbmRateSouth}/CBM (numeric_mm0gmrys)`);
    return cbmRateSouth;
  }

  if (region === 'north') {
    console.log(`❄️ [Region] ${city} is in NORTHERN region. Using CBM rate: $${cbmRateNorth}/CBM (numeric_mm0g8rk7)`);
    return cbmRateNorth;
  }

  console.warn(`⚠️ [Region] Unknown city: ${city}. Defaulting to southern rate: $${cbmRateSouth}/CBM`);
  return cbmRateSouth;
}
