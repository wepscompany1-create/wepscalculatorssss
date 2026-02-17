/**
 * Survey Service - Handles user feedback survey
 */

import type { SurveyResponse } from '../types';

export class SurveyService {
  private responses: Partial<SurveyResponse> = {};
  private isSubmitted = false;

  /**
   * Update a survey answer
   */
  public updateAnswer<K extends keyof SurveyResponse>(
    question: K,
    answer: SurveyResponse[K]
  ): void {
    this.responses[question] = answer;
  }

  /**
   * Get all current answers
   */
  public getAnswers(): Partial<SurveyResponse> {
    return { ...this.responses };
  }

  /**
   * Validate required questions
   */
  public validate(): { valid: boolean; missing: string[] } {
    const required: (keyof SurveyResponse)[] = [
      'q1_ease',
      'q2_info',
      'q3_price',
      'q4_priority',
      'q5_future',
      'q7_shipments',
      'q8_mobile_app',
    ];

    const missing: string[] = [];

    for (const question of required) {
      if (!this.responses[question]) {
        missing.push(this.getQuestionLabel(question));
      }
    }

    return {
      valid: missing.length === 0,
      missing,
    };
  }

  /**
   * Submit survey
   */
  public async submit(): Promise<{ success: boolean; error?: string }> {
    if (this.isSubmitted) {
      return { success: false, error: 'تم تقديم الاستبيان مسبقاً' };
    }

    const validation = this.validate();
    if (!validation.valid) {
      return {
        success: false,
        error: `يرجى الإجابة على جميع الأسئلة المطلوبة: ${validation.missing.join(', ')}`,
      };
    }

    try {
      // In production, this would send to a server
      // For now, we'll store in localStorage
      const surveyData = {
        ...this.responses,
        submittedAt: new Date().toISOString(),
      };

      // Get existing surveys or create new array
      const existingSurveys = JSON.parse(localStorage.getItem('weps_surveys') || '[]');
      existingSurveys.push(surveyData);
      localStorage.setItem('weps_surveys', JSON.stringify(existingSurveys));

      this.isSubmitted = true;

      return { success: true };
    } catch (error) {
      console.error('Error submitting survey:', error);
      return { success: false, error: 'فشل في إرسال الاستبيان. يرجى المحاولة مرة أخرى.' };
    }
  }

  /**
   * Reset survey
   */
  public reset(): void {
    this.responses = {};
    this.isSubmitted = false;
  }

  /**
   * Check if already submitted
   */
  public hasSubmitted(): boolean {
    return this.isSubmitted;
  }

  /**
   * Check if user has submitted before (from localStorage)
   */
  public static hasUserSubmittedBefore(): boolean {
    try {
      const surveys = JSON.parse(localStorage.getItem('weps_surveys') || '[]');
      return surveys.length > 0;
    } catch {
      return false;
    }
  }

  /**
   * Get survey statistics (for admin use)
   */
  public static getStatistics(): {
    total: number;
    averageRating: number;
    byQuestion: Record<string, any>;
  } {
    try {
      const surveys: SurveyResponse[] = JSON.parse(localStorage.getItem('weps_surveys') || '[]');

      if (surveys.length === 0) {
        return {
          total: 0,
          averageRating: 0,
          byQuestion: {},
        };
      }

      // Calculate statistics for each question
      const byQuestion: Record<string, any> = {};

      // Q1: Ease of use
      const easeDistribution = this.getDistribution(
        surveys.map((s) => s.q1_ease),
        ['سهل جدًا', 'متوسط', 'معقد']
      );
      byQuestion['ease'] = easeDistribution;

      // Q2: Information helpfulness
      const infoDistribution = this.getDistribution(
        surveys.map((s) => s.q2_info),
        ['نعم', 'تقريبًا', 'لا']
      );
      byQuestion['info'] = infoDistribution;

      // Q3: Price appropriateness
      const priceDistribution = this.getDistribution(
        surveys.map((s) => s.q3_price),
        ['نعم', 'لا', 'ربما']
      );
      byQuestion['price'] = priceDistribution;

      // Q4: Priority
      const priorityDistribution = this.getDistribution(
        surveys.map((s) => s.q4_priority),
        ['تكلفة الشحن', 'الجمارك', 'التأمين', 'وقت التوصيل']
      );
      byQuestion['priority'] = priorityDistribution;

      // Q8: Mobile app preference
      const appDistribution = this.getDistribution(
        surveys.map((s) => s.q8_mobile_app),
        ['نعم', 'لا']
      );
      byQuestion['mobileApp'] = appDistribution;

      return {
        total: surveys.length,
        averageRating: 0, // Would calculate from ratings if we had rating questions
        byQuestion,
      };
    } catch {
      return {
        total: 0,
        averageRating: 0,
        byQuestion: {},
      };
    }
  }

  /**
   * Get distribution of answers
   */
  private static getDistribution(answers: (string | undefined)[], options: string[]): Record<string, number> {
    const distribution: Record<string, number> = {};

    // Initialize with 0
    for (const option of options) {
      distribution[option] = 0;
    }

    // Count answers
    for (const answer of answers) {
      if (answer && distribution.hasOwnProperty(answer)) {
        distribution[answer]++;
      }
    }

    return distribution;
  }

  /**
   * Get question label in Arabic
   */
  private getQuestionLabel(question: keyof SurveyResponse): string {
    const labels: Record<keyof SurveyResponse, string> = {
      q1_ease: 'سهولة الاستخدام',
      q2_info: 'المعلومات المقدمة',
      q3_price: 'مناسبة الأسعار',
      q4_priority: 'الأولوية',
      q5_future: 'الاستخدام المستقبلي',
      q6_suggestions: 'الاقتراحات',
      q7_shipments: 'عدد الشحنات',
      q8_mobile_app: 'تفضيل التطبيق',
    };

    return labels[question] || question;
  }

  /**
   * Export survey data as JSON
   */
  public exportData(): string {
    return JSON.stringify(this.responses, null, 2);
  }

  /**
   * Clear all survey data from localStorage
   */
  public static clearAllData(): void {
    localStorage.removeItem('weps_surveys');
  }
}

export default SurveyService;
