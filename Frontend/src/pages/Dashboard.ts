/**
 * صفحة Dashboard الرئيسية
 * تحتوي على الحاسبة الموجودة كما هي بدون تعديل
 */

export class DashboardPage {
  private container: HTMLElement;
  private apiService: any;
  private currentUser: any = null;

  constructor(container: HTMLElement, apiService: any) {
    this.container = container;
    this.apiService = apiService;
  }

  async render(): Promise<void> {
    // جلب بيانات المستخدم
    try {
      const response = await this.apiService.getCurrentUser();
      this.currentUser = response.user;
    } catch (error) {
      console.error('Failed to fetch user:', error);
      // إذا لم نتمكن من جلب المستخدم، نوجه لصفحة تسجيل الدخول
      window.dispatchEvent(new CustomEvent('navigate', { detail: 'login' }));
      return;
    }

    // عرض Dashboard
    this.container.innerHTML = `
      <div class="dashboard-container">
        <!-- Header -->
        <header class="dashboard-header">
          <div class="header-left">
            <div class="logo">
              <h1>WEPS</h1>
              <span class="logo-tagline">Shipping Platform</span>
            </div>
          </div>

          <div class="header-right">
            <div class="user-info">
              <span class="user-name">${this.currentUser?.username || 'مستخدم'}</span>
              <span class="user-type">${this.getCustomerTypeLabel(this.currentUser?.customer_type)}</span>
            </div>

            <nav class="header-nav">
              <button class="nav-btn" id="calculations-history-btn" title="سجل الحسابات">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
                  <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clip-rule="evenodd" />
                </svg>
              </button>
              <button class="nav-btn logout-btn" id="logout-btn" title="تسجيل الخروج">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
                  <path fill-rule="evenodd" d="M3 3a1 1 0 00-1 1v12a1 1 0 102 0V4a1 1 0 00-1-1zm10.293 9.293a1 1 0 001.414 1.414l3-3a1 1 0 000-1.414l-3-3a1 1 0 10-1.414 1.414L14.586 9H7a1 1 0 100 2h7.586l-1.293 1.293z" clip-rule="evenodd" />
                </svg>
              </button>
            </nav>
          </div>
        </header>

        <!-- Main Content -->
        <main class="dashboard-main">
          <!-- Welcome Section -->
          <section class="welcome-section">
            <h2>مرحباً، ${this.currentUser?.username || 'مستخدم'}! 👋</h2>
            <p>احسب تكلفة الشحن الخاصة بك بسهولة ودقة</p>
          </section>

          <!-- Calculator Container -->
          <section class="calculator-section">
            <div class="section-header">
              <h3>حاسبة تكلفة الشحن</h3>
              <p class="section-subtitle">أدخل بيانات الشحن للحصول على عرض سعر مفصل</p>
            </div>

            <!-- هنا ستُدمج الحاسبة الموجودة كما هي -->
            <div id="calculator-container" class="calculator-wrapper">
              <div class="calculator-placeholder">
                <div class="loading-spinner"></div>
                <p>جاري تحميل الحاسبة...</p>
              </div>
            </div>
          </section>

          <!-- Quick Stats (اختياري) -->
          <section class="stats-section" id="stats-section">
            <div class="stat-card">
              <div class="stat-icon">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M8.433 7.418c.155-.103.346-.196.567-.267v1.698a2.305 2.305 0 01-.567-.267C8.07 8.34 8 8.114 8 8c0-.114.07-.34.433-.582zM11 12.849v-1.698c.22.071.412.164.567.267.364.243.433.468.433.582 0 .114-.07.34-.433.582a2.305 2.305 0 01-.567.267z" />
                  <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-13a1 1 0 10-2 0v.092a4.535 4.535 0 00-1.676.662C6.602 6.234 6 7.009 6 8c0 .99.602 1.765 1.324 2.246.48.32 1.054.545 1.676.662v1.941c-.391-.127-.68-.312-.843-.504a1 1 0 10-1.51 1.31c.562.649 1.413 1.076 2.353 1.253V15a1 1 0 102 0v-.092a4.535 4.535 0 001.676-.662C13.398 13.766 14 12.991 14 12c0-.99-.602-1.765-1.324-2.246A4.535 4.535 0 0011 9.092V7.151c.391.127.68.312.843.504a1 1 0 101.511-1.31c-.563-.649-1.413-1.076-2.354-1.253V5z" clip-rule="evenodd" />
                </svg>
              </div>
              <div class="stat-content">
                <p class="stat-label">إجمالي العمليات</p>
                <p class="stat-value" id="total-calculations">-</p>
              </div>
            </div>

            <div class="stat-card">
              <div class="stat-icon">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 20 20" fill="currentColor">
                  <path fill-rule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clip-rule="evenodd" />
                </svg>
              </div>
              <div class="stat-content">
                <p class="stat-label">آخر عملية</p>
                <p class="stat-value" id="last-calculation">-</p>
              </div>
            </div>

            <div class="stat-card">
              <div class="stat-icon">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
                  <path fill-rule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm9.707 5.707a1 1 0 00-1.414-1.414L9 12.586l-1.293-1.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" />
                </svg>
              </div>
              <div class="stat-content">
                <p class="stat-label">حالة الحساب</p>
                <p class="stat-value status-active">نشط</p>
              </div>
            </div>
          </section>
        </main>

        <!-- Footer -->
        <footer class="dashboard-footer">
          <p>© 2024 WEPS Shipping Platform. جميع الحقوق محفوظة.</p>
        </footer>
      </div>

      <!-- Calculations History Modal -->
      <div id="history-modal" class="modal" style="display: none;">
        <div class="modal-content">
          <div class="modal-header">
            <h2>سجل عمليات الحساب</h2>
            <button class="modal-close" id="close-modal">&times;</button>
          </div>
          <div class="modal-body">
            <div id="calculations-list" class="calculations-list">
              <div class="loading">جاري التحميل...</div>
            </div>
          </div>
        </div>
      </div>
    `;

    this.attachEventListeners();
    this.loadCalculator();
    this.loadStats();
  }

  private attachEventListeners(): void {
    const logoutBtn = document.getElementById('logout-btn');
    const historyBtn = document.getElementById('calculations-history-btn');
    const modal = document.getElementById('history-modal');
    const closeModalBtn = document.getElementById('close-modal');

    // تسجيل الخروج
    logoutBtn?.addEventListener('click', async () => {
      if (confirm('هل أنت متأكد من تسجيل الخروج؟')) {
        try {
          await this.apiService.logout();
          window.dispatchEvent(new CustomEvent('navigate', { detail: 'login' }));
        } catch (error) {
          console.error('Logout error:', error);
          // حتى مع وجود خطأ، نتوجه لصفحة تسجيل الدخول
          window.dispatchEvent(new CustomEvent('navigate', { detail: 'login' }));
        }
      }
    });

    // فتح سجل العمليات
    historyBtn?.addEventListener('click', () => {
      modal!.style.display = 'flex';
      this.loadCalculationsHistory();
    });

    // إغلاق المودال
    closeModalBtn?.addEventListener('click', () => {
      modal!.style.display = 'none';
    });

    modal?.addEventListener('click', (e: Event) => {
      if (e.target === modal) {
        modal.style.display = 'none';
      }
    });
  }

  private loadCalculator(): void {
    // استدعاء الحاسبة الموجودة
    // ملاحظة: هذا افتراض - يجب تعديله بناءً على كيفية عمل الحاسبة الموجودة
    const calculatorContainer = document.getElementById('calculator-container');

    // إطلاق حدث لتحميل الحاسبة
    window.dispatchEvent(new CustomEvent('loadCalculator', {
      detail: { container: calculatorContainer }
    }));
  }

  private async loadStats(): Promise<void> {
    try {
      const response = await this.apiService.getCalculations(1, 1);

      if (response.calculations) {
        document.getElementById('total-calculations')!.textContent =
          response.pagination?.totalCalculations?.toString() || '0';

        if (response.calculations.length > 0) {
          const lastCalc = response.calculations[0];
          const date = new Date(lastCalc.created_at);
          document.getElementById('last-calculation')!.textContent =
            date.toLocaleDateString('ar-SA');
        }
      }
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  }

  private async loadCalculationsHistory(): Promise<void> {
    const listContainer = document.getElementById('calculations-list');

    try {
      const response = await this.apiService.getCalculations(1, 20);

      if (response.calculations && response.calculations.length > 0) {
        listContainer!.innerHTML = response.calculations.map((calc: any) => `
          <div class="calculation-item">
            <div class="calculation-header">
              <h4>${calc.destination_city || 'غير محدد'}</h4>
              <span class="calculation-date">${new Date(calc.created_at).toLocaleDateString('ar-SA')}</span>
            </div>
            <div class="calculation-details">
              <p><strong>التكلفة:</strong> $${calc.total_cost_usd?.toFixed(2) || '0.00'}</p>
              <p><strong>الخدمة:</strong> ${calc.service_type || 'غير محدد'}</p>
              <p><strong>الوزن:</strong> ${calc.total_weight_kg || 0} kg</p>
            </div>
            <div class="calculation-actions">
              <button class="btn-sm btn-view" data-id="${calc.id}">عرض التفاصيل</button>
              <button class="btn-sm btn-delete" data-id="${calc.id}">حذف</button>
            </div>
          </div>
        `).join('');

        // إضافة event listeners للأزرار
        listContainer!.querySelectorAll('.btn-view').forEach(btn => {
          btn.addEventListener('click', (e: Event) => {
            const id = (e.target as HTMLElement).getAttribute('data-id');
            this.viewCalculation(parseInt(id!));
          });
        });

        listContainer!.querySelectorAll('.btn-delete').forEach(btn => {
          btn.addEventListener('click', async (e: Event) => {
            const id = (e.target as HTMLElement).getAttribute('data-id');
            if (confirm('هل أنت متأكد من حذف هذه العملية؟')) {
              await this.deleteCalculation(parseInt(id!));
            }
          });
        });
      } else {
        listContainer!.innerHTML = '<p class="text-center text-gray-500">لا توجد عمليات حساب محفوظة</p>';
      }
    } catch (error) {
      console.error('Failed to load calculations:', error);
      listContainer!.innerHTML = '<p class="text-center text-red-500">فشل تحميل السجل</p>';
    }
  }

  private async viewCalculation(id: number): Promise<void> {
    try {
      const response = await this.apiService.getCalculationById(id);
      alert('تفاصيل العملية:\n' + JSON.stringify(response.calculation, null, 2));
    } catch (error) {
      console.error('Failed to view calculation:', error);
      alert('فشل تحميل التفاصيل');
    }
  }

  private async deleteCalculation(id: number): Promise<void> {
    try {
      await this.apiService.deleteCalculation(id);
      this.loadCalculationsHistory();
      this.loadStats();
    } catch (error) {
      console.error('Failed to delete calculation:', error);
      alert('فشل حذف العملية');
    }
  }

  private getCustomerTypeLabel(type?: string): string {
    const labels: Record<string, string> = {
      'individual': 'فرد',
      'business': 'شركة',
      'reseller': 'وكيل'
    };
    return labels[type || 'individual'] || 'فرد';
  }
}
