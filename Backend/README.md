# WEPS Shipping Platform - Backend

## 📋 نظرة عامة

Backend API لمنصة WEPS المتكاملة لإدارة عمليات الشحن والحسابات.

## 🚀 البدء

### المتطلبات

- Node.js >= 18
- PostgreSQL >= 12

### التثبيت

```bash
# تثبيت الحزم
npm install

# إعداد قاعدة البيانات
# قم بإنشاء قاعدة بيانات PostgreSQL جديدة باسم weps_shipping_db

# تشغيل الخادم في وضع التطوير
npm run dev

# أو بناء وتشغيل
npm run build
npm start
```

### ملف البيئة

أنشئ ملف `.env` بناءً على `.env.example`:

```bash
cp .env.example .env
```

عدّل القيم حسب إعداداتك.

## 🔌 نقاط النهاية (API Endpoints)

### المصادقة (Authentication)

- `POST /api/auth/register` - إنشاء حساب جديد
- `POST /api/auth/login` - تسجيل الدخول
- `POST /api/auth/logout` - تسجيل الخروج
- `GET /api/auth/me` - جلب بيانات المستخدم الحالي

### عمليات الحساب (Calculations)

- `POST /api/calculations` - حفظ عملية حساب جديدة
- `GET /api/calculations?page=1&limit=20` - جلب عمليات الحساب (مع pagination)
- `GET /api/calculations/:id` - جلب تفاصيل عملية حساب محددة
- `PUT /api/calculations/:id` - تحديث عملية حساب
- `DELETE /api/calculations/:id` - حذف عملية حساب

## 📊 قاعدة البيانات

### الجداول

- `users` - بيانات المستخدمين
- `shipping_calculations` - عمليات حساب الشحن

### العلاقة

كل عملية حساب مرتبطة بمستخدم عبر `user_id` (Foreign Key).

## 🔐 المصادقة

تستخدم المصادقة JWT Tokens:

1. المستخدم يسجل الدخول ويحصل على token
2. Token يُرسل في header: `Authorization: Bearer <token>`
3. Token صالح لمدة 7 أيام (قابل للتعديل)

## 🛠️ التقنيات المستخدمة

- Node.js + Express
- TypeScript
- PostgreSQL
- bcrypt (تشفير كلمات المرور)
- JWT (JSON Web Tokens)
- cors

## 📝 ملاحظات

- جميع endpoints المحمية تتطلب JWT token
- كل مستخدم يستطيع رؤية عمليات الحساب الخاصة به فقط
- عند حذف المستخدم، تُحذف جميع عمليات الحساب المرتبطة (CASCADE)
