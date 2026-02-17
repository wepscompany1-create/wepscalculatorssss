# 📚 WEPS Shipping API Documentation

<div align="center">
  <h2>دليل API الكامل لمنصة WEPS</h2>
  <p>الإصدار: 1.0.0</p>
</div>

---

## 🌐 Base URL

```
http://localhost:3001/api
```

---

## 🔐 Authentication APIs

### 1. إنشاء حساب جديد

```http
POST /api/auth/register
```

**Request Body:**

```json
{
  "username": "string (required, min: 2, max: 100)",
  "email": "string (required, valid email)",
  "password": "string (required, min: 6)",
  "phone": "string (required, valid phone)",
  "customer_type": "string (required, individual|business|reseller)",
  "company_name": "string (optional, for business/reseller)"
}
```

**Response 201 (Created):**

```json
{
  "message": "User registered successfully",
  "token": "jwt_token_here",
  "user": {
    "id": 1,
    "username": "أحمد محمد",
    "email": "ahmed@example.com",
    "phone": "777123456",
    "customer_type": "individual",
    "company_name": null
  }
}
```

**Error Responses:**

- `400 Bad Request`: Missing required fields
- `409 Conflict`: Email, username, or phone already exists

---

### 2. تسجيل الدخول

```http
POST /api/auth/login
```

**Request Body:**

```json
{
  "email": "string (required)",
  "password": "string (required)"
}
```

**Response 200 (OK):**

```json
{
  "message": "Login successful",
  "token": "jwt_token_here",
  "user": {
    "id": 1,
    "username": "أحمد محمد",
    "email": "ahmed@example.com",
    "phone": "777123456",
    "customer_type": "individual",
    "company_name": null
  }
}
```

**Error Responses:**

- `400 Bad Request`: Missing email or password
- `401 Unauthorized`: Invalid email or password

---

### 3. تسجيل الخروج

```http
POST /api/auth/logout
```

**Headers:**

```http
Authorization: Bearer {token}
```

**Response 200 (OK):**

```json
{
  "message": "Logout successful. Please remove token from client."
}
```

---

### 4. جلب بيانات المستخدم الحالي

```http
GET /api/auth/me
```

**Headers:**

```http
Authorization: Bearer {token}
```

**Response 200 (OK):**

```json
{
  "user": {
    "id": 1,
    "username": "أحمد محمد",
    "email": "ahmed@example.com",
    "phone": "777123456",
    "customer_type": "individual",
    "company_name": null,
    "created_at": "2024-01-15T10:30:00.000Z"
  }
}
```

**Error Responses:**

- `401 Unauthorized`: Invalid or missing token
- `404 Not Found`: User not found

---

## 📦 Calculations APIs

### 1. حفظ عملية حساب جديدة

```http
POST /api/calculations
```

**Headers:**

```http
Authorization: Bearer {token}
Content-Type: application/json
```

**Request Body:**

```json
{
  "origin_country": "string (optional)",
  "origin_country_code": "string (optional)",
  "origin_latitude": "number (optional)",
  "origin_longitude": "number (optional)",
  "origin_address": "string (optional)",
  
  "destination_city": "string (optional)",
  "destination_latitude": "number (optional)",
  "destination_longitude": "number (optional)",
  
  "product_type": "string (optional)",
  "product_category": "string (optional)",
  "product_value_usd": "number (optional)",
  "product_description": "string (optional)",
  
  "shipment_type": "string (optional)",
  "total_parcels": "number (optional)",
  "total_weight_kg": "number (optional)",
  "total_volume_cbm": "number (optional)",
  "chargeable_weight": "number (optional)",
  "parcels_details": "object (optional)",
  
  "service_type": "string (optional)",
  "value_added_services": "array (optional)",
  
  "customs_cost_usd": "number (optional)",
  "customs_breakdown": "object (optional)",
  
  "shipping_cost_usd": "number (optional)",
  "insurance_cost_usd": "number (optional)",
  "vas_cost_usd": "number (optional)",
  "pickup_cost_usd": "number (optional)",
  "warehouse_cost_usd": "number (optional)",
  "subtotal_usd": "number (optional)",
  "discount_usd": "number (optional)",
  "total_cost_usd": "number (required)",
  
  "min_delivery_days": "number (optional)",
  "max_delivery_days": "number (optional)",
  "processing_days": "number (optional)",
  "shipping_days": "number (optional)",
  "estimated_delivery_date": "date (optional)",
  
  "shipment_status": "string (optional)",
  "pickup_method": "string (optional)",
  "warehouse_code": "string (optional)",
  
  "calculation_steps": "object (optional)"
}
```

**Response 201 (Created):**

```json
{
  "message": "Calculation saved successfully",
  "calculation": {
    "id": 1,
    "user_id": 1,
    "destination_city": "صنعاء",
    "total_cost_usd": 250.50,
    "service_type": "WEPS_EXPRESS_YEMEN",
    "created_at": "2024-01-15T10:30:00.000Z",
    // ... المزيد من البيانات
  }
}
```

---

### 2. جلب عمليات الحساب للمستخدم

```http
GET /api/calculations?page=1&limit=20
```

**Headers:**

```http
Authorization: Bearer {token}
```

**Query Parameters:**

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| page | number | 1 | رقم الصفحة |
| limit | number | 20 | عدد النتائج في الصفحة |

**Response 200 (OK):**

```json
{
  "calculations": [
    {
      "id": 1,
      "user_id": 1,
      "destination_city": "صنعاء",
      "total_cost_usd": 250.50,
      "service_type": "WEPS_EXPRESS_YEMEN",
      "customer_name": "أحمد محمد",
      "customer_phone": "777123456",
      "customer_type": "individual",
      "company_name": null,
      "created_at": "2024-01-15T10:30:00.000Z"
    }
  ],
  "pagination": {
    "currentPage": 1,
    "totalPages": 5,
    "totalCalculations": 100,
    "limit": 20,
    "hasNextPage": true,
    "hasPreviousPage": false
  }
}
```

**ملاحظة:** الاستعلام يربط بين `shipping_calculations` و `users` لجلب بيانات العميل.

---

### 3. جلب عملية حساب محددة

```http
GET /api/calculations/:id
```

**Headers:**

```http
Authorization: Bearer {token}
```

**Path Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| id | number | ID العملية |

**Response 200 (OK):**

```json
{
  "calculation": {
    "id": 1,
    "user_id": 1,
    "destination_city": "صنعاء",
    "total_cost_usd": 250.50,
    "service_type": "WEPS_EXPRESS_YEMEN",
    "customer_name": "أحمد محمد",
    "customer_phone": "777123456",
    "customer_type": "individual",
    "company_name": null,
    // ... جميع تفاصيل العملية
  }
}
```

**Error Responses:**

- `400 Bad Request`: Invalid calculation ID
- `403 Forbidden`: Access denied (not your calculation)
- `404 Not Found`: Calculation not found

---

### 4. حذف عملية حساب

```http
DELETE /api/calculations/:id
```

**Headers:**

```http
Authorization: Bearer {token}
```

**Path Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| id | number | ID العملية |

**Response 200 (OK):**

```json
{
  "message": "Calculation deleted successfully",
  "deletedCalculation": {
    "id": 1,
    // ... بيانات العملية المحذوفة
  }
}
```

**Error Responses:**

- `400 Bad Request`: Invalid calculation ID
- `403 Forbidden`: Access denied (not your calculation)
- `404 Not Found`: Calculation not found

---

### 5. تحديث عملية حساب (اختياري)

```http
PUT /api/calculations/:id
```

**Headers:**

```http
Authorization: Bearer {token}
Content-Type: application/json
```

**Request Body:**

أي حقول من الحقول المذكورة في POST /api/calculations

**Response 200 (OK):**

```json
{
  "message": "Calculation updated successfully",
  "calculation": {
    "id": 1,
    // ... البيانات المُحدّثة
  }
}
```

---

## ❌ Error Responses

### Format:

```json
{
  "error": "Error message here"
}
```

### Common HTTP Status Codes:

| Code | Description |
|------|-------------|
| 200 | Success |
| 201 | Created |
| 400 | Bad Request - Missing or invalid data |
| 401 | Unauthorized - Invalid or missing token |
| 403 | Forbidden - Access denied |
| 404 | Not Found - Resource not found |
| 409 | Conflict - Duplicate data |
| 500 | Internal Server Error |

---

## 🔒 JWT Token

### Structure:

```json
{
  "userId": 1,
  "email": "user@example.com",
  "iat": 1234567890,
  "exp": 1234993290
}
```

### Usage:

```http
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### Expiration:

- Default: `24h` (قابل للتغيير في `.env`)

---

## 🧪 أمثلة باستخدام curl

### تسجيل مستخدم جديد:

```bash
curl -X POST http://localhost:3001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "أحمد محمد",
    "email": "ahmed@example.com",
    "password": "test123",
    "phone": "777123456",
    "customer_type": "individual"
  }'
```

### تسجيل الدخول:

```bash
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "ahmed@example.com",
    "password": "test123"
  }'
```

### جلب بيانات المستخدم:

```bash
curl -X GET http://localhost:3001/api/auth/me \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

### حفظ عملية حساب:

```bash
curl -X POST http://localhost:3001/api/calculations \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "Content-Type: application/json" \
  -d '{
    "destination_city": "صنعاء",
    "total_cost_usd": 250.50,
    "service_type": "WEPS_EXPRESS_YEMEN"
  }'
```

---

## 📊 قاعدة البيانات

### الاستعلامات المهمة:

#### جلب عمليات الحساب مع بيانات العميل:

```sql
SELECT 
  sc.*,
  u.username AS customer_name,
  u.phone AS customer_phone,
  u.customer_type,
  u.company_name
FROM shipping_calculations sc
INNER JOIN users u ON sc.user_id = u.id
WHERE sc.user_id = $1
ORDER BY sc.created_at DESC
LIMIT $2 OFFSET $3;
```

#### العدد الكلي لعمليات المستخدم:

```sql
SELECT COUNT(*) 
FROM shipping_calculations 
WHERE user_id = $1;
```

---

## 🚀 Performance Tips

1. **Indexes**: تم إنشاء indexes على `user_id` و `created_at`
2. **Pagination**: استخدم pagination لتجنب استرجاع بيانات كثيرة
3. **Connection Pool**: Backend يستخدم connection pool (max: 20 connections)
4. **Caching**: JWT tokens تُحفظ في localStorage (client-side)

---

## 📝 Notes

- جميع APIs المُحمية تتطلب JWT Token في Header
- كل مستخدم يستطيع الوصول لعمليات الحساب الخاصة به فقط
- `user_id` يُستخلص تلقائياً من JWT token
- عند حذف مستخدم، تُحذف جميع عمليات الحساب المرتبطة (CASCADE)

---

<div align="center">
  <p>© 2024 WEPS Shipping Platform - جميع الحقوق محفوظة</p>
</div>
