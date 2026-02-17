# ملخص تنفيذ نظام الجمارك التشغيلية
## Customs Calculation System Implementation Summary

## 📋 نظرة عامة

تم تنفيذ نظام حساب الجمارك التشغيلية بنجاح كجزء من حاسبة WEPS للشحن. النظام يحسب الجمارك للمدن الجنوبية والشمالية حسب المعادلات المحددة.

---

## ✅ الملفات المنفذة

### 1. **Types** - `Frontend/src/types.ts`
تم إضافة الأنواع الجديدة:
- `ExchangeRates`: أسعار الصرف الجمركية (شمال/جنوب)
- `CommodityTaxRates`: معدلات الضرائب حسب نوع البضاعة
- `CustomsCalculationResult`: نتيجة حساب الجمارك

### 2. **Constants** - `Frontend/src/config/constants.ts`
تم إضافة:
- Board IDs للجمارك (7406444729، 7406443393)
- Column IDs لأسعار الصرف والضرائب
- قوائم المحافظات الشمالية والجنوبية
- دوال مساعدة للتحقق من المنطقة

### 3. **Customs Service** - `Frontend/src/services/customsService.ts` (جديد)
فئة `CustomsCalculator` تحتوي على:
- `calculateSouthCustoms()`: حساب جمارك الجنوب
- `calculateNorthCustoms()`: حساب جمارك الشمال
- `calculateTotalCustoms()`: الحساب الكامل
- دوال مساعدة للتحقق من الصحة

### 4. **Monday Service** - `Frontend/src/services/mondayService.ts`
تم إضافة الدوال الجديدة:
- `getCustomsExchangeRatesFromMonday()`: جلب أسعار الصرف
- `getCommoditiesFromMonday()`: جلب بيانات البضائع
- `getCachedCustomsExchangeRates()`: البيانات المخزنة مؤقتاً
- `getCachedCommodities()`: البضائع المخزنة مؤقتاً
- تحديث `hydrateMondayDropdowns()`: يشمل الآن بيانات الجمارك

### 5. **Calculator** - `Frontend/src/calculator.ts`
تم تحديث `calculateShipment()`:
- جلب بيانات الجمارك من Monday.com
- حساب الجمارك كجزء من التكلفة الإجمالية
- إضافة النتائج إلى `costBreakdown`

### 6. **Main** - `Frontend/src/main.ts`
تم تحديث `handleCalculate()`:
- جلب بيانات أسعار الصرف والضرائب
- تمريرها إلى الحاسبة
- تخزين النتائج لعرضها

### 7. **Results Renderer** - `Frontend/src/components/ResultsRenderer.ts`
تم إضافة:
- `renderCustomsBreakdown()`: عرض تفصيلي للجمارك
- جدول القيم المرجعية (جمركية/سوقية)
- جدول تحليل الرسوم (تعرفة، ضرائب، صناديق)
- تمييز واضح بين الشمال والجنوب

### 8. **Customs Utils** - `Frontend/src/utils/customsUtils.ts` (جديد)
أدوات مساعدة:
- `getTaxRatesForCommodity()`: البحث عن معدلات الضرائب
- `getTariffRateForCommodity()`: الحصول على التعرفة الجمركية
- دوال التحقق من المنطقة والتنسيق

### 9. **Test Interface** - `custom.html` (جديد)
واجهة اختبار مستقلة:
- إدخال أسعار الصرف
- إدخال تفاصيل البضاعة
- اختيار الوجهة
- عرض تفصيلي للنتائج

---

## 🧮 المعادلات المُنفذة

### حسابات الجنوب:
```
1. southCustomsValue = cifUsd × customsFxSouth
2. southTariff = southCustomsValue × (tariffRate / 100)
3. southTaxable = southCustomsValue + southTariff
4. southSalesTax = southTaxable × (salesTaxRate / 100)
5. southVat = southTaxable × (vatRate / 100)
6. southProfitTax = southTaxable × (profitTaxRate / 100)
7. southFixedFees = southCustomsValue × 0.02
8. southTotal = southTariff + southSalesTax + southVat + southProfitTax + southFixedFees
9. southPayableUSD = southTotal / southMarketFx
```

### حسابات الشمال:
```
1. northCustomsValue = cifUsd × customsFxNorth
2. northTariffHalf = northCustomsValue × (tariffRate / 100) / 2
3. northMarketValue = cifUsd × avgFxRate
4. northFullTariffForTax = northCustomsValue × (tariffRate / 100)
5. northTaxable = northMarketValue + northFullTariffForTax
6. northSalesTax = northTaxable × (salesTaxRate / 100)
7. northVat = northTaxable × (vatRate / 100)
8. northProfitTax = northTaxable × (profitTaxRate / 100)
9. northFixedFees = (northCustomsValue × 0.06) + 3000
10. northTotal = northTariffHalf + northSalesTax + northVat + northProfitTax + northFixedFees
11. northPayableUSD = northTotal / avgFxRate
```

### المبلغ النهائي:
```
finalPayableUSD = isNorthernProvince 
  ? southPayableUSD + northPayableUSD 
  : southPayableUSD
```

---

## 🔄 تدفق البيانات

```mermaid
flowchart TD
    A[المستخدم يدخل البيانات] --> B[جلب البيانات من Monday.com]
    B --> C[أسعار الصرف الجمركية]
    B --> D[معدلات الضرائب]
    C --> E[Customs Calculator]
    D --> E
    E --> F{الوجهة شمالية؟}
    F -->|نعم| G[حساب جمارك الشمال]
    F -->|لا| H[حساب جمارك الجنوب فقط]
    G --> I[جمع النتائج]
    H --> I
    I --> J[إضافة للشحن]
    J --> K[عرض النتائج]
```

---

## 🎯 الميزات المُنفذة

### 1. التمييز التلقائي بين الشمال والجنوب
- المدن الشمالية: صنعاء، الحديدة، تعز، إب، ذمار، مأرب، عمران، صعدة، حجة، المحويت، ريمة، البيضاء، الجوف، أمانة العاصمة
- المدن الجنوبية: عدن، لحج، أبين، الضالع، شبوة، حضرموت، المهرة، سقطرى

### 2. التكامل مع Monday.com
- Board 7406444729: أسعار الصرف الجمركية
- Board 7406443393: أنواع البضائع والضرائب
- التخزين المؤقت في localStorage

### 3. العرض التفصيلي
- جدول القيم المرجعية (القيمة الجمركية والسوقية)
- جدول تحليل الرسوم (التعرفة، الضرائب، الصناديق)
- تمييز واضح بين الشمال والجنوب
- المبلغ النهائي المستحق

### 4. معالجة الأخطاء
- التحقق من صحة البيانات قبل الحساب
- رسائل تحذيرية عند عدم توفر البيانات
- القيم الافتراضية عند الحاجة

---

## 🧪 الاختبار

### ملف الاختبار المستقل
تم إنشاء `custom.html` للاختبار المستقل للجمارك:
- واجهة بسيطة وسهلة الاستخدام
- إدخال جميع المعاملات
- عرض فوري للنتائج
- جداول تفصيلية للشمال والجنوب

### كيفية الاختبار:
1. افتح `custom.html` في المتصفح
2. أدخل أسعار الصرف
3. أدخل قيمة البضاعة CIF
4. اختر نوع البضاعة
5. اختر الوجهة
6. اضغط "احسب الجمارك"
7. راجع النتائج التفصيلية

---

## 📝 ملاحظات التنفيذ

1. **التوافق**: تم الحفاظ على التوافق الكامل مع الكود الحالي
2. **الأداء**: التخزين المؤقت لبيانات Monday.com لتقليل الاستعلامات
3. **تجربة المستخدم**: عرض رسائل تحميل أثناء جلب البيانات
4. **معالجة الأخطاء**: التعامل مع حالات فشل الاتصال بـ Monday.com

---

## 🔗 التكامل مع الحاسبة الرئيسية

الجمارك الآن مدمجة بالكامل في حاسبة الشحن:
- تُحسب تلقائياً مع الشحن
- تُعرض في نتائج الحساب
- تُضاف إلى التكلفة الإجمالية
- متاحة للتصدير والطباعة

---

## ✨ الخلاصة

تم تنفيذ نظام الجمارك التشغيلية بنجاح مع:
- ✅ حسابات دقيقة للشمال والجنوب
- ✅ تكامل كامل مع Monday.com
- ✅ عرض تفصيلي للنتائج
- ✅ معالجة شاملة للأخطاء
- ✅ واجهة اختبار مستقلة
- ✅ توافق كامل مع الكود الحالي

النظام جاهز للاستخدام! 🎉
