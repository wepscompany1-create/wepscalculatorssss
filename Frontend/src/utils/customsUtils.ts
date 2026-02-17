/**
 * Customs Utilities - أدوات مساعدة للجمارك
 */

import { isNorthernProvince, isSouthernProvince } from '../config/constants';
import type { CommodityTaxRates, YemenCity } from '../types';

/**
 * الحصول على معدلات الضرائب لنوع البضاعة المحدد
 */
export function getTaxRatesForCommodity(
  commodityType: string,
  allCommodities: CommodityTaxRates[]
): CommodityTaxRates | undefined {
  return allCommodities.find(
    commodity => commodity.commodityType === commodityType
  );
}

/**
 * الحصول على معدل التعرفة الجمركية حسب المنطقة
 */
export function getTariffRateForCommodity(
  commodityType: string,
  allCommodities: CommodityTaxRates[],
  isNorthern: boolean
): number {
  const commodity = getTaxRatesForCommodity(commodityType, allCommodities);
  
  if (!commodity) {
    // قيمة افتراضية إذا لم يتم العثور على البضاعة
    console.warn(`⚠️ [Customs] Commodity not found: ${commodityType}, using default 5%`);
    return 5.0; // 5%
  }

  return isNorthern ? commodity.tariffNorth : commodity.tariffSouth;
}

/**
 * التحقق من أن المدينة في الشمال
 */
export function checkIfNorthernProvince(city: YemenCity): boolean {
  return isNorthernProvince(city);
}

/**
 * التحقق من أن المدينة في الجنوب
 */
export function checkIfSouthernProvince(city: YemenCity): boolean {
  return isSouthernProvince(city);
}

/**
 * تنسيق المبلغ بالعملة المحددة
 */
export function formatCurrency(amount: number, currency: 'USD' | 'YER'): string {
  if (currency === 'USD') {
    return `$${amount.toFixed(2)}`;
  }
  return `${amount.toLocaleString('ar-YE')} ريال`;
}

/**
 * حساب النسبة المئوية
 */
export function calculatePercentage(value: number, percentage: number): number {
  return (value * percentage) / 100;
}
