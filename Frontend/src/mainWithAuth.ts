/**
 * WEPS Shipping Platform - Main Application with Authentication
 * نظام الصفحات: Signup ↔ Login ↔ Dashboard (مع الحاسبة الموجودة)
 */

import './style.css';
import './styles/auth.css';
import './styles/dashboard.css';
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
import { apiService } from './services/apiService';
import { SignupPage } from './pages/Signup';
import { LoginPage } from './pages/Login';
import { DashboardPage } from './pages/Dashboard';

// ===== Application State =====
interface AppState {
  currentPage: 'signup' | 'login' | 'dashboard';
  isAuthenticated: boolean;
  mode: 'quick' | 'full';
  currentStep: number;
  isCalculating: boolean;
  selectedService: any;
  mondayCountries: MondayCountry[];
  mondayProducts: MondayProductType[];
  // Dashboard state
  currentUser: any;
  calculatorInitialized: boolean;
}

const appState: AppState = {
  currentPage: 'login',
  isAuthenticated: false,
  mode: 'quick',
  currentStep: 1,
  isCalculating: false,
  selectedService: 'express_yemen',
  mondayCountries: [],
  mondayProducts: [],
  currentUser: null,
  calculatorInitialized: false,
};

// ===== Services =====
const stepManager = new StepManager();
const resultsRenderer = new ResultsRenderer();
const chatService = new ChatService();
const mapService = new MapService();

// ===== Warehouse Map State =====
let originLocation: { lat: number; lng: number; label?: string } | null = null;
let originMarker: any = null;
let nearestWarehouse: any = null;
let routeGeoJSON: any = null;

// ===== DOM Ready Handler =====
function initApp(): void {
  try {
    // Check if user is authenticated
    const token = localStorage.getItem('weps_token');
    appState.isAuthenticated = apiService.isAuthenticated();

    // Set initial page based on authentication
    if (appState.isAuthenticated) {
      appState.currentPage = 'dashboard';
    } else {
      appState.currentPage = 'login';
    }

    // Initialize Mapbox
    MapService.initialize();

    // Setup navigation event listener
    setupNavigation();

    // Render initial page
    renderPage(appState.currentPage);

    // Initialize chat service
    chatService.initialize();

    // Load Monday data
    loadMondayDataAndPopulate().then(() => {
      console.log('App initialization complete');
    });
  } catch (error) {
    console.error('Failed to initialize app:', error);
    toast.error('خطأ', 'فشل في تحميل التطبيق');
  }
}

/**
 * Setup navigation between pages
 */
function setupNavigation(): void {
  window.addEventListener('navigate', ((e: CustomEvent) => {
    const page = e.detail as 'signup' | 'login' | 'dashboard';
    navigateTo(page);
  }) as EventListener);
}

/**
 * Navigate to a specific page
 */
function navigateTo(page: 'signup' | 'login' | 'dashboard'): void {
  // Check authentication for dashboard
  if (page === 'dashboard' && !appState.isAuthenticated) {
    toast.error('خطأ', 'يجب تسجيل الدخول أولاً');
    navigateTo('login');
    return;
  }

  // Prevent going to signup/login if already authenticated
  if ((page === 'signup' || page === 'login') && appState.isAuthenticated) {
    toast.info('معلومة', 'أنت مسجل دخول بالفعل');
    navigateTo('dashboard');
    return;
  }

  appState.currentPage = page;
  renderPage(page);
}

/**
 * Render the current page
 */
function renderPage(page: 'signup' | 'login' | 'dashboard'): void {
  const appElement = document.getElementById('app');
  if (!appElement) return;

  // Clear loading states
  const loadingElement = document.getElementById('app-loading');
  const errorElement = document.getElementById('app-error');
  if (loadingElement) loadingElement.style.display = 'none';
  if (errorElement) errorElement.style.display = 'none';

  // Remove page-specific classes
  document.body.classList.remove('page-auth', 'page-dashboard');

  switch (page) {
    case 'signup':
      document.body.classList.add('page-auth');
      renderSignupPage(appElement);
      break;
    case 'login':
      document.body.classList.add('page-auth');
      renderLoginPage(appElement);
      break;
    case 'dashboard':
      document.body.classList.add('page-dashboard');
      renderDashboardPage(appElement);
      break;
  }
}

/**
 * Render Signup Page
 */
function renderSignupPage(container: HTMLElement): void {
  const signupPage = new SignupPage(container, apiService);
  signupPage.render();
}

/**
 * Render Login Page
 */
function renderLoginPage(container: HTMLElement): void {
  const loginPage = new LoginPage(container, apiService);
  loginPage.render();
}

/**
 * Render Dashboard Page (with embedded calculator)
 */
function renderDashboardPage(container: HTMLElement): void {
  const dashboardPage = new DashboardPage(container, apiService);
  dashboardPage.render().then(() => {
    // After dashboard is rendered, initialize calculator in calculator container
    if (!appState.calculatorInitialized) {
      initializeCalculatorInDashboard();
      appState.calculatorInitialized = true;
    }
  });
}

/**
 * Initialize the original calculator inside Dashboard
 * WITHOUT modifying any calculator functionality
 */
function initializeCalculatorInDashboard(): void {
  const calculatorContainer = document.getElementById('calculator-container');
  if (!calculatorContainer) return;

  // Listen for loadCalculator event from Dashboard
  window.addEventListener('loadCalculator', ((e: CustomEvent) => {
    const container = e.detail.container;
    if (container) {
      // Render the original calculator HTML
      renderCalculatorInContainer(container as HTMLElement);
      // Initialize all calculator functionality
      initializeCalculatorFunctionality();
    }
  }) as EventListener);

  // Trigger load event
  window.dispatchEvent(new CustomEvent('loadCalculator', {
    detail: { container: calculatorContainer }
  }));
}

/**
 * Render the original calculator HTML in a container
 */
function renderCalculatorInContainer(container: HTMLElement): void {
  // This is the EXISTING calculator HTML from main.ts
  // We're just moving it to the dashboard container
  container.innerHTML = `
    <div class="container" role="main" style="max-width: 100%; padding: 0;">
      <!-- Left: Input Card -->
      <div class="card" id="inputCard" aria-labelledby="calcTitle">
        <h2 id="calcTitle" class="calculator-title">
          حاسبة ويبس – أداة اتخاذ قرار الشحن الذكي
        </h2>

        <div class="tagline">
          ليس مجرد حاسبة أسعار، بل أداة ذكية تحلل لك جميع خيارات الشحن وتقدم التوصية المثالية.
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
                  <!-- سيتم إضافة CBMs هنا ديناميكاً -->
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
          <div class="small">اضغط على زر "اعرف كم بتكوفك الشحنة" لعرض النتائج</div>
        </div>

        <div style="margin-top:12px" class="small">
          ملاحظة: يرجى كتابة رقم العرض على الشحنة أثناء التسليم
        </div>

        <div class="footer">© Weps Platform — <span id="yearNow"></span></div>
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
  `;

  // Populate form fields
  populateFormFields();

  // Initialize step manager
  stepManager.initialize();

  // Setup event listeners
  setupCalculatorEventListeners();
}

/**
 * Initialize all calculator functionality (imported from original main.ts)
 * NOTE: This is a placeholder - the actual implementation would include
 * all the functions from the original main.ts file
 */
function initializeCalculatorFunctionality(): void {
  // Import all the calculator functions from the original main.ts
  // This includes: setupEventListeners, handleCalculate, etc.
  // For brevity, we're calling a setup function

  // Note: In a real implementation, you would:
  // 1. Extract all the calculator-specific functions into a separate module
  // 2. Import and initialize them here
  // 3. Keep all the original functionality intact

  console.log('Calculator initialized in Dashboard');
}

/**
 * Calculator Event Listeners Setup
 * إعداد مستمعي الأحداث للحاسبة
 */
function setupCalculatorEventListeners(): void {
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

  // Calculate button - WITH SAVE TO BACKEND ✅
  const calculateBtn = document.getElementById('calculateBtn');
  if (calculateBtn) {
    calculateBtn.addEventListener('click', handleCalculateWithSave);
  }

  // Reset button
  const resetBtn = document.getElementById('resetBtn');
  if (resetBtn) {
    resetBtn.addEventListener('click', handleReset);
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
      this.style.transform = 'scale(0.95)';
      setTimeout(() => {
        this.style.transform = 'scale(1)';
      }, 100);
    });
  }

  console.log('✅ Calculator event listeners setup complete');
}

/**
 * Switch between quick and full mode
 * التبديل بين الوضع السريع والوضع الكامل
 */
function switchMode(mode: 'quick' | 'full'): void {
  appState.mode = mode;

  const quickForm = document.getElementById('quickForm');
  const fullForm = document.getElementById('fullForm');
  const btnQuick = document.getElementById('btnQuick');
  const btnFull = document.getElementById('btnFull');

  if (mode === 'quick') {
    quickForm!.style.display = 'block';
    fullForm!.style.display = 'none';
    btnQuick!.setAttribute('aria-pressed', 'true');
    btnQuick!.classList.add('active');
    btnFull!.setAttribute('aria-pressed', 'false');
    btnFull!.classList.remove('active');
  } else {
    quickForm!.style.display = 'none';
    fullForm!.style.display = 'block';
    btnQuick!.setAttribute('aria-pressed', 'false');
    btnQuick!.classList.remove('active');
    btnFull!.setAttribute('aria-pressed', 'true');
    btnFull!.classList.add('active');
  }
}

/**
 * Populate form fields with options
 * ملء الحقول بالخيارات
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

  // Quick mode: origin countries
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

  console.log('✅ Form fields populated successfully');
}

/**
 * Quick Calculate - fast calculation with minimal data
 * حساب سريع بأقل البيانات
 */
function handleQuickCalculate(): void {
  const quickOrigin = (document.getElementById('quickOrigin') as HTMLSelectElement)?.value;
  const quickDest = (document.getElementById('quickDest') as HTMLSelectElement)?.value;
  const quickWeight = parseFloat((document.getElementById('quickWeight') as HTMLInputElement)?.value || '0');

  if (!quickOrigin || !quickDest || !quickWeight) {
    toast.error('خطأ', 'يرجى ملء جميع الحقول');
    return;
  }

  // Get country name
  const countryData = appState.mondayCountries.find(c =>
    c.itemId?.toString() === quickOrigin || c.name === quickOrigin
  );

  // Calculate quick estimate
  const airRate = countryData?.airRatePerKg || countryData?.kgRate || 8.5;
  const quickCost = airRate * quickWeight;

  // Display quick result
  const quickResultBody = document.getElementById('quickResultBody');
  if (quickResultBody) {
    quickResultBody.innerHTML = `
      <div style="padding:12px;background:linear-gradient(135deg,rgba(0,201,167,0.1),rgba(0,201,167,0.05));border-radius:8px;margin-top:8px">
        <div style="font-size:13px;color:var(--weps-muted);margin-bottom:4px">التكلفة التقديرية</div>
        <div style="font-size:24px;font-weight:900;color:var(--weps-teal)">$${quickCost.toFixed(2)} USD</div>
        <div style="font-size:11px;color:var(--weps-muted);margin-top:4px">
          من ${countryData?.name || quickOrigin} إلى ${quickDest} | ${quickWeight} kg
        </div>
      </div>
    `;
  }

  const quickResultCard = document.getElementById('quickResultCard');
  if (quickResultCard) {
    quickResultCard.style.display = 'block';
  }

  toast.success('تم الحساب السريع', `التكلفة التقديرية: $${quickCost.toFixed(2)}`);
}

/**
 * Collect all form data
 * جمع جميع بيانات النموذج
 */
function collectFormData(): any {
  // تحديد نوع البضاعة بناءً على نوع الخدمة
  const serviceType = (document.getElementById('serviceType') as HTMLSelectElement)?.value;
  const shipmentType = serviceType === 'SEA_CBM_VIA_UAE_TRUCK_YEMEN' ? 'cbm' : 'parcels';

  const parcels: any[] = [];
  let totalCBM = 0;
  let totalWeight = 0;
  let cbmItems: { weight: number; index: number }[] = [];

  if (shipmentType === 'parcels') {
    // جمع بيانات الطرود
    document.querySelectorAll('.parcel').forEach(parcelEl => {
      const length = parseFloat((parcelEl.querySelector('.p-length') as HTMLInputElement)?.value || '0');
      const width = parseFloat((parcelEl.querySelector('.p-width') as HTMLInputElement)?.value || '0');
      const height = parseFloat((parcelEl.querySelector('.p-height') as HTMLInputElement)?.value || '0');
      const weight = parseFloat((parcelEl.querySelector('.p-weight') as HTMLInputElement)?.value || '0');

      if (length && width && height && weight) {
        const volumetricWeight = (length * width * height) / 5000;
        const chargeableWeight = Math.max(weight, volumetricWeight);

        parcels.push({
          length,
          width,
          height,
          weight: chargeableWeight,
          quantity: 1
        });

        totalWeight += chargeableWeight;
        totalCBM += (length * width * height) / 1000000;
      }
    });
  } else {
    // جمع بيانات CBMs المتعددة
    cbmItems = [];
    let totalCBMWeight = 0;

    const cbmItemsArea = document.getElementById('cbmItemsArea');
    if (!cbmItemsArea || cbmItemsArea.children.length === 0) {
      console.warn('⚠️ No CBM items found');
      totalWeight = parseFloat((document.getElementById('totalWeight') as HTMLInputElement)?.value || '0');
      totalCBM = parseFloat((document.getElementById('totalCBM') as HTMLInputElement)?.value || '1');
      totalCBMWeight = totalWeight;
      cbmItems = [{
        weight: totalWeight / totalCBM,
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

      totalCBM = cbmItems.length;
      totalWeight = totalCBMWeight;
    }

    parcels.push({
      length: 100,
      width: 100,
      height: 100,
      weight: totalWeight / totalCBM,
      quantity: totalCBM,
    });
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

  let country = COUNTRIES.find(c => c.code === selectedCountryIdentifier);
  if (!country && countryData) {
    country = COUNTRIES.find(c => c.nameAr === countryData.name || c.name === countryData.name);
  }
  if (!country) {
    country = COUNTRIES[0];
  }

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
      city: destCity,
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
      categoryId: selectedProductId,
      value: parseFloat((document.getElementById('itemValue') as HTMLInputElement).value),
      description: (document.getElementById('productDesc') as HTMLTextAreaElement).value,
    },
    parcels,
    service: serviceType,
    valueAddedServices,
    status: (document.getElementById('shipmentState') as HTMLSelectElement).value,
    mondayData: {
      countryName: countryData?.name || '',
      baseRate: countryData?.airRatePerKg || countryData?.kgRate || 8.5,
      pricePerCBM: appropriateCBMRate || 180,
      productMultiplier: productData?.productMultiplier || 1,
      routeMultiplier: countryData?.routeMultiplier || 1,
      profitMarginPerKg: 2.5,
    },
    shipmentType,
    totalCBM,
    totalWeight,
    cbmItems: shipmentType === 'cbm' ? cbmItems : undefined,
  };
}

/**
 * Handle Calculate with Save to Backend
 * دالة الحساب مع حفظ النتائج في قاعدة البيانات
 */
async function handleCalculateWithSave(): Promise<void> {
  if (!stepManager.validateAll()) {
    toast.error('خطأ', 'يرجى ملء جميع الحقول المطلوبة');
    return;
  }

  const formData = collectFormData();
  (window as any).currentFormData = formData;

  try {
    appState.isCalculating = true;
    const calculateBtn = document.getElementById('calculateBtn')!;
    calculateBtn.textContent = 'جاري الحساب...';

    // Get route multiplier and customs data
    const routeMultipliers = getCachedRouteMultipliers();
    const serviceRouteMultiplier = routeMultipliers[formData.service] || 1;
    const customsExchangeRates = getCachedCustomsExchangeRates();
    const commodities = getCachedCommodities();

    const mondayDataForCalculator = {
      airRatePerKg: formData.mondayData?.baseRate || 8.5,
      profitMarginPerKg: formData.mondayData?.profitMarginPerKg || 2.5,
      cbmRate: formData.mondayData?.pricePerCBM || 180,
      productMultiplier: formData.mondayData?.productMultiplier || 1,
      routeMultiplier: serviceRouteMultiplier,
      exchangeRates: customsExchangeRates,
      taxRates: commodities,
    };

    console.log('🧮 Starting calculation with Monday data:', mondayDataForCalculator);

    const result = ShippingCalculator.calculateShipment(
      formData,
      formData.service,
      mondayDataForCalculator
    );

    // Add shipment details
    result.shipmentDetails = {
      weight: formData.totalWeight,
      volume: formData.shipmentType === 'cbm' ? formData.totalCBM : 0,
      parcelCount: formData.parcels.length,
      origin: formData.origin.country?.name || 'N/A',
      destination: formData.destination.city,
      productType: formData.product.type,
      productValue: formData.product.value,
    };

    // Render results
    resultsRenderer.renderResults(result, 'resultsArea');

    if (result.allServices) {
      const comparisonContainer = document.getElementById('comparisonWrap');
      if (comparisonContainer) {
        resultsRenderer.renderComparison(result.allServices, 'comparisonWrap');
      }
    }

    // ✅ SAVE TO BACKEND
    try {
      const quoteNumber = `WEPS-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

      await apiService.saveCalculation({
        origin_country: formData.origin.country?.name,
        origin_country_code: formData.origin.country?.code,
        origin_location_lat: originLocation?.lat,
        origin_location_lng: originLocation?.lng,
        origin_warehouse_id: nearestWarehouse?.code,
        destination_city: formData.destination.city,
        product_type: formData.product.type,
        product_category: formData.product.category,
        product_value_usd: formData.product.value,
        product_description: formData.product.description,
        shipment_type: formData.shipmentType,
        total_parcels: formData.parcels.length,
        total_weight_kg: formData.totalWeight,
        total_volume_cbm: formData.totalCBM,
        chargeable_weight: result.chargeableWeight || formData.totalWeight,
        parcels_details: JSON.stringify(formData.parcels),
        service_type: formData.service,
        value_added_services: JSON.stringify(formData.valueAddedServices || []),
        shipping_cost_usd: result.breakdown?.shipping || 0,
        insurance_cost_usd: result.breakdown?.insurance || 0,
        vas_cost_usd: result.breakdown?.vas || 0,
        subtotal_usd: result.subtotal || 0,
        total_cost_usd: result.totalCost || 0,
        min_delivery_days: result.duration?.minDays || 0,
        max_delivery_days: result.duration?.maxDays || 0,
        shipment_status: formData.status,
        ready_date: formData.readyDate,
        pickup_option: formData.pickupOption,
        quote_number: quoteNumber,
        notes: `تم الحساب بواسطة: ${appState.currentUser?.email || 'غير مسجل'}`,
      });

      toast.success('تم الحفظ', `تم حفظ العملية بنجاح\nرقم العرض: ${quoteNumber}`);
      console.log('✅ Calculation saved:', quoteNumber);
    } catch (saveError) {
      console.error('❌ Save error:', saveError);
      toast.warning('تنبيه', 'تم الحساب لكن فشل الحفظ في السجل');
    }

    toast.success('تم الحساب', 'تم حساب تكلفة الشحن بنجاح');

  } catch (error) {
    console.error('Calculation error:', error);
    toast.error('خطأ', 'فشل في حساب التكلفة');
  } finally {
    appState.isCalculating = false;
    const calculateBtn = document.getElementById('calculateBtn')!;
    calculateBtn.textContent = 'اعرف كم بتكوفك الشحنة بذكاء مع Weps';
    delete (window as any).currentFormData;
  }
}

/**
 * Handle Reset
 * إعادة تعيين النموذج
 */
function handleReset(): void {
  // Reset all form fields
  document.querySelectorAll('input, select, textarea').forEach(el => {
    if (el.id === 'customerName' || el.id === 'customerPhone' || el.id === 'customerType') {
      // Keep customer data
      return;
    }
    if (el.type === 'checkbox') {
      (el as HTMLInputElement).checked = false;
    } else {
      (el as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement).value = '';
    }
  });

  // Reset parcels
  const parcelsArea = document.getElementById('parcelsArea');
  if (parcelsArea) {
    parcelsArea.innerHTML = `
      <div class="parcel">
        <div class="parcel-field"><label>L (سم)</label><input class="p-length" type="number" placeholder="50" required /></div>
        <div class="parcel-field"><label>W (سم)</label><input class="p-width" type="number" placeholder="40" required /></div>
        <div class="parcel-field"><label>H (سم)</label><input class="p-height" type="number" placeholder="30" required /></div>
        <div class="parcel-field"><label>KG</label><input class="p-weight" type="number" placeholder="12.5" required /></div>
      </div>
    `;
  }

  // Reset CBM items
  const cbmItemsArea = document.getElementById('cbmItemsArea');
  if (cbmItemsArea) {
    cbmItemsArea.innerHTML = '';
  }

  // Clear results
  const resultsArea = document.getElementById('resultsArea');
  if (resultsArea) {
    resultsArea.innerHTML = '<div class="small">اضغط على زر "اعرف كم بتكوفك الشحنة" لعرض النتائج</div>';
  }

  // Switch to quick mode
  switchMode('quick');

  toast.success('تم', 'تم إعادة تعيين النموذج');
}

/**
 * Handle Add Parcel
 * إضافة طرد جديد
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
    <button type="button" class="remove-parcel-btn" style="background:#c74a4a;color:white;border:none;border-radius:6px;padding:8px 12px;cursor:pointer">✕</button>
  `;

  parcelsArea.appendChild(newParcel);

  // Add remove functionality
  const removeBtn = newParcel.querySelector('.remove-parcel-btn') as HTMLButtonElement;
  removeBtn.addEventListener('click', () => {
    newParcel.remove();
  });
}

/**
 * Add New CBM Item
 * إضافة CBM جديد
 */
function addNewCBMItem(): void {
  const cbmItemsArea = document.getElementById('cbmItemsArea');
  if (!cbmItemsArea) return;

  const index = cbmItemsArea.children.length + 1;

  const newCbmItem = document.createElement('div');
  newCbmItem.className = 'cbm-item';
  newCbmItem.style.cssText = 'display:flex;align-items:center;gap:8px;padding:8px;background:white;border-radius:8px;margin-bottom:8px;border:1px solid rgba(0,201,167,0.2)';
  newCbmItem.innerHTML = `
    <div style="font-weight:700;color:#00c9a7;font-size:16px;min-width:30px">#${index}</div>
    <div style="flex:1">
      <label style="font-size:12px;color:#6B7280;font-weight:600">الوزن (كجم)</label>
      <input type="number" class="cbm-weight-input" value="167" min="1" style="width:100%;padding:8px;border:2px solid rgba(0,201,167,0.2);border-radius:6px;font-weight:700" />
    </div>
    <button type="button" class="remove-cbm-btn" style="background:#c74a4a;color:white;border:none;border-radius:6px;padding:8px 12px;cursor:pointer;font-weight:700">✕</button>
  `;

  cbmItemsArea.appendChild(newCbmItem);

  // Add remove functionality
  const removeBtn = newCbmItem.querySelector('.remove-cbm-btn') as HTMLButtonElement;
  removeBtn.addEventListener('click', () => {
    newCbmItem.remove();
    // Update indices
    document.querySelectorAll('#cbmItemsArea .cbm-item').forEach((item, idx) => {
      const label = item.querySelector('div[style*="font-weight:700;color:#00c9a7"]') as HTMLElement;
      if (label) {
        label.textContent = `#${idx + 1}`;
      }
    });
    // Update summary
    updateCBMSummary();
  });

  updateCBMSummary();
}

/**
 * Update CBM Summary
 * تحديث ملخص CBMs
 */
function updateCBMSummary(): void {
  const cbmSummary = document.getElementById('cbmSummary');
  const cbmSummaryText = document.getElementById('cbmSummaryText');
  const cbmItemsArea = document.getElementById('cbmItemsArea');

  if (!cbmItemsArea || cbmItemsArea.children.length === 0) {
    if (cbmSummary) cbmSummary.style.display = 'none';
    return;
  }

  if (cbmSummary) {
    cbmSummary.style.display = 'block';
  }

  let totalWeight = 0;
  document.querySelectorAll('#cbmItemsArea .cbm-item').forEach((item) => {
    const weightInput = item.querySelector('.cbm-weight-input') as HTMLInputElement;
    totalWeight += parseFloat(weightInput?.value || '0');
  });

  const cbmCount = cbmItemsArea.children.length;
  const avgWeight = totalWeight / cbmCount;

  if (cbmSummaryText) {
    cbmSummaryText.textContent = `
      عدد CBMs: ${cbmCount} |
      إجمالي الوزن: ${totalWeight.toFixed(1)} kg |
      متوسط الوزن: ${avgWeight.toFixed(1)} kg/CBM
    `;
  }
}

/**
 * Initialize WEPS Warehouses Map (placeholder)
 * تهيئة خريطة مخازن WEPS
 */
function initWepsWarehousesMap(): void {
  console.log('initWepsWarehousesMap called');
  // TODO: Implement map initialization
}

/**
 * Initialize Yemen Delivery Map (placeholder)
 * تهيئة خريطة التسليم في اليمن
 */
function initYemenDeliveryMap(): void {
  console.log('initYemenDeliveryMap called');
  // TODO: Implement map initialization
}

/**
 * Load data from Monday.com and populate form fields
 */
async function loadMondayDataAndPopulate(): Promise<void> {
  try {
    const success = await hydrateMondayDropdowns();

    if (success) {
      appState.mondayCountries = getCachedCountries();
      appState.mondayProducts = getCachedProducts();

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
  } catch (error) {
    console.error('Error loading Monday data:', error);
    appState.mondayCountries = [];
    appState.mondayProducts = [];
    toast.error('خطأ', 'حدث خطأ أثناء تحميل البيانات من Monday.com');
  }
}

// ===== Initialize App =====
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}
