import { Response } from 'express';
import { query } from '../config/database.js';
import { ShippingCalculation, ShippingCalculationWithUser } from '../models/ShippingCalculation.js';
import { AuthRequest } from '../middleware/authMiddleware.js';

// Create new calculation
export const createCalculation = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.userId;
    const calculationData: ShippingCalculation = {
      ...req.body,
      user_id: userId!
    };

    const {
      origin_country,
      origin_country_code,
      origin_latitude,
      origin_longitude,
      origin_address,
      destination_city,
      destination_latitude,
      destination_longitude,
      product_type,
      product_category,
      product_value_usd,
      product_description,
      shipment_type,
      total_parcels,
      total_weight_kg,
      total_volume_cbm,
      chargeable_weight,
      parcels_details,
      service_type,
      value_added_services,
      customs_cost_usd,
      customs_breakdown,
      shipping_cost_usd,
      insurance_cost_usd,
      vas_cost_usd,
      pickup_cost_usd,
      warehouse_cost_usd,
      subtotal_usd,
      discount_usd,
      total_cost_usd,
      min_delivery_days,
      max_delivery_days,
      processing_days,
      shipping_days,
      estimated_delivery_date,
      shipment_status,
      pickup_method,
      warehouse_code,
      calculation_steps
    } = calculationData;

    const result = await query(
      `INSERT INTO shipping_calculations (
        user_id, origin_country, origin_country_code, origin_latitude, origin_longitude,
        origin_address, destination_city, destination_latitude, destination_longitude,
        product_type, product_category, product_value_usd, product_description,
        shipment_type, total_parcels, total_weight_kg, total_volume_cbm,
        chargeable_weight, parcels_details, service_type, value_added_services,
        customs_cost_usd, customs_breakdown, shipping_cost_usd, insurance_cost_usd,
        vas_cost_usd, pickup_cost_usd, warehouse_cost_usd, subtotal_usd,
        discount_usd, total_cost_usd, min_delivery_days, max_delivery_days,
        processing_days, shipping_days, estimated_delivery_date, shipment_status,
        pickup_method, warehouse_code, calculation_steps
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17,
        $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, $28, $29, $30, $31,
        $32, $33, $34, $35, $36, $37, $38, $39
      ) RETURNING *`,
      [
        userId, origin_country, origin_country_code, origin_latitude, origin_longitude,
        origin_address, destination_city, destination_latitude, destination_longitude,
        product_type, product_category, product_value_usd, product_description,
        shipment_type, total_parcels, total_weight_kg, total_volume_cbm,
        chargeable_weight, JSON.stringify(parcels_details), service_type,
        JSON.stringify(value_added_services), customs_cost_usd,
        JSON.stringify(customs_breakdown), shipping_cost_usd, insurance_cost_usd,
        vas_cost_usd, pickup_cost_usd, warehouse_cost_usd, subtotal_usd,
        discount_usd, total_cost_usd, min_delivery_days, max_delivery_days,
        processing_days, shipping_days, estimated_delivery_date, shipment_status,
        pickup_method, warehouse_code, JSON.stringify(calculation_steps)
      ]
    );

    res.status(201).json({
      message: 'Calculation saved successfully',
      calculation: result.rows[0]
    });
  } catch (error) {
    console.error('Create calculation error:', error);
    res.status(500).json({ error: 'Internal server error while saving calculation' });
  }
};

// Get user's calculations with pagination
export const getUserCalculations = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.userId;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const offset = (page - 1) * limit;

    // Get calculations with user data
    const calculationsResult = await query(
      `SELECT
        sc.*,
        u.username AS customer_name,
        u.phone AS customer_phone,
        u.customer_type,
        u.company_name
      FROM shipping_calculations sc
      INNER JOIN users u ON sc.user_id = u.id
      WHERE sc.user_id = $1
      ORDER BY sc.created_at DESC
      LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );

    // Get total count for pagination
    const countResult = await query(
      'SELECT COUNT(*) FROM shipping_calculations WHERE user_id = $1',
      [userId]
    );

    const totalCalculations = parseInt(countResult.rows[0].count);
    const totalPages = Math.ceil(totalCalculations / limit);

    res.status(200).json({
      calculations: calculationsResult.rows,
      pagination: {
        currentPage: page,
        totalPages,
        totalCalculations,
        limit,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1
      }
    });
  } catch (error) {
    console.error('Get user calculations error:', error);
    res.status(500).json({ error: 'Internal server error while fetching calculations' });
  }
};

// Get single calculation by ID
export const getCalculationById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.userId;
    const calculationId = parseInt(req.params.id);

    if (isNaN(calculationId)) {
      res.status(400).json({ error: 'Invalid calculation ID' });
      return;
    }

    const result = await query(
      `SELECT
        sc.*,
        u.username AS customer_name,
        u.phone AS customer_phone,
        u.customer_type,
        u.company_name
      FROM shipping_calculations sc
      INNER JOIN users u ON sc.user_id = u.id
      WHERE sc.id = $1 AND sc.user_id = $2`,
      [calculationId, userId]
    );

    if (result.rows.length === 0) {
      res.status(404).json({ error: 'Calculation not found or access denied' });
      return;
    }

    res.status(200).json({ calculation: result.rows[0] });
  } catch (error) {
    console.error('Get calculation by ID error:', error);
    res.status(500).json({ error: 'Internal server error while fetching calculation' });
  }
};

// Delete calculation
export const deleteCalculation = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.userId;
    const calculationId = parseInt(req.params.id);

    if (isNaN(calculationId)) {
      res.status(400).json({ error: 'Invalid calculation ID' });
      return;
    }

    const result = await query(
      'DELETE FROM shipping_calculations WHERE id = $1 AND user_id = $2 RETURNING *',
      [calculationId, userId]
    );

    if (result.rows.length === 0) {
      res.status(404).json({ error: 'Calculation not found or access denied' });
      return;
    }

    res.status(200).json({
      message: 'Calculation deleted successfully',
      deletedCalculation: result.rows[0]
    });
  } catch (error) {
    console.error('Delete calculation error:', error);
    res.status(500).json({ error: 'Internal server error while deleting calculation' });
  }
};

// Update calculation (optional - if needed)
export const updateCalculation = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.userId;
    const calculationId = parseInt(req.params.id);

    if (isNaN(calculationId)) {
      res.status(400).json({ error: 'Invalid calculation ID' });
      return;
    }

    // Check if calculation belongs to user
    const checkResult = await query(
      'SELECT id FROM shipping_calculations WHERE id = $1 AND user_id = $2',
      [calculationId, userId]
    );

    if (checkResult.rows.length === 0) {
      res.status(404).json({ error: 'Calculation not found or access denied' });
      return;
    }

    // Build dynamic update query based on provided fields
    const updates: string[] = [];
    const values: any[] = [];
    let paramCount = 1;

    Object.keys(req.body).forEach((key) => {
      if (req.body[key] !== undefined) {
        updates.push(`${key} = $${paramCount}`);
        values.push(req.body[key]);
        paramCount++;
      }
    });

    if (updates.length === 0) {
      res.status(400).json({ error: 'No fields to update' });
      return;
    }

    values.push(calculationId, userId);
    const updateQuery = `
      UPDATE shipping_calculations
      SET ${updates.join(', ')}
      WHERE id = $${paramCount} AND user_id = $${paramCount + 1}
      RETURNING *
    `;

    const result = await query(updateQuery, values);

    res.status(200).json({
      message: 'Calculation updated successfully',
      calculation: result.rows[0]
    });
  } catch (error) {
    console.error('Update calculation error:', error);
    res.status(500).json({ error: 'Internal server error while updating calculation' });
  }
};
