import { Pool, PoolConfig } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const poolConfig: PoolConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'weps_shipping_db',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
};

export const pool = new Pool(poolConfig);

// Test database connection
pool.on('connect', () => {
  console.log('✅ Connected to PostgreSQL database');
});

pool.on('error', (err) => {
  console.error('❌ Unexpected error on idle client', err);
  process.exit(-1);
});

// Helper function to execute queries
export const query = async (text: string, params?: any[]) => {
  const start = Date.now();
  try {
    const res = await pool.query(text, params);
    const duration = Date.now() - start;
    console.log('Executed query', { text, duration, rows: res.rowCount });
    return res;
  } catch (error) {
    console.error('Database query error:', error);
    throw error;
  }
};

// Initialize database tables
export const initializeDatabase = async () => {
  try {
    // Create users table
    await query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        username VARCHAR(100) NOT NULL UNIQUE,
        email VARCHAR(255) NOT NULL UNIQUE,
        password_hash VARCHAR(255) NOT NULL,
        phone VARCHAR(20) NOT NULL UNIQUE,
        customer_type VARCHAR(50) NOT NULL,
        company_name VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Create shipping_calculations table
    await query(`
      CREATE TABLE IF NOT EXISTS shipping_calculations (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,

        -- بيانات المنشأ
        origin_country VARCHAR(100),
        origin_country_code VARCHAR(10),
        origin_latitude DECIMAL(10, 8),
        origin_longitude DECIMAL(11, 8),
        origin_address TEXT,

        -- بيانات الوجهة
        destination_city VARCHAR(100),
        destination_latitude DECIMAL(10, 8),
        destination_longitude DECIMAL(11, 8),

        -- بيانات المنتج
        product_type VARCHAR(100),
        product_category VARCHAR(100),
        product_value_usd DECIMAL(12, 2),
        product_description TEXT,

        -- بيانات الأبعاد
        shipment_type VARCHAR(20),
        total_parcels INTEGER,
        total_weight_kg DECIMAL(10, 2),
        total_volume_cbm DECIMAL(10, 2),
        chargeable_weight DECIMAL(10, 2),
        parcels_details JSONB,

        -- بيانات الخدمة
        service_type VARCHAR(100),
        value_added_services JSONB,

        -- الجمارك
        customs_cost_usd DECIMAL(12, 2),
        customs_breakdown JSONB,

        -- التكلفة
        shipping_cost_usd DECIMAL(12, 2),
        insurance_cost_usd DECIMAL(12, 2),
        vas_cost_usd DECIMAL(12, 2),
        pickup_cost_usd DECIMAL(12, 2),
        warehouse_cost_usd DECIMAL(12, 2),
        subtotal_usd DECIMAL(12, 2),
        discount_usd DECIMAL(12, 2),
        total_cost_usd DECIMAL(12, 2) NOT NULL,

        -- المدة
        min_delivery_days INTEGER,
        max_delivery_days INTEGER,
        processing_days INTEGER,
        shipping_days INTEGER,
        estimated_delivery_date DATE,

        -- الحالة
        shipment_status VARCHAR(20),
        pickup_method VARCHAR(20),
        warehouse_code VARCHAR(50),

        -- التتبع
        calculation_steps JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Create indexes
    await query(`
      CREATE INDEX IF NOT EXISTS idx_user_calculations
      ON shipping_calculations(user_id);
    `);

    await query(`
      CREATE INDEX IF NOT EXISTS idx_calculations_created_at
      ON shipping_calculations(created_at DESC);
    `);

    console.log('✅ Database tables initialized successfully');
  } catch (error) {
    console.error('❌ Error initializing database:', error);
    throw error;
  }
};

export default pool;
