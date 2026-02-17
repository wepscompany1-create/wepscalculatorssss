/**
 * Weps Shipping Calculator - Main Application
 * Smart shipping decision tool with comprehensive features
 */

import './style.css';
import { ShippingCalculator } from './calculator';
import { MapService } from './services/mapService';
import { FileService } from './services/fileService';
import { ChatService } from './services/chatService';
import { toast } from './components/Toast';
import { StepManager } from './components/StepManager';
import { ResultsRenderer } from './components/ResultsRenderer';
import type { YemenCity, ServiceComparison } from './types';
import {
  YEMEN_CITIES,
  CUSTOMER_TYPES,
  SERVICE_TYPES,
  WAREHOUSES,
  APP_CONFIG,
  COUNTRIES,
} from './config/constants';
import {
  hydrateMondayDropdowns,
  getCachedCountries,
  getCachedProducts,
  getCachedRouteMultipliers,
  getCachedCustomsExchangeRates,
  getCachedCommodities,
} from './services/mondayService';
import { getAppropriateCBMRate } from './utils/regionUtils';
import type { MondayCountry, MondayProductType } from './types';

// ===== Initialize Services =====
const stepManager = new StepManager();
const resultsRenderer = new ResultsRenderer();
const chatService = new ChatService();
const mapService = new MapService();

// ===== Application State =====
let appState = {
  mode: 'quick' as 'quick' | 'full',
  currentStep: 1,
  isCalculating: false,
  selectedService: 'express_yemen' as any,
  // Monday data cache
  mondayCountries: [] as MondayCountry[],
  mondayProducts: [] as MondayProductType[],
};

// ===== Warehouse Map State =====
let originLocation: { lat: number; lng: number; label?: string } | null = null;
let originMarker: any = null;
let nearestWarehouse: any = null;
let routeGeoJSON: any = null;

// ===== DOM Ready Handler =====
function initApp(): void {
  try {
    // Initialize Mapbox
    MapService.initialize();

    // Render main HTML
    renderMainHTML();

    // Initialize step manager
    stepManager.initialize();

    // Setup event listeners
    setupEventListeners();

    // Initialize chat service
    chatService.initialize();

    // Update year in footer
    updateYear();

    // Check for first-time visitor
    checkFirstTimeVisitor();

    // Load Monday data and populate form fields
    loadMondayDataAndPopulate().then(() => {
      console.log('App initialization complete');
    });
  } catch (error) {
    console.error('Failed to initialize app:', error);
    toast.error('خطأ', 'فشل في تحميل التطبيق');
  }
}

/**
 * Load data from Monday.com and populate form fields
 */
async function loadMondayDataAndPopulate(): Promise<void> {
  try {
    // Always fetch fresh data from Monday (no cache on first load)
    const success = await hydrateMondayDropdowns();

    if (success) {
      appState.mondayCountries = getCachedCountries();
      appState.mondayProducts = getCachedProducts();

      // تخزين مضاعفات المسارات في global window object
      const routeMultipliers = getCachedRouteMultipliers();
      (window as any).cachedRouteMultipliers = routeMultipliers;

      console.log('Successfully loaded Monday data:', {
        countries: appState.mondayCountries.length,
        products: appState.mondayProducts.length,
        routeMultipliers: Object.keys(routeMultipliers).length,
      });

      if (appState.mondayCountries.length > 0 || appState.mondayProducts.length > 0) {
        toast.success('نجح', `تم تحميل البيانات من Monday.com (${appState.mondayCountries.length} دولة، ${appState.mondayProducts.length} منتج)`);
      } else {
        toast.warning('تنبيه', 'تم الاتصال بـ Monday.com ولكن لا توجد بيانات');
      }
    } else {
      appState.mondayCountries = [];
      appState.mondayProducts = [];
      toast.error('خطأ', 'فشل تحميل البيانات من Monday.com. يرجى التحقق من التوكن أو المحاولة مرة أخرى.');
    }

    // Populate form fields with Monday data only
    populateFormFields();

    // Setup refresh button handler
    const refreshBtn = document.getElementById('refreshMondayBtn');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', handleRefreshMonday);
    }
  } catch (error) {
    console.error('Error loading Monday data:', error);
    appState.mondayCountries = [];
    appState.mondayProducts = [];
    populateFormFields();
    toast.error('خطأ', 'حدث خطأ أثناء تحميل البيانات من Monday.com');
  }
}

/**
 * Handle refresh Monday button click
 */
async function handleRefreshMonday(): Promise<void> {
  const btn = document.getElementById('refreshMondayBtn') as HTMLButtonElement;
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'جاري التحديث...';
  }

  try {
    const success = await hydrateMondayDropdowns();
    if (success) {
      appState.mondayCountries = getCachedCountries();
      appState.mondayProducts = getCachedProducts();
      populateFormFields();

      const countryCount = appState.mondayCountries.length;
      const productCount = appState.mondayProducts.length;
      toast.success('نجح', `تم تحديث البيانات من Monday.com (${countryCount} دولة، ${productCount} منتج)`);
    } else {
      toast.error('فشل', 'لم يتم تحديث البيانات. جرب مرة أخرى.');
    }
  } catch (error) {
    console.error('Error refreshing Monday data:', error);
    toast.error('خطأ', 'حدث خطأ أثناء التحديث');
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = '⟳ تحديث من Monday';
    }
  }
}

/**
 * Render the main HTML structure
 */
function renderMainHTML(): void {
  const appElement = document.getElementById('app');
  if (!appElement) return;

  // Hide loading state (now that app is initializing)
  const loadingElement = document.getElementById('app-loading');
  const errorElement = document.getElementById('app-error');
  if (loadingElement) loadingElement.style.display = 'none';
  if (errorElement) errorElement.style.display = 'none';

  appElement.innerHTML = `
    <!-- Top News Bar -->
    <div class="top-news" role="region" aria-label="شريط الأخبار">
      <div class="inner" id="newsInner">
        📢 حسب القرارات الجديدة في جمارك الجنوب، يجب إحضار إشعار مصارفة من البنك المركزي في عدن لأجل إدخال البضاعة من المنافذ الجنوبية.
      </div>
    </div>

    <!-- Header -->
    <div class="header" role="banner">
      <div class="logo" aria-hidden="true">WEPS</div>
      <div class="header-text">
        <h1>يشحن معنا الأذكياء</h1>
        <p>اكتشف التكلفة الحقيقية + التأمين الذكي + التوصية الأفضل</p>
      </div>
      <div class="header-right">
        <button id="refreshMondayBtn" class="btn" style="background:#fff;border:1px solid rgba(11,18,32,0.12);color:#0b1220">
          ⟳ تحديث
        </button>
        <div class="small">دعم: <strong>+9671510656</strong></div>
      </div>
    </div>

    <!-- Toast Container -->
    <div class="toast-container" id="toastContainer"></div>

    <!-- Chat Widget -->
    <div class="chat-launcher" id="chatLauncher">
      <button type="button" id="chatOpenBtn" aria-expanded="false">
        <span class="dot" aria-hidden="true"></span>
        <span>تحتاج مساعدة؟</span>
      </button>
    </div>

    <div class="chat-overlay" id="chatOverlay"></div>

    <div class="chat-panel" id="chatPanel" role="dialog" aria-modal="true" aria-hidden="true">
      <header>
        <div>
          <h3>دردشة خدمة Weps</h3>
          <p style="margin:4px 0 0;font-size:12px;opacity:0.85">أدخل بياناتك وحدد سبب التواصل</p>
        </div>
        <button type="button" id="chatCloseBtn" aria-label="إغلاق">×</button>
      </header>

      <div class="chat-body">
        <div class="chat-session" id="chatSessionSection">
          <div class="chat-messages" id="chatMessages"></div>
        </div>

        <div id="chatFormSection">
          <div>
            <label for="chatName">اسم العميل</label>
            <input id="chatName" type="text" placeholder="الاسم الكامل" autocomplete="name">
          </div>

          <div class="phone-field">
            <label for="chatPhone">رقم الجوال</label>
            <div class="phone-input-wrapper">
              <span id="chatPhoneFlag" class="chat-phone-flag" aria-hidden="true">🇾🇪</span>
              <input id="chatPhone" type="tel" placeholder="مثال: 770000000" autocomplete="tel">
            </div>
          </div>

          <div>
            <label for="chatReason">سبب التواصل</label>
            <select id="chatReason">
              <option value="">اختر من القائمة...</option>
              <option value="smart-tool">أستفسر عن أداة الشحن الذكي</option>
              <option value="pricing">نظام التسعير والخصومات</option>
              <option value="pioneers">نظام رواد ويبس</option>
              <option value="complaint">شكوى عن شحنة حالية</option>
              <option value="suggestion">مقترح للتحسين</option>
              <option value="payment">استفسار عن آلية الدفع</option>
            </select>
          </div>

          <div class="sub-reason" id="chatSubReason"></div>

          <div>
            <label for="chatNotes">تفاصيل إضافية (اختياري)</label>
            <textarea id="chatNotes" placeholder="اكتب أي معلومات تساعد فريق الدعم"></textarea>
          </div>
        </div>
      </div>

      <div class="chat-actions" id="chatActions">
        <button type="button" id="chatSendBtn">إرسال الطلب</button>
      </div>
    </div>

    <!-- Main Container -->
    <div class="container" role="main">
      <!-- Left: Input Card -->
      <div class="card" id="inputCard" aria-labelledby="calcTitle">
        <h2 id="calcTitle" class="calculator-title">
          حاسبة ويبس – أداة اتخاذ قرار الشحن الذكي
        </h2>

        <div class="tagline">
          ليس مجرد حاسبة أسعار، بل أداة ذكية تحلل لك جميع خيارات الشحن وتقدم التوصية المثالية.
        </div>

        <!-- First Time Banner -->
        <div id="firstTimeBanner" class="first-time-banner" style="display:none">
          <div style="font-weight:800;margin-bottom:8px">🎬 جديد على الحاسبة؟</div>
          <div>شاهد دليل الاستخدام الشامل على <a href="${APP_CONFIG.youtubeChannel}" target="_blank">قناة ويبس</a></div>
        </div>

        <!-- Mode Toggle -->
        <div class="toggle-mode" role="tablist" aria-label="اختيار الوضع">
          <button id="btnQuick" type="button" class="btn btn-quick" aria-pressed="true">الوضع السريع</button>
          <button id="btnFull" type="button" class="btn btn-full" aria-pressed="false">الوضع الكامل</button>
        </div>

        <!-- Quick Form -->
        <form id="quickForm" style="display:block" aria-hidden="false">
          <label>دولة المنشأ</label>
          <select id="quickOrigin"></select>

          <label style="margin-top:8px">إلى (مدن اليمن)</label>
          <select id="quickDest"></select>

          <label style="margin-top:8px">الوزن التقريبي (كجم)</label>
          <input id="quickWeight" type="number" min="0" value="10"/>

          <div style="margin-top:10px;display:flex;gap:8px">
            <button id="quickCalc" type="button" class="btn btn-quick">اعرف التكلفة سريعاً</button>
            <button id="toFull" type="button" class="btn btn-full">الوضع الكامل</button>
          </div>
          <div id="quickResultCard" class="quick-result-card" aria-live="polite">
            <div class="quick-result-title">💡 نتيجتك السريعة</div>
            <div id="quickResultBody" class="quick-result-body"></div>
            <button type="button" id="quickToFullBtn" class="btn btn-full" style="margin-top:12px">احصل على خطة الشحن الذكية المتكاملة</button>
          </div>
        </form>

        <!-- Full Form -->
        <form id="fullForm" style="display:none;margin-top:20px" aria-hidden="true">

          <!-- File Upload Section -->
          <div class="file-upload-section" id="fileUploadSection">
            <div class="file-upload-icon">🤖</div>
            <div style="margin-bottom:16px">
              <div style="font-weight:900;font-size:18px;color:var(--weps-navy);margin-bottom:8px">
                ✨ ملء تلقائي ذكي للبيانات
              </div>
              <div style="font-size:14px;color:var(--weps-muted);line-height:1.6;margin-bottom:12px">
                ارفع الفاتورة أو ملف Excel وسنقوم بتحليلها تلقائياً
              </div>
            </div>

            <input type="file" id="invoiceFileInput" class="file-upload-input"
              accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx,.csv" multiple />

            <label for="invoiceFileInput" class="file-upload-label">
              <span>📎</span>
              <span>اسحب الملف هنا أو انقر للاختيار</span>
            </label>

            <div style="margin-top:8px;font-size:12px;color:var(--weps-muted);text-align:center">
              PDF • Excel • Word • صور
            </div>

            <div class="file-upload-progress" id="fileUploadProgress">
              <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px">
                <div class="loading" style="width:20px;height:20px"></div>
                <span style="font-size:13px;color:var(--weps-navy);font-weight:700">جاري تحليل الملف...</span>
              </div>
              <div class="progress-bar-visual">
                <div class="progress-bar-fill" id="progressBarFill" style="width:0%"></div>
              </div>
            </div>
          </div>

          <!-- Step 1: Customer Information -->
          <div class="step-block collapsed" data-step="1">
            <button type="button" class="step-header-btn" aria-expanded="false">
              <span class="step-header-title">
                <span class="step-number-badge">1</span>
                <span style="font-weight:900;font-size:18px;color:var(--weps-navy)">بيانات العميل</span>
              </span>
              <span class="chevron">⌃</span>
            </button>

            <div class="step-content">
              <label>اسم العميل <span style="color:var(--weps-orange)">*</span></label>
              <input id="customerName" type="text" placeholder="الاسم الكامل" required />

              <div class="row">
                <div class="field">
                  <label>جوال <span style="color:var(--weps-orange)">*</span></label>
                  <div class="phone-input" id="customerPhoneWrapper">
                    <span id="customerPhoneFlag" class="phone-flag" aria-hidden="true">🇾🇪</span>
                    <input id="customerPhone" type="tel" placeholder="777000000" required />
                  </div>
                </div>
                <div class="field">
                  <label>نوع العميل <span style="color:var(--weps-orange)">*</span></label>
                  <select id="customerType" required></select>
                </div>
              </div>

              <div id="companyNameField" style="display:none">
                <label>اسم المؤسسة / Company</label>
                <input id="companyName" type="text" placeholder="اسم الشركة" />
              </div>
            </div>
          </div>

          <!-- Step 2: Shipment Origin -->
          <div class="step-block collapsed" data-step="2">
            <button type="button" class="step-header-btn" aria-expanded="false">
              <span class="step-header-title">
                <span class="step-number-badge">2</span>
                <span style="font-weight:900;font-size:18px;color:var(--weps-navy)">من أين تشحن؟</span>
              </span>
              <span class="chevron">⌃</span>
            </button>

            <div class="step-content">
              <label>دولة المنشأ <span style="color:var(--weps-orange)">*</span></label>
              <select id="originCountry" required></select>

              <!-- WEPS Global Warehouses Map -->
              <div id="wepsWarehousesSection" style="margin-top:16px">
                <label style="font-weight:900">🌍 مخازن WEPS حول العالم</label>
                <div class="small" style="margin-bottom:6px">
                  اضغط على العلامة لعرض تفاصيل المخزن | أو ابحث عن موقع الشحنة
                </div>

                <!-- Search and GPS Button -->
                <div style="display:flex;gap:8px;align-items:center;margin-bottom:10px">
                  <div id="wepsWarehouseSearch" style="flex:1"></div>
                  <button id="useMyLocationBtn" type="button"
                    style="padding:8px 12px;background:#f58220;color:white;border:none;border-radius:6px;font-weight:700;cursor:pointer;white-space:nowrap">
                    📍 موقعي
                  </button>
                </div>

                <!-- Map Container -->
                <div id="wepsWarehousesMap" style="height:400px;border-radius:10px;border:2px solid rgba(245,130,32,0.2);overflow:hidden"></div>

                <!-- Origin Location Info -->
                <div id="originLocationInfo" style="margin-top:10px;display:none;padding:10px;background:rgba(245,130,32,0.1);border-radius:8px"></div>

                <!-- Route Info -->
                <div id="warehouseRouteInfo" style="margin-top:8px;display:none;padding:10px;background:rgba(0,201,167,0.1);border-radius:8px"></div>
              </div>
            </div>
          </div>

          <!-- Step 3: Shipment Destination -->
          <div class="step-block collapsed" data-step="3">
            <button type="button" class="step-header-btn" aria-expanded="false">
              <span class="step-header-title">
                <span class="step-number-badge">3</span>
                <span style="font-weight:900;font-size:18px;color:var(--weps-navy)">إلى أين تشحن؟</span>
              </span>
              <span class="chevron">⌃</span>
            </button>

            <div class="step-content">
              <label>الوجهة (مدن اليمن) <span style="color:var(--weps-orange)">*</span></label>
              <select id="destCity" required></select>

              <div id="deliverySection" style="margin-top:12px">
                <label style="font-weight:900">📍 خريطة التسليم في اليمن</label>
                <div class="small" style="margin-bottom:6px">جميع مدن اليمن + فرع WEPS صنعاء (البرتقالي)</div>

                <!-- Sanaa Branch Info Card -->
                <div id="sanaaBranchCard" style="display:none;padding:12px;border-radius:10px;background:linear-gradient(135deg,#fff7ed,#fffbeb);margin-bottom:8px;border:2px solid var(--weps-orange)">
                  <div style="display:flex;gap:10px;align-items:center">
                    <div style="font-size:24px">🏢</div>
                    <div>
                      <div style="font-weight:900;color:var(--weps-navy);font-size:16px">فرع WEPS صنعاء</div>
                      <div class="small">شارع حدة – سوق حجر – عمارة مثنى</div>
                      <div class="small" style="color:var(--weps-orange);font-weight:700">رمز DXB: DXB-1702964</div>
                    </div>
                  </div>
                </div>

                <!-- Yemen Delivery Map -->
                <div id="yemenDeliveryMap" style="height:400px;border-radius:10px;border:2px solid rgba(245,130,32,0.2);overflow:hidden"></div>
                <input type="hidden" id="selectedDeliveryLocation" value="" />
                <input type="hidden" id="selectedDeliveryCity" value="" />
              </div>
            </div>
          </div>

          <!-- Step 4: Product Details -->
          <div class="step-block collapsed" data-step="4">
            <button type="button" class="step-header-btn" aria-expanded="false">
              <span class="step-header-title">
                <span class="step-number-badge">4</span>
                <span style="font-weight:900;font-size:18px;color:var(--weps-navy)">تفاصيل البضاعة</span>
              </span>
              <span class="chevron">⌃</span>
            </button>

            <div class="step-content">
              <div class="row">
                <div class="field">
                  <label>نوع المنتج <span style="color:var(--weps-orange)">*</span></label>
                  <select id="productType" required></select>
                </div>
                <div class="field">
                  <label>فئة المنتج <span style="color:var(--weps-orange)">*</span></label>
                  <select id="productCategory" required></select>
                </div>
              </div>

              <div class="row" style="margin-top:12px">
                <div class="field">
                  <label>نوع الخدمة <span style="color:var(--weps-orange)">*</span></label>
                  <select id="serviceType" required></select>
                </div>
                <div class="field">
                  <label>قيمة البضاعة (USD) <span style="color:var(--weps-orange)">*</span></label>
                  <input id="itemValue" type="number" min="0" step="0.01" required />
                </div>
              </div>

              <label style="margin-top:12px">وصف البضاعة</label>
              <textarea id="productDesc" rows="2" placeholder="صف البضاعة بدقة"></textarea>

              <div class="insurance-panel" style="margin-top:12px">
                <div class="left">
                  <div style="font-weight:800">التأمين: سيتم تحديده تلقائياً</div>
                  <div class="small">Clause A/B/C حسب نوع البضاعة</div>
                </div>
                <div class="right">
                  <div class="tag highlight">ICC Auto</div>
                </div>
              </div>

              <div id="parcelsFields">
                <div style="margin-top:16px" class="small" style="font-weight:700">📦 أبعاد الطرود</div>
                <div id="parcelsArea" style="margin-top:8px">
                  <div class="parcel">
                    <div class="parcel-field"><label>L (سم)</label><input class="p-length" type="number" placeholder="50" required /></div>
                    <div class="parcel-field"><label>W (سم)</label><input class="p-width" type="number" placeholder="40" required /></div>
                    <div class="parcel-field"><label>H (سم)</label><input class="p-height" type="number" placeholder="30" required /></div>
                    <div class="parcel-field"><label>KG</label><input class="p-weight" type="number" placeholder="12.5" required /></div>
                  </div>
                </div>

                <div style="display:flex;gap:8px;margin-top:8px">
                  <button id="addParcel" type="button" class="add-btn">+</button>
                  <div class="small">أضف طرد جديد</div>
                </div>
              </div>

              <div id="cbmFields" style="display:none;margin-top:12px">
                <div style="margin-bottom:12px">
                  <label style="font-weight:700;font-size:16px;color:var(--weps-navy)">📦 CBMs المضافة</label>
                  <div class="small" style="color:var(--weps-muted);margin-bottom:8px">
                    أضف CBMs فردية - كل CBM له وزنه الخاص
                  </div>
                </div>
                
                <!-- منطقة إضافة CBMs -->
                <div id="cbmItemsArea" style="margin-bottom:12px">
                  <!-- سيتم إضافة CBMs هنا ديناميكياً -->
                </div>
                
                <!-- زر إضافة CBM جديد -->
                <button id="addCbmBtn" type="button" style="display:flex;align-items:center;gap:6px;padding:10px 16px;background:linear-gradient(135deg,#00c9a7,#00b894);color:white;border:none;border-radius:12px;font-weight:700;cursor:pointer;transition:all 0.3s;width:100%;margin-bottom:12px;box-shadow:0 4px 12px rgba(0,201,167,0.3)">
                  <span style="font-size:18px">+</span>
                  <span>إضافة CBM جديد</span>
                </button>
                
                <!-- ملخص CBMs -->
                <div id="cbmSummary" style="display:none;padding:12px;background:linear-gradient(135deg,rgba(0,201,167,0.1),rgba(0,201,167,0.05));border-radius:12px;border:2px solid rgba(0,201,167,0.2)">
                  <div style="font-weight:700;color:#00c9a7;font-size:14px;margin-bottom:8px">ملخص CBMs:</div>
                  <div class="small" id="cbmSummaryText"></div>
                </div>
              </div>
            </div>
          </div>

          <!-- Step 5: Additional Services -->
          <div class="step-block collapsed" data-step="5">
            <button type="button" class="step-header-btn" aria-expanded="false">
              <span class="step-header-title">
                <span class="step-number-badge">5</span>
                <span style="font-weight:900;font-size:18px;color:var(--weps-navy)">خدمات إضافية (اختياري)</span>
              </span>
              <span class="chevron">⌃</span>
            </button>

            <div class="step-content">
              <div class="small" style="margin-bottom:12px">اختر الخدمات الإضافية المطلوبة</div>

              <div id="vasSelect" style="border:2px solid rgba(11,18,32,0.1);border-radius:12px;padding:10px">
                <label style="display:flex;align-items:center;gap:8px;padding:8px;margin-bottom:4px;cursor:pointer;border-radius:8px">
                  <input type="checkbox" name="vasOption" value="photo" data-cost="5" data-days="1" />
                  <span style="flex:1">📸 صور للشحنة — 5 دولار</span>
                </label>
                <label style="display:flex;align-items:center;gap:8px;padding:8px;margin-bottom:4px;cursor:pointer;border-radius:8px">
                  <input type="checkbox" name="vasOption" value="inspection" data-cost="30" data-days="3" />
                  <span style="flex:1">🛡️ فحص شامل — 30 دولار</span>
                </label>
                <label style="display:flex;align-items:center;gap:8px;padding:8px;cursor:pointer;border-radius:8px">
                  <input type="checkbox" name="vasOption" value="purchase" data-percentage="0.10" data-days="2" />
                  <span style="flex:1">🛒 شراء المنتج — 10% من القيمة</span>
                </label>
              </div>
            </div>
          </div>

          <!-- Step 6: Shipment Status -->
          <div class="step-block collapsed" data-step="6">
            <button type="button" class="step-header-btn" aria-expanded="false">
              <span class="step-header-title">
                <span class="step-number-badge">6</span>
                <span style="font-weight:900;font-size:18px;color:var(--weps-navy)">حالة الشحنة والاستلام</span>
              </span>
              <span class="chevron">⌃</span>
            </button>

            <div class="step-content">
              <label>حالة الشحنة</label>
              <select id="shipmentState">
                <option value="not_ready">ليست جاهزة بعد</option>
                <option value="ready">الشحنة جاهزة للاستلام</option>
              </select>

              <div id="notReadyBlock" style="margin-top:8px">
                <label>تاريخ الجاهزية المتوقع</label>
                <input id="readyDate" type="date" />
              </div>

              <div id="readyBlock" style="display:none;margin-top:8px">
                <label>طريقة الاستلام</label>
                <select id="pickupOption">
                  <option value="pickup">نطلب التقاط الشحنة</option>
                  <option value="toWarehouse">سأرسلها إلى مخازن Weps</option>
                </select>

                <div id="supplierSection" style="margin-top:12px">
                  <label>اختر أقرب مخزن</label>
                  <select id="warehouseSelect"></select>
                </div>
              </div>
            </div>
          </div>

          <!-- Calculate Button -->
          <div style="margin-top:12px;display:flex;gap:8px;align-items:center">
            <button id="calculateBtn" type="button" class="btn btn-quick" style="flex:1;font-size:16px;padding:14px">
              اعرف كم بتكلفك الشحنة بذكاء مع Weps
            </button>
            <button id="resetBtn" type="button" class="btn" style="background:transparent;border:1px solid rgba(11,18,32,0.12)">
              إعادة ضبط
            </button>
          </div>

          <div id="inputError" class="small" style="color:#c74a4a;display:none;margin-top:8px"></div>
        </form>
      </div>

      <!-- Right: Results Card -->
      <div class="card" id="resultsCard">
        <div id="resultsArea">
          <div class="small">اضغط على زر "اعرف كم بتكلفك الشحنة" لعرض النتائج</div>
        </div>

        <div style="margin-top:12px" class="small">
          ملاحظة: يرجى كتابة رقم العرض على الشحنة أثناء التسليم
        </div>

        <div class="footer">© Weps Platform — <span id="yearNow"></span></div>
      </div>
    </div>

    <!-- Help Popup -->
    <div class="help-toggle" id="helpToggle">❓</div>
    <div class="help-popup" id="helpPopup">
      <h3>❓ الأسئلة الشائعة</h3>
      <p>كيف يمكننا مساعدتك؟</p>
    </div>
  `;
}

/**
 * Populate all form dropdowns and selects
 */
function populateFormFields(): void {
  // Customer types
  const customerTypeSelect = document.getElementById('customerType') as HTMLSelectElement;
  if (customerTypeSelect) {
    customerTypeSelect.innerHTML = '<option value="">-- اختر نوع العميل --</option>';
    Object.entries(CUSTOMER_TYPES).forEach(([key, value]) => {
      const option = document.createElement('option');
      option.value = key;
      option.textContent = value;
      customerTypeSelect.appendChild(option);
    });
  }

  // Countries - Monday data only
  const originCountrySelect = document.getElementById('originCountry') as HTMLSelectElement;
  if (originCountrySelect) {
    originCountrySelect.innerHTML = '<option value="">-- اختر الدولة --</option>';
    if (appState.mondayCountries.length > 0) {
      appState.mondayCountries.forEach((country) => {
        const option = document.createElement('option');
        option.value = country.itemId?.toString() || country.name;
        option.textContent = country.name;
        originCountrySelect.appendChild(option);
      });
    } else {
      // No data available
      const option = document.createElement('option');
      option.value = '';
      option.textContent = '-- لا توجد بيانات --';
      originCountrySelect.appendChild(option);
      originCountrySelect.disabled = true;
    }
  }

  // Yemen cities
  const destCitySelect = document.getElementById('destCity') as HTMLSelectElement;
  if (destCitySelect) {
    destCitySelect.innerHTML = '<option value="">-- اختر المدينة --</option>';
    YEMEN_CITIES.forEach(city => {
      const option = document.createElement('option');
      option.value = city;
      option.textContent = city;
      destCitySelect.appendChild(option);
    });
  }

  // Quick mode: origin countries - Monday data only
  const quickOriginSelect = document.getElementById('quickOrigin') as HTMLSelectElement;
  if (quickOriginSelect) {
    quickOriginSelect.innerHTML = '<option value="">-- اختر الدولة --</option>';
    if (appState.mondayCountries.length > 0) {
      appState.mondayCountries.forEach((country) => {
        const option = document.createElement('option');
        option.value = country.itemId?.toString() || country.name;
        option.textContent = country.name;
        quickOriginSelect.appendChild(option);
      });
    } else {
      const option = document.createElement('option');
      option.value = '';
      option.textContent = '-- لا توجد بيانات --';
      quickOriginSelect.appendChild(option);
      quickOriginSelect.disabled = true;
    }
  }

  // Quick mode: Yemen cities
  const quickDestSelect = document.getElementById('quickDest') as HTMLSelectElement;
  if (quickDestSelect) {
    quickDestSelect.innerHTML = '<option value="">-- اختر المدينة --</option>';
    YEMEN_CITIES.forEach(city => {
      const option = document.createElement('option');
      option.value = city;
      option.textContent = city;
      quickDestSelect.appendChild(option);
    });
  }

  // Product types - Monday data only
  const productTypeSelect = document.getElementById('productType') as HTMLSelectElement;
  if (productTypeSelect) {
    productTypeSelect.innerHTML = '<option value="">-- اختر نوع المنتج --</option>';
    if (appState.mondayProducts.length > 0) {
      appState.mondayProducts.forEach((product) => {
        const option = document.createElement('option');
        option.value = product.itemId.toString();
        option.textContent = product.name;
        productTypeSelect.appendChild(option);
      });
    } else {
      const option = document.createElement('option');
      option.value = '';
      option.textContent = '-- لا توجد بيانات --';
      productTypeSelect.appendChild(option);
      productTypeSelect.disabled = true;
    }
  }

  // Product category - initialize empty
  const productCategorySelect = document.getElementById('productCategory') as HTMLSelectElement;
  if (productCategorySelect) {
    productCategorySelect.innerHTML = '<option value="">-- اختر الفئة --</option>';
    productCategorySelect.disabled = true;
  }

  // Service types
  const serviceTypeSelect = document.getElementById('serviceType') as HTMLSelectElement;
  if (serviceTypeSelect) {
    serviceTypeSelect.innerHTML = '<option value="">-- اختر نوع الخدمة --</option>';
    Object.entries(SERVICE_TYPES).forEach(([key, value]) => {
      const option = document.createElement('option');
      option.value = key;
      option.textContent = `${value.nameAr} (${value.duration})`;
      serviceTypeSelect.appendChild(option);
    });
  }

  // Warehouses
  const warehouseSelect = document.getElementById('warehouseSelect') as HTMLSelectElement;
  if (warehouseSelect) {
    warehouseSelect.innerHTML = '<option value="">-- اختر المخزن --</option>';
    WAREHOUSES.forEach(warehouse => {
      const option = document.createElement('option');
      option.value = warehouse.code;
      option.textContent = warehouse.name;
      warehouseSelect.appendChild(option);
    });
  }
}

/**
 * Initialize WEPS Global Warehouses Map
 */
function initWepsWarehousesMap(): void {
  setTimeout(() => {
    const mapContainer = document.getElementById('wepsWarehousesMap');
    if (!mapContainer || mapContainer.hasChildNodes()) return;

    // Create map centered on Middle East
    const map = mapService.createMap('wepsWarehousesMap', {
      center: [25.0, 15.0], // Middle East region
      zoom: 2,
    });

    if (!map) return;

    // Add ResizeObserver to automatically resize map when container changes
    const resizeObserver = new ResizeObserver(() => {
      map.resize();
    });
    resizeObserver.observe(mapContainer);

    // Add geocoder
    const geocoder = mapService.addGeocoder('wepsWarehousesMap', 'wepsWarehouseSearch');

    // Wait for map to load
    map.on('load', () => {
      // Add markers for all WEPS warehouses
      WAREHOUSES.forEach(warehouse => {
        if (warehouse.code === 'SAH') return; // Skip Yemen branch (shown on Yemen map)

        const marker = mapService.addMarker('wepsWarehousesMap', {
          location: { lat: warehouse.lat, lng: warehouse.lng },
          type: 'warehouse',
          label: `<strong>${warehouse.name}</strong><br/>${warehouse.address}`,
        });

        // Add click event to show warehouse details
        if (marker) {
          const markerElement = marker.getElement();
          if (markerElement) {
            markerElement.style.cursor = 'pointer';
            markerElement.addEventListener('click', () => {
              showWarehouseDetails(warehouse);
            });
          }
        }
      });

      // Add click listener to set origin location
      map.on('click', (e: any) => {
        setOriginLocation(e.lngLat.lng, e.lngLat.lat, 'موقع الشحنة');
      });

      // Resize map to fit container properly
      setTimeout(() => {
        map.resize();
      }, 100);
    });

    // Add geocoder result listener
    if (geocoder) {
      geocoder.on('result', (e: any) => {
        const [lng, lat] = e.result.center;
        setOriginLocation(lng, lat, e.result.place_name);
      });
    }
  }, 200);
}

/**
 * Show warehouse details in a toast notification
 */
function showWarehouseDetails(warehouse: any): void {
  const detailsHTML = `
    <div style="text-align:left;direction:ltr;padding:8px">
      <div style="font-weight:900;color:var(--weps-navy);font-size:14px;margin-bottom:8px">${warehouse.name}</div>
      <div class="small"><strong>الدولة:</strong> ${warehouse.country}</div>
      <div class="small"><strong>العنوان:</strong> ${warehouse.address}</div>
      ${warehouse.phone ? `<div class="small"><strong>الهاتف:</strong> ${warehouse.phone}</div>` : ''}
      ${warehouse.contactName ? `<div class="small"><strong>الاتصال:</strong> ${warehouse.contactName}</div>` : ''}
      ${warehouse.note ? `<div class="small" style="color:var(--weps-orange);font-weight:700;margin-top:4px">📝 ${warehouse.note}</div>` : ''}
      ${warehouse.dxbCode ? `<div class="small"><strong>رمز DXB:</strong> ${warehouse.dxbCode}</div>` : ''}
    </div>
  `;

  toast.info('تفاصيل المخزن', detailsHTML);
}

/**
 * Set origin location for shipment
 */
function setOriginLocation(lng: number, lat: number, label?: string, autoFly = true): void {
  originLocation = { lat, lng, label };

  // Remove old marker
  if (originMarker) {
    originMarker.remove();
  }

  // Add new marker
  originMarker = mapService.addMarker('wepsWarehousesMap', {
    location: { lat, lng },
    type: 'origin',
    label: label || 'موقع الشحنة',
  });

  // Make marker draggable
  if (originMarker) {
    originMarker.on('dragend', () => {
      const pos = originMarker.getLngLat();
      setOriginLocation(pos.lng, pos.lat, label || 'موقع الشحنة', false);
    });
  }

  // Fly to location
  if (autoFly) {
    mapService.flyTo('wepsWarehousesMap', { lat, lng }, 6);
  }

  // Find nearest warehouse
  findAndDisplayNearestWarehouse();

  // Update UI
  updateOriginLocationDisplay();
}

/**
 * Update origin location display
 */
function updateOriginLocationDisplay(): void {
  const infoEl = document.getElementById('originLocationInfo');
  if (!infoEl || !originLocation) return;

  infoEl.style.display = 'block';
  infoEl.innerHTML = `
    <div style="font-weight:700;color:#0b1220;font-size:13px">
      📍 موقع الشحنة: ${originLocation.label || 'غير محدد'}
    </div>
    <div class="small" style="color:#6b7280;margin-top:2px">
      الإحداثيات: (${originLocation.lat.toFixed(4)}, ${originLocation.lng.toFixed(4)})
    </div>
  `;
}

/**
 * Find and display nearest warehouse
 */
function findAndDisplayNearestWarehouse(): void {
  if (!originLocation) return;

  let nearest: any = null;
  let minDistance = Infinity;

  // Calculate distance to all warehouses
  WAREHOUSES.forEach(warehouse => {
    if (typeof warehouse.lat === 'number' && typeof warehouse.lng === 'number') {
      const dist = MapService.calculateDistance(
        originLocation!,
        { lat: warehouse.lat, lng: warehouse.lng }
      );

      if (dist < minDistance) {
        minDistance = dist;
        nearest = { ...warehouse, distance: dist };
      }
    }
  });

  nearestWarehouse = nearest;

  // Draw route
  if (nearest) {
    drawRouteToWarehouse();
  }
}

/**
 * Draw route to warehouse
 */
async function drawRouteToWarehouse(): Promise<void> {
  if (!originLocation || !nearestWarehouse) return;

  try {
    const route = await MapService.getDirections(
      originLocation,
      { lat: nearestWarehouse.lat, lng: nearestWarehouse.lng }
    );

    if (route && route.geometry) {
      routeGeoJSON = {
        type: 'Feature',
        geometry: route.geometry,
        properties: {
          distance: route.distance || 0,
          duration: route.duration || 0
        }
      };

      const map = (mapService as any).maps.get('wepsWarehousesMap');
      if (map) {
        // Remove old layer
        if (map.getLayer('origin-warehouse-route')) {
          map.removeLayer('origin-warehouse-route');
        }
        if (map.getSource('origin-warehouse-route')) {
          map.removeSource('origin-warehouse-route');
        }

        // Add route layer
        map.addSource('origin-warehouse-route', {
          type: 'geojson',
          data: routeGeoJSON
        });

        map.addLayer({
          id: 'origin-warehouse-route',
          type: 'line',
          source: 'origin-warehouse-route',
          layout: {
            'line-cap': 'round',
            'line-join': 'round'
          },
          paint: {
            'line-color': '#00C9A7',
            'line-width': 4,
            'line-dasharray': [2, 2]
          }
        });
      }

      // Update route info display
      updateRouteDisplay(
        (route.distance || 0) / 1000, // km
        (route.duration || 0) / 60    // minutes
      );
    }
  } catch (error) {
    console.error('Error drawing route:', error);
  }
}

/**
 * Update route display
 */
function updateRouteDisplay(distanceKm: number, durationMin: number): void {
  const infoEl = document.getElementById('warehouseRouteInfo');
  if (!infoEl) return;

  infoEl.style.display = 'block';

  const distanceText = distanceKm < 1
    ? `${Math.round(distanceKm * 1000)} متر`
    : `${distanceKm.toFixed(1)} كم`;

  if (durationMin && durationMin > 0) {
    const hours = Math.floor(durationMin / 60);
    const mins = Math.round(durationMin % 60);
    const timeText = hours > 0
      ? `${hours} ساعة و ${mins} دقيقة`
      : `${mins} دقيقة`;

    infoEl.innerHTML = `
      <div style="font-weight:700;color:#00c9a7;font-size:13px">
        🚚 المسافة إلى أقرب مخزن: <strong>${distanceText}</strong>
      </div>
      <div style="margin-top:4px;font-size:12px;color:#6b7280">
        ⏱️ المدة المتوقعة: <strong>${timeText}</strong>
      </div>
      <div style="margin-top:4px;font-size:11px;color:#f58220">
        🏢 المخزن: ${nearestWarehouse.name}
      </div>
    `;
  } else {
    infoEl.innerHTML = `
      <div style="font-weight:700;color:#00c9a7;font-size:13px">
        📏 المسافة التقريبية: <strong>${distanceText}</strong>
      </div>
    `;
  }
}

/**
 * Get country code from country name (Arabic or English)
 */
function getCountryCodeFromName(countryName: string): string | null {
  const countryNameToCode: Record<string, string> = {
    // بالعربية
    'الولايات المتحدة الأمريكية': 'US',
    'الولايات المتحدة': 'US',
    'أمريكا': 'US',
    'المملكة البريطانية': 'GB',
    'بريطانيا': 'GB',
    'ألمانيا': 'DE',
    'فرنسا': 'FR',
    'إيطاليا': 'IT',
    'الصين': 'CN',
    'الإمارات العربية المتحدة': 'AE',
    'الإمارات': 'AE',
    'الهند': 'IN',
    'البرازيل': 'BR',
    'بلجيكا': 'BE',
    'الدنمارك': 'DK',
    'فنلندا': 'FI',
    'هولندا': 'NL',
    'النرويج': 'NO',
    'النمسا': 'AT',
    'البرتغال': 'PT',
    'رومانيا': 'RO',
    'تركيا': 'TR',

    // بالإنجليزية
    'United States': 'US',
    'United Kingdom': 'GB',
    'Germany': 'DE',
    'France': 'FR',
    'Italy': 'IT',
    'China': 'CN',
    'United Arab Emirates': 'AE',
    'India': 'IN',
    'Brazil': 'BR',
    'Belgium': 'BE',
    'Denmark': 'DK',
    'Finland': 'FI',
    'Netherlands': 'NL',
    'Norway': 'NO',
    'Austria': 'AT',
    'Portugal': 'PT',
    'Romania': 'RO',
    'Turkey': 'TR',
  };

  return countryNameToCode[countryName] || null;
}

/**
 * Focus map on country
 */
function focusMapOnCountry(countryIdentifier: string): void {
  let countryCode = countryIdentifier;

  // If it's a number (itemId) or name, try to find matching country
  const mondayCountry = appState.mondayCountries.find(c =>
    c.itemId?.toString() === countryIdentifier ||
    c.name === countryIdentifier
  );

  if (mondayCountry) {
    // Try to get code from country name
    const code = getCountryCodeFromName(mondayCountry.name);
    if (code) {
      countryCode = code;
    }
  }

  // Also try direct name-to-code mapping
  const codeFromName = getCountryCodeFromName(countryIdentifier);
  if (codeFromName) {
    countryCode = codeFromName;
  }

  // Get country coordinates
  const countryCoords: Record<string, [number, number]> = {
    // دول الشرق الأوسط
    'AE': [54.3651, 23.8492],    // الإمارات
    'SA': [45.0792, 23.8859],    // السعودية
    'TR': [35.2433, 38.9637],    // تركيا
    'JO': [36.2384, 30.5852],    // الأردن
    'EG': [30.8045, 26.8206],    // مصر

    // دول آسيا
    'CN': [104.1954, 35.8617],   // الصين
    'IN': [78.9629, 20.5937],    // الهند

    // دول أوروبا
    'GB': [-3.4360, 55.3781],    // بريطانيا
    'DE': [10.4515, 51.1657],    // ألمانيا
    'FR': [2.2137, 46.2276],     // فرنسا
    'IT': [12.5674, 41.8719],    // إيطاليا
    'BE': [4.4699, 50.5039],     // بلجيكا
    'NL': [5.2913, 52.1324],     // هولندا
    'DK': [9.5018, 56.2639],     // الدنمارك
    'FI': [25.7482, 61.9241],    // فنلندا
    'NO': [8.4689, 60.4720],     // النرويج
    'AT': [14.5501, 47.5162],    // النمسا
    'PT': [-8.2245, 39.3999],    // البرتغال
    'RO': [25.0085, 45.9432],    // رومانيا

    // أمريكا
    'US': [-95.7129, 37.0902],   // الولايات المتحدة
    'BR': [-51.9253, -14.2350],  // البرازيل
  };

  const coords = countryCoords[countryCode];
  if (coords) {
    mapService.flyTo('wepsWarehousesMap', { lat: coords[1], lng: coords[0] }, 4);
  }
}

/**
 * Initialize Yemen Delivery Map
 */
function initYemenDeliveryMap(): void {
  setTimeout(() => {
    const mapContainer = document.getElementById('yemenDeliveryMap');
    if (!mapContainer || mapContainer.hasChildNodes()) return;

    // Create map centered on Yemen
    const map = mapService.createMap('yemenDeliveryMap', {
      center: [48.5167, 15.3694], // Yemen center [lng, lat]
      zoom: 5,
    });

    if (!map) return;

    // Add ResizeObserver to automatically resize map when container changes
    const resizeObserver = new ResizeObserver(() => {
      map.resize();
    });
    resizeObserver.observe(mapContainer);

    // Initial resize to ensure full width and height
    setTimeout(() => {
      map.resize();
    }, 100);

    map.on('load', () => {
      // Add WEPS Sanaa branch marker (orange/special)
      mapService.addMarker('yemenDeliveryMap', {
        location: { lat: 15.342799274334238, lng: 44.199063871163936 },
        type: 'origin', // Uses orange color
        label: '<strong>فرع WEPS صنعاء</strong><br/>شارع حدة – سوق حجر – عمارة مثنى<br/>DXB-1702964',
      });

      // Add markers for other Yemen cities
      const yemenCityCoords: Record<string, [number, number]> = {
        'عدن': [45.0187, 12.7855],
        'لحج': [44.3212, 13.3456],
        'الضالع': [44.4251, 13.6984],
        'أبين': [45.4167, 13.6333],
        'شبوة': [47.1333, 14.5500],
        'حضرموت': [49.1134, 15.8526],
        'المهرة': [52.1833, 15.9167],
        'تعز المدينة': [44.0178, 13.5793],
        'الحديدة': [42.9494, 14.7974],
        'إب': [44.1667, 13.9667],
        'عمران': [43.7500, 16.0000],
        'ذمار': [44.4000, 14.5500],
        'المحويت': [43.8167, 15.4167],
        'صعدة': [43.7631, 16.9456],
        'البيضاء': [45.5667, 14.0333],
        'تعز الحوبان': [43.9500, 13.5500],
        'ريمة': [43.8500, 15.2500],
        'حجة': [43.3000, 15.8500],
        'مأرب': [45.3000, 15.4500],
      };

      // Add city markers
      Object.entries(yemenCityCoords).forEach(([cityName, coords]) => {
        mapService.addMarker('yemenDeliveryMap', {
          location: { lat: coords[1], lng: coords[0] },
          type: 'destination', // Uses mint color
          label: cityName,
        });
      });

      // Add click event to select location
      map.on('click', (e: any) => {
        const { lng, lat } = e.lngLat;
        const locationInput = document.getElementById('selectedDeliveryLocation') as HTMLInputElement;
        if (locationInput) {
          locationInput.value = `${lat},${lng}`;
        }

        // Reverse geocode to get address
        MapService.reverseGeocode({ lat, lng }).then(address => {
          if (address) {
            toast.success('تم اختيار الموقع', `الموقع: ${address}`);
          }
        }).catch(() => {
          toast.success('تم اختيار الموقع', `الإحداثيات: ${lat.toFixed(4)}, ${lng.toFixed(4)}`);
        });
      });
    });
  }, 200);
}

/**
 * Setup all event listeners
 */
function setupEventListeners(): void {
  // Mode toggle: Quick / Full
  const btnQuick = document.getElementById('btnQuick');
  const btnFull = document.getElementById('btnFull');
  const toFull = document.getElementById('toFull');
  const quickToFullBtn = document.getElementById('quickToFullBtn');
  const quickCalc = document.getElementById('quickCalc');

  if (btnQuick) {
    btnQuick.addEventListener('click', () => switchMode('quick'));
  }
  if (btnFull) {
    btnFull.addEventListener('click', () => switchMode('full'));
  }
  if (toFull) {
    toFull.addEventListener('click', () => switchMode('full'));
  }
  if (quickToFullBtn) {
    quickToFullBtn.addEventListener('click', () => switchMode('full'));
  }
  if (quickCalc) {
    quickCalc.addEventListener('click', handleQuickCalculate);
  }

  // Step header clicks
  document.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    const stepHeader = target.closest('.step-header-btn') as HTMLButtonElement;
    if (stepHeader) {
      const stepBlock = stepHeader.closest('.step-block') as HTMLElement;
      const stepNumber = parseInt(stepBlock.dataset.step || '1');
      stepManager.goToStep(stepNumber);

      // Initialize maps when opening specific steps
      if (stepNumber === 2) {
        setTimeout(() => initWepsWarehousesMap(), 300);
      }
      if (stepNumber === 3) {
        setTimeout(() => initYemenDeliveryMap(), 300);
      }
    }
  });

  // Calculate button
  const calculateBtn = document.getElementById('calculateBtn');
  if (calculateBtn) {
    calculateBtn.addEventListener('click', handleCalculate);
  }

  // Reset button
  const resetBtn = document.getElementById('resetBtn');
  if (resetBtn) {
    resetBtn.addEventListener('click', handleReset);
  }

  // File upload
  const fileInput = document.getElementById('invoiceFileInput') as HTMLInputElement;
  if (fileInput) {
    fileInput.addEventListener('change', handleFileUpload);
  }

  // Customer type change
  const customerTypeSelect = document.getElementById('customerType') as HTMLSelectElement;
  if (customerTypeSelect) {
    customerTypeSelect.addEventListener('change', handleCustomerTypeChange);
  }

  // Destination city change
  const destCitySelect = document.getElementById('destCity') as HTMLSelectElement;
  if (destCitySelect) {
    destCitySelect.addEventListener('change', handleDestinationChange);
  }

  // Product type change
  const productTypeSelect = document.getElementById('productType') as HTMLSelectElement;
  if (productTypeSelect) {
    productTypeSelect.addEventListener('change', handleProductTypeChange);
  }

  // Service type change - auto switch between parcels/CBM
  const serviceTypeSelect = document.getElementById('serviceType') as HTMLSelectElement;
  if (serviceTypeSelect) {
    serviceTypeSelect.addEventListener('change', handleServiceTypeChange);
  }

  // Shipment state change
  const shipmentStateSelect = document.getElementById('shipmentState') as HTMLSelectElement;
  if (shipmentStateSelect) {
    shipmentStateSelect.addEventListener('change', handleShipmentStateChange);
  }

  // Chat widget
  const chatOpenBtn = document.getElementById('chatOpenBtn');
  const chatCloseBtn = document.getElementById('chatCloseBtn');
  const chatOverlay = document.getElementById('chatOverlay');
  const chatPanel = document.getElementById('chatPanel');

  if (chatOpenBtn) {
    chatOpenBtn.addEventListener('click', () => {
      chatPanel?.classList.add('open');
      chatOverlay?.classList.add('open');
    });
  }

  if (chatCloseBtn) {
    chatCloseBtn.addEventListener('click', () => {
      chatPanel?.classList.remove('open');
      chatOverlay?.classList.remove('open');
    });
  }

  if (chatOverlay) {
    chatOverlay.addEventListener('click', () => {
      chatPanel?.classList.remove('open');
      chatOverlay?.classList.remove('open');
    });
  }

  // Chat phone input
  const chatPhoneInput = document.getElementById('chatPhone') as HTMLInputElement;
  if (chatPhoneInput) {
    chatPhoneInput.addEventListener('input', handleChatPhoneInput);
  }

  // Chat reason change
  const chatReasonSelect = document.getElementById('chatReason') as HTMLSelectElement;
  if (chatReasonSelect) {
    chatReasonSelect.addEventListener('change', handleChatReasonChange);
  }

  // Chat send button
  const chatSendBtn = document.getElementById('chatSendBtn');
  if (chatSendBtn) {
    chatSendBtn.addEventListener('click', handleChatSend);
  }

  // Add parcel button
  const addParcelBtn = document.getElementById('addParcel');
  if (addParcelBtn) {
    addParcelBtn.addEventListener('click', handleAddParcel);
  }

  // Add CBM button
  const addCbmBtn = document.getElementById('addCbmBtn');
  if (addCbmBtn) {
    addCbmBtn.addEventListener('click', function () {
      addNewCBMItem();
      // Animation feedback
      this.style.transform = 'scale(0.95)';
      setTimeout(() => {
        this.style.transform = 'scale(1)';
      }, 100);
    });

    // Add hover effect
    addCbmBtn.addEventListener('mouseenter', function () {
      this.style.transform = 'translateY(-2px)';
      this.style.boxShadow = '0 6px 16px rgba(0, 201, 167, 0.4)';
    });
    addCbmBtn.addEventListener('mouseleave', function () {
      this.style.transform = 'translateY(0)';
      this.style.boxShadow = '0 4px 12px rgba(0, 201, 167, 0.3)';
    });
  }

  // Help toggle
  const helpToggle = document.getElementById('helpToggle');
  const helpPopup = document.getElementById('helpPopup');

  if (helpToggle && helpPopup) {
    helpToggle.addEventListener('click', () => {
      helpPopup.classList.toggle('open');
    });
  }

  // Country selection change - focus map on selected country
  const originCountrySelect = document.getElementById('originCountry') as HTMLSelectElement;
  if (originCountrySelect) {
    originCountrySelect.addEventListener('change', (e) => {
      const countryCode = (e.target as HTMLSelectElement).value;
      if (countryCode) {
        focusMapOnCountry(countryCode);
      }
    });
  }

  // GPS location button
  const useMyLocationBtn = document.getElementById('useMyLocationBtn');
  if (useMyLocationBtn) {
    useMyLocationBtn.addEventListener('click', () => {
      if (!navigator.geolocation) {
        toast.error('خطأ', 'المتصفح لا يدعم تحديد الموقع');
        return;
      }

      useMyLocationBtn.innerText = 'جاري التحديد...';
      useMyLocationBtn.disabled = true;

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          setOriginLocation(longitude, latitude, 'موقفي الحالي');
          useMyLocationBtn.innerText = '📍 موقعي';
          useMyLocationBtn.disabled = false;
        },
        (error) => {
          toast.error('خطأ', 'تعذر تحديد موقعك. يرجى السماح بالوصول للموقع.');
          useMyLocationBtn.innerText = '📍 موقعي';
          useMyLocationBtn.disabled = false;
        }
      );
    });
  }
}

/**
 * Switch between Quick and Full modes
 */
function switchMode(mode: 'quick' | 'full'): void {
  appState.mode = mode;
  const quickForm = document.getElementById('quickForm');
  const fullForm = document.getElementById('fullForm');
  const btnQuick = document.getElementById('btnQuick');
  const btnFull = document.getElementById('btnFull');

  if (mode === 'quick') {
    quickForm?.style.setProperty('display', 'block');
    fullForm?.style.setProperty('display', 'none');
    quickForm?.setAttribute('aria-hidden', 'false');
    fullForm?.setAttribute('aria-hidden', 'true');
    btnQuick?.setAttribute('aria-pressed', 'true');
    btnFull?.setAttribute('aria-pressed', 'false');
  } else {
    quickForm?.style.setProperty('display', 'none');
    fullForm?.style.setProperty('display', 'block');
    quickForm?.setAttribute('aria-hidden', 'true');
    fullForm?.setAttribute('aria-hidden', 'false');
    btnQuick?.setAttribute('aria-pressed', 'false');
    btnFull?.setAttribute('aria-pressed', 'true');
  }
}

/**
 * Handle quick mode calculation
 */
function handleQuickCalculate(): void {
  const quickOrigin = document.getElementById('quickOrigin') as HTMLSelectElement;
  const quickDest = document.getElementById('quickDest') as HTMLSelectElement;
  const quickWeight = document.getElementById('quickWeight') as HTMLInputElement;
  const quickResultCard = document.getElementById('quickResultCard');
  const quickResultBody = document.getElementById('quickResultBody');

  if (!quickOrigin || !quickDest || !quickWeight || !quickResultBody || !quickResultCard) return;

  const originCode = quickOrigin.value;
  const destCity = quickDest.value;
  const weight = parseFloat(quickWeight.value) || 10;

  if (!originCode || !destCity) {
    toast.error('خطأ', 'يرجى اختيار دولة المنشأ والوجهة');
    return;
  }

  const country = COUNTRIES.find(c => c.code === originCode);
  const originCountry = country ? country.nameAr : originCode;

  // Create minimal form data for quick calculation
  const formData = {
    customer: { name: '', phone: '', type: 'individual' as const, companyName: '' },
    origin: { country: country || { code: originCode, name: '', nameAr: originCountry, region: 'asia' as const } },
    destination: { city: destCity as YemenCity },
    product: { type: 'electronics' as const, category: 'هواتف ذكية', value: 100, description: '' },
    parcels: [{ length: 30, width: 20, height: 15, weight, quantity: 1 }],
    service: appState.selectedService as any,  // استخدام appState.selectedService بدلاً من قيمة ثابتة
    valueAddedServices: [] as any[],
    status: 'ready' as const,
  };

  try {
    // القيم الافتراضية للحساب السريع
    const quickMondayData = {
      airRatePerKg: 8.5,
      profitMarginPerKg: 2.5,
      cbmRate: 180,
      productMultiplier: 1,
      routeMultiplier: 1,
    };

    const result = ShippingCalculator.calculateShipment(formData, 'WEPS_EXPRESS_YEMEN', quickMondayData);
    const allServices = ShippingCalculator.compareAllAvailableServices(formData);

    let html = `<p><strong>التكلفة التقريبية (ويبس اكسبريس):</strong> $${result.totalCost.toFixed(2)}</p>`;
    html += `<p>مدة التسليم: ${result.duration.minDays} - ${result.duration.maxDays} يوم</p>`;

    if (allServices.length > 1) {
      html += '<p style="margin-top:8px"><strong>خيارات أخرى:</strong></p><ul style="margin:4px 0;padding-right:20px;font-size:12px">';
      allServices.slice(0, 3).forEach((s: ServiceComparison) => {
        html += `<li>${SERVICE_TYPES[s.service as keyof typeof SERVICE_TYPES]?.nameAr || s.service}: ~$${s.cost.toFixed(2)}</li>`;
      });
      html += '</ul>';
    }

    html += '<p class="small" style="margin-top:8px">للحصول على تكلفة دقيقة وتفاصيل كاملة، انتقل للوضع الكامل.</p>';

    quickResultBody.innerHTML = html;
    quickResultCard.style.display = 'block';
    toast.success('تم', 'تم حساب التكلفة التقريبية');
  } catch (error) {
    console.error('Quick calc error:', error);
    toast.error('خطأ', 'فشل في حساب التكلفة');
  }
}

/**
 * Handle calculate button click
 */
async function handleCalculate(): Promise<void> {
  // Validate all steps
  if (!stepManager.validateAll()) {
    toast.error('خطأ', 'يرجى ملء جميع الحقول المطلوبة');
    return;
  }

  // Get form data
  const formData = collectFormData();

  // Store formData globally for access in calculator
  (window as any).currentFormData = formData;

  try {
    appState.isCalculating = true;
    document.getElementById('calculateBtn')!.textContent = 'جاري الحساب...';

    // Get route multiplier for the selected service from Monday route board
    const routeMultipliers = getCachedRouteMultipliers();
    const serviceRouteMultiplier = routeMultipliers[formData.service] || 1;

    // Get customs data (exchange rates and tax rates)
    const customsExchangeRates = getCachedCustomsExchangeRates();
    const commodities = getCachedCommodities();

    // Prepare Monday data for the new calculator
    const mondayDataForCalculator = {
      // للحسابات الجوية
      airRatePerKg: formData.mondayData?.baseRate || 8.5,
      profitMarginPerKg: formData.mondayData?.profitMarginPerKg || 2.5,

      // للحسابات البحرية
      cbmRate: formData.mondayData?.pricePerCBM || 180,

      // المضاعفات المشتركة
      productMultiplier: formData.mondayData?.productMultiplier || 1,
      routeMultiplier: serviceRouteMultiplier, // ✅ استخدام مضاعف المسار من الخدمة (Monday board 18399149397)

      // بيانات الجمارك
      exchangeRates: customsExchangeRates,
      taxRates: commodities,
    };

    console.log('🧮 [Calculation] Starting with Monday data:', mondayDataForCalculator);
    console.log(`📍 [Route] Using route multiplier ${serviceRouteMultiplier} for service: ${formData.service}`);
    
    if (customsExchangeRates) {
      console.log('🏛️ [Customs] Exchange rates loaded:', customsExchangeRates);
    } else {
      console.warn('⚠️ [Customs] No exchange rates available, customs calculation will be skipped');
    }
    
    if (commodities && commodities.length > 0) {
      console.log(`🏛️ [Customs] Loaded ${commodities.length} commodities with tax rates`);
    } else {
      console.warn('⚠️ [Customs] No commodities data available, customs calculation will be skipped');
    }

    // Calculate shipping with the correct parameters
    const result = ShippingCalculator.calculateShipment(
      formData,
      formData.service,
      mondayDataForCalculator
    );

    // إضافة تفاصيل الشحنة للتقرير
    result.shipmentDetails = {
      weight: formData.totalWeight,
      volume: formData.shipmentType === 'cbm' ? formData.totalCBM : 0,
      parcelCount: formData.parcels.length,
      origin: formData.origin.country?.name || 'N/A',
      destination: formData.destination.city,
      productType: formData.product.type,
      productValue: formData.product.value,
    };

    // إضافة بيانات الجمارك
    if (result.breakdown.customsBreakdown) {
      result.customsData = {
        cifValue: formData.product.value,
        exchangeRates: mondayDataForCalculator.exchangeRates,
        province: formData.destination.city,
        region: (result.breakdown.customsBreakdown as any).isNorthernProvince ? 'north' : 'south',
      };
    }

    // Render results
    resultsRenderer.renderResults(result, 'resultsArea');

    // Show comparison table
    if (result.allServices) {
      const comparisonContainer = document.getElementById('comparisonWrap');
      if (comparisonContainer) {
        resultsRenderer.renderComparison(result.allServices, 'comparisonWrap');
      }
    }

    toast.success('تم الحساب', 'تم حساب تكلفة الشحن بنجاح');

    // Show download buttons
    const downloadBtn = document.getElementById('downloadOfferBtnHTML');
    if (downloadBtn) {
      downloadBtn.style.display = 'inline-flex';
      downloadBtn.addEventListener('click', () => {
        resultsRenderer.downloadAsHTML(result, {
          weight: formData.totalWeight,
          value: formData.product.value,
          origin: formData.origin.country?.name || 'N/A',
          destination: formData.destination.city,
        });
      });
    }

  } catch (error) {
    console.error('Calculation error:', error);
    toast.error('خطأ', 'فشل في حساب التكلفة');
  } finally {
    appState.isCalculating = false;
    document.getElementById('calculateBtn')!.textContent = 'اعرف كم بتكوفك الشحنة بذكاء مع Weps';
    // Clear stored formData
    delete (window as any).currentFormData;
  }
}

/**
 * Collect all form data
 */
function collectFormData(): any {
  // تحديد نوع البضاعة بناءً على نوع الخدمة
  const serviceType = (document.getElementById('serviceType') as HTMLSelectElement)?.value;
  const shipmentType = serviceType === 'SEA_CBM_VIA_UAE_TRUCK_YEMEN' ? 'cbm' : 'parcels';

  const parcels: any[] = [];
  let totalCBM = 0;
  let totalWeight = 0;
  let cbmItems: { weight: number; index: number }[] = []; // تعريف في النطاق الأوسع

  if (shipmentType === 'parcels') {
    // جمع بيانات الطرود
    document.querySelectorAll('.parcel').forEach(parcelEl => {
      const length = parseFloat((parcelEl.querySelector('.p-length') as HTMLInputElement)?.value || '0');
      const width = parseFloat((parcelEl.querySelector('.p-width') as HTMLInputElement)?.value || '0');
      const height = parseFloat((parcelEl.querySelector('.p-height') as HTMLInputElement)?.value || '0');
      const weight = parseFloat((parcelEl.querySelector('.p-weight') as HTMLInputElement)?.value || '0');

      if (length && width && height && weight) {
        // حساب الوزن الحجمي
        const volumetricWeight = (length * width * height) / 5000;
        const chargeableWeight = Math.max(weight, volumetricWeight);

        parcels.push({
          length,
          width,
          height,
          weight: chargeableWeight, // استخدام الوزن القابل للشحن
          quantity: 1
        });

        totalWeight += chargeableWeight;
        totalCBM += (length * width * height) / 1000000; // تحويل إلى CBM
      }
    });
  } else {
    // جمع بيانات CBMs المتعددة - للتسعير الفرد الأكثر دقة
    // Note: سيتم استخدام cbmItems في calculator.ts لحساب رسوم الكثافة لكل CBM
    cbmItems = [];
    let totalCBMWeight = 0;

    // التحقق من وجود منطقة CBMs
    const cbmItemsArea = document.getElementById('cbmItemsArea');
    if (!cbmItemsArea || cbmItemsArea.children.length === 0) {
      console.warn('⚠️ [Form] No CBM items found, using single CBM calculation');
      // Fallback: معالجة كـ CBM واحد
      const totalWeight = parseFloat((document.getElementById('totalWeight') as HTMLInputElement)?.value || '0');
      const totalCBMCount = parseFloat((document.getElementById('totalCBM') as HTMLInputElement)?.value || '1');
      totalCBMWeight = totalWeight;
      totalCBM = totalCBMCount;
      cbmItems = [{
        weight: totalWeight / totalCBMCount,
        index: 1
      }];
    } else {
      document.querySelectorAll('#cbmItemsArea .cbm-item').forEach((cbmItem, index) => {
        const weightInput = cbmItem.querySelector('.cbm-weight-input') as HTMLInputElement;
        const weight = parseFloat(weightInput?.value || '167');

        cbmItems.push({
          weight,
          index: index + 1
        });

        totalCBMWeight += weight;
      });

      totalCBM = cbmItems.length; // عدد CBMs
      totalWeight = totalCBMWeight;

      console.log(`✅ [Form] Collected ${cbmItems.length} CBM items with total weight: ${totalCBMWeight} kg`);
    }

    // إنشاء طرد واحد يمثل CBMs الكلي للحساب
    parcels.push({
      length: 100,
      width: 100,
      height: 100,
      weight: totalWeight / totalCBM, // متوسط الوزن لكل CBM
      quantity: totalCBM,
    });

    // تخزين بيانات CBMs الفردية للاستخدام في الحساب
    // Note: سيتم استخدام cbmItems مباشرة في السطر 1794
  }

  const valueAddedServices: any[] = [];
  document.querySelectorAll('input[name="vasOption"]:checked').forEach(el => {
    const input = el as HTMLInputElement;
    valueAddedServices.push({
      type: input.value,
      cost: parseFloat(input.dataset.cost || '0'),
      percentage: parseFloat(input.dataset.percentage || '0'),
      days: parseInt(input.dataset.days || '0'),
    });
  });

  // جلب بيانات Monday.com
  const selectedCountryIdentifier = (document.getElementById('originCountry') as HTMLSelectElement)?.value;
  const countryData = appState.mondayCountries.find(c =>
    c.itemId?.toString() === selectedCountryIdentifier ||
    c.name === selectedCountryIdentifier
  );

  const selectedProductId = (document.getElementById('productType') as HTMLSelectElement)?.value;
  const productData = appState.mondayProducts.find(p => p.itemId.toString() === selectedProductId);

  // العثور على الدولة المناسبة
  let country = COUNTRIES.find(c => c.code === selectedCountryIdentifier);
  if (!country && countryData) {
    // البحث بالاسم إذا لم يتم العثور بالكود
    country = COUNTRIES.find(c => c.nameAr === countryData.name || c.name === countryData.name);
  }
  // استخدام أول دولة كـ fallback إذا لم يتم العثور على الدولة
  if (!country) {
    country = COUNTRIES[0];
    console.warn('Country not found, using fallback:', country);
  }

  // اختيار CBM Rate المناسب بناءً على المدينة المختارة
  const destCity = (document.getElementById('destCity') as HTMLSelectElement)?.value;
  const appropriateCBMRate = getAppropriateCBMRate(
    destCity,
    countryData?.cbmRateSouth,
    countryData?.cbmRateNorth
  );

  return {
    customer: {
      name: (document.getElementById('customerName') as HTMLInputElement).value,
      phone: (document.getElementById('customerPhone') as HTMLInputElement).value,
      type: (document.getElementById('customerType') as HTMLSelectElement).value,
      companyName: (document.getElementById('companyName') as HTMLInputElement)?.value || '',
    },
    origin: {
      country: country,
    },
    destination: {
      city: (document.getElementById('destCity') as HTMLSelectElement).value as any,
    },
    product: {
      type: productData?.name || '',
      category: (() => {
        const selectedCategoryId = (document.getElementById('productCategory') as HTMLSelectElement)?.value;
        const categoryData = productData?.categories.find(c =>
          c.subitemId?.toString() === selectedCategoryId || c.name === selectedCategoryId
        );
        return categoryData?.name || '';
      })(),
      categoryId: (document.getElementById('productType') as HTMLSelectElement)?.value,
      value: parseFloat((document.getElementById('itemValue') as HTMLInputElement).value),
      description: (document.getElementById('productDesc') as HTMLTextAreaElement).value,
    },
    parcels,
    service: (document.getElementById('serviceType') as HTMLSelectElement).value,
    valueAddedServices,
    status: (document.getElementById('shipmentState') as HTMLSelectElement).value,
    // Monday.com data for new calculation logic
    mondayData: {
      countryName: countryData?.name || '',
      // استخدام البيانات الجديدة من Monday.com
      baseRate: countryData?.airRatePerKg || countryData?.kgRate || 8.5,  // ✅ سعر الجوي من numeric_mkv5cjz4
      pricePerCBM: appropriateCBMRate || 180,  // ✅ سعر CBM المناسب حسب المحافظة (جنوبية: numeric_mm0gmrys أو شمالية: numeric_mm0g8rk7)
      productMultiplier: productData?.productMultiplier || 1,
      routeMultiplier: countryData?.routeMultiplier || 1,
      profitMarginPerKg: 2.5,  // ✅ هامش الربح الافتراضي
      // القيم القديمة للتوافق
      kgRate: countryData?.kgRate || 0,
      cbmRate: appropriateCBMRate,
    },
    // بيانات إضافية للشحن البحري
    shipmentType,
    totalCBM,
    totalWeight,
    cbmItems: shipmentType === 'cbm' ? cbmItems : undefined, // بيانات CBMs الفردية
  };
}

/**
 * Handle file upload
 */
async function handleFileUpload(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement;
  const files = input.files;

  if (!files || files.length === 0) return;

  const file = files[0];
  const validation = FileService.validateFile(file);

  if (!validation.valid) {
    toast.error('خطأ', validation.error || 'ملف غير صالح');
    return;
  }

  const progressEl = document.getElementById('fileUploadProgress');
  const progressBarFill = document.getElementById('progressBarFill');

  try {
    progressEl?.classList.add('active');

    const result = await FileService.uploadWithProgress(file, (progress) => {
      if (progressBarFill) {
        progressBarFill.style.width = `${progress}%`;
      }
    });

    // Fill form with parsed data
    if (result.customer?.name) {
      (document.getElementById('customerName') as HTMLInputElement).value = result.customer.name;
    }
    if (result.customer?.phone) {
      (document.getElementById('customerPhone') as HTMLInputElement).value = result.customer.phone;
    }
    if (result.product?.value) {
      (document.getElementById('itemValue') as HTMLInputElement).value = result.product.value.toString();
    }
    if (result.product?.description) {
      (document.getElementById('productDesc') as HTMLTextAreaElement).value = result.product.description;
    }

    toast.success('تم بنجاح', 'تم تحليل الملف وملء البيانات');

  } catch (error) {
    console.error('File upload error:', error);
    toast.error('خطأ', 'فشل في تحليل الملف');
  } finally {
    progressEl?.classList.remove('active');
  }
}

/**
 * Handle customer type change
 */
function handleCustomerTypeChange(e: Event): void {
  const select = e.target as HTMLSelectElement;
  const companyField = document.getElementById('companyNameField');

  const needsCompany = ['industrial_company', 'commercial', 'logistics_company', 'international_supplier', 'ecommerce_owner', 'wholesaler', 'tech_company'].includes(select.value);

  if (companyField) {
    companyField.style.display = needsCompany ? 'block' : 'none';
    const input = companyField.querySelector('input') as HTMLInputElement;
    if (input) {
      input.required = needsCompany;
    }
  }
}

/**
 * Handle destination change
 */
function handleDestinationChange(e: Event): void {
  const select = e.target as HTMLSelectElement;
  const selectedCity = select.value as YemenCity;

  const sanaaBranchCard = document.getElementById('sanaaBranchCard');
  const isSanaa = selectedCity === 'صنعاء';

  if (sanaaBranchCard) {
    sanaaBranchCard.style.display = isSanaa ? 'block' : 'none';
  }

  // Update hidden input
  const cityInput = document.getElementById('selectedDeliveryCity') as HTMLInputElement;
  if (cityInput) {
    cityInput.value = selectedCity;
  }

  // Fly to city on Yemen map if map exists
  const cityCoords: Record<string, [number, number]> = {
    'صنعاء': [44.2066, 15.3547],
    'عدن': [45.0187, 12.7855],
    'تعز المدينة': [44.0178, 13.5793],
    'الحديدة': [42.9494, 14.7974],
    'إب': [44.1667, 13.9667],
    'حضرموت': [49.1134, 15.8526],
    'تعز الحوبان': [43.9500, 13.5500],
    'مأرب': [45.3000, 15.4500],
    'ذمار': [44.4000, 14.5500],
    'عمران': [43.7500, 16.0000],
    'البيضاء': [45.5667, 14.0333],
    'حجة': [43.3000, 15.8500],
    'ريمة': [43.8500, 15.2500],
    'صعدة': [43.7631, 16.9456],
    'المحويت': [43.8167, 15.4167],
    'لحج': [44.3212, 13.3456],
    'أبين': [45.4167, 13.6333],
    'الضالع': [44.4251, 13.6984],
    'شبوة': [47.1333, 14.5500],
    'المهرة': [52.1833, 15.9167],
  };

  if (cityCoords[selectedCity]) {
    const map = mapService.maps.get('yemenDeliveryMap');
    if (map) {
      map.flyTo({
        center: cityCoords[selectedCity],
        zoom: 10,
        essential: true,
      });
    }
  }

  if (isSanaa) {
    toast.success('فرع صنعاء', 'الاستلام من فرع WEPS صنعاء - شارع حدة');
  }
}

/**
 * Handle product type change
 */
function handleProductTypeChange(e: Event): void {
  const select = e.target as HTMLSelectElement;
  const categorySelect = document.getElementById('productCategory') as HTMLSelectElement;

  if (!categorySelect) return;

  // Clear existing options
  categorySelect.innerHTML = '<option value="">-- اختر الفئة --</option>';

  // Find selected product from Monday data
  const selectedProduct = appState.mondayProducts.find(
    (p) => p.itemId.toString() === select.value
  );

  if (selectedProduct && selectedProduct.categories.length > 0) {
    selectedProduct.categories.forEach((cat) => {
      const option = document.createElement('option');
      option.value = cat.subitemId?.toString() || cat.name;
      option.textContent = cat.name;
      categorySelect.appendChild(option);
    });
    categorySelect.disabled = false;
  } else {
    categorySelect.disabled = true;
  }
}

/**
 * Handle service type change - auto-switch between parcels and CBM
 */
function handleServiceTypeChange(e: Event): void {
  const select = e.target as HTMLSelectElement;
  const serviceType = select.value;

  // تحديث appState بالخدمة المختارة
  appState.selectedService = serviceType as any;

  // تحديد نوع البضاعة بناءً على نوع الخدمة
  const isSeaService = serviceType === 'SEA_CBM_VIA_UAE_TRUCK_YEMEN';

  const parcelsFields = document.getElementById('parcelsFields');
  const cbmFields = document.getElementById('cbmFields');

  if (isSeaService) {
    // إظهار حقول CBM وإخفاء حقول الطرود للشحن البحري
    if (parcelsFields) parcelsFields.style.display = 'none';
    if (cbmFields) {
      cbmFields.style.display = 'block';
      // إضافة CBM أولي إذا لم يكن موجوداً
      initializeFirstCBM();
    }

    toast.info('تم التغيير', 'تم اختيار الشحن البحري - يرجى إدخال عدد CBM والأوزان');
  } else {
    // إظهار حقول الطرود وإخفاء حقول CBM للشحن الجوي
    if (parcelsFields) parcelsFields.style.display = 'block';
    if (cbmFields) cbmFields.style.display = 'none';

    const serviceName = serviceType === 'WEPS_EXPRESS_YEMEN' ? 'ويبس إكسبريس' : 'جو اقتصادي';
    toast.info('تم التغيير', `تم اختيار ${serviceName} - يرجى إدخال عدد الطرود والأبعاد`);
  }
}

/**
 * Handle shipment state change
 */
function handleShipmentStateChange(e: Event): void {
  const select = e.target as HTMLSelectElement;
  const notReadyBlock = document.getElementById('notReadyBlock');
  const readyBlock = document.getElementById('readyBlock');

  if (select.value === 'not_ready') {
    notReadyBlock!.style.display = 'block';
    readyBlock!.style.display = 'none';
  } else {
    notReadyBlock!.style.display = 'none';
    readyBlock!.style.display = 'block';
  }
}

/**
 * Handle chat phone input
 */
function handleChatPhoneInput(e: Event): void {
  const input = e.target as HTMLInputElement;
  const flagElement = document.getElementById('chatPhoneFlag');

  if (flagElement && input.value.length >= 3) {
    const { flag } = chatService.detectCountry(input.value);
    flagElement.textContent = flag;
  }
}

/**
 * Handle chat reason change
 */
function handleChatReasonChange(e: Event): void {
  const select = e.target as HTMLSelectElement;
  const subReasonDiv = document.getElementById('chatSubReason');

  if (!subReasonDiv) return;

  if (select.value) {
    const subReasons = ChatService.getSubReasons(select.value as any);

    subReasonDiv.innerHTML = '<span style="font-size:12px;color:var(--weps-muted)">اختر الموضوع بالتحديد:</span>';

    subReasons.forEach(reason => {
      const label = document.createElement('label');
      label.style.display = 'flex';
      label.style.alignItems = 'flex-start';
      label.style.gap = '8px';
      label.style.fontSize = '13px';
      label.style.marginBottom = '8px';

      const radio = document.createElement('input');
      radio.type = 'radio';
      radio.name = 'chatSub';
      radio.value = reason;

      label.appendChild(radio);
      label.appendChild(document.createTextNode(reason));
      subReasonDiv.appendChild(label);
    });

    subReasonDiv.classList.add('active');
  } else {
    subReasonDiv.classList.remove('active');
    subReasonDiv.innerHTML = '';
  }
}

/**
 * Handle chat send
 */
async function handleChatSend(): Promise<void> {
  const name = (document.getElementById('chatName') as HTMLInputElement).value;
  const phone = (document.getElementById('chatPhone') as HTMLInputElement).value;
  const reason = (document.getElementById('chatReason') as HTMLSelectElement).value;
  const notes = (document.getElementById('chatNotes') as HTMLTextAreaElement).value;

  if (!name || !phone || !reason) {
    toast.error('خطأ', 'يرجى ملء جميع الحقول المطلوبة');
    return;
  }

  chatService.updateCustomerInfo(name, phone);
  chatService.updateReason(reason as any);
  chatService.updateNotes(notes);

  const success = await chatService.submitToWhatsApp();

  if (success) {
    toast.success('تم', 'جاري تحويلك إلى واتساب');
    (document.getElementById('chatPanel') as HTMLElement).classList.remove('open');
    (document.getElementById('chatOverlay') as HTMLElement).classList.remove('open');
  }
}

/**
 * Handle add parcel
 */
function handleAddParcel(): void {
  const parcelsArea = document.getElementById('parcelsArea');
  if (!parcelsArea) return;

  const newParcel = document.createElement('div');
  newParcel.className = 'parcel';
  newParcel.innerHTML = `
    <div class="parcel-field"><label>L (سم)</label><input class="p-length" type="number" placeholder="50" required /></div>
    <div class="parcel-field"><label>W (سم)</label><input class="p-width" type="number" placeholder="40" required /></div>
    <div class="parcel-field"><label>H (سم)</label><input class="p-height" type="number" placeholder="30" required /></div>
    <div class="parcel-field"><label>KG</label><input class="p-weight" type="number" placeholder="12.5" required /></div>
    <button type="button" class="remove-parcel" style="background:#ef4444;color:#fff;border:none;padding:4px 8px;border-radius:4px;cursor:pointer">✕</button>
  `;

  parcelsArea.appendChild(newParcel);

  // Add remove functionality
  const removeBtn = newParcel.querySelector('.remove-parcel') as HTMLButtonElement;
  if (removeBtn) {
    removeBtn.addEventListener('click', () => newParcel.remove());
  }
}

/**
 * Initialize first CBM when switching to CBM mode
 */
function initializeFirstCBM(): void {
  const cbmItemsArea = document.getElementById('cbmItemsArea');
  if (cbmItemsArea && cbmItemsArea.children.length === 0) {
    addNewCBMItem();
  }
}

/**
 * Add a new CBM item with its own weight input
 */
function addNewCBMItem(): void {
  const cbmItemsArea = document.getElementById('cbmItemsArea');
  if (!cbmItemsArea) return;

  const cbmIndex = cbmItemsArea.children.length + 1;
  const cbmItem = document.createElement('div');
  cbmItem.className = 'cbm-item';
  cbmItem.style.cssText = 'display:flex;gap:8px;align-items:flex-start;margin-bottom:12px;padding:12px;background:linear-gradient(135deg,#f9fafb 0%,#ffffff 100%);border-radius:10px;border:2px solid rgba(11,18,32,0.08);transition:all 0.3s';

  cbmItem.innerHTML = `
    <div style="flex:1">
      <label style="font-size:13px;font-weight:700;color:var(--weps-navy);margin-bottom:6px;display:block">CBM #${cbmIndex} - الوزن (كجم) <span style="color:var(--weps-orange)">*</span></label>
      <input 
        type="number" 
        class="cbm-weight-input" 
        data-cbm-index="${cbmIndex}"
        min="1" 
        step="1" 
        value="167" 
        required
        style="width:100%;padding:10px 12px;border:2px solid #e0e0e0;border-radius:8px;font-size:14px;font-family:\"Cairo\",sans-serif;transition:all 0.3s;background:#fff"
        placeholder="الوزن بالكجم"
      />
      <small style="color:#d32f2f;font-size:11px;display:block;margin-top:6px">إذا كان أكثر من 350 كجم، ستُضاف رسوم 10%</small>
    </div>
    <button 
      type="button" 
      class="remove-cbm-btn" 
      data-cbm-index="${cbmIndex}"
      style="background:linear-gradient(135deg,#ef4444,#dc2626);color:#fff;border:none;padding:8px 12px;border-radius:8px;cursor:pointer;font-size:16px;height:fit-content;margin-top:30px;transition:all 0.3s;box-shadow:0 2px 8px rgba(239,68,68,0.3)"
      title="حذف هذا CBM"
    >✕</button>
  `;

  cbmItemsArea.appendChild(cbmItem);

  // Add remove functionality
  const removeBtn = cbmItem.querySelector('.remove-cbm-btn') as HTMLButtonElement;
  removeBtn.addEventListener('click', () => {
    if (cbmItemsArea.children.length > 1) {
      cbmItem.remove();
      updateCBMNumbers();
      updateCBMSummary();
    } else {
      toast.warning('تنبيه', 'يجب أن يكون هناك CBM واحد على الأقل');
    }
  });

  // Add change listener for weight input
  const weightInput = cbmItem.querySelector('.cbm-weight-input') as HTMLInputElement;
  weightInput.addEventListener('input', updateCBMSummary);

  // Add focus effect
  weightInput.addEventListener('focus', function () {
    this.style.borderColor = '#00c9a7';
    this.style.boxShadow = '0 0 0 3px rgba(0, 201, 167, 0.15)';
  });
  weightInput.addEventListener('blur', function () {
    this.style.borderColor = '#e0e0e0';
    this.style.boxShadow = 'none';
  });

  updateCBMSummary();
}

/**
 * Update CBM numbers after removing an item
 */
function updateCBMNumbers(): void {
  const cbmItemsArea = document.getElementById('cbmItemsArea');
  if (!cbmItemsArea) return;

  const cbmItems = cbmItemsArea.querySelectorAll('.cbm-item');
  cbmItems.forEach((item, index) => {
    const label = item.querySelector('label');
    const weightInput = item.querySelector('.cbm-weight-input') as HTMLInputElement;
    const removeBtn = item.querySelector('.remove-cbm-btn') as HTMLButtonElement;

    if (label) label.textContent = `CBM #${index + 1} - الوزن (كجم) *`;
    if (weightInput) weightInput.dataset.cbmIndex = (index + 1).toString();
    if (removeBtn) removeBtn.dataset.cbmIndex = (index + 1).toString();
  });
}

/**
 * Update CBM summary display
 */
function updateCBMSummary(): void {
  const cbmItemsArea = document.getElementById('cbmItemsArea');
  const cbmSummary = document.getElementById('cbmSummary');
  const cbmSummaryText = document.getElementById('cbmSummaryText');

  if (!cbmItemsArea || !cbmSummary || !cbmSummaryText) return;

  const weightInputs = cbmItemsArea.querySelectorAll('.cbm-weight-input');
  const cbmCount = weightInputs.length;

  if (cbmCount === 0) {
    cbmSummary.style.display = 'none';
    return;
  }

  let totalWeight = 0;
  let heavyCbmCount = 0;
  let maxWeight = 0;

  weightInputs.forEach(input => {
    const weight = parseFloat((input as HTMLInputElement).value) || 0;
    totalWeight += weight;
    if (weight > 350) heavyCbmCount++;
    if (weight > maxWeight) maxWeight = weight;
  });

  const avgWeight = totalWeight / cbmCount;

  cbmSummary.style.display = 'block';
  cbmSummaryText.innerHTML = `
    <div style="display:flex;justify-content:space-between;margin-bottom:4px">
      <span>عدد CBMs:</span>
      <strong style="color:var(--weps-navy)">${cbmCount}</strong>
    </div>
    <div style="display:flex;justify-content:space-between;margin-bottom:4px">
      <span>إجمالي الوزن:</span>
      <strong style="color:var(--weps-navy)">${totalWeight.toFixed(1)} كجم</strong>
    </div>
    <div style="display:flex;justify-content:space-between;margin-bottom:4px">
      <span>متوسط الوزن:</span>
      <strong style="color:var(--weps-navy)">${avgWeight.toFixed(1)} كجم/CBM</strong>
    </div>
    ${heavyCbmCount > 0
      ? `<div style="color:#d32f2f;margin-top:8px;padding:6px;background:#fef2f2;border-radius:6px;font-size:12px">⚠️ ${heavyCbmCount} CBM بوزن ثقيل (>350 كجم) - رسوم 10% ستُضاف</div>`
      : `<div style="color:#10b981;margin-top:8px;padding:6px;background:#f0fdf4;border-radius:6px;font-size:12px">✅ جميع الأوزان عادية (≤350 كجم)</div>`
    }
  `;
}

/**
 * Handle reset
 */
function handleReset(): void {
  if (confirm('هل أنت متأكد من إعادة ضبط النموذج؟')) {
    (document.getElementById('fullForm') as HTMLFormElement).reset();
    stepManager.reset();
    document.getElementById('resultsArea')!.innerHTML = '<div class="small">اضغط على زر "اعرف كم بتكلفك الشحنة" لعرض النتائج</div>';
    toast.info('تم', 'تم إعادة ضبط النموذج');
  }
}

/**
 * Update year in footer
 */
function updateYear(): void {
  const yearEl = document.getElementById('yearNow');
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear().toString();
  }
}

/**
 * Check for first-time visitor
 */
function checkFirstTimeVisitor(): void {
  const hasVisited = localStorage.getItem('weps_visited_before');

  if (!hasVisited) {
    const banner = document.getElementById('firstTimeBanner');
    if (banner) {
      banner.style.display = 'block';
    }

    localStorage.setItem('weps_visited_before', 'true');
  }
}

// ===== Initialize App =====
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}
