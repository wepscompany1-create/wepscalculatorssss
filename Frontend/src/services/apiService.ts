/**
 * API Service للتواصل مع Backend
 */

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

export interface ApiResponse<T = any> {
  message?: string;
  error?: string;
  token?: string;
  user?: any;
  calculation?: any;
  calculations?: any[];
  pagination?: any;
}

class ApiService {
  private token: string | null = null;

  constructor() {
    // تحميل التوكن من localStorage عند الإنشاء
    this.token = localStorage.getItem('weps_token');
  }

  /**
   * تعيين التوكن وحفظه
   */
  setToken(token: string): void {
    this.token = token;
    localStorage.setItem('weps_token', token);
  }

  /**
   * حذف التوكن
   */
  clearToken(): void {
    this.token = null;
    localStorage.removeItem('weps_token');
  }

  /**
   * الحصول على التوكن
   */
  getToken(): string | null {
    return this.token;
  }

  /**
   * التحقق من وجود توكن صالح
   */
  isAuthenticated(): boolean {
    return this.token !== null;
  }

  /**
   * إعداد headers للطلب
   */
  private getHeaders(includeAuth: boolean = false): HeadersInit {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };

    if (includeAuth && this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    return headers;
  }

  /**
   * تنفيذ طلب HTTP
   */
  private async request<T = ApiResponse>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    try {
      const url = `${API_BASE_URL}${endpoint}`;
      const response = await fetch(url, options);

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'حدث خطأ في الطلب');
      }

      return data;
    } catch (error) {
      console.error('API Request Error:', error);
      throw error;
    }
  }

  // ========== Authentication APIs ==========

  /**
   * تسجيل مستخدم جديد
   */
  async register(userData: {
    username: string;
    email: string;
    password: string;
    phone: string;
    customer_type: string;
    company_name?: string;
  }): Promise<ApiResponse> {
    const response = await this.request<ApiResponse>('/auth/register', {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(userData),
    });

    // حفظ التوكن إذا كان موجوداً
    if (response.token) {
      this.setToken(response.token);
    }

    return response;
  }

  /**
   * تسجيل الدخول
   */
  async login(email: string, password: string): Promise<ApiResponse> {
    const response = await this.request<ApiResponse>('/auth/login', {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ email, password }),
    });

    // حفظ التوكن إذا كان موجوداً
    if (response.token) {
      this.setToken(response.token);
    }

    return response;
  }

  /**
   * تسجيل الخروج
   */
  async logout(): Promise<ApiResponse> {
    const response = await this.request<ApiResponse>('/auth/logout', {
      method: 'POST',
      headers: this.getHeaders(true),
    });

    // حذف التوكن من التخزين المحلي
    this.clearToken();

    return response;
  }

  /**
   * جلب بيانات المستخدم الحالي
   */
  async getCurrentUser(): Promise<ApiResponse> {
    return this.request<ApiResponse>('/auth/me', {
      method: 'GET',
      headers: this.getHeaders(true),
    });
  }

  // ========== Calculations APIs ==========

  /**
   * حفظ عملية حساب جديدة
   */
  async saveCalculation(calculationData: any): Promise<ApiResponse> {
    return this.request<ApiResponse>('/calculations', {
      method: 'POST',
      headers: this.getHeaders(true),
      body: JSON.stringify(calculationData),
    });
  }

  /**
   * جلب عمليات الحساب للمستخدم الحالي
   */
  async getCalculations(page: number = 1, limit: number = 20): Promise<ApiResponse> {
    return this.request<ApiResponse>(
      `/calculations?page=${page}&limit=${limit}`,
      {
        method: 'GET',
        headers: this.getHeaders(true),
      }
    );
  }

  /**
   * جلب تفاصيل عملية حساب محددة
   */
  async getCalculationById(id: number): Promise<ApiResponse> {
    return this.request<ApiResponse>(`/calculations/${id}`, {
      method: 'GET',
      headers: this.getHeaders(true),
    });
  }

  /**
   * حذف عملية حساب
   */
  async deleteCalculation(id: number): Promise<ApiResponse> {
    return this.request<ApiResponse>(`/calculations/${id}`, {
      method: 'DELETE',
      headers: this.getHeaders(true),
    });
  }

  /**
   * تحديث عملية حساب
   */
  async updateCalculation(id: number, data: any): Promise<ApiResponse> {
    return this.request<ApiResponse>(`/calculations/${id}`, {
      method: 'PUT',
      headers: this.getHeaders(true),
      body: JSON.stringify(data),
    });
  }
}

// تصدير نسخة واحدة من الخدمة (Singleton)
export const apiService = new ApiService();
