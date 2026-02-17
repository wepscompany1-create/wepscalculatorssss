# 🚀 دليل البدء السريع - منصة WEPS

## الخطوة 1: إعداد قاعدة البيانات

```bash
# في PostgreSQL
createdb weps_shipping_db
```

## الخطوة 2: تشغيل Backend

```bash
cd Backend
npm install
npm run dev
```

سيعمل على: `http://localhost:3001`

## الخطوة 3: تشغيل Frontend

```bash
cd Frontend
npm install
npm run dev
```

سيعمل على: `http://localhost:5173`

## الخطوة 4: تجربة التطبيق

### إنشاء حساب جديد
1. افتح `http://localhost:5173`
2. انتقل لصفحة Signup
3. أدخل البيانات المطلوبة

### تجربة تسجيل الدخول
1. افتح `http://localhost:5173`
2. انتقل لصفحة Login
3. أدخل البريد وكلمة المرور

### استخدام الحاسبة
1. بعد تسجيل الدخول، ستجد Dashboard
2. الحاسبة متاحة داخل Dashboard
3. استخدمها لحساب تكاليف الشحن
4. ستُحفظ العمليات تلقائياً في السجل

---

## 🐛 استكشاف الأخطاء

### خطأ: "Cannot connect to database"

**الحل:**
```bash
# تأكد من تشغيل PostgreSQL
pg_ctl status

# أو على Windows:
# افتح pgAdmin وتأكد من تشغيل الخادم
```

### خطأ: "Port 3001 already in use"

**الحل:**
```bash
# على Windows (PowerShell)
netstat -ano | findstr :3001
taskkill /PID <PID> /F

# أو غيّر المنفذ في Backend/.env
PORT=3002
```

### خطأ: "CORS policy blocked"

**الحل:**
تأكد من أن `CORS_ORIGIN` في `Backend/.env` يطابق عنوان Frontend:

```env
CORS_ORIGIN=http://localhost:5173
```

---

## 📊 اختبار APIs

### تسجيل مستخدم جديد

```bash
curl -X POST http://localhost:3001/api/auth/register ^
  -H "Content-Type: application/json" ^
  -d "{\"username\":\"Test User\",\"email\":\"test@example.com\",\"password\":\"test123\",\"phone\":\"777000000\",\"customer_type\":\"individual\"}"
```

### تسجيل الدخول

```bash
curl -X POST http://localhost:3001/api/auth/login ^
  -H "Content-Type: application/json" ^
  -d "{\"email\":\"test@example.com\",\"password\":\"test123\"}"
```

### جلب المستخدم الحالي

```bash
curl -X GET http://localhost:3001/api/auth/me ^
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

---

## 💡 نصائح

1. **استخدم mainWithAuth.ts** بدلاً من `main.ts` للنسخة الكاملة مع المصادقة
2. **لا تعدّل calculator.ts** - الحاسبة الأصلية يجب أن تبقى كما هي
3. **اختبر APIs أولاً** باستخدام Postman قبل اختبار Frontend
4. **تحقق من Logs** في Console للأخطاء

---

## 📚 مزيد من المعلومات

راجع `README.md` للتفاصيل الكاملة.
