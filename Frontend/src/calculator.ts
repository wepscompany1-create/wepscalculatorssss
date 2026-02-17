/**
 * Weps Shipping Calculator
 * Complete shipping cost calculation logic with Monday.com integration
 */

import type {
  Shipment,
  ShippingCalculation,
  CostBreakdown,
  DurationEstimate,
  Recommendation,
  ServiceComparison,
  ServiceType,
  Parcel,
  ValueAddedService,
  ExchangeRates,
  CommodityTaxRates,
  CustomsCalculationResult,
} from './types';
import {
  SERVICE_TYPES,
  SERVICE_ALIASES,
  VOLUMETRIC_DIVISOR,
} from './config/constants';
import { CustomsCalculator } from './services/customsService';
import { getTariffRateForCommodity } from './utils/customsUtils';

export class ShippingCalculator {
  // ==========================================
  // حساب الوزن والأبعاد
  // Weight and Dimension Calculations
  // ==========================================

  /**
   * حساب الوزن الحجمي من الأبعاد
   */
  public static calculateVolumetricWeight(parcel: Parcel): number {
    const { length, width, height } = parcel;
    return (length * width * height) / VOLUMETRIC_DIVISOR;
  }

  /**
   * حساب الوزن القابل للشحن (الأكبر بين الفعلي والحجمي)
   */
  public static calculateChargeableWeight(parcel: Parcel): number {
    const actualWeight = parcel.weight;
    const volumetricWeight = this.calculateVolumetricWeight(parcel);
    return Math.max(actualWeight, volumetricWeight);
  }

  /**
   * حساب الوزن الإجمالي لجميع الطرود
   */
  public static calculateTotalWeight(parcels: Parcel[]): number {
    return parcels.reduce((total, parcel) => {
      return total + this.calculateChargeableWeight(parcel) * parcel.quantity;
    }, 0);
  }

  /**
   * حساب إجمالي CBM للشحن البحري
   */
  public static calculateTotalCBM(parcels: Parcel[]): number {
    return parcels.reduce((total, parcel) => {
      const cbm = (parcel.length * parcel.width * parcel.height) / 1000000;
      return total + cbm * parcel.quantity;
    }, 0);
  }

  // ==========================================
  // مضاعفات الوزن الديناميكية
  // Dynamic Weight Multipliers
  // ==========================================

  /**
   * حساب مضاعف الوزن الديناميكي للشحن الجوي
   */
  private static dynamicAirWeightMultiplier(weightKg: number): number {
    if (weightKg <= 5) return 1.35;
    if (weightKg <= 10) return 1.25;
    if (weightKg <= 20) return 1.15;
    if (weightKg <= 40) return 1.00;
    if (weightKg <= 100) return 0.92;
    if (weightKg <= 300) return 0.88;
    return 0.85;
  }

  /**
   * حساب مضاعف الوزن الديناميكي للشحن البحري
   */
  private static dynamicSeaWeightMultiplier(weightKg: number): number {
    if (weightKg <= 50) return 1.05;
    if (weightKg <= 200) return 1.00;
    if (weightKg <= 1000) return 0.97;
    return 0.95;
  }

  /**
   * الحصول على مضاعف الوزن المناسب حسب نوع الخدمة
   */
  private static getWeightMultiplierForService(
    service: ServiceType,
    weightKg: number
  ): number {
    switch (service) {
      case 'WEPS_EXPRESS_YEMEN':
      case 'AIR_ECO_UAE__TRUCK_YEMEN':
        return this.dynamicAirWeightMultiplier(weightKg);
      case 'SEA_CBM_VIA_UAE_TRUCK_YEMEN':
        return this.dynamicSeaWeightMultiplier(weightKg);
      default:
        return 1;
    }
  }

  // ==========================================
  // حساب تكلفة الشحن الجوي
  // Air Shipping Calculation
  // ==========================================

  /**
   * حساب تكلفة الشحن الجوي بالوزن
   */
  public static calculateAirShipmentPrice(params: {
    serviceCode: ServiceType;
    weightKg: number;
    airRatePerKg: number; // من Monday column: numeric_mkv5cjz4
    mondayData: {
      productMultiplier: number;
      routeMultiplier: number;
      profitMarginPerKg: number;
    };
  }): {
    totalCost: number;
    steps: {
      step1_baseRate: number;
      step2_productMultiplier: number;
      step3_afterProduct: number;
      step4_routeMultiplier: number;
      step5_afterRoute: number;
      step6_weightMultiplier: number;
      step7_priceBeforeProfit: number;
      step8_profitMargin: number;
      step9_pricePerKg: number;
      step10_totalWeight: number;
    };
  } {
    const { serviceCode, weightKg, airRatePerKg, mondayData } = params;

    // الخطوة 1: سعر الأساس
    const step1_baseRate = airRatePerKg;

    // الخطوة 2: مضاعف المنتج
    const step2_productMultiplier = mondayData.productMultiplier;

    // الخطوة 3: السعر بعد المنتج
    const step3_afterProduct = step1_baseRate * step2_productMultiplier;

    // الخطوة 4: مضاعف المسار
    const step4_routeMultiplier = mondayData.routeMultiplier;

    // الخطوة 5: السعر بعد المسار
    const step5_afterRoute = step3_afterProduct * step4_routeMultiplier;

    // الخطوة 6: مضاعف الوزن
    const step6_weightMultiplier = this.getWeightMultiplierForService(serviceCode, weightKg);

    // الخطوة 7: السعر قبل الربح
    const step7_priceBeforeProfit = step5_afterRoute * step6_weightMultiplier;

    // الخطوة 8: هامش الربح
    const step8_profitMargin = mondayData.profitMarginPerKg;

    // الخطوة 9: السعر النهائي لكل كجم
    const step9_pricePerKg = step7_priceBeforeProfit + step8_profitMargin;

    // الخطوة 10: التكلفة الإجمالية
    const totalCost = Number((step9_pricePerKg * weightKg).toFixed(2));

    return {
      totalCost,
      steps: {
        step1_baseRate,
        step2_productMultiplier,
        step3_afterProduct,
        step4_routeMultiplier,
        step5_afterRoute,
        step6_weightMultiplier,
        step7_priceBeforeProfit,
        step8_profitMargin,
        step9_pricePerKg,
        step10_totalWeight: weightKg,
      },
    };
  }

  // ==========================================
  // حساب تكلفة الشحن البحري
  // Sea Shipping Calculation
  // ==========================================

  /**
   * حساب تكلفة الشحن البحري بالـ CBM - الآلية المبسطة الجديدة
   * 
   * الخطوات:
   * 1. استخدام سعر CBM المباشر حسب المنطقة (جنوبية أو شمالية) - بدون مضاعفات
   * 2. لكل CBM: إذا كان الوزن > 350 كجم، إضافة 10% من سعر CBM
   * 3. حساب المجموع الكلي بعد رسوم الكثافة
   * 4. إضافة 20% هامش ربح على المجموع
   * 5. عرض النتيجة النهائية
   */
  public static calculateSeaShipmentByCBM(params: {
    serviceCode: ServiceType;
    cbmItems: Array<{ weight: number; cbmCount?: number }>; // قائمة CBMs مع أوزانها
    pricePerCBM: number; // سعر CBM الأساسي المباشر (جنوبي أو شمالي)
  }): {
    totalCost: number;
    baseTotal: number;
    profitAmount: number;
    totalDensitySurcharge: number;
    cbmBreakdown: Array<{
      cbmNumber: number;
      weight: number;
      basePrice: number;
      hasDensitySurcharge: boolean;
      densitySurcharge: number;
      cbmTotal: number;
    }>;
    steps: {
      step1_basePricePerCBM: number;
      step2_totalCBMCount: number;
      step3_baseTotal: number;
      step4_densitySurchargeDetails: string;
      step5_totalAfterDensity: number;
      step6_profitPercentage: number;
      step7_profitAmount: number;
      step8_finalTotal: number;
    };
  } {
    const { cbmItems, pricePerCBM } = params;

    // الخطوة 1: سعر CBM الأساسي (بدون مضاعفات)
    const step1_basePricePerCBM = pricePerCBM;

    // الخطوة 2: حساب كل CBM على حدة
    const cbmBreakdown: Array<{
      cbmNumber: number;
      weight: number;
      basePrice: number;
      hasDensitySurcharge: boolean;
      densitySurcharge: number;
      cbmTotal: number;
    }> = [];

    let totalCBMCount = 0;
    let baseTotal = 0;
    let totalDensitySurcharge = 0;

    cbmItems.forEach((cbm, index) => {
      const cbmCount = cbm.cbmCount || 1; // عدد CBM (افتراضي 1)
      totalCBMCount += cbmCount;

      // السعر الأساسي لهذا CBM (بدون مضاعفات)
      const cbmBasePrice = step1_basePricePerCBM * cbmCount;
      baseTotal += cbmBasePrice;

      // التحقق من رسوم الكثافة (10% إذا الوزن > 350 كجم)
      let hasDensitySurcharge = false;
      let densitySurcharge = 0;

      if (cbm.weight > 350) {
        hasDensitySurcharge = true;
        densitySurcharge = cbmBasePrice * 0.10; // 10% من سعر هذا CBM
        totalDensitySurcharge += densitySurcharge;
      }

      const cbmTotal = cbmBasePrice + densitySurcharge;

      cbmBreakdown.push({
        cbmNumber: index + 1,
        weight: cbm.weight,
        basePrice: Number(cbmBasePrice.toFixed(2)),
        hasDensitySurcharge,
        densitySurcharge: Number(densitySurcharge.toFixed(2)),
        cbmTotal: Number(cbmTotal.toFixed(2)),
      });
    });

    // الخطوة 3: المجموع الأساسي
    const step2_totalCBMCount = totalCBMCount;
    const step3_baseTotal = baseTotal;

    // الخطوة 4: رسوم الكثافة
    const step4_densitySurchargeDetails = cbmBreakdown
      .filter(cbm => cbm.hasDensitySurcharge)
      .map(cbm => `CBM #${cbm.cbmNumber}: +$${cbm.densitySurcharge}`)
      .join(', ') || 'لا توجد رسوم كثافة';
    const step5_totalAfterDensity = baseTotal + totalDensitySurcharge;

    // الخطوة 5: هامش الربح 20%
    const step6_profitPercentage = 0.20; // 20%
    const step7_profitAmount = step5_totalAfterDensity * step6_profitPercentage;

    // الخطوة 6: التكلفة النهائية
    const step8_finalTotal = step5_totalAfterDensity + step7_profitAmount;

    console.log('🚢 [Sea Shipping - NEW SIMPLIFIED METHOD] Calculation Details:', {
      basePricePerCBM: step1_basePricePerCBM,
      totalCBMs: step2_totalCBMCount,
      baseTotal: step3_baseTotal,
      totalDensitySurcharge,
      totalAfterDensity: step5_totalAfterDensity,
      profitAmount: step7_profitAmount,
      finalTotal: step8_finalTotal,
      cbmBreakdown,
    });

    return {
      totalCost: Number(step8_finalTotal.toFixed(2)),
      baseTotal: Number(step3_baseTotal.toFixed(2)),
      profitAmount: Number(step7_profitAmount.toFixed(2)),
      totalDensitySurcharge: Number(totalDensitySurcharge.toFixed(2)),
      cbmBreakdown,
      steps: {
        step1_basePricePerCBM,
        step2_totalCBMCount,
        step3_baseTotal,
        step4_densitySurchargeDetails,
        step5_totalAfterDensity,
        step6_profitPercentage,
        step7_profitAmount,
        step8_finalTotal,
      },
    };
  }

  // ==========================================
  // تقدير المدة
  // Duration Estimation
  // ==========================================

  /**
   * تقدير مدة التوصيل
   */
  public static estimateDeliveryDuration(
    service: ServiceType,
    hasVAS: boolean
  ): DurationEstimate {
    const canonicalService = SERVICE_ALIASES[service] || service;
    const serviceConfig = SERVICE_TYPES[canonicalService];

    if (!serviceConfig) {
      return {
        minDays: 10,
        maxDays: 14,
        processingDays: 0,
        shippingDays: 0,
        estimatedDelivery: new Date(),
      };
    }

    // Parse duration from service description
    const durationMatch = serviceConfig.duration.match(/(\d+)-(\d+)/);
    let minDays = 10;
    let maxDays = 14;

    if (durationMatch) {
      minDays = parseInt(durationMatch[1]);
      maxDays = parseInt(durationMatch[2]);
    }

    // Add extra days for VAS
    const extraDays = hasVAS ? 2 : 0;
    const estimatedDelivery = new Date();
    estimatedDelivery.setDate(estimatedDelivery.getDate() + maxDays + extraDays);

    return {
      minDays: minDays + extraDays,
      maxDays: maxDays + extraDays,
      processingDays: 2,
      shippingDays: minDays - 2,
      estimatedDelivery,
    };
  }

  // ==========================================
  // مقارنة الخدمات
  // Service Comparison
  // ==========================================

  /**
   * مقارنة جميع الخدمات المتاحة
   */
  public static compareAllAvailableServices(shipment: Partial<Shipment>): ServiceComparison[] {
    if (!shipment.parcels || !shipment.destination) {
      return [];
    }

    const comparisons: ServiceComparison[] = [];

    for (const service of Object.keys(SERVICE_TYPES) as ServiceType[]) {
      const duration = this.estimateDeliveryDuration(
        service,
        (shipment.valueAddedServices?.length || 0) > 0
      );

      // Placeholder cost - يمكن استبداله بحساب فعلي
      const cost = 0;

      comparisons.push({
        service,
        cost,
        duration,
        features: SERVICE_TYPES[service].description.split(' - '),
      });
    }

    return comparisons.sort((a, b) => a.cost - b.cost);
  }

  /**
   * إنشاء توصيات ذكية
   */
  public static generateSmartRecommendations(
    shipment: Partial<Shipment>
  ): Recommendation[] {
    const recommendations: Recommendation[] = [];

    // توصية افتراضية
    recommendations.push({
      service: 'WEPS_EXPRESS_YEMEN',
      reason: 'أفضل توازن بين السعر والسرعة',
      priority: 'high',
    });

    return recommendations;
  }

  // ==========================================
  // الدالة الرئيسية
  // Main Calculation Function
  // ==========================================

  /**
   * الدالة الرئيسية للحساب الشامل
   */
  public static calculateShipment(
    shipment: Partial<Shipment>,
    service: ServiceType,
    mondayData: {
      airRatePerKg?: number; // من numeric_mkv5cjz4
      cbmRate?: number; // من numeric_mm0g8rk7
      productMultiplier: number;
      routeMultiplier: number;
      profitMarginPerKg?: number;
      exchangeRates?: ExchangeRates; // أسعار الصرف الجمركية
      taxRates?: CommodityTaxRates[]; // معدلات الضرائب للبضائع
    }
  ): ShippingCalculation {
    if (!shipment.parcels || !shipment.destination || !shipment.origin || !shipment.product) {
      throw new Error('بيانات الشحنة غير مكتملة');
    }

    let shippingCost = 0;
    let calculationSteps: any = {};
    let customsResult: CustomsCalculationResult | undefined = undefined;

    // تحديد نوع الحساب بناءً على الخدمة
    if (service === 'SEA_CBM_VIA_UAE_TRUCK_YEMEN') {
      // ===== حساب بحري بالـ CBM - الآلية الجديدة المبسطة =====

      if (!mondayData.cbmRate) {
        throw new Error('سعر CBM غير متوفر من Monday');
      }

      // استخدام cbmItems من formData إذا كانت متوفرة
      const formData = (window as any).currentFormData;
      const cbmItems: Array<{ weight: number; cbmCount?: number }> = formData?.cbmItems || [];

      // إذا لم تكن cbmItems متوفرة، استخدم الطريقة القديمة
      if (cbmItems.length === 0) {
        const totalCBM = this.calculateTotalCBM(shipment.parcels);
        const totalWeight = this.calculateTotalWeight(shipment.parcels);
        const weightPerCbm = totalCBM > 0 ? totalWeight / totalCBM : 0;

        cbmItems.push({
          weight: weightPerCbm,
          cbmCount: totalCBM
        });
      }

      const seaResult = this.calculateSeaShipmentByCBM({
        serviceCode: service,
        cbmItems: cbmItems, // ✅ استخدام البيانات المفصلة لكل CBM
        pricePerCBM: mondayData.cbmRate, // ✅ السعر المباشر بدون مضاعفات
      });

      shippingCost = seaResult.totalCost;
      calculationSteps = seaResult.steps;
    } else {
      // ===== حساب جوي بالوزن =====
      const totalWeight = this.calculateTotalWeight(shipment.parcels);

      if (!mondayData.airRatePerKg || !mondayData.profitMarginPerKg) {
        throw new Error('سعر الشحن الجوي أو هامش الربح غير متوفر من Monday');
      }

      const airResult = this.calculateAirShipmentPrice({
        serviceCode: service,
        weightKg: totalWeight,
        airRatePerKg: mondayData.airRatePerKg,
        mondayData: {
          productMultiplier: mondayData.productMultiplier,
          routeMultiplier: mondayData.routeMultiplier,
          profitMarginPerKg: mondayData.profitMarginPerKg,
        },
      });

      shippingCost = airResult.totalCost;
      calculationSteps = airResult.steps;
    }

    // ===== حساب الجمارك =====
    let customsCost = 0;
    if (mondayData.exchangeRates && mondayData.taxRates && mondayData.taxRates.length > 0) {
      try {
        // البحث عن معدلات الضرائب باستخدام المنتج الرئيسي فقط
        const productMainType = shipment.product.type;

        // Debug logging - قبل البحث
        console.log('🔍 [Customs] Searching for tax rates:', {
          productMainType,
          productCategory: shipment.product.category,
          allCommodities: mondayData.taxRates.map(t => t.commodityType)
        });

        // البحث المباشر باستخدام المنتج الرئيسي
        let taxRates = mondayData.taxRates.find(
          t => t.commodityType === productMainType
        );

        // Debug logging - بعد البحث
        if (taxRates) {
          console.log(`✅ [Customs] Found tax rates for "${productMainType}"`, taxRates);
        } else {
          console.warn(`⚠️ [Customs] No tax rates found for "${productMainType}"`);
          console.warn(`Available commodities:`, mondayData.taxRates.map(t => t.commodityType));
        }

        if (taxRates) {
          // حساب معدل التعرفة الجمركية حسب الوجهة
          const isNorthern = this.isNorthernCity(shipment.destination.city);
          const tariffRate = isNorthern ? taxRates.tariffNorth : taxRates.tariffSouth;

          customsResult = CustomsCalculator.calculateTotalCustoms({
            cifUsd: shipment.product.value,
            tariffRate: tariffRate,
            exchangeRates: mondayData.exchangeRates,
            taxRates: taxRates,
            destinationProvince: shipment.destination.city,
          });

          customsCost = customsResult.finalPayableUSD;
          console.log('✅ [Customs] Calculation completed:', customsResult);
        } else {
          console.warn(`⚠️ [Customs] No tax rates found for product: ${productMainType}`);
        }
      } catch (error) {
        console.error('❌ [Customs] Calculation failed:', error);
      }
    }

    // تقدير المدة
    const duration = this.estimateDeliveryDuration(
      service,
      (shipment.valueAddedServices?.length || 0) > 0
    );

    // حساب تكاليف إضافية
    const vasCost = 0;
    const subtotal = shippingCost + customsCost + vasCost;
    const totalCost = subtotal;

    // إعداد تفاصيل التكلفة
    const costBreakdown: CostBreakdown & { steps?: any; customsBreakdown?: CustomsCalculationResult } = {
      shipping: shippingCost,
      customs: customsCost,
      insurance: 0,
      valueAddedServices: vasCost,
      pickup: 0,
      warehouse: 0,
      discount: 0,
      subtotal,
      total: totalCost,
      steps: calculationSteps,
      customsBreakdown: customsResult,
    };

    // إنشاء المقارنات والتوصيات
    const allServices = this.compareAllAvailableServices(shipment);
    const recommendations = this.generateSmartRecommendations(shipment);

    return {
      totalCost,
      breakdown: costBreakdown,
      duration,
      recommendations,
      allServices,
      service,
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

export default ShippingCalculator;
