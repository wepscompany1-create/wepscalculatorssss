# 🚢 منصة WEPS للشحن الذكي

نظام متكامل لحساب تكاليف الشحن إلى اليمن مع إدارة المستخدمين وسجل العمليات.

## ✨ المميزات

- 🧮 **حاسبة شحن ذكية** - حساب دقيق للتكاليف (جوي، بحري)
- 👤 **نظام مصادقة** - تسجيل دخول وإنشاء حسابات
- 📊 **لوحة تحكم** - واجهة مستخدم حديثة وسهلة
- 💾 **سجل العمليات** - حفظ وعرض جميع الحسابات
- 🗺️ **خرائط تفاعلية** - عرض المخازن ومدن اليمن
- 📱 **تصميم متجاوب** - يعمل على جميع الأجهزة

## 🚀 البدء السريع

### المتطلبات
- Node.js (v18 أو أحدث)
- PostgreSQL (كلمة المرور: `1`)
- npm أو yarn

### 1. إعداد قاعدة البيانات

```sql
-- في PostgreSQL
CREATE DATABASE weps_shipping_db;
\c weps_shipping_db
\i Backend/database-setup.sql
```

### 2. تشغيل Backend

```bash
cd Backend
npm install
npm start
```

### 3. تشغيل Frontend

```bash
cd Frontend
npm install
npm run dev
```

افتح المتصفح على `http://localhost:5173`

## 📁 هيكل المشروع

```
wepscalculator_pro2-main/
├── Backend/
│   ├── src/
│   │   ├── controllers/     # API Controllers
│   │   ├── middleware/      # Auth & Error Middleware
│   │   ├── routes/          # API Routes
│   │   └── server.ts        # Server Entry Point
│   ├── .env                 # Environment Variables (كلمة المرور: 1)
│   ├── database-setup.sql   # Database Schema
│   └── package.json
│
├── Frontend/
│   ├── src/
│   │   ├── calculator/      # Shipping Calculator Logic
│   │   ├── components/      # UI Components
│   │   ├── pages/           # Auth & Dashboard Pages
│   │   ├── services/        # API & External Services
│   │   ├── mainWithAuth.ts  # Main App with Auth ✨
│   │   └── styles/          # CSS Styles
│   ├── index.html           # Points to mainWithAuth.ts ✅
│   └── package.json
│
├── TESTING_GUIDE.md         # دليل الاختبار الشامل
└── README.md                # هذا الملف
```

## 🔐 بيانات الدخول الافتراضية

**البريد الإلكتروني:** `test@weps.com`  
**كلمة المرور:** `Test123456`

## 📊 API Endpoints

### المصادقة
- `POST /api/auth/signup` - إنشاء حساب جديد
- `POST /api/auth/login` - تسجيل الدخول
- `GET /api/auth/me` - جلب بيانات المستخدم الحالي

### العمليات الحسابية
- `POST /api/calculations` - حفظ عملية حساب جديدة
- `GET /api/calculations` - جلب سجل عمليات المستخدم
- `GET /api/calculations/:id` - جلب تفاصيل عملية معينة

## 🧪 الاختبار

راجع `TESTING_GUIDE.md` للدليل الكامل للاختبار.

## 📝 ملاحظات التطوير

### Files Updated
1. ✅ `Backend/.env` - Database config (كلمة المرور: 1)
2. ✅ `Backend/database-setup.sql` - Complete database schema
3. ✅ `Frontend/index.html` - Now points to `mainWithAuth.ts`
4. ✅ `Frontend/src/mainWithAuth.ts` - Full app with auth + calculator
5. ✅ `TESTING_GUIDE.md` - Comprehensive testing guide

### Key Features Implemented
- ✅ User authentication (Signup/Login)
- ✅ Dashboard with embedded calculator
- ✅ Save calculations to database
- ✅ View calculation history
- ✅ All calculator functions integrated

## 🔍 استكشاف الأخطاء

### خطأ: "فشل الاتصال بقاعدة البيانات"
```bash
# تحقق من PostgreSQL
psql -U postgres
# كلمة المرور: 1
```

### خطأ: "فشل تحميل البيانات من Monday.com"
- هذا تحذير، ليس خطأ - التطبيق سيستخدم بيانات افتراضية

### خطأ: "فشل الحفظ في السجل"
- تأكد أن Backend يعمل على المنفذ 3001
- تحقق من الاتصال بقاعدة البيانات

## 🎯 معايير النجاح

- ✅ المستخدم يستطيع إنشاء حساب
- ✅ المستخدم يستطيع تسجيل الدخول
- ✅ Dashboard يعرض الحاسبة الكاملة
- ✅ الحاسبة تحفظ النتائج في قاعدة البيانات
- ✅ المستخدم يستطيع عرض سجل عملياته

## 📞 الدعم

للمساعدة والاستفسارات، راجع `TESTING_GUIDE.md`

## 📜 الترخيص

© 2026 WEPS Shipping Platform. All rights reserved.

---

**تم التطوير بواسطة فريق WEPS** 🚢
