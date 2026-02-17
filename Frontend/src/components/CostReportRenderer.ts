/**
 * Cost Report Renderer - مكون عرض التقارير المفصلة
 * يعرض تقرير تكلفة احترافي يجمع بين الشحن والجمارك
 */

import type { ShippingCalculation, CostBreakdown, CustomsCalculationResult } from '../types';

export class CostReportRenderer {
  /**
   * عرض الملخص التنفيذي
   */
  public renderExecutiveSummary(calculation: ShippingCalculation): string {
    const { breakdown, duration } = calculation;
    const customsBreakdown = breakdown.customsBreakdown as CustomsCalculationResult | undefined;
    
    const shippingPercent = this.calculatePercentage(breakdown.shipping, breakdown.total);
    const customsPercent = this.calculatePercentage(breakdown.customs, breakdown.total);
    const region = customsBreakdown?.isNorthernProvince ? 'شمال + جنوب' : 'جنوب فقط';

    return `
      <div class="executive-summary">
        <h2 style="margin: 0 0 20px 0; font-size: 24px;">📊 ملخص التكلفة الإجمالية</h2>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px;">
          <div class="summary-card">
            <div style="font-size: 14px; opacity: 0.9;">💰 الإجمالي</div>
            <div style="font-size: 32px; font-weight: 800; margin-top: 8px;">$${calculation.totalCost.toFixed(2)}</div>
          </div>
          <div class="summary-card">
            <div style="font-size: 14px; opacity: 0.9;">🚢 الشحن</div>
            <div style="font-size: 24px; font-weight: 700; margin-top: 8px;">
              $${breakdown.shipping.toFixed(2)} (${shippingPercent.toFixed(1)}%)
            </div>
          </div>
          <div class="summary-card">
            <div style="font-size: 14px; opacity: 0.9;">🏛️ الجمارك</div>
            <div style="font-size: 24px; font-weight: 700; margin-top: 8px;">
              $${breakdown.customs.toFixed(2)} (${customsPercent.toFixed(1)}%)
            </div>
          </div>
          <div class="summary-card">
            <div style="font-size: 14px; opacity: 0.9;">⏱️ المدة</div>
            <div style="font-size: 24px; font-weight: 700; margin-top: 8px;">
              ${duration.minDays}-${duration.maxDays} يوم
            </div>
          </div>
          <div class="summary-card">
            <div style="font-size: 14px; opacity: 0.9;">📍 المنطقة</div>
            <div style="font-size: 20px; font-weight: 700; margin-top: 8px;">${region}</div>
          </div>
        </div>
      </div>
    `;
  }

  /**
   * عرض جدول التكلفة الإجمالي المفصل
   */
  public renderTotalCostTable(breakdown: CostBreakdown): string {
    const shippingPercent = this.calculatePercentage(breakdown.shipping, breakdown.total);
    const customsPercent = this.calculatePercentage(breakdown.customs, breakdown.total);
    const servicesPercent = this.calculatePercentage(breakdown.valueAddedServices, breakdown.total);

    return `
      <div class="cost-table-section">
        <h3>💼 جدول التكلفة الإجمالي</h3>
        <table class="detailed-cost-table">
          <thead>
            <tr>
              <th>البند</th>
              <th>القيمة ($)</th>
              <th>النسبة المئوية</th>
              <th>ملاحظات</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>🚢 تكلفة الشحن</td>
              <td>$${breakdown.shipping.toFixed(2)}</td>
              <td>${shippingPercent.toFixed(1)}%</td>
              <td>${this.getShippingNotes(breakdown)}</td>
            </tr>
            <tr>
              <td>🏛️ الجمارك</td>
              <td>$${breakdown.customs.toFixed(2)}</td>
              <td>${customsPercent.toFixed(1)}%</td>
              <td>${this.getCustomsNotes(breakdown)}</td>
            </tr>
            <tr>
              <td>📦 الخدمات الإضافية</td>
              <td>$${breakdown.valueAddedServices.toFixed(2)}</td>
              <td>${servicesPercent.toFixed(1)}%</td>
              <td>-</td>
            </tr>
            <tr class="total-row">
              <td>💵 الإجمالي</td>
              <td>$${breakdown.total.toFixed(2)}</td>
              <td>100%</td>
              <td>-</td>
            </tr>
          </tbody>
        </table>
      </div>
    `;
  }

  /**
   * عرض تحليل التكلفة
   */
  public renderCostAnalysis(breakdown: CostBreakdown): string {
    const items = [
      { name: 'الشحن', value: breakdown.shipping, icon: '🚢', color: '#3b82f6' },
      { name: 'الجمارك', value: breakdown.customs, icon: '🏛️', color: '#ef4444' },
      { name: 'الخدمات', value: breakdown.valueAddedServices, icon: '📦', color: '#10b981' },
    ];

    return `
      <div class="cost-analysis-section">
        <h3>📊 تحليل التكلفة</h3>
        <div class="analysis-bars">
          ${items.map(item => this.renderAnalysisBar(item, breakdown.total)).join('')}
        </div>
      </div>
    `;
  }

  /**
   * عرض تقرير الشحن المفصل
   */
  public renderShippingReport(breakdown: any, service: string): string {
    if (!breakdown.steps) {
      return '';
    }

    const isSea = service.includes('SEA') || service.includes('CBM');
    const serviceName = this.getServiceName(service);

    return `
      <div class="shipping-report-section">
        <h3>🚢 تفاصيل الشحن - ${serviceName}</h3>
        
        <!-- جدول خطوات الحساب -->
        <table class="shipping-details-table">
          <thead>
            <tr>
              <th style="width: 60px;">الخطوة</th>
              <th>البيان</th>
              <th>القيمة</th>
              <th>التفصيل</th>
            </tr>
          </thead>
          <tbody>
            ${this.renderShippingStepsRows(breakdown.steps, isSea, service)}
          </tbody>
        </table>
      </div>
    `;
  }

  /**
   * عرض تقرير الجمارك المفصل
   */
  public renderCustomsReport(customs: any): string {
    return `
      <div class="customs-report-section">
        <h3>🏛️ تقرير الجمارك التفصيلي</h3>
        
        <!-- معلومات أساسية -->
        <div class="customs-info-card">
          <div class="info-item">
            <span>المنطقة:</span>
            <strong>${customs.isNorthernProvince ? 'شمال + جنوب' : 'جنوب فقط'}</strong>
          </div>
          <div class="info-item">
            <span>المبلغ النهائي:</span>
            <strong>$${customs.finalPayableUSD.toFixed(2)}</strong>
          </div>
        </div>
        
        <!-- جدول المقارنة الشمال/الجنوب -->
        ${this.renderCustomsComparisonTable(customs)}
        
        <!-- جدول تفاصيل الرسوم -->
        ${this.renderFeesBreakdownTable(customs)}
      </div>
    `;
  }

  /**
   * عرض صفوف خطوات الشحن
   */
  private renderShippingStepsRows(steps: any, isSea: boolean, service: string): string {
    let html = '';
    let stepNumber = 1;

    if (isSea) {
      // عرض خطوات الشحن البحري
      if (steps.basePricePerCBM !== undefined) {
        html += this.renderStepRow(stepNumber++, 'سعر CBM الأساسي', `$${steps.basePricePerCBM.toFixed(2)}/CBM`, 'السعر الأساسي قبل المضاعفات');
      }
      if (steps.totalCBMCount !== undefined) {
        html += this.renderStepRow(stepNumber++, 'إجمالي CBM', `${steps.totalCBMCount.toFixed(2)} CBM`, 'حجم الشحنة الإجمالي');
      }
      if (steps.baseTotal !== undefined) {
        html += this.renderStepRow(stepNumber++, 'المبلغ الأساسي', `$${steps.baseTotal.toFixed(2)}`, 'سعر CBM × العدد');
      }
      if (steps.step6_profitPercentage !== undefined) {
        html += this.renderStepRow(stepNumber++, 'هامش الربح', `${(steps.step6_profitPercentage * 100).toFixed(0)}%`, 'هامش ربح WEPS');
      }
      if (steps.profitAmount !== undefined) {
        html += this.renderStepRow(stepNumber++, 'قيمة الربح', `$${steps.profitAmount.toFixed(2)}`, 'المبلغ المضاف كربح');
      }
      if (steps.totalDensitySurcharge !== undefined && steps.totalDensitySurcharge > 0) {
        html += this.renderStepRow(stepNumber++, 'رسوم الكثافة', `$${steps.totalDensitySurcharge.toFixed(2)}`, 'رسوم إضافية للوزن الثقيل', true);
      }
    } else {
      // عرض خطوات الشحن الجوي
      if (steps.baseRate !== undefined) {
        html += this.renderStepRow(stepNumber++, 'سعر الأساس', `$${steps.baseRate.toFixed(2)}/كجم`, 'سعر الشحن الأساسي');
      }
      if (steps.step2_productMultiplier !== undefined) {
        html += this.renderStepRow(stepNumber++, 'مضاعف المنتج', `×${steps.step2_productMultiplier.toFixed(2)}`, 'مضاعف نوع البضاعة');
      }
      if (steps.step3_afterProduct !== undefined) {
        html += this.renderStepRow(stepNumber++, 'بعد مضاعف المنتج', `$${steps.step3_afterProduct.toFixed(2)}/كجم`, 'السعر بعد تطبيق مضاعف المنتج');
      }
      if (steps.step4_routeMultiplier !== undefined) {
        html += this.renderStepRow(stepNumber++, 'مضاعف المسار', `×${steps.step4_routeMultiplier.toFixed(2)}`, 'مضاعف المسار الجغرافي');
      }
      if (steps.step6_weightMultiplier !== undefined) {
        html += this.renderStepRow(stepNumber++, 'مضاعف الوزن', `×${steps.step6_weightMultiplier.toFixed(2)}`, 'مضاعف الوزن الديناميكي');
      }
      if (steps.step8_profitMargin !== undefined) {
        html += this.renderStepRow(stepNumber++, 'هامش الربح', `$${steps.step8_profitMargin.toFixed(2)}/كجم`, 'ربح WEPS لكل كجم');
      }
      if (steps.step9_pricePerKg !== undefined) {
        html += this.renderStepRow(stepNumber++, 'السعر النهائي/كجم', `$${steps.step9_pricePerKg.toFixed(2)}`, 'السعر بعد كل التعديلات', true);
      }
    }

    return html;
  }

  /**
   * عرض صف واحد من خطوات الشحن
   */
  private renderStepRow(step: number, label: string, value: string, detail: string, highlight = false): string {
    return `
      <tr ${highlight ? 'style="background: #fff8e1;"' : ''}>
        <td style="text-align: center; font-weight: 600;">${step}</td>
        <td>${label}</td>
        <td style="font-weight: 600; color: #1a237e;">${value}</td>
        <td style="color: #6b7280; font-size: 13px;">${detail}</td>
      </tr>
    `;
  }

  /**
   * عرض جدول المقارنة الشمال/الجنوب للجمارك
   */
  private renderCustomsComparisonTable(customs: any): string {
    return `
      <div style="margin-bottom: 20px;">
        <h4 style="margin: 0 0 12px 0; color: #075985; font-size: 16px;">القيم المرجعية</h4>
        <table class="customs-comparison-table">
          <thead>
            <tr style="background: #e0f2fe;">
              <th style="padding: 10px; text-align: right; border: 1px solid #bae6fd;">البيان</th>
              <th style="padding: 10px; text-align: right; border: 1px solid #bae6fd;">الجنوب</th>
              ${customs.north ? '<th style="padding: 10px; text-align: right; border: 1px solid #bae6fd;">الشمال</th>' : ''}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style="padding: 10px; border: 1px solid #bae6fd;">القيمة الجمركية (ريال)</td>
              <td style="padding: 10px; border: 1px solid #bae6fd;">${customs.south.customsValue.toLocaleString('ar-YE')}</td>
              ${customs.north ? `<td style="padding: 10px; border: 1px solid #bae6fd;">${customs.north.customsValue.toLocaleString('ar-YE')}</td>` : ''}
            </tr>
            ${customs.north ? `
            <tr>
              <td style="padding: 10px; border: 1px solid #bae6fd;">القيمة السوقية (ريال)</td>
              <td style="padding: 10px; border: 1px solid #bae6fd;">-</td>
              <td style="padding: 10px; border: 1px solid #bae6fd;">${customs.north.marketValue.toLocaleString('ar-YE')}</td>
            </tr>
            ` : ''}
            <tr style="background: #f0f9ff; font-weight: 600;">
              <td style="padding: 10px; border: 1px solid #bae6fd;">الإجمالي (دولار)</td>
              <td style="padding: 10px; border: 1px solid #bae6fd;">$${customs.south.totalUSD.toFixed(2)}</td>
              ${customs.north ? `<td style="padding: 10px; border: 1px solid #bae6fd;">$${customs.north.totalUSD.toFixed(2)}</td>` : ''}
            </tr>
          </tbody>
        </table>
      </div>
    `;
  }

  /**
   * عرض جدول تفاصيل الرسوم الجمركية
   */
  private renderFeesBreakdownTable(customs: any): string {
    return `
      <div style="margin-bottom: 20px;">
        <h4 style="margin: 0 0 12px 0; color: #075985; font-size: 16px;">تحليل الرسوم (ريال يمني)</h4>
        <table class="customs-comparison-table">
          <thead>
            <tr style="background: #e0f2fe;">
              <th style="padding: 10px; text-align: right; border: 1px solid #bae6fd;">البيان</th>
              <th style="padding: 10px; text-align: right; border: 1px solid #bae6fd;">الجنوب</th>
              ${customs.north ? '<th style="padding: 10px; text-align: right; border: 1px solid #bae6fd;">الشمال</th>' : ''}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style="padding: 10px; border: 1px solid #bae6fd;">التعرفة الجمركية</td>
              <td style="padding: 10px; border: 1px solid #bae6fd;">${customs.south.tariff.toLocaleString('ar-YE')}</td>
              ${customs.north ? `<td style="padding: 10px; border: 1px solid #bae6fd;">${customs.north.tariffHalf.toLocaleString('ar-YE')}</td>` : ''}
            </tr>
            <tr>
              <td style="padding: 10px; border: 1px solid #bae6fd;">ضريبة المبيعات</td>
              <td style="padding: 10px; border: 1px solid #bae6fd;">${customs.south.salesTax.toLocaleString('ar-YE')}</td>
              ${customs.north ? `<td style="padding: 10px; border: 1px solid #bae6fd;">${customs.north.salesTax.toLocaleString('ar-YE')}</td>` : ''}
            </tr>
            <tr>
              <td style="padding: 10px; border: 1px solid #bae6fd;">ضريبة القيمة المضافة</td>
              <td style="padding: 10px; border: 1px solid #bae6fd;">${customs.south.vat.toLocaleString('ar-YE')}</td>
              ${customs.north ? `<td style="padding: 10px; border: 1px solid #bae6fd;">${customs.north.vat.toLocaleString('ar-YE')}</td>` : ''}
            </tr>
            <tr>
              <td style="padding: 10px; border: 1px solid #bae6fd;">ضريبة الأرباح</td>
              <td style="padding: 10px; border: 1px solid #bae6fd;">${customs.south.profitTax.toLocaleString('ar-YE')}</td>
              ${customs.north ? `<td style="padding: 10px; border: 1px solid #bae6fd;">${customs.north.profitTax.toLocaleString('ar-YE')}</td>` : ''}
            </tr>
            <tr>
              <td style="padding: 10px; border: 1px solid #bae6fd;">الرسوم الثابتة</td>
              <td style="padding: 10px; border: 1px solid #bae6fd;">${customs.south.fixedFees.toLocaleString('ar-YE')}</td>
              ${customs.north ? `<td style="padding: 10px; border: 1px solid #bae6fd;">${customs.north.fixedFees.toLocaleString('ar-YE')}</td>` : ''}
            </tr>
            <tr style="background: #f0f9ff; font-weight: 600;">
              <td style="padding: 10px; border: 1px solid #bae6fd;">الإجمالي</td>
              <td style="padding: 10px; border: 1px solid #bae6fd;">${customs.south.totalYER.toLocaleString('ar-YE')}</td>
              ${customs.north ? `<td style="padding: 10px; border: 1px solid #bae6fd;">${customs.north.totalYER.toLocaleString('ar-YE')}</td>` : ''}
            </tr>
          </tbody>
        </table>
      </div>
    `;
  }

  /**
   * عرض شريط تحليل واحد
   */
  private renderAnalysisBar(item: any, total: number): string {
    const percentage = total > 0 ? (item.value / total) * 100 : 0;
    return `
      <div class="analysis-item">
        <div class="analysis-label">
          <span>${item.icon} ${item.name}</span>
          <span>$${item.value.toFixed(2)}</span>
        </div>
        <div class="analysis-bar">
          <div class="bar-fill" style="width: ${percentage}%; background: ${item.color};"></div>
          <span class="percentage">${percentage.toFixed(1)}%</span>
        </div>
      </div>
    `;
  }

  /**
   * حساب النسبة المئوية
   */
  private calculatePercentage(value: number, total: number): number {
    return total > 0 ? (value / total) * 100 : 0;
  }

  /**
   * الحصول على اسم الخدمة
   */
  private getServiceName(service: string): string {
    const serviceNames: Record<string, string> = {
      'WEPS_EXPRESS_YEMEN': 'ويبس اكسبريس',
      'AIR_ECO_UAE__TRUCK_YEMEN': 'جو اقتصادي عبر الإمارات',
      'SEA_CBM_VIA_UAE_TRUCK_YEMEN': 'بحر (م³) عبر الإمارات',
    };
    return serviceNames[service] || service;
  }

  /**
   * الحصول على ملاحظات الشحن
   */
  private getShippingNotes(breakdown: CostBreakdown): string {
    if (breakdown.customs > 0 && breakdown.customs < breakdown.shipping) {
      return 'التكلفة الأساسية للشحن';
    }
    return 'شحن دولي';
  }

  /**
   * الحصول على ملاحظات الجمارك
   */
  private getCustomsNotes(breakdown: CostBreakdown): string {
    const customsBreakdown = breakdown.customsBreakdown as CustomsCalculationResult | undefined;
    if (customsBreakdown?.isNorthernProvince) {
      return 'شمال + جنوب (جمارك مزدوجة)';
    }
    return 'جنوب فقط';
  }
}

export default CostReportRenderer;
