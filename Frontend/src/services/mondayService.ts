/**
 * Monday.com Service
 * Handles all interactions with Monday.com API for fetching countries and product data
 */

import {
  MONDAY_API_URL,
  DEFAULT_MONDAY_TOKEN,
  MONDAY_TOKEN_STORAGE_KEY,
  BOARD_RATES_BY_COUNTRY,
  BOARD_PRODUCT_PRICING,
  BOARD_ROUTE_MULTIPLIERS,
  BOARD_CUSTOM_RATES,
  BOARD_COMMODITIES,
  COL_COUNTRY_NAME,
  COL_KG_RATE,
  COL_AIR_RATE,
  COL_CBM_TRANSFER_RATE,
  COL_CBM_RATE_SOUTH,
  COL_CBM_RATE_NORTH,
  COL_CBM_RATE,
  COL_PRODUCT_TYPE,
  COL_PRODUCT_MULTIPLIER,
  COL_CATEGORY,
  COL_ROUTE_NAME,
  COL_ROUTE_MULTIPLIER,
  COL_ROUTE_MULTIPLIER_COUNTRY,
  COL_CUSTOMS_FX_NORTH,
  COL_CUSTOMS_FX_SOUTH,
  COL_AVG_FX_RATE,
  COL_SOUTH_MARKET_FX,
  COL_COMMODITY_TYPE,
  COL_TARIFF_SOUTH,
  COL_TARIFF_NORTH,
  COL_SALES_TAX,
  COL_VAT,
  COL_PROFIT_TAX,
} from '../config/constants';
import type {
  MondayCountry,
  MondayProductType,
  MondayApiResponse,
  MondayBoardItems,
  ExchangeRates,
  CommodityTaxRates,
} from '../types';

/**
 * Get Monday.com API token
 * First checks localStorage, then falls back to environment variable
 */
export function getMondayToken(): string {
  const storedToken = localStorage.getItem(MONDAY_TOKEN_STORAGE_KEY);
  if (storedToken && storedToken.trim() !== '') {
    return storedToken.trim();
  }
  return DEFAULT_MONDAY_TOKEN;
}

/**
 * Execute a GraphQL query to Monday.com API
 */
async function executeMondayQuery<T>(
  query: string
): Promise<MondayApiResponse<T>> {
  const token = getMondayToken();

  if (!token) {
    console.error('No Monday.com token available');
    return { errors: [{ message: 'No Monday.com token available' }] };
  }

  try {
    const response = await fetch(MONDAY_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': token,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query }),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Monday.com API error:', error);
    return {
      errors: [{ message: error instanceof Error ? error.message : 'Unknown error' }],
    };
  }
}

/**
 * Fetch countries and their KG/CBM rates from Monday.com
 */
export async function getCountriesFromMonday(): Promise<MondayCountry[]> {
  const query = `
    query {
      boards(ids: ${BOARD_RATES_BY_COUNTRY}) {
        items_page(limit: 500) {
          cursor
          items {
            id
            name
            column_values(ids: [
              "${COL_COUNTRY_NAME}", 
              "${COL_KG_RATE}", 
              "${COL_AIR_RATE}",
              "${COL_CBM_TRANSFER_RATE}",
              "${COL_CBM_RATE_SOUTH}", 
              "${COL_CBM_RATE_NORTH}", 
              "${COL_ROUTE_MULTIPLIER_COUNTRY}"
            ]) {
              id
              text
              value
            }
          }
        }
      }
    }
  `;

  const response = await executeMondayQuery<MondayBoardItems>(query);

  if (response.errors || !response.data) {
    console.error('Failed to fetch countries from Monday:', response.errors);
    return [];
  }

  const countries: MondayCountry[] = [];
  const items = response.data.boards[0]?.items_page.items || [];

  for (const item of items) {
    const countryNameCol = item.column_values.find(cv => cv.id === COL_COUNTRY_NAME);
    const kgRateCol = item.column_values.find(cv => cv.id === COL_KG_RATE);
    const airRateCol = item.column_values.find(cv => cv.id === COL_AIR_RATE);
    const cbmTransferRateCol = item.column_values.find(cv => cv.id === COL_CBM_TRANSFER_RATE);
    const cbmRateSouthCol = item.column_values.find(cv => cv.id === COL_CBM_RATE_SOUTH);
    const cbmRateNorthCol = item.column_values.find(cv => cv.id === COL_CBM_RATE_NORTH);
    const routeMultiplierCountryCol = item.column_values.find(cv => cv.id === COL_ROUTE_MULTIPLIER_COUNTRY);

    const name = countryNameCol?.text || item.name;
    let kgRate = 0;
    let airRatePerKg = 0;
    let cbmTransferRate = 0;
    let cbmRateSouth = 0;
    let cbmRateNorth = 0;
    let routeMultiplierCountry = 1.0; // Default multiplier

    if (kgRateCol?.value) {
      try {
        kgRate = parseFloat(JSON.parse(kgRateCol.value));
      } catch {
        kgRate = 0;
      }
    }

    // Parse Air Rate ($/kg) from numeric_mkv5cjz4
    if (airRateCol?.value) {
      try {
        airRatePerKg = parseFloat(JSON.parse(airRateCol.value));
        console.log(`✅ [Monday] Air Rate found for ${name}: $${airRatePerKg}/kg`);
      } catch {
        airRatePerKg = 0;
        console.warn(`⚠️ [Monday] Failed to parse Air Rate for ${name}`);
      }
    } else {
      console.log(`ℹ️ [Monday] No Air Rate for ${name}, using default: $0`);
    }

    // Parse CBM Transfer Rate ($/CBM) from numeric_mm0g8rk7
    if (cbmTransferRateCol?.value) {
      try {
        cbmTransferRate = parseFloat(JSON.parse(cbmTransferRateCol.value));
        console.log(`✅ [Monday] CBM Transfer Rate found for ${name}: $${cbmTransferRate}/CBM`);
      } catch {
        cbmTransferRate = 0;
        console.warn(`⚠️ [Monday] Failed to parse CBM Transfer Rate for ${name}`);
      }
    } else {
      console.log(`ℹ️ [Monday] No CBM Transfer Rate for ${name}, using default: $0`);
    }

    // Parse CBM rate for southern cities
    if (cbmRateSouthCol?.value) {
      try {
        cbmRateSouth = parseFloat(JSON.parse(cbmRateSouthCol.value));
        console.log(`✅ [Monday] CBM Rate (South) found for ${name}: $${cbmRateSouth}/CBM`);
      } catch {
        cbmRateSouth = 0;
        console.warn(`⚠️ [Monday] Failed to parse CBM rate (South) for ${name}`);
      }
    } else {
      console.log(`ℹ️ [Monday] No CBM rate (South) for ${name}, using default: $0`);
    }

    // Parse CBM rate for northern cities
    if (cbmRateNorthCol?.value) {
      try {
        cbmRateNorth = parseFloat(JSON.parse(cbmRateNorthCol.value));
        console.log(`✅ [Monday] CBM Rate (North) found for ${name}: $${cbmRateNorth}/CBM`);
      } catch {
        cbmRateNorth = 0;
        console.warn(`⚠️ [Monday] Failed to parse CBM rate (North) for ${name}`);
      }
    } else {
      console.log(`ℹ️ [Monday] No CBM rate (North) for ${name}, using default: $0`);
    }

    // Parse route multiplier from new column (if exists)
    if (routeMultiplierCountryCol?.value) {
      try {
        routeMultiplierCountry = parseFloat(JSON.parse(routeMultiplierCountryCol.value));
        if (isNaN(routeMultiplierCountry)) routeMultiplierCountry = 1.0;
        console.log(`✅ [Monday] Route Multiplier found for ${name}: ${routeMultiplierCountry}`);
      } catch {
        routeMultiplierCountry = 1.0;
        console.warn(`⚠️ [Monday] Failed to parse route multiplier for ${name}, using default: 1.0`);
      }
    } else {
      console.log(`ℹ️ [Monday] No route multiplier for ${name}, using default: 1.0`);
    }

    countries.push({
      itemId: parseInt(item.id, 10),
      name: name.trim(),
      kgRate,
      airRatePerKg,
      cbmTransferRate,
      cbmRateSouth,
      cbmRateNorth,
      cbmRate: cbmRateSouth, // Default to southern rate for backward compatibility
      routeMultiplier: routeMultiplierCountry,
    });
  }

  return countries;
}

/**
 * Fetch product types, multipliers, and categories from Monday.com
 */
export async function getProductsFromMonday(): Promise<MondayProductType[]> {
  const query = `
    query {
      boards(ids: ${BOARD_PRODUCT_PRICING}) {
        items_page(limit: 500) {
          cursor
          items {
            id
            name
            column_values(ids: ["${COL_PRODUCT_TYPE}", "${COL_PRODUCT_MULTIPLIER}"]) {
              id
              text
              value
            }
            subitems {
              id
              name
              column_values(ids: ["${COL_CATEGORY}"]) {
                id
                text
              }
            }
          }
        }
      }
    }
  `;

  const response = await executeMondayQuery<MondayBoardItems>(query);

  if (response.errors || !response.data) {
    console.error('Failed to fetch products from Monday:', response.errors);
    return [];
  }

  const products: MondayProductType[] = [];
  const items = response.data.boards[0]?.items_page.items || [];

  for (const item of items) {
    const productTypeCol = item.column_values.find(cv => cv.id === COL_PRODUCT_TYPE);
    const productMultiplierCol = item.column_values.find(cv => cv.id === COL_PRODUCT_MULTIPLIER);
    const name = productTypeCol?.text || item.name;

    let productMultiplier = 1.0; // Default multiplier
    if (productMultiplierCol?.value) {
      try {
        productMultiplier = parseFloat(JSON.parse(productMultiplierCol.value));
        if (isNaN(productMultiplier)) productMultiplier = 1.0;
      } catch {
        productMultiplier = 1.0;
      }
    }

    const categories: MondayProductType['categories'] = [];
    for (const sub of (item.subitems || [])) {
      const categoryCol = sub.column_values.find(cv => cv.id === COL_CATEGORY);
      const categoryName = categoryCol?.text || sub.name;
      categories.push({
        subitemId: parseInt(sub.id, 10),
        name: categoryName.trim(),
      });
    }

    products.push({
      itemId: parseInt(item.id, 10),
      name: name.trim(),
      code: name.trim().toLowerCase().replace(/\s+/g, '_'), // Generate code from name
      productMultiplier,
      categories,
    });
  }

  return products;
}

/**
 * Hydrate all Monday dropdowns with fresh data
 * Returns true if successful, false otherwise
 */
export async function hydrateMondayDropdowns(): Promise<boolean> {
  try {
    const [countries, products, routeMultipliers, customsRates, commodities] = await Promise.all([
      getCountriesFromMonday(),
      getProductsFromMonday(),
      getRouteMultipliersFromMonday(),
      getCustomsExchangeRatesFromMonday(),
      getCommoditiesFromMonday(),
    ]);

    // Store in localStorage for caching
    localStorage.setItem('wepsMondayCountries', JSON.stringify(countries));
    localStorage.setItem('wepsMondayProducts', JSON.stringify(products));
    localStorage.setItem('wepsMondayRouteMultipliers', JSON.stringify(routeMultipliers));
    localStorage.setItem('wepsMondayLastFetch', new Date().toISOString());

    // Store customs data
    if (customsRates) {
      setCachedCustomsExchangeRates(customsRates);
    }
    if (commodities.length > 0) {
      setCachedCommodities(commodities);
    }

    return countries.length > 0 || products.length > 0 || Object.keys(routeMultipliers).length > 0;
  } catch (error) {
    console.error('Error hydrating Monday dropdowns:', error);
    return false;
  }
}

/**
 * Get cached countries from localStorage
 */
export function getCachedCountries(): MondayCountry[] {
  try {
    const cached = localStorage.getItem('wepsMondayCountries');
    return cached ? JSON.parse(cached) : [];
  } catch {
    return [];
  }
}

/**
 * Get cached products from localStorage
 */
export function getCachedProducts(): MondayProductType[] {
  try {
    const cached = localStorage.getItem('wepsMondayProducts');
    return cached ? JSON.parse(cached) : [];
  } catch {
    return [];
  }
}

/**
 * Check if cached data is still valid (less than 1 hour old)
 */
export function isCacheValid(): boolean {
  try {
    const lastFetch = localStorage.getItem('wepsMondayLastFetch');
    if (!lastFetch) return false;

    const fetchTime = new Date(lastFetch).getTime();
    const now = Date.now();
    const oneHour = 60 * 60 * 1000;

    return now - fetchTime < oneHour;
  } catch {
    return false;
  }
}

/**
 * Fetch route multipliers from Monday.com
 * Returns a record mapping service codes to their multipliers
 */
export async function getRouteMultipliersFromMonday(): Promise<Record<string, number>> {
  const query = `
    query {
      boards(ids: ${BOARD_ROUTE_MULTIPLIERS}) {
        items_page(limit: 500) {
          cursor
          items {
            id
            name
            column_values(ids: ["${COL_ROUTE_NAME}", "${COL_ROUTE_MULTIPLIER}"]) {
              id
              text
              value
            }
          }
        }
      }
    }
  `;

  const response = await executeMondayQuery<MondayBoardItems>(query);

  if (response.errors || !response.data) {
    console.error('Failed to fetch route multipliers from Monday:', response.errors);
    return {};
  }

  const routeMultipliers: Record<string, number> = {};
  const items = response.data.boards[0]?.items_page.items || [];

  for (const item of items) {
    const routeNameCol = item.column_values.find(cv => cv.id === COL_ROUTE_NAME);
    const routeMultiplierCol = item.column_values.find(cv => cv.id === COL_ROUTE_MULTIPLIER);

    const routeName = routeNameCol?.text || item.name;
    let multiplier = 1.0; // Default multiplier

    if (routeMultiplierCol?.value) {
      try {
        multiplier = parseFloat(JSON.parse(routeMultiplierCol.value));
        if (isNaN(multiplier)) multiplier = 1.0;
      } catch {
        multiplier = 1.0;
      }
    }

    // Map route names to service codes
    const serviceCode = mapRouteNameToServiceCode(routeName);
    if (serviceCode) {
      routeMultipliers[serviceCode] = multiplier;
    }
  }

  return routeMultipliers;
}

/**
 * Map route name from Monday.com to service code
 * Monday board 18399149397 contains route names that match service codes exactly
 */
function mapRouteNameToServiceCode(routeName: string): string | null {
  const normalized = routeName.trim().toUpperCase().replace(/\s+/g, '_');

  // Direct match: if the route name is already a service code
  if (normalized === 'WEPS_EXPRESS_YEMEN' ||
    normalized === 'AIR_ECO_UAE__TRUCK_YEMEN' ||
    normalized === 'SEA_CBM_VIA_UAE_TRUCK_YEMEN') {
    console.log(`✅ [Monday Route] Matched route: ${routeName} → ${normalized}`);
    return normalized;
  }

  // Fallback: try to match by keywords
  const lowerNormalized = routeName.trim().toLowerCase();

  if (lowerNormalized.includes('weps') && lowerNormalized.includes('express')) {
    console.log(`✅ [Monday Route] Keyword match: ${routeName} → WEPS_EXPRESS_YEMEN`);
    return 'WEPS_EXPRESS_YEMEN';
  }

  if (lowerNormalized.includes('air') && lowerNormalized.includes('eco')) {
    console.log(`✅ [Monday Route] Keyword match: ${routeName} → AIR_ECO_UAE__TRUCK_YEMEN`);
    return 'AIR_ECO_UAE__TRUCK_YEMEN';
  }

  if (lowerNormalized.includes('sea') || lowerNormalized.includes('cbm')) {
    console.log(`✅ [Monday Route] Keyword match: ${routeName} → SEA_CBM_VIA_UAE_TRUCK_YEMEN`);
    return 'SEA_CBM_VIA_UAE_TRUCK_YEMEN';
  }

  console.warn(`⚠️ [Monday Route] No match found for route: ${routeName}`);
  return null;
}

/**
 * Get cached route multipliers from localStorage
 */
export function getCachedRouteMultipliers(): Record<string, number> {
  try {
    const cached = localStorage.getItem('wepsMondayRouteMultipliers');
    return cached ? JSON.parse(cached) : {};
  } catch {
    return {};
  }
}

// ===== Customs Functions (الجمارك) =====

/**
 * جلب أسعار الصرف الجمركية من Monday.com
 * Board ID: 7406444729
 */
export async function getCustomsExchangeRatesFromMonday(): Promise<ExchangeRates | null> {
  const query = `
    query {
      boards(ids: ${BOARD_CUSTOM_RATES}) {
        items_page(limit: 1) {
          cursor
          items {
            id
            name
            column_values(ids: [
              "${COL_CUSTOMS_FX_NORTH}",
              "${COL_CUSTOMS_FX_SOUTH}",
              "${COL_AVG_FX_RATE}",
              "${COL_SOUTH_MARKET_FX}"
            ]) {
              id
              text
              value
            }
          }
        }
      }
    }
  `;

  const response = await executeMondayQuery<MondayBoardItems>(query);

  if (response.errors || !response.data) {
    console.error('Failed to fetch customs exchange rates from Monday:', response.errors);
    return null;
  }

  const items = response.data.boards[0]?.items_page.items || [];
  if (items.length === 0) {
    console.error('No customs exchange rates found');
    return null;
  }

  const item = items[0];
  const customsFxNorthCol = item.column_values.find(cv => cv.id === COL_CUSTOMS_FX_NORTH);
  const customsFxSouthCol = item.column_values.find(cv => cv.id === COL_CUSTOMS_FX_SOUTH);
  const avgFxRateCol = item.column_values.find(cv => cv.id === COL_AVG_FX_RATE);
  const southMarketFxCol = item.column_values.find(cv => cv.id === COL_SOUTH_MARKET_FX);

  let customsFxNorth = 0;
  let customsFxSouth = 0;
  let avgFxRate = 0;
  let southMarketFx = 0;

  if (customsFxNorthCol?.value) {
    try {
      customsFxNorth = parseFloat(JSON.parse(customsFxNorthCol.value));
    } catch {
      console.error('Failed to parse customs FX North');
    }
  }

  if (customsFxSouthCol?.value) {
    try {
      customsFxSouth = parseFloat(JSON.parse(customsFxSouthCol.value));
    } catch {
      console.error('Failed to parse customs FX South');
    }
  }

  if (avgFxRateCol?.value) {
    try {
      avgFxRate = parseFloat(JSON.parse(avgFxRateCol.value));
    } catch {
      console.error('Failed to parse avg FX rate');
    }
  }

  if (southMarketFxCol?.value) {
    try {
      southMarketFx = parseFloat(JSON.parse(southMarketFxCol.value));
    } catch {
      console.error('Failed to parse south market FX');
    }
  }

  // التحقق من صحة البيانات
  if (customsFxNorth <= 0 || customsFxSouth <= 0 || avgFxRate <= 0 || southMarketFx <= 0) {
    console.error('Invalid customs exchange rates');
    return null;
  }

  console.log('✅ [Monday] Customs exchange rates fetched successfully:', {
    customsFxNorth,
    customsFxSouth,
    avgFxRate,
    southMarketFx,
  });

  return {
    customsFxNorth,
    customsFxSouth,
    avgFxRate,
    southMarketFx,
  };
}

/**
 * جلب بيانات أنواع البضائع ومعدلات الضرائب من Monday.com
 * Board ID: 7406443393
 */
export async function getCommoditiesFromMonday(): Promise<CommodityTaxRates[]> {
  const query = `
    query {
      boards(ids: ${BOARD_COMMODITIES}) {
        items_page(limit: 500) {
          cursor
          items {
            id
            name
            column_values(ids: [
              "${COL_COMMODITY_TYPE}",
              "${COL_TARIFF_SOUTH}",
              "${COL_TARIFF_NORTH}",
              "${COL_SALES_TAX}",
              "${COL_VAT}",
              "${COL_PROFIT_TAX}"
            ]) {
              id
              text
              value
            }
          }
        }
      }
    }
  `;

  const response = await executeMondayQuery<MondayBoardItems>(query);

  if (response.errors || !response.data) {
    console.error('Failed to fetch commodities from Monday:', response.errors);
    return [];
  }

  const commodities: CommodityTaxRates[] = [];
  const items = response.data.boards[0]?.items_page.items || [];

  for (const item of items) {
    const commodityTypeCol = item.column_values.find(cv => cv.id === COL_COMMODITY_TYPE);
    const tariffSouthCol = item.column_values.find(cv => cv.id === COL_TARIFF_SOUTH);
    const tariffNorthCol = item.column_values.find(cv => cv.id === COL_TARIFF_NORTH);
    const salesTaxCol = item.column_values.find(cv => cv.id === COL_SALES_TAX);
    const vatCol = item.column_values.find(cv => cv.id === COL_VAT);
    const profitTaxCol = item.column_values.find(cv => cv.id === COL_PROFIT_TAX);

    const commodityType = commodityTypeCol?.text || item.name;
    let tariffSouth = 0;
    let tariffNorth = 0;
    let salesTax = 0;
    let vat = 0;
    let profitTax = 0;

    if (tariffSouthCol?.value) {
      try {
        tariffSouth = parseFloat(JSON.parse(tariffSouthCol.value));
      } catch {
        console.warn(`Failed to parse tariff South for ${commodityType}`);
      }
    }

    if (tariffNorthCol?.value) {
      try {
        tariffNorth = parseFloat(JSON.parse(tariffNorthCol.value));
      } catch {
        console.warn(`Failed to parse tariff North for ${commodityType}`);
      }
    }

    if (salesTaxCol?.value) {
      try {
        salesTax = parseFloat(JSON.parse(salesTaxCol.value));
      } catch {
        console.warn(`Failed to parse sales tax for ${commodityType}`);
      }
    }

    if (vatCol?.value) {
      try {
        vat = parseFloat(JSON.parse(vatCol.value));
      } catch {
        console.warn(`Failed to parse VAT for ${commodityType}`);
      }
    }

    if (profitTaxCol?.value) {
      try {
        profitTax = parseFloat(JSON.parse(profitTaxCol.value));
      } catch {
        console.warn(`Failed to parse profit tax for ${commodityType}`);
      }
    }

    commodities.push({
      commodityType,
      tariffSouth,
      tariffNorth,
      salesTax,
      vat,
      profitTax,
    });
  }

  console.log(`✅ [Monday] Fetched ${commodities.length} commodities with tax rates`);
  return commodities;
}

/**
 * الحصول على بيانات أسعار الصرف الجمركية المخزنة مؤقتاً
 */
export function getCachedCustomsExchangeRates(): ExchangeRates | null {
  try {
    const cached = localStorage.getItem('wepsCustomsExchangeRates');
    return cached ? JSON.parse(cached) : null;
  } catch {
    return null;
  }
}

/**
 * تخزين بيانات أسعار الصرف الجمركية مؤقتاً
 */
export function setCachedCustomsExchangeRates(rates: ExchangeRates): void {
  try {
    localStorage.setItem('wepsCustomsExchangeRates', JSON.stringify(rates));
  } catch (error) {
    console.error('Failed to cache customs exchange rates:', error);
  }
}

/**
 * الحصول على بيانات البضائع والضرائب المخزنة مؤقتاً
 */
export function getCachedCommodities(): CommodityTaxRates[] {
  try {
    const cached = localStorage.getItem('wepsCommodities');
    return cached ? JSON.parse(cached) : [];
  } catch {
    return [];
  }
}

/**
 * تخزين بيانات البضائع والضرائب مؤقتاً
 */
export function setCachedCommodities(commodities: CommodityTaxRates[]): void {
  try {
    localStorage.setItem('wepsCommodities', JSON.stringify(commodities));
  } catch (error) {
    console.error('Failed to cache commodities:', error);
  }
}
