/**
 * القاعدة المشتركة لجميع خدمات الشحن
 * Base class and utilities for all shipping services
 */

// ==========================================
// Types & Interfaces
// ==========================================

export interface ShippingServiceConfig {
    serviceName: string;
    serviceCode: string;
    estimatedDays: { min: number; max: number };
}

export interface AirShippingParams {
    volumetricWeight: number;
    baseRate: number;
    productMultiplier: number;
    routeMultiplier: number;
    profitMarginPerKg: number;
}

export interface SeaShippingParams {
    cbmCount: number;
    weightPerCbm: number;
    pricePerCBM: number;
    productMultiplier: number;
    routeMultiplier: number;
}

export interface ShippingCalculationResult {
    totalCost: number;
    breakdown: CalculationBreakdown;
}

export interface CalculationBreakdown {
    steps: CalculationStep[];
    summary: {
        baseAmount: number;
        multipliers: number;
        profit: number;
        surcharges: number;
        finalTotal: number;
    };
}

export interface CalculationStep {
    stepNumber: number;
    label: string;
    value: number;
    formula?: string;
    note?: string;
}

// ==========================================
// مضاعفات الوزن الديناميكية
// Dynamic Weight Multipliers
// ==========================================

/**
 * حساب مضاعف الوزن الديناميكي للشحن الجوي
 * كلما زاد الوزن، قل المضاعف (خصم جملة)
 */
export function getDynamicAirWeightMultiplier(weightKg: number): number {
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
export function getDynamicSeaWeightMultiplier(weightKg: number): number {
    if (weightKg <= 50) return 1.05;
    if (weightKg <= 200) return 1.00;
    if (weightKg <= 1000) return 0.97;
    return 0.95;
}

// ==========================================
// الفئة الأساسية لخدمات الشحن
// Base Shipping Service Class
// ==========================================

export abstract class ShippingServiceBase {
    protected config: ShippingServiceConfig;

    constructor(config: ShippingServiceConfig) {
        this.config = config;
    }

    /**
     * حساب تكلفة الشحن (يجب تنفيذها في كل خدمة)
     */
    abstract calculate(params: any): ShippingCalculationResult;

    /**
     * الحصول على معلومات الخدمة
     */
    getServiceInfo(): ShippingServiceConfig {
        return this.config;
    }

    /**
     * دالة مساعدة لإنشاء خطوة حساب
     */
    protected createStep(
        stepNumber: number,
        label: string,
        value: number,
        formula?: string,
        note?: string
    ): CalculationStep {
        return {
            stepNumber,
            label,
            value,
            formula,
            note,
        };
    }

    /**
     * تنسيق الرقم لخانتين عشريتين
     */
    protected formatNumber(num: number): number {
        return Number(num.toFixed(2));
    }
}

// ==========================================
// دوال مساعدة عامة
// Utility Functions
// ==========================================

/**
 * حساب الوزن الحجمي من الأبعاد
 */
export function calculateVolumetricWeight(
    length: number,
    width: number,
    height: number
): number {
    const VOLUMETRIC_DIVISOR = 5000; // الثابت القياسي للشحن الجوي
    return (length * width * height) / VOLUMETRIC_DIVISOR;
}

/**
 * حساب الحجم بالمتر المكعب (CBM)
 */
export function calculateCBM(
    length: number,
    width: number,
    height: number
): number {
    // تحويل من سم³ إلى م³
    return (length * width * height) / 1000000;
}

/**
 * التحقق من رسوم الكثافة (للشحن البحري)
 */
export function shouldApplyDensitySurcharge(weightPerCbm: number): boolean {
    const DENSITY_THRESHOLD = 350; // كجم/CBM
    return weightPerCbm > DENSITY_THRESHOLD;
}

/**
 * حساب رسوم الكثافة
 */
export function calculateDensitySurcharge(
    totalCost: number,
    weightPerCbm: number
): number {
    if (!shouldApplyDensitySurcharge(weightPerCbm)) {
        return 0;
    }
    const SURCHARGE_RATE = 0.10; // 10%
    return totalCost * SURCHARGE_RATE;
}
