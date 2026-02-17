-- WEPS Shipping Database Setup
-- قاعدة بيانات WEPS للشحن
-- كلمة المرور: 1

-- ============================================
-- إنشاء قاعدة البيانات (قم بتشغيل هذا أولاً في PostgreSQL)
-- ============================================
-- CREATE DATABASE weps_shipping_db;
-- \c weps_shipping_db

-- ============================================
-- جدول المستخدمين
-- ============================================
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255),
    phone VARCHAR(20),
    customer_type VARCHAR(50),
    company_name VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_login TIMESTAMP,
    is_active BOOLEAN DEFAULT true
);

-- ============================================
-- جدول عمليات الشحن
-- ============================================
CREATE TABLE IF NOT EXISTS shipping_calculations (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    
    -- بيانات المنشأ
    origin_country VARCHAR(255),
    origin_country_code VARCHAR(10),
    origin_location_lat DECIMAL(10, 8),
    origin_location_lng DECIMAL(11, 8),
    origin_warehouse_id VARCHAR(100),
    
    -- بيانات الوجهة
    destination_city VARCHAR(255),
    destination_lat DECIMAL(10, 8),
    destination_lng DECIMAL(11, 8),
    
    -- بيانات المنتج
    product_type VARCHAR(255),
    product_category VARCHAR(255),
    product_value_usd DECIMAL(12, 2),
    product_description TEXT,
    
    -- الأبعاد
    shipment_type VARCHAR(50),
    total_parcels INTEGER,
    total_weight_kg DECIMAL(10, 2),
    total_volume_cbm DECIMAL(10, 2),
    chargeable_weight DECIMAL(10, 2),
    parcels_details JSONB,
    
    -- الخدمة
    service_type VARCHAR(100),
    value_added_services JSONB,
    
    -- التكاليف
    shipping_cost_usd DECIMAL(12, 2),
    insurance_cost_usd DECIMAL(12, 2),
    vas_cost_usd DECIMAL(12, 2),
    subtotal_usd DECIMAL(12, 2),
    total_cost_usd DECIMAL(12, 2),
    
    -- المدة
    min_delivery_days INTEGER,
    max_delivery_days INTEGER,
    
    -- حالة الشحنة والاستلام
    shipment_status VARCHAR(50),
    ready_date DATE,
    pickup_option VARCHAR(50),
    
    -- معلومات إضافية
    quote_number VARCHAR(100) UNIQUE,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- فهارس لتحسين الأداء
-- ============================================
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_phone ON users(phone);
CREATE INDEX IF NOT EXISTS idx_shipping_user_id ON shipping_calculations(user_id);
CREATE INDEX IF NOT EXISTS idx_shipping_quote_number ON shipping_calculations(quote_number);
CREATE INDEX IF NOT EXISTS idx_shipping_created_at ON shipping_calculations(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_shipping_destination ON shipping_calculations(destination_city);

-- ============================================
-- بيانات تجريبية (اختياري)
-- ============================================
-- إدراج مستخدم تجريبي (كلمة المرور: test123)
-- ملاحظة: في الوضع الحقيقي، يجب تشفير كلمة المرور باستخدام bcrypt
-- INSERT INTO users (email, password_hash, full_name, phone, customer_type) 
-- VALUES ('test@weps.com', '$2b$10$xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx', 'مستخدم تجريبي', '777000000', 'individual');

-- ============================================
-- وظائف مساعدة
-- ============================================

-- تحديث timestamp عند التعديل
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- تطبيق التTrigger على الجداول
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_shipping_updated_at BEFORE UPDATE ON shipping_calculations
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- التعليقات
-- ============================================
COMMENT ON TABLE users IS 'جدول المستخدمين في منصة WEPS';
COMMENT ON TABLE shipping_calculations IS 'جدول عمليات حساب الشحن';
COMMENT ON COLUMN shipping_calculations.parcels_details IS 'تفاصيل الطرود بصيغة JSON';
COMMENT ON COLUMN shipping_calculations.value_added_services IS 'الخدمات الإضافية بصيغة JSON';
COMMENT ON COLUMN shipping_calculations.quote_number IS 'رقم العمر الفريد لكل عملية شحن';

-- ============================================
-- صلاحيات (اختياري - حسب احتياجك)
-- ============================================
-- GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO weps_user;
-- GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO weps_user;

-- ============================================
-- انتهى إعداد قاعدة البيانات
-- ============================================
