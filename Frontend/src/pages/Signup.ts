/**
 * صفحة إنشاء حساب جديد
 */

export class SignupPage {
  private container: HTMLElement;
  private apiService: any;

  constructor(container: HTMLElement, apiService: any) {
    this.container = container;
    this.apiService = apiService;
  }

  render(): void {
    this.container.innerHTML = `
      <div class="auth-container">
        <div class="auth-card">
          <div class="auth-header">
            <h1 class="auth-title">إنشاء حساب جديد</h1>
            <p class="auth-subtitle">انضم إلى منصة WEPS للشحن</p>
          </div>

          <form id="signup-form" class="auth-form">
            <!-- معلومات أساسية -->
            <div class="form-group">
              <label for="username">الاسم الكامل *</label>
              <input
                type="text"
                id="username"
                name="username"
                required
                placeholder="أدخل اسمك الكامل"
                autocomplete="name"
              />
            </div>

            <div class="form-group">
              <label for="email">البريد الإلكتروني *</label>
              <input
                type="email"
                id="email"
                name="email"
                required
                placeholder="example@email.com"
                autocomplete="email"
              />
            </div>

            <div class="form-group">
              <label for="phone">رقم الهاتف *</label>
              <input
                type="tel"
                id="phone"
                name="phone"
                required
                placeholder="+966 5X XXX XXXX"
                autocomplete="tel"
              />
            </div>

            <div class="form-group">
              <label for="password">كلمة المرور *</label>
              <input
                type="password"
                id="password"
                name="password"
                required
                placeholder="••••••••"
                autocomplete="new-password"
                minlength="6"
              />
            </div>

            <div class="form-group">
              <label for="confirm-password">تأكيد كلمة المرور *</label>
              <input
                type="password"
                id="confirm-password"
                name="confirm-password"
                required
                placeholder="••••••••"
                autocomplete="new-password"
                minlength="6"
              />
            </div>

            <!-- نوع العميل -->
            <div class="form-group">
              <label for="customer-type">نوع العميل *</label>
              <select id="customer-type" name="customer_type" required>
                <option value="">اختر نوع العميل</option>
                <option value="individual">فرد</option>
                <option value="business">شركة</option>
                <option value="reseller">وكيل/موزع</option>
              </select>
            </div>

            <!-- اسم الشركة (لعملاء الأعمال فقط) -->
            <div class="form-group" id="company-group" style="display: none;">
              <label for="company-name">اسم الشركة</label>
              <input
                type="text"
                id="company-name"
                name="company_name"
                placeholder="اسم شركتك"
              />
            </div>

            <!-- الشروط والأحكام -->
            <div class="form-group checkbox-group">
              <label class="checkbox-label">
                <input
                  type="checkbox"
                  id="terms"
                  name="terms"
                  required
                />
                <span>أوافق على <a href="#" class="link">الشروط والأحكام</a> و <a href="#" class="link">سياسة الخصوصية</a></span>
              </label>
            </div>

            <!-- أزرار -->
            <div class="form-actions">
              <button type="submit" class="btn btn-primary btn-full">
                إنشاء حساب
              </button>
            </div>

            <!-- رسائل الخطأ -->
            <div id="error-message" class="error-message" style="display: none;"></div>

            <!-- رابط تسجيل الدخول -->
            <div class="auth-footer">
              <p>لديك حساب بالفعل؟</p>
              <a href="#" id="login-link" class="link">سجل دخولك</a>
            </div>
          </form>
        </div>
      </div>
    `;

    this.attachEventListeners();
  }

  private attachEventListeners(): void {
    const form = document.getElementById('signup-form') as HTMLFormElement;
    const customerTypeSelect = document.getElementById('customer-type') as HTMLSelectElement;
    const companyGroup = document.getElementById('company-group') as HTMLElement;
    const loginLink = document.getElementById('login-link') as HTMLAnchorElement;

    // إظهار/إخفاء حقل الشركة
    customerTypeSelect.addEventListener('change', () => {
      if (customerTypeSelect.value === 'business' || customerTypeSelect.value === 'reseller') {
        companyGroup.style.display = 'block';
      } else {
        companyGroup.style.display = 'none';
      }
    });

    // معالجة تقديم النموذج
    form.addEventListener('submit', async (e: Event) => {
      e.preventDefault();
      await this.handleSignup(form);
    });

    // الانتقال لصفحة تسجيل الدخول
    loginLink.addEventListener('click', (e: Event) => {
      e.preventDefault();
      window.dispatchEvent(new CustomEvent('navigate', { detail: 'login' }));
    });
  }

  private async handleSignup(form: HTMLFormElement): Promise<void> {
    const formData = new FormData(form);
    const password = formData.get('password') as string;
    const confirmPassword = formData.get('confirm-password') as string;
    const errorDiv = document.getElementById('error-message') as HTMLElement;
    const submitButton = form.querySelector('button[type="submit"]') as HTMLButtonElement;

    // التحقق من تطابق كلمات المرور
    if (password !== confirmPassword) {
      this.showError('كلمات المرور غير متطابقة');
      return;
    }

    // تعطيل الزر أثناء المعالجة
    submitButton.disabled = true;
    submitButton.textContent = 'جاري الإنشاء...';
    errorDiv.style.display = 'none';

    try {
      const userData = {
        username: formData.get('username') as string,
        email: formData.get('email') as string,
        password: password,
        phone: formData.get('phone') as string,
        customer_type: formData.get('customer_type') as string,
        company_name: formData.get('company_name') as string || undefined,
      };

      const response = await this.apiService.register(userData);

      if (response.error) {
        this.showError(response.error);
        submitButton.disabled = false;
        submitButton.textContent = 'إنشاء حساب';
      } else {
        // نجاح التسجيل - الانتقال للـ Dashboard
        window.dispatchEvent(new CustomEvent('navigate', { detail: 'dashboard' }));
      }
    } catch (error: any) {
      this.showError(error.message || 'فشل إنشاء الحساب. يرجى المحاولة مرة أخرى.');
      submitButton.disabled = false;
      submitButton.textContent = 'إنشاء حساب';
    }
  }

  private showError(message: string): void {
    const errorDiv = document.getElementById('error-message') as HTMLElement;
    errorDiv.textContent = message;
    errorDiv.style.display = 'block';

    // إخفاء الخطأ بعد 5 ثواني
    setTimeout(() => {
      errorDiv.style.display = 'none';
    }, 5000);
  }
}
