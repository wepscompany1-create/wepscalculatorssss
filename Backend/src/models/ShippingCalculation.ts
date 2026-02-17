export interface ShippingCalculation {
  id?: number;
  user_id: number;

  // بيانات المنشأ
  origin_country?: string;
  origin_country_code?: string;
  origin_latitude?: number;
  origin_longitude?: number;
  origin_address?: string;

  // بيانات الوجهة
  destination_city?: string;
  destination_latitude?: number;
  destination_longitude?: number;

  // بيانات المنتج
  product_type?: string;
  product_category?: string;
  product_value_usd?: number;
  product_description?: string;

  // بيانات الأبعاد
  shipment_type?: string;
  total_parcels?: number;
  total_weight_kg?: number;
  total_volume_cbm?: number;
  chargeable_weight?: number;
  parcels_details?: any;

  // بيانات الخدمة
  service_type?: string;
  value_added_services?: any;

  // الجمارك
  customs_cost_usd?: number;
  customs_breakdown?: any;

  // التكلفة
  shipping_cost_usd?: number;
  insurance_cost_usd?: number;
  vas_cost_usd?: number;
  pickup_cost_usd?: number;
  warehouse_cost_usd?: number;
  subtotal_usd?: number;
  discount_usd?: number;
  total_cost_usd: number;

  // المدة
  min_delivery_days?: number;
  max_delivery_days?: number;
  processing_days?: number;
  shipping_days?: number;
  estimated_delivery_date?: Date;

  // الحالة
  shipment_status?: string;
  pickup_method?: string;
  warehouse_code?: string;

  // التتبع
  calculation_steps?: any;
  created_at?: Date;
}

// Extended interface with user data for API responses
export interface ShippingCalculationWithUser extends ShippingCalculation {
  customer_name?: string;
  customer_phone?: string;
  customer_type?: string;
  company_name?: string;
}
