/**
 * Type Definitions for Weps Shipping Calculator
 * Contains all interfaces and types for the shipping system
 */

// ===== Customer Types =====

export interface Customer {
  name: string;
  phone: string;
  type: CustomerType;
  companyName?: string;
}

export type CustomerType =
  | 'individual'
  | 'industrial_company'
  | 'spare_parts_supplier'
  | 'large_importer'
  | 'commercial'
  | 'logistics_company'
  | 'international_supplier'
  | 'ecommerce_owner'
  | 'wholesaler'
  | 'startup_entrepreneur'
  | 'small_business_owner'
  | 'small_importer'
  | 'local_supplier'
  | 'shipping_agent'
  | 'tech_company'
  | 'government_entity'
  | 'non_profit';

// ===== Location Types =====

export interface Location {
  lat: number;
  lng: number;
  address?: string;
  city?: string;
  country?: string;
  postalCode?: string;
}

export interface Country {
  code: string;
  name: string;
  nameAr: string;
  region: 'asia' | 'europe' | 'americas' | 'africa' | 'middle_east';
}

export type YemenCity =
  | 'عدن'
  | 'لحج'
  | 'الضالع'
  | 'أبين'
  | 'شبوة'
  | 'حضرموت'
  | 'المهرة'
  | 'تعز المدينة'
  | 'صنعاء'
  | 'الحديدة'
  | 'إب'
  | 'عمران'
  | 'ذمار'
  | 'المحويت'
  | 'صعدة'
  | 'البيضاء'
  | 'تعز الحوبان'
  | 'ريمة'
  | 'حجة'
  | 'مأرب';

// ===== Product Types =====

export interface Product {
  type: ProductType;
  category: ProductCategory;
  value: number; // USD
  description: string;
  hsCode?: string;
}

export type ProductType =
  | 'electronics'
  | 'clothing'
  | 'food'
  | 'furniture'
  | 'machinery'
  | 'chemicals'
  | 'textiles'
  | 'automotive'
  | 'medical'
  | 'books'
  | 'sports'
  | 'toys'
  | 'cosmetics'
  | 'jewelry'
  | 'other';

export type ProductCategory = string; // Dynamic based on product type

// ===== Parcel Types =====

export interface Parcel {
  length: number; // cm
  width: number; // cm
  height: number; // cm
  weight: number; // kg
  quantity: number;
}

// ===== Shipment Types =====

export interface Shipment {
  customer: Customer;
  origin: {
    country: Country;
    location?: Location;
  };
  destination: {
    city: YemenCity;
    location?: Location;
  };
  product: Product;
  parcels: Parcel[];
  service: ServiceType;
  valueAddedServices: ValueAddedService[];
  status: ShipmentStatus;
  pickup?: PickupInfo;
  insurance?: InsuranceInfo;
  customDetails?: CustomDetails;
}

export type ServiceType =
  | 'WEPS_EXPRESS_YEMEN'
  | 'AIR_ECO_UAE__TRUCK_YEMEN'
  | 'SEA_CBM_VIA_UAE_TRUCK_YEMEN';

export type ShipmentStatus = 'not_ready' | 'ready';

// ===== Pickup & Supplier Types =====

export interface PickupInfo {
  method: 'pickup' | 'toWarehouse';
  supplier?: SupplierInfo;
  warehouse?: WarehouseInfo;
  pickupDetails?: PickupDetails;
}

export interface SupplierInfo {
  name: string;
  contact: string;
  country: string;
  address: string;
  email?: string;
  phone?: string;
  location?: Location;
}

export interface PickupDetails {
  name: string;
  phone: string;
  description: string;
  location?: Location;
}

export interface WarehouseInfo {
  code: string;
  name: string;
  address: string;
  city?: string;
  country: string;
  lat: number;
  lng: number;
  dxbCode?: string;
  phone?: string;
  contactName?: string;
  note?: string;
}

// ===== Insurance Types =====

export interface InsuranceInfo {
  required: boolean;
  clause: InsuranceClause;
  rate: number;
  premium: number;
  coverage: number;
}

export type InsuranceClause = 'A' | 'B' | 'C' | 'auto';

// ===== Customs Types =====

export interface CustomDetails {
  northRequiresSouth: boolean;
  estimatedCost: number;
  rate: number;
}

// ===== Value Added Services =====

export interface ValueAddedService {
  type: 'photo' | 'inspection' | 'purchase';
  cost?: number;
  percentage?: number;
  days: number;
  products?: PurchaseProduct[];
}

export interface PurchaseProduct {
  name: string;
  quantity: number;
  value: number;
}

// ===== Calculation Results =====

export interface ShippingCalculation {
  totalCost: number;
  breakdown: CostBreakdown & { steps?: any };
  duration: DurationEstimate;
  recommendations: Recommendation[];
  allServices?: ServiceComparison[];
  service?: string; // Service type identifier
  // جديد: بيانات إضافية للتقرير
  shipmentDetails?: {
    weight: number;
    volume: number;
    parcelCount: number;
    origin: string;
    destination: string;
    productType: string;
    productValue: number;
  };
  customsData?: {
    cifValue: number;
    exchangeRates: ExchangeRates;
    province: string;
    region: 'north' | 'south' | 'both';
  };
}

export interface CostBreakdown {
  shipping: number;
  customs: number;
  insurance: number;
  valueAddedServices: number;
  pickup: number;
  warehouse: number;
  discount: number;
  subtotal: number;
  total: number;
  steps?: any;
  customsBreakdown?: any;
}

export interface DurationEstimate {
  minDays: number;
  maxDays: number;
  processingDays: number;
  shippingDays: number;
  estimatedDelivery: Date;
}

export interface Recommendation {
  service: ServiceType;
  reason: string;
  priority: 'high' | 'medium' | 'low';
}

export interface ServiceComparison {
  service: ServiceType;
  cost: number;
  duration: DurationEstimate;
  features: string[];
}

// ===== Map Types =====

export interface MapConfig {
  accessToken: string;
  style: string;
  center: [number, number];
  zoom: number;
}

export interface Marker {
  location: Location;
  type: 'origin' | 'destination' | 'warehouse' | 'supplier';
  label?: string;
}

// ===== File Upload Types =====

export interface FileUpload {
  file: File;
  type: 'invoice' | 'excel' | 'pdf' | 'image' | 'word';
  status: 'pending' | 'processing' | 'completed' | 'error';
  progress: number;
  result?: ParsedFileData;
  error?: string;
}

export interface ParsedFileData {
  customer?: Partial<Customer>;
  product?: Partial<Product>;
  parcels?: Parcel[];
  supplier?: Partial<SupplierInfo>;
  raw?: any;
}

// ===== Chat Types =====

export interface ChatMessage {
  id: string;
  type: 'user' | 'system';
  content: string;
  timestamp: Date;
}

export interface ChatSession {
  name: string;
  phone: string;
  reason: ChatReason;
  subReason?: string;
  notes?: string;
  messages: ChatMessage[];
}

export type ChatReason =
  | 'smart-tool'
  | 'pricing'
  | 'pioneers'
  | 'complaint'
  | 'suggestion'
  | 'payment';

// ===== Survey Types =====

export interface SurveyResponse {
  q1_ease: 'سهل جدًا' | 'متوسط' | 'معقد';
  q2_info: 'نعم' | 'تقريبًا' | 'لا';
  q3_price: 'نعم' | 'لا' | 'ربما';
  q4_priority: 'تكلفة الشحن' | 'الجمارك' | 'التأمين' | 'وقت التوصيل';
  q5_future: 'نعم' | 'ربما' | 'لا';
  q6_suggestions?: string;
  q7_shipments: string;
  q8_mobile_app: 'نعم' | 'لا';
}

// ===== Discount Types =====

export interface Discount {
  type: 'first_time' | 'contract' | 'sme';
  percentage: number;
  description: string;
  conditions?: string[];
}

// ===== UI State Types =====

export interface AppState {
  mode: 'quick' | 'full';
  currentStep: number;
  isCalculating: boolean;
  results?: ShippingCalculation;
  errors: Record<string, string>;
  touched: Record<string, boolean>;
}

export interface ToastNotification {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message: string;
  duration?: number;
}

// ===== Form Validation Types =====

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export interface FieldValidation {
  required?: boolean;
  pattern?: RegExp;
  min?: number;
  max?: number;
  custom?: (value: any) => boolean | string;
}

// ===== Analytics Types =====

export interface AnalyticsEvent {
  category: string;
  action: string;
  label?: string;
  value?: number;
}

// ===== Helper Types =====

export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

export type WithRequired<T, K extends keyof T> = T & { [P in K]-?: T[P] };

// ===== Monday.com Types =====

export interface MondayCountry {
  itemId?: number;
  name: string;
  kgRate: number;
  airRatePerKg?: number; // سعر الشحن الجوي من numeric_mkv5cjz4
  cbmTransferRate?: number; // سعر نقل CBM من numeric_mm0g8rk7
  cbmRateSouth?: number; // سعر CBM للمدن الجنوبية - numeric_mm0gmrys
  cbmRateNorth?: number; // سعر CBM للمدن الشمالية - numeric_mm0g8rk7
  cbmRate?: number; // سعر CBM (افتراضي - للتوافق)
  routeMultiplier?: number; // Country-specific route multiplier from Board 9888783889
}

export interface MondayProductType {
  itemId: number;
  name: string;
  code: string; // معرف فريد للمنتج (مثل: قطع_غيار_سيارات_ومركبات)
  productMultiplier?: number;
  categories: MondayProductCategory[];
}

export interface MondayProductCategory {
  subitemId?: number;
  name: string;
}

export interface MondayApiResponse<T> {
  data?: T;
  errors?: Array<{ message: string; locations?: string[]; path?: string[] }>;
}

export interface MondayBoardItems {
  boards: Array<{
    items_page: {
      cursor: string;
      items: Array<{
        id: string;
        name: string;
        column_values: Array<{
          id: string;
          text?: string;
          value?: string;
        }>;
        subitems?: Array<{
          id: string;
          name: string;
          column_values: Array<{
            id: string;
            text?: string;
            value?: string;
          }>;
        }>;
      }>;
    };
  }>;
}

// ===== Customs Calculation Types =====

export interface ExchangeRates {
  customsFxNorth: number; // سعر الصرف الجمركي - شمال
  customsFxSouth: number; // سعر الصرف الجمركي - جنوب
  avgFxRate: number; // سعر السوق - شمال
  southMarketFx: number; // سعر السوق - جنوب
}

export interface CommodityTaxRates {
  commodityType: string;
  tariffNorth: number; // التعرفة الجمركية - شمال (%)
  tariffSouth: number; // التعرفة الجمركية - جنوب (%)
  salesTax: number; // ضريبة المبيعات (%)
  vat: number; // ضريبة القيمة المضافة (%)
  profitTax: number; // ضريبة الأرباح (%)
}

export interface CustomsCalculationResult {
  south: {
    customsValue: number;
    tariff: number;
    salesTax: number;
    vat: number;
    profitTax: number;
    fixedFees: number;
    totalYER: number;
    totalUSD: number;
  };
  north?: {
    customsValue: number;
    tariffHalf: number;
    marketValue: number;
    salesTax: number;
    vat: number;
    profitTax: number;
    fixedFees: number;
    totalYER: number;
    totalUSD: number;
  };
  finalPayableUSD: number;
  isNorthernProvince: boolean;
}
