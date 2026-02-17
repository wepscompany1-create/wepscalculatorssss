/**
 * Chat Service - Handles WhatsApp chat integration
 */

import type { ChatSession, ChatMessage, ChatReason } from '../types';
import { APP_CONFIG } from '../config/constants';

export class ChatService {
  private session: ChatSession | null = null;

  /**
   * Initialize a new chat session
   */
  public initialize(): void {
    this.session = {
      name: '',
      phone: '',
      reason: 'smart-tool' as ChatReason,
      notes: '',
      messages: [],
    };

    // Add welcome message
    this.addMessage({
      id: this.generateId(),
      type: 'system',
      content: 'مرحباً بك في خدمة ويبس. كيف يمكننا مساعدتك اليوم؟',
      timestamp: new Date(),
    });
  }

  /**
   * Add a message to the session
   */
  public addMessage(message: Omit<ChatMessage, 'id' | 'timestamp'>): ChatMessage {
    if (!this.session) {
      this.initialize();
    }

    const newMessage: ChatMessage = {
      id: this.generateId(),
      timestamp: new Date(),
      ...message,
    };

    this.session!.messages.push(newMessage);
    return newMessage;
  }

  /**
   * Update customer information
   */
  public updateCustomerInfo(name: string, phone: string): void {
    if (this.session) {
      this.session.name = name;
      this.session.phone = phone;
    }
  }

  /**
   * Update chat reason
   */
  public updateReason(reason: ChatReason, subReason?: string): void {
    if (this.session) {
      this.session.reason = reason;
      this.session.subReason = subReason;
    }
  }

  /**
   * Update notes
   */
  public updateNotes(notes: string): void {
    if (this.session) {
      this.session.notes = notes;
    }
  }

  /**
   * Get current session
   */
  public getSession(): ChatSession | null {
    return this.session;
  }

  /**
   * Submit chat to WhatsApp
   */
  public async submitToWhatsApp(): Promise<boolean> {
    if (!this.session || !this.session.name || !this.session.phone) {
      throw new Error('يرجى إدخال اسمك ورقم هاتفك');
    }

    try {
      const message = this.formatWhatsAppMessage();
      const whatsappUrl = `https://wa.me/${APP_CONFIG.whatsappNumber}?text=${encodeURIComponent(message)}`;

      // Open WhatsApp in new tab
      window.open(whatsappUrl, '_blank');

      return true;
    } catch (error) {
      console.error('Error submitting to WhatsApp:', error);
      return false;
    }
  }

  /**
   * Format message for WhatsApp
   */
  private formatWhatsAppMessage(): string {
    if (!this.session) return '';

    const reasonMap: Record<ChatReason, string> = {
      'smart-tool': 'أستفسر عن أداة الشحن الذكي',
      'pricing': 'نظام التسعير والخصومات',
      'pioneers': 'نظام رواد ويبس',
      'complaint': 'شكوى عن شحنة حالية',
      'suggestion': 'مقترح للتحسين',
      'payment': 'استفسار عن آلية الدفع',
    };

    let message = `*طلب جديد من حاسبة ويبس*\n\n`;
    message += `👤 *الاسم:* ${this.session.name}\n`;
    message += `📱 *الهاتف:* ${this.session.phone}\n`;
    message += `📋 *السبب:* ${reasonMap[this.session.reason]}\n`;

    if (this.session.subReason) {
      message += `📌 *التفاصيل:* ${this.session.subReason}\n`;
    }

    if (this.session.notes) {
      message += `📝 *ملاحظات إضافية:* ${this.session.notes}\n`;
    }

    message += `\n_${new Date().toLocaleDateString('ar-EG')}_`;

    return message;
  }

  /**
   * Validate phone number
   */
  public validatePhone(phone: string): boolean {
    // Remove spaces, dashes, etc.
    const cleaned = phone.replace(/[\s\-\(\)]/g, '');

    // Check Yemen format (9 digits, optional +967)
    const yemenRegex = /^(\+967)?[0-9]{9}$/;
    return yemenRegex.test(cleaned);
  }

  /**
   * Format phone for display
   */
  public formatPhone(phone: string): string {
    const cleaned = phone.replace(/\D/g, '');

    if (cleaned.startsWith('967')) {
      return '+' + cleaned;
    } else if (cleaned.startsWith('0')) {
      return '+967' + cleaned.substring(1);
    } else {
      return '+967' + cleaned;
    }
  }

  /**
   * Detect country from phone
   */
  public detectCountry(phone: string): { code: string; flag: string } {
    const cleaned = phone.replace(/\D/g, '');

    if (cleaned.startsWith('86') || cleaned.includes('86')) {
      return { code: 'CN', flag: '🇨🇳' };
    } else if (cleaned.startsWith('971') || cleaned.includes('971')) {
      return { code: 'AE', flag: '🇦🇪' };
    } else if (cleaned.startsWith('966') || cleaned.includes('966')) {
      return { code: 'SA', flag: '🇸🇦' };
    }

    // Default Yemen
    return { code: 'YE', flag: '🇾🇪' };
  }

  /**
   * Clear session
   */
  public clearSession(): void {
    this.session = null;
  }

  /**
   * Generate unique ID
   */
  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get chat sub-reasons for a main reason
   */
  public static getSubReasons(reason: ChatReason): string[] {
    const subReasonsMap: Record<ChatReason, string[]> = {
      'smart-tool': [
        'آلية التقاط الشحنات',
        'الخدمات الإضافية',
        'التأمين الذكي',
        'المخازن الخاصة بكم',
        'وقت التوصيل',
        'نظام التنبيهات الذكية',
      ],
      'pricing': [
        'أسعار الشحن',
        'الخصومات المتاحة',
        'التكاليف الإضافية',
      ],
      'pioneers': [
        'كيفية الانضمام',
        'مزايا البرنامج',
        'العروض الخاصة',
      ],
      'complaint': [
        'تأخير في الشحنة',
        'مشكلة في التوصيل',
        'خطأ في الفاتورة',
        'أخرى',
      ],
      'suggestion': [
        'تحسين الواجهة',
        'ميزات جديدة',
        'تحسين الخدمة',
      ],
      'payment': [
        'طرق الدفع',
        'التحويل البنكي',
        'الدفع عند الاستلام',
      ],
    };

    return subReasonsMap[reason] || [];
  }
}

export default ChatService;
