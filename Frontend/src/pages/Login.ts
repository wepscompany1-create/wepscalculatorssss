/**
 * صفحة تسجيل الدخول
 */

export class LoginPage {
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
            <div class="auth-logo">
              <h1>WEPS</h1>
              <p>Shipping Calculator</p>
            </div>
            <h2 class="auth-title">تسجيل الدخول</h2>
            <p class="auth-subtitle">أدخل بياناتك للمتابعة</p>
          </div>

          <form id="login-form" class="auth-form">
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
              <label for="password">كلمة المرور *</label>
              <input
                type="password"
                id="password"
                name="password"
                required
                placeholder="••••••••"
                autocomplete="current-password"
              />
            </div>

            <div class="form-group checkbox-group">
              <label class="checkbox-label">
                <input type="checkbox" id="remember-me" name="remember-me" />
                <span>تذكرني</span>
              </label>
              <a href="#" class="link forgot-password-link">نسيت كلمة المرور؟</a>
            </div>

            <!-- رسائل الخطأ -->
            <div id="error-message" class="error-message" style="display: none;"></div>

            <div class="form-actions">
              <button type="submit" class="btn btn-primary btn-full">
                تسجيل الدخول
              </button>
            </div>

            <div class="auth-footer">
              <p>ليس لديك حساب؟</p>
              <a href="#" id="signup-link" class="link">إنشاء حساب جديد</a>
            </div>
          </form>

          <div class="auth-divider">
            <span>أو</span>
          </div>

          <div class="auth-social">
            <p class="text-center text-sm text-gray-600">
              للتجربة السريعة، استخدم:
            </p>
            <div class="demo-credentials">
              <p><strong>Email:</strong> demo@weps.com</p>
              <p><strong>Password:</strong> demo123</p>
            </div>
          </div>
        </div>
      </div>
    `;

    this.attachEventListeners();
  }

  private attachEventListeners(): void {
    const form = document.getElementById('login-form') as HTMLFormElement;
    const signupLink = document.getElementById('signup-link') as HTMLAnchorElement;

    // معالجة تقديم النموذج
    form.addEventListener('submit', async (e: Event) => {
      e.preventDefault();
      await this.handleLogin(form);
    });

    // الانتقال لصفحة إنشاء الحساب
    signupLink.addEventListener('click', (e: Event) => {
      e.preventDefault();
      window.dispatchEvent(new CustomEvent('navigate', { detail: 'signup' }));
    });

    // نسيت كلمة المرور (مستقبلاً)
    const forgotLink = document.querySelector('.forgot-password-link') as HTMLAnchorElement;
    forgotLink.addEventListener('click', (e: Event) => {
      e.preventDefault();
      alert('ميزة استعادة كلمة المرور قيد التطوير');
    });
  }

  private async handleLogin(form: HTMLFormElement): Promise<void> {
    const formData = new FormData(form);
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;
    const errorDiv = document.getElementById('error-message') as HTMLElement;
    const submitButton = form.querySelector('button[type="submit"]') as HTMLButtonElement;

    // تعطيل الزر أثناء المعالجة
    submitButton.disabled = true;
    submitButton.textContent = 'جاري تسجيل الدخول...';
    errorDiv.style.display = 'none';

    try {
      const response = await this.apiService.login(email, password);

      if (response.error) {
        this.showError(response.error);
        submitButton.disabled = false;
        submitButton.textContent = 'تسجيل الدخول';
      } else {
        // نجح تسجيل الدخول - الانتقال للـ Dashboard
        window.dispatchEvent(new CustomEvent('navigate', { detail: 'dashboard' }));
      }
    } catch (error: any) {
      this.showError(error.message || 'فشل تسجيل الدخول. يرجى المحاولة مرة أخرى.');
      submitButton.disabled = false;
      submitButton.textContent = 'تسجيل الدخول';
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
