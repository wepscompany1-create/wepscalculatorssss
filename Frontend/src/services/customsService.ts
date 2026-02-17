/**
 * Customs Service - نظام حساب الجمارك التشغيلية
 * حساب الجمارك للشمال والجنوب حسب المعادلات المحددة
 */

import type {
  ExchangeRates,
  CommodityTaxRates,
  CustomsCalculationResult
} from '../types';

/**
 * حاسبة الجمارك - تحتوي على جميع دوال حساب الجمارك
 */
export class CustomsCalculator {
  /**
   * حساب الجمارك للمدن الجنوبية
   * 
   * المعادلات:
   * 1. southCustomsValue = cifUsd × customsFxSouth
   * 2. southTariff = southCustomsValue × (tariffRate / 100)
   * 3. southTaxable = southCustomsValue + southTariff
   * 4. southSalesTax = southTaxable × (salesTaxRate / 100)
   * 5. southVat = southTaxable × (vatRate / 100)
   * 6. southProfitTax = southTaxable × (profitTaxRate / 100)
   * 7. southFixedFees = southCustomsValue × 0.02
   * 8. southTotal = southTariff + southSalesTax + southVat + southProfitTax + southFixedFees
   * 9. southPayableUSD = southTotal / southMarketFx
   */
  public static calculateSouthCustoms(params: {
    cifUsd: number;
    tariffRate: number;
    customsFxSouth: number;
    southMarketFx: number;
    salesTaxRate: number;
    vatRate: number;
    profitTaxRate: number;
  }) {
    const {
      cifUsd,
      tariffRate,
      customsFxSouth,
      southMarketFx,
      salesTaxRate,
      vatRate,
      profitTaxRate,
    } = params;

    // 1. القيمة الجمركية
    const customsValue = cifUsd * customsFxSouth;

    // 2. التعرفة الجمركية
    const tariff = customsValue * (tariffRate / 100);

    // 3. القيمة الخاضعة للضريبة
    const taxable = customsValue + tariff;

    // 4-6. الضرائب
    const salesTax = taxable * (salesTaxRate / 100);
    const vat = taxable * (vatRate / 100);
    const profitTax = taxable * (profitTaxRate / 100);

    // 7. الرسوم الثابتة (2%)
    const fixedFees = customsValue * 0.02;

    // 8. الإجمالي بالريال اليمني
    const totalYER = tariff + salesTax + vat + profitTax + fixedFees;

    // 9. المبلغ المستحق بالدولار
    const totalUSD = totalYER / southMarketFx;

    return {
      customsValue,
      tariff,
      salesTax,
      vat,
      profitTax,
      fixedFees,
      totalYER,
      totalUSD,
    };
  }

  /**
   * حساب الجمارك للمدن الشمالية
   * 
   * المعادلات:
   * 1. northCustomsValue = cifUsd × customsFxNorth
   * 2. northTariffHalf = northCustomsValue × (tariffRate / 100) / 2
   * 3. northMarketValue = cifUsd × avgFxRate
   * 4. northFullTariffForTax = northCustomsValue × (tariffRate / 100)
   * 5. northTaxable = northMarketValue + northFullTariffForTax
   * 6. northSalesTax = northTaxable × (salesTaxRate / 100)
   * 7. northVat = northTaxable × (vatRate / 100)
   * 8. northProfitTax = northTaxable × (profitTaxRate / 100)
   * 9. northFixedFees = (northCustomsValue × 0.06) + 3000
   * 10. northTotal = northTariffHalf + northSalesTax + northVat + northProfitTax + northFixedFees
   * 11. northPayableUSD = northTotal / avgFxRate
   */
  public static calculateNorthCustoms(params: {
    cifUsd: number;
    tariffRate: number;
    customsFxNorth: number;
    avgFxRate: number;
    salesTaxRate: number;
    vatRate: number;
    profitTaxRate: number;
  }) {
    const {
      cifUsd,
      tariffRate,
      customsFxNorth,
      avgFxRate,
      salesTaxRate,
      vatRate,
      profitTaxRate,
    } = params;

    // 1. القيمة الجمركية
    const customsValue = cifUsd * customsFxNorth;

    // 2. التعرفة الجمركية (النصف)
    const tariffHalf = (customsValue * (tariffRate / 100)) / 2;

    // 3. القيمة السوقية
    const marketValue = cifUsd * avgFxRate;

    // 4. التعرفة الكاملة للضرائب
    const fullTariffForTax = customsValue * (tariffRate / 100);

    // 5. القيمة الخاضعة للضريبة
    const taxable = marketValue + fullTariffForTax;

    // 6-8. الضرائب
    const salesTax = taxable * (salesTaxRate / 100);
    const vat = taxable * (vatRate / 100);
    const profitTax = taxable * (profitTaxRate / 100);

    // 9. الرسوم الثابتة (6% + 3000 ريال)
    const fixedFees = (customsValue * 0.06) + 3000;

    // 10. الإجمالي بالريال اليمني
    const totalYER = tariffHalf + salesTax + vat + profitTax + fixedFees;

    // 11. المبلغ المستحق بالدولار
    const totalUSD = totalYER / avgFxRate;

    return {
      customsValue,
      tariffHalf,
      marketValue,
      salesTax,
      vat,
      profitTax,
      fixedFees,
      totalYER,
      totalUSD,
    };
  }

  /**
   * الحساب الكامل للجمارك (شمال + جنوب)
   * 
   * يحسب الجمارك بناءً على:
   * - مدينة الوجهة (شمال/جنوب)
   * - أسعار الصرف
   * - معدلات الضرائب حسب نوع البضاعة
   */
  public static calculateTotalCustoms(params: {
    cifUsd: number;
    tariffRate: number;
    exchangeRates: ExchangeRates;
    taxRates: CommodityTaxRates;
    destinationProvince: string;
  }): CustomsCalculationResult {
    const {
      cifUsd,
      tariffRate,
      exchangeRates,
      taxRates,
      destinationProvince,
    } = params;

    // Debug logging
    console.log('🏛️ [Customs] Starting calculation:', {
      cifUsd,
      tariffRate,
      hasExchangeRates: !!exchangeRates,
      hasTaxRates: !!taxRates,
      taxRatesCount: taxRates?.length || 0,
      destinationProvince,
    });

    // التحقق من أن جميع البيانات مطلوبة متوفرة
    if (!exchangeRates || !taxRates) {
      throw new Error('بيانات أسعار الصرف أو الضرائب غير متوفرة');
    }

    // حساب الجمارك للجنوب (دائماً)
    const south = this.calculateSouthCustoms({
      cifUsd,
      tariffRate: taxRates.tariffSouth,
      customsFxSouth: exchangeRates.customsFxSouth,
      southMarketFx: exchangeRates.southMarketFx,
      salesTaxRate: taxRates.salesTax,
      vatRate: taxRates.vat,
      profitTaxRate: taxRates.profitTax,
    });

    // التحقق من أن الوجهة في الشمال
    const isNorthernProvince = this.isNorthernCity(destinationProvince);
    
    let finalPayableUSD = south.totalUSD;
    let north: CustomsCalculationResult['north'] | undefined = undefined;

    // إذا كانت الوجهة في الشمال، نحسب جمارك الشمال أيضاً
    if (isNorthernProvince) {
      north = this.calculateNorthCustoms({
        cifUsd,
        tariffRate: taxRates.tariffNorth,
        customsFxNorth: exchangeRates.customsFxNorth,
        avgFxRate: exchangeRates.avgFxRate,
        salesTaxRate: taxRates.salesTax,
        vatRate: taxRates.vat,
        profitTaxRate: taxRates.profitTax,
      });

      // المبلغ النهائي = جنوب + شمال
      finalPayableUSD = south.totalUSD + north.totalUSD;
    }

    return {
      south,
      north,
      finalPayableUSD,
      isNorthernProvince,
    };
  }

  /**
   * التحقق مما إذا كانت المدينة في الشمال
   */
  private static isNorthernCity(city: string): boolean {
    const northernProvinces = [
      'صنعاء', 'أمانة العاصمة', 'صعدة', 'عمران', 'حجة', 'المحويت',
      'ريمة', 'ذمار', 'إب', 'تعز', 'الحديدة', 'مأرب', 'الجوف', 'البيضاء'
    ];

    // إزالة "المدينة" أو "الحوبان" من اسم المدينة للمقارنة
    const cleanCity = city.replace(' المدينة', '').replace(' الحوبان', '');
    return northernProvinces.some(province => 
      cleanCity.includes(province) || province.includes(cleanCity)
    );
  }
}

/**
 * دالة مساعدة للحصول على معدلات الضرائب لنوع بضاعة محدد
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
 * دالة مساعدة للحصول على معدل التعرفة الجمركية
 */
export function getTariffRateForCommodity(
  commodityType: string,
  allCommodities: CommodityTaxRates[],
  isNorthernProvince: boolean
): number {
  const commodity = getTaxRatesForCommodity(commodityType, allCommodities);
  
  if (!commodity) {
    // قيمة افتراضية إذا لم يتم العثور على البضاعة
    return 5.0; // 5%
  }

  return isNorthernProvince ? commodity.tariffNorth : commodity.tariffSouth;
}

/**
 * دالة للتحقق من صحة بيانات أسعار الصرف
 */
export function validateExchangeRates(rates: ExchangeRates): boolean {
  return !!(
    rates &&
    rates.customsFxNorth > 0 &&
    rates.customsFxSouth > 0 &&
    rates.avgFxRate > 0 &&
    rates.southMarketFx > 0
  );
}

/**
 * دالة للتحقق من صحة بيانات الضرائب
 */
export function validateTaxRates(rates: CommodityTaxRates): boolean {
  return !!(
    rates &&
    rates.commodityType &&
    rates.tariffNorth >= 0 &&
    rates.tariffSouth >= 0 &&
    rates.salesTax >= 0 &&
    rates.vat >= 0 &&
    rates.profitTax >= 0
  );
}
