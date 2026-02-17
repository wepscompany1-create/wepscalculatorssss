# 🔀 دليل التبديل بين النسخ - Frontend

## 📋 نظرة عامة

يوجد في Frontend نسختان من نقطة الدخول:

1. **main.ts** - النسخة الأصلية (بدون مصادقة)
2. **mainWithAuth.ts** - النسخة الكاملة (مع نظام المصادقة)

---

## 🔄 كيفية التبديل

### استخدام النسخة الكاملة (مع المصادقة)

**الطريقة 1: تعديل index.html**

افتح `index.html` وغيّر السطر:

```html
<!-- من هذا -->
<script type="module" src="/src/main.ts"></script>

<!-- إلى هذا -->
<script type="module" src="/src/mainWithAuth.ts"></script>
```

**الطريقة 2: إنشاء ملف index.html جديد**

```html
<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <!-- ... نفس المحتوى من index.html الأصلي ... -->
</head>
<body>
  <div id="app"></div>
  <script type="module" src="/src/mainWithAuth.ts"></script>
</body>
</html>
```

---

## 📊 الفروق بين النسختين

### main.ts (النسخة الأصلية)

```
┌─────────────────────────────────────┐
│                                     │
│        حاسبة WEPS مباشرة          │
│                                     │
│  ┌───────────────────────────────┐  │
│  │                               │  │
│  │   الحاسبة الأصلية             │  │
│  │   بدون تسجيل دخول             │  │
│  │                               │  │
│  └───────────────────────────────┘  │
│                                     │
└─────────────────────────────────────┘
```

**المميزات:**
- ✅ الحاسبة تعمل مباشرة
- ✅ لا حاجة لتسجيل الدخول
- ✅ بسيط وسريع

**العيوب:**
- ❌ لا توجد ح Persistence للبيانات
- ❌ لا يوجد سجل للعمليات السابقة
- ❌ لا يوجد User Dashboard

---

### mainWithAuth.ts (النسخة الكاملة)

```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│                   نظام WEPS المتكامل                       │
│                                                             │
│  ┌──────────┐    ┌──────────┐    ┌─────────────────────┐  │
│  │ Signup   │───>│  Login   │───>│    Dashboard        │  │
│  └──────────┘    └──────────┘    │  ┌───────────────┐  │  │
│                                  │  │ الحاسبة      │  │  │
│                                  │  └───────────────┘  │  │
│                                  │  ┌───────────────┐  │  │
│                                  │  │ سجل العمليات │  │  │
│                                  │  └───────────────┘  │  │
│                                  └─────────────────────┘  │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

**المميزات:**
- ✅ نظام مصادقة كامل (Signup/Login/Logout)
- ✅ Dashboard للمستخدم
- ✅ حفظ عمليات الحساب
- ✅ سجل العمليات السابقة
- ✅ إحصائيات سريعة
- ✅ الحاسبة مدمجة كما هي (بدون تعديل)

**المتطلبات:**
- ⚠️ يجب تشغيل Backend
- ⚠️ يجب إعداد PostgreSQL
- ⚠️ يجب إنشاء حساب للدخول

---

## 🚀 التدفق في النسخة الكاملة

```mermaid
graph LR
    A[زيارة الموقع] --> B{مسجل؟}
    B -->|لا| C[صفحة Signup]
    B -->|نعم| D[صفحة Login]
    C --> E[حفظ بياناتك]
    E --> D
    D --> F{بيانات صحيحة؟}
    F -->|لا| D
    F -->|نعم| G[تخزين Token]
    G --> H[Dashboard]
    H --> I[استخدام الحاسبة]
    I --> J[حفظ العملية]
    J --> K[السجل يُحدّث]
    K --> H
```

---

## 📝 حالات الاستخدام

### متى تستخدم main.ts؟

- عندما تريد عرض الحاسبة فقط
- عندما لا تحتاج لحفظ البيانات
- للـ demo أو presentation
- للاختبار السريع

### متى تستخدم mainWithAuth.ts؟

- للمستخدمين النهائيين
- عند الحاجة لحفظ عمليات الحساب
- عند الحاجة لسجل العمليات
- عند الحاجة لـ Dashboard شخصي

---

## 🔧 إعداد Backend للنسخة الكاملة

### 1. PostgreSQL

```bash
# إنشاء قاعدة البيانات
createdb weps_shipping_db
```

### 2. Backend

```bash
cd Backend

# تثبيت المكتبات
npm install

# إعداد .env
cp .env.example .env
nano .env

# تشغيل
npm run dev
```

### 3. Frontend

```bash
cd Frontend

# إعداد .env
cp .env.example .env

# تأكد من أن VITE_API_URL صحيح
# VITE_API_URL=http://localhost:3001/api

# تشغيل
npm run dev
```

---

## 🎨 التغييرات في التصميم

### main.ts

```css
body {
  background-color: #FFF8F1; /* WEPS Cream */
}
```

### mainWithAuth.ts

يضيف class-specific للbody:

```css
/* في صفحات المصادقة */
body.page-auth {
  background: linear-gradient(135deg, #0B1220 0%, #111827 100%);
}

/* في Dashboard */
body.page-dashboard {
  background-color: #F3F4F6;
}
```

---

## 📦 البنية في mainWithAuth.ts

```typescript
// App State
appState = {
  currentPage: 'login' | 'signup' | 'dashboard',
  isAuthenticated: boolean,
  currentUser: object,
  // ... rest of state
}

// Navigation
window.addEventListener('navigate', (e) => {
  navigateTo(e.detail);
});

// Page Routing
function renderPage(page) {
  switch (page) {
    case 'signup': renderSignupPage(); break;
    case 'login': renderLoginPage(); break;
    case 'dashboard': renderDashboardPage(); break;
  }
}
```

---

## 🧪 الاختبار

### اختبار main.ts

```bash
cd Frontend
npm run dev
# افتح http://localhost:5173
# ستظهر الحاسبة مباشرة
```

### اختبار mainWithAuth.ts

```bash
# 1. تشغيل Backend
cd Backend
npm run dev

# 2. تشغيل Frontend
cd Frontend
# غيّر index.html إلى mainWithAuth.ts
npm run dev

# 3. افتح http://localhost:5173
# ستظهر صفحة Login
```

---

## 🐛 استكشاف الأخطاء

### خطأ: "401 Unauthorized"

**السبب:** Token منتهي أو غير صالح

**الحل:**
```javascript
// في Console
localStorage.removeItem('weps_token');
location.reload();
```

### خطأ: "Cannot connect to API"

**السبب:** Backend لا يعمل

**الحل:**
```bash
# تأكد من تشغيل Backend
cd Backend
npm run dev
```

### خطأ: "Dashboard not loading"

**السبب:** لم تسجل الدخول

**الحل:**
- انتقل لصفحة Login
- أدخل email و password
- سجل الدخول

---

## 📝 مثال على استخدام apiService

### في main.ts (بدون Backend)

لا يستخدم apiService

### في mainWithAuth.ts (مع Backend)

```typescript
import { apiService } from './services/apiService';

// تسجيل الدخول
async function handleLogin(email: string, password: string) {
  const response = await apiService.login(email, password);
  if (response.token) {
    // Token saved automatically
    navigateTo('dashboard');
  }
}

// حفظ عملية حساب
async function saveCalculation(data: any) {
  const response = await apiService.saveCalculation(data);
  console.log('Saved:', response.calculation);
}

// جلب السجل
async function loadHistory() {
  const response = await apiService.getCalculations(1, 20);
  console.log('History:', response.calculations);
}
```

---

## 🔄 التبديل السريع

### script للتبديل (dev-only)

**switch.bat (Windows):**

```batch
@echo off
echo Select version:
echo 1. Original (no auth)
echo 2. Full (with auth)
set /p choice="Enter choice (1 or 2): "

if "%choice%"=="1" (
    powershell -Command "(Get-Content index.html) -replace 'mainWithAuth.ts', 'main.ts' | Set-Content index.html"
    echo Switched to main.ts
) else if "%choice%"=="2" (
    powershell -Command "(Get-Content index.html) -replace 'main.ts', 'mainWithAuth.ts' | Set-Content index.html"
    echo Switched to mainWithAuth.ts
) else (
    echo Invalid choice
)
```

---

## 📊 المقارنة النهائية

| الميزة | main.ts | mainWithAuth.ts |
|--------|---------|-----------------|
| الحاسبة | ✅ | ✅ (مدمجة) |
| تسجيل دخول | ❌ | ✅ |
| Dashboard | ❌ | ✅ |
| حفظ العمليات | ❌ | ✅ |
| سجل العمليات | ❌ | ✅ |
| PostgreSQL | ❌ | ✅ مطلوب |
| Backend API | ❌ | ✅ مطلوب |
| JWT | ❌ | ✅ |
| Pagination | ❌ | ✅ |
| User Profile | ❌ | ✅ |

---

## 💡 نصيحة

للتطوير والاختبار، استخدم **main.ts** لاختبار الحاسبة بسرعة.

عند الانتهاء، انتقل لـ **mainWithAuth.ts** للنسخة الكاملة.

---

<div align="center">
  <p>✨ استخدم النسخة التي تناسب احتياجاتك!</p>
  <p>للمستخدمين النهائيين: استخدم mainWithAuth.ts</p>
</div>
