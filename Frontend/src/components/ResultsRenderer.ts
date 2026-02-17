/**
 * Results Renderer - Renders shipping calculation results
 */

import type { ShippingCalculation, ServiceComparison } from '../types';
import { CostReportRenderer } from './CostReportRenderer';

export class ResultsRenderer {
  /**
   * Render calculation results
   */
  public renderResults(calculation: ShippingCalculation, containerId: string): void {
    const container = document.getElementById(containerId);
    if (!container) return;

    container.innerHTML = this.generateResultsHTML(calculation);
  }

  /**
   * Generate HTML for results
   */
  private generateResultsHTML(calculation: ShippingCalculation): string {
    const { breakdown, duration, recommendations } = calculation;
    const costReport = new CostReportRenderer();

    let html = '<div class="enhanced-results">';

    // 1. الملخص التنفيذي
    html += costReport.renderExecutiveSummary(calculation);

    // 2. جدول التكلفة الإجمالي
    html += costReport.renderTotalCostTable(breakdown);

    // 3. تحليل التكلفة
    html += costReport.renderCostAnalysis(breakdown);

    // 4. تقرير الشحن المفصل
    html += costReport.renderShippingReport(breakdown, calculation.service || '');

    // 5. تقرير الجمارك المفصل
    if (breakdown.customsBreakdown) {
      html += costReport.renderCustomsReport(breakdown.customsBreakdown);
    }

    // 6. تفاصيل المدة
    html += '<div class="duration-breakdown">';
    html += '<h4>تفاصيل المدة</h4>';
    html += `<p>⏱️ أيام المعالجة: ${duration.processingDays}</p>`;
    html += `<p>🚚 أيام الشحن: ${duration.shippingDays}</p>`;
    html += `<p>📅 المدة الكلية: ${duration.minDays} - ${duration.maxDays} يوم</p>`;
    html += '</div>';

    // 7. التوصيات
    if (recommendations.length > 0) {
      html += '<div class="recommendations">';
      html += '<h4>التوصيات</h4>';
      for (const rec of recommendations) {
        const priorityClass = rec.priority === 'high' ? 'high' : rec.priority === 'medium' ? 'medium' : 'low';
        html += `<div class="recommendation recommendation-${priorityClass}">`;
        html += `<p><strong>${rec.reason}</strong></p>`;
        html += '</div>';
      }
      html += '</div>';
    }

    html += '</div>';

    return html;
  }

  /**
   * Render a breakdown item
   */
  private renderBreakdownItem(
    label: string,
    value: number,
    isNegative = false,
    isBold = false
  ): string {
    const formattedValue = isNegative ? `-$${Math.abs(value).toFixed(2)}` : `$${value.toFixed(2)}`;
    const style = isBold ? 'font-weight: 800; color: #f58220;' : '';
    const sign = isNegative ? '-' : '';

    return `
      <div class="cost-item" style="${style}">
        <span>${label}</span>
        <span>${sign}${formattedValue}</span>
      </div>
    `;
  }

  /**
   * Render calculation steps (product multiplier, route multiplier, etc.)
   */
  private renderCalculationSteps(breakdown: any, serviceType: string): string {
    let html = '<div class="calculation-steps" style="background: #f9fafb; padding: 16px; border-radius: 8px; margin: 16px 0;">';
    html += '<h4 style="margin: 0 0 12px 0; color: #1a237e; font-size: 16px;">📊 خطوات الحساب</h4>';
    
    if (serviceType.includes('SEA') || serviceType.includes('CBM')) {
      // عرض خطوات الشحن البحري
      if (breakdown.basePricePerCBM !== undefined) {
        html += this.renderCalculationStep('سعر CBM الأساسي', `$${breakdown.basePricePerCBM.toFixed(2)}/CBM`);
      }
      if (breakdown.baseTotal !== undefined) {
        html += this.renderCalculationStep('المبلغ الأساسي', `$${breakdown.baseTotal.toFixed(2)}`);
      }
      if (breakdown.afterProductMultiplier !== undefined) {
        html += this.renderCalculationStep('بعد مضاعف المنتج', `$${breakdown.afterProductMultiplier.toFixed(2)}`);
      }
      if (breakdown.afterRouteMultiplier !== undefined) {
        html += this.renderCalculationStep('بعد مضاعف المسار', `$${breakdown.afterRouteMultiplier.toFixed(2)}`);
      }
      if (breakdown.profitAmount > 0) {
        html += this.renderCalculationStep('هامش الربح (20%)', `$${breakdown.profitAmount.toFixed(2)}`, true);
      }
      if (breakdown.hasDensitySurcharge) {
        html += this.renderCalculationStep('رسوم الكثافة (10%)', `$${breakdown.densitySurcharge.toFixed(2)}`, false, true);
      }
    } else {
      // عرض خطوات الشحن الجوي
      if (breakdown.baseRate !== undefined) {
        html += this.renderCalculationStep('سعر الأساس للملابس', `$${breakdown.baseRate.toFixed(2)}/كجم`);
      }
      if (breakdown.afterProduct !== undefined) {
        html += this.renderCalculationStep('السعر بعد مضاعف المنتج', `$${breakdown.afterProduct.toFixed(2)}/كجم`);
      }
      if (breakdown.afterRoute !== undefined) {
        html += this.renderCalculationStep('السعر بعد مضاعف المسار', `$${breakdown.afterRoute.toFixed(2)}/كجم`);
      }
      if (breakdown.weightMultiplier !== undefined) {
        html += this.renderCalculationStep('مضاعف الوزن', `×${breakdown.weightMultiplier}`);
      }
      if (breakdown.priceBeforeProfit !== undefined) {
        html += this.renderCalculationStep('السعر قبل الربح', `$${breakdown.priceBeforeProfit.toFixed(2)}/كجم`);
      }
      if (breakdown.finalPricePerKg !== undefined) {
        html += this.renderCalculationStep('السعر النهائي/كجم', `$${breakdown.finalPricePerKg.toFixed(2)}`, true);
      }
    }
    
    html += '</div>';
    return html;
  }

  /**
   * Helper to render a single calculation step
   */
  private renderCalculationStep(
    label: string, 
    value: string, 
    highlight = false,
    warning = false
  ): string {
    let bgColor = 'white';
    let borderColor = '#e5e7eb';
    
    if (highlight) {
      bgColor = '#fff8e1';
      borderColor = '#ffc107';
    } else if (warning) {
      bgColor = '#fff3e0';
      borderColor = '#ff9800';
    }
    
    return `
      <div style="
        display: flex;
        justify-content: space-between;
        padding: 8px 12px;
        margin-bottom: 6px;
        background: ${bgColor};
        border-right: 3px solid ${borderColor};
        border-radius: 4px;
        font-size: 14px;
      ">
        <span style="color: #4b5563;">${label}</span>
        <span style="font-weight: 600; color: #1a237e;">${value}</span>
      </div>
    `;
  }

  /**
   * Render customs breakdown details
   */
  private renderCustomsBreakdown(customs: any): string {
    let html = '<div class="customs-breakdown" style="background: #f0f9ff; padding: 16px; border-radius: 8px; margin: 16px 0; border: 1px solid #bae6fd;">';
    html += '<h4 style="margin: 0 0 12px 0; color: #0369a1; font-size: 16px;">🏛️ تفاصيل الجمارك</h4>';

    // Table 1: Reference Values
    html += '<div style="margin-bottom: 16px;">';
    html += '<h5 style="margin: 0 0 8px 0; color: #075985; font-size: 14px;">القيم المرجعية</h5>';
    html += '<table style="width: 100%; border-collapse: collapse; font-size: 13px;">';
    html += '<thead><tr style="background: #e0f2fe;">';
    html += '<th style="padding: 6px 8px; text-align: right; border: 1px solid #bae6fd;">البيان</th>';
    html += '<th style="padding: 6px 8px; text-align: right; border: 1px solid #bae6fd;">الجنوب</th>';
    if (customs.north) {
      html += '<th style="padding: 6px 8px; text-align: right; border: 1px solid #bae6fd;">الشمال</th>';
    }
    html += '</tr></thead><tbody>';

    // Customs Value
    html += '<tr>';
    html += '<td style="padding: 6px 8px; border: 1px solid #bae6fd;">القيمة الجمركية (ريال)</td>';
    html += `<td style="padding: 6px 8px; border: 1px solid #bae6fd;">${customs.south.customsValue.toLocaleString('ar-YE')}</td>`;
    if (customs.north) {
      html += `<td style="padding: 6px 8px; border: 1px solid #bae6fd;">${customs.north.customsValue.toLocaleString('ar-YE')}</td>`;
    }
    html += '</tr>';

    // Market Value (North only)
    if (customs.north) {
      html += '<tr>';
      html += '<td style="padding: 6px 8px; border: 1px solid #bae6fd;">القيمة السوقية (ريال)</td>';
      html += '<td style="padding: 6px 8px; border: 1px solid #bae6fd;">-</td>';
      html += `<td style="padding: 6px 8px; border: 1px solid #bae6fd;">${customs.north.marketValue.toLocaleString('ar-YE')}</td>`;
      html += '</tr>';
    }

    // Total USD
    html += '<tr style="background: #f0f9ff; font-weight: 600;">';
    html += '<td style="padding: 6px 8px; border: 1px solid #bae6fd;">الإجمالي (دولار)</td>';
    html += `<td style="padding: 6px 8px; border: 1px solid #bae6fd;">$${customs.south.totalUSD.toFixed(2)}</td>`;
    if (customs.north) {
      html += `<td style="padding: 6px 8px; border: 1px solid #bae6fd;">$${customs.north.totalUSD.toFixed(2)}</td>`;
    }
    html += '</tr>';

    html += '</tbody></table>';
    html += '</div>';

    // Table 2: Fee Analysis
    html += '<div style="margin-bottom: 12px;">';
    html += '<h5 style="margin: 0 0 8px 0; color: #075985; font-size: 14px;">تحليل الرسوم (ريال يمني)</h5>';
    html += '<table style="width: 100%; border-collapse: collapse; font-size: 13px;">';
    html += '<thead><tr style="background: #e0f2fe;">';
    html += '<th style="padding: 6px 8px; text-align: right; border: 1px solid #bae6fd;">البيان</th>';
    html += '<th style="padding: 6px 8px; text-align: right; border: 1px solid #bae6fd;">الجنوب</th>';
    if (customs.north) {
      html += '<th style="padding: 6px 8px; text-align: right; border: 1px solid #bae6fd;">الشمال</th>';
    }
    html += '</tr></thead><tbody>';

    // Tariff
    html += '<tr>';
    html += '<td style="padding: 6px 8px; border: 1px solid #bae6fd;">التعرفة الجمركية</td>';
    html += `<td style="padding: 6px 8px; border: 1px solid #bae6fd;">${customs.south.tariff.toLocaleString('ar-YE')}</td>`;
    if (customs.north) {
      html += `<td style="padding: 6px 8px; border: 1px solid #bae6fd;">${customs.north.tariffHalf.toLocaleString('ar-YE')}</td>`;
    }
    html += '</tr>';

    // Sales Tax
    html += '<tr>';
    html += '<td style="padding: 6px 8px; border: 1px solid #bae6fd;">ضريبة المبيعات</td>';
    html += `<td style="padding: 6px 8px; border: 1px solid #bae6fd;">${customs.south.salesTax.toLocaleString('ar-YE')}</td>`;
    if (customs.north) {
      html += `<td style="padding: 6px 8px; border: 1px solid #bae6fd;">${customs.north.salesTax.toLocaleString('ar-YE')}</td>`;
    }
    html += '</tr>';

    // VAT
    html += '<tr>';
    html += '<td style="padding: 6px 8px; border: 1px solid #bae6fd;">ضريبة القيمة المضافة</td>';
    html += `<td style="padding: 6px 8px; border: 1px solid #bae6fd;">${customs.south.vat.toLocaleString('ar-YE')}</td>`;
    if (customs.north) {
      html += `<td style="padding: 6px 8px; border: 1px solid #bae6fd;">${customs.north.vat.toLocaleString('ar-YE')}</td>`;
    }
    html += '</tr>';

    // Profit Tax
    html += '<tr>';
    html += '<td style="padding: 6px 8px; border: 1px solid #bae6fd;">ضريبة الأرباح</td>';
    html += `<td style="padding: 6px 8px; border: 1px solid #bae6fd;">${customs.south.profitTax.toLocaleString('ar-YE')}</td>`;
    if (customs.north) {
      html += `<td style="padding: 6px 8px; border: 1px solid #bae6fd;">${customs.north.profitTax.toLocaleString('ar-YE')}</td>`;
    }
    html += '</tr>';

    // Fixed Fees
    html += '<tr>';
    html += '<td style="padding: 6px 8px; border: 1px solid #bae6fd;">الرسوم الثابتة</td>';
    html += `<td style="padding: 6px 8px; border: 1px solid #bae6fd;">${customs.south.fixedFees.toLocaleString('ar-YE')}</td>`;
    if (customs.north) {
      html += `<td style="padding: 6px 8px; border: 1px solid #bae6fd;">${customs.north.fixedFees.toLocaleString('ar-YE')}</td>`;
    }
    html += '</tr>';

    // Total
    html += '<tr style="background: #f0f9ff; font-weight: 600;">';
    html += '<td style="padding: 6px 8px; border: 1px solid #bae6fd;">الإجمالي</td>';
    html += `<td style="padding: 6px 8px; border: 1px solid #bae6fd;">${customs.south.totalYER.toLocaleString('ar-YE')}</td>`;
    if (customs.north) {
      html += `<td style="padding: 6px 8px; border: 1px solid #bae6fd;">${customs.north.totalYER.toLocaleString('ar-YE')}</td>`;
    }
    html += '</tr>';

    html += '</tbody></table>';
    html += '</div>';

    // Final Payable
    html += '<div style="background: #fef3c7; padding: 10px; border-radius: 6px; border: 1px solid #fbbf24; margin-top: 12px;">';
    html += `<p style="margin: 0; font-weight: 600; color: #92400e; font-size: 14px;">`;
    html += `💵 المبلغ النهائي المستحق: <strong>$${customs.finalPayableUSD.toFixed(2)}</strong>`;
    if (customs.isNorthernProvince) {
      html += ` <span style="color: #dc2626;">(شمال + جنوب)</span>`;
    } else {
      html += ` <span style="color: #059669;">(جنوب فقط)</span>`;
    }
    html += `</p>`;
    html += '</div>';

    html += '</div>';
    return html;
  }

  /**
   * Render service comparison table
   */
  public renderComparison(services: ServiceComparison[], containerId: string): void {
    const container = document.getElementById(containerId);
    if (!container) return;

    let html = '<div class="comparison-section">';
    html += '<h3>مقارنة جميع خيارات الشحن</h3>';
    html += '<table class="comparison-table">';
    html += '<thead><tr><th>الخدمة</th><th>التكلفة</th><th>المدة</th><th>المميزات</th></tr></thead>';
    html += '<tbody>';

    for (const service of services) {
      html += '<tr>';
      html += `<td>${service.service}</td>`;
      html += `<td><strong>$${service.cost.toFixed(2)}</strong></td>`;
      html += `<td>${service.duration.minDays} - ${service.duration.maxDays} يوم</td>`;
      html += `<td>${service.features.join(' | ')}</td>`;
      html += '</tr>';
    }

    html += '</tbody></table></div>';

    container.innerHTML = html;
  }

  /**
   * Generate HTML for download - Enhanced version with Cost Report
   */
  public generateDownloadHTML(calculation: ShippingCalculation, shipmentData: any): string {
    const date = new Date().toLocaleDateString('ar-EG');
    const offerNumber = `WEPS-${Date.now().toString(36).toUpperCase()}`;
    const costReport = new CostReportRenderer();

    let html = `
      <!DOCTYPE html>
      <html lang="ar" dir="rtl">
      <head>
        <meta charset="UTF-8">
        <title>تقرير تكلفة شحن ويبس #${offerNumber}</title>
        <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&display=swap" rel="stylesheet">
        <style>
          body { 
            font-family: 'Cairo', Arial, sans-serif; 
            direction: rtl; 
            padding: 40px; 
            margin: 0;
            background: #f9fafb;
          }
          .header { 
            text-align: center; 
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 40px; 
            border-radius: 20px;
            margin-bottom: 30px; 
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
          }
          .logo { font-size: 42px; font-weight: 900; margin-bottom: 10px; }
          .offer-number { font-size: 24px; font-weight: 700; margin-top: 10px; opacity: 0.9; }
          .offer-date { font-size: 18px; margin-top: 5px; opacity: 0.8; }
          .section { 
            background: white;
            padding: 30px;
            margin-bottom: 30px; 
            border-radius: 15px;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.07);
          }
          .section h3 { 
            color: #1a237e; 
            font-size: 22px;
            margin: 0 0 20px 0;
            padding-bottom: 15px;
            border-bottom: 3px solid #f58220;
          }
          table { 
            width: 100%; 
            border-collapse: separate; 
            border-spacing: 0;
            margin-top: 15px;
            border-radius: 8px;
            overflow: hidden;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
          }
          thead {
            background: linear-gradient(to bottom, #f8f9fa, #e9ecef);
          }
          th, td { 
            border-bottom: 1px solid #e9ecef;
            padding: 12px 15px; 
            text-align: right; 
          }
          th { 
            font-weight: 600;
            color: #495057;
          }
          .total { 
            background: #fff8e1 !important;
            font-weight: 900; 
            font-size: 18px; 
          }
          .footer { 
            text-align: center; 
            margin-top: 40px; 
            padding: 30px;
            background: white;
            border-radius: 15px;
            color: #6b7280; 
            font-size: 14px;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.07);
          }
          .info-card {
            background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%);
            padding: 20px;
            border-radius: 10px;
            margin-bottom: 20px;
            border: 2px solid #bae6fd;
          }
          .info-card .info-item {
            display: flex;
            justify-content: space-between;
            padding: 10px 0;
            border-bottom: 1px solid #bae6fd;
          }
          .info-card .info-item:last-child {
            border-bottom: none;
          }
          
          /* Print styles */
          @media print {
            body { padding: 20px; }
            .section { 
              page-break-inside: avoid;
              box-shadow: none;
              border: 1px solid #e9ecef;
            }
            table { page-break-inside: auto; }
            tr { page-break-inside: avoid; }
            .header {
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="logo">🚢 WEPS SHIPPING</div>
          <div class="offer-number">تقرير تكلفة الشحن #${offerNumber}</div>
          <div class="offer-date">التاريخ: ${date}</div>
        </div>
    `;

    // Executive Summary
    html += costReport.renderExecutiveSummary(calculation);

    // Shipment Information
    html += `
      <div class="section">
        <h3>📦 معلومات الشحنة</h3>
        <div class="info-card">
          <div class="info-item">
            <span>الوزن الإجمالي:</span>
            <strong>${shipmentData.weight || 'N/A'} كجم</strong>
          </div>
          <div class="info-item">
            <span>قيمة البضاعة:</span>
            <strong>$${shipmentData.value || 'N/A'}</strong>
          </div>
          <div class="info-item">
            <span>دولة المنشأ:</span>
            <strong>${shipmentData.origin || 'N/A'}</strong>
          </div>
          <div class="info-item">
            <span>الوجهة:</span>
            <strong>${shipmentData.destination || 'N/A'}</strong>
          </div>
          <div class="info-item">
            <span>نوع الخدمة:</span>
            <strong>${calculation.service || 'WEPS_EXPRESS_YEMEN'}</strong>
          </div>
        </div>
      </div>
    `;

    // Total Cost Table
    html += costReport.renderTotalCostTable(calculation.breakdown);

    // Cost Analysis
    html += costReport.renderCostAnalysis(calculation.breakdown);

    // Shipping Report
    html += costReport.renderShippingReport(calculation.breakdown, calculation.service || '');

    // Customs Report
    if (calculation.breakdown.customsBreakdown) {
      html += costReport.renderCustomsReport(calculation.breakdown.customsBreakdown);
    }

    // Duration Details
    html += `
      <div class="section">
        <h3>⏱️ مدة التسليم المتوقعة</h3>
        <table>
          <tr><th>البيان</th><th>القيمة</th></tr>
          <tr><td>أيام المعالجة</td><td>${calculation.duration.processingDays} يوم</td></tr>
          <tr><td>أيام الشحن</td><td>${calculation.duration.shippingDays} يوم</td></tr>
          <tr><td>المدة الكلية</td><td>${calculation.duration.minDays} - ${calculation.duration.maxDays} يوم</td></tr>
          ${calculation.duration.estimatedDelivery ? `<tr><td>تاريخ التسليم المتوقع</td><td>${calculation.duration.estimatedDelivery.toLocaleDateString('ar-EG')}</td></tr>` : ''}
        </table>
      </div>
    `;

    // Footer
    html += `
      <div class="footer">
        <p style="margin: 0; font-size: 18px; font-weight: 700; color: #0b1220;">© WEPS Platform - ${new Date().getFullYear()}</p>
        <p style="margin: 10px 0; font-size: 16px;">📞 الدعم الفني: +9671510656</p>
        <p style="margin: 20px 0 0 0; font-size: 14px; color: #f58220; font-weight: 600;">
          ⚠️ ملاحظة هامة: يرجى كتابة رقم العرض (<strong>${offerNumber}</strong>) على الشحنة أثناء التسليم
        </p>
        <p style="margin: 10px 0 0 0; font-size: 12px; color: #6b7280;">
          هذا العرض صادر عن حاسبة ويبس للشحن الذكي ويعتبر مرجعاً رسمياً للتكلفة
        </p>
      </div>
      </body>
      </html>
    `;

    return html;
  }

  /**
   * Download results as HTML file
   */
  public downloadAsHTML(calculation: ShippingCalculation, shipmentData: any): void {
    const html = this.generateDownloadHTML(calculation, shipmentData);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = `weps-quote-${Date.now()}.html`;
    link.click();

    URL.revokeObjectURL(url);
  }

  /**
   * Generate WhatsApp message for results
   */
  public generateWhatsAppMessage(calculation: ShippingCalculation, shipmentData: any): string {
    let message = '*عرض شحن من ويبس*\n\n';
    message += `💰 التكلفة الإجمالية: $${calculation.totalCost.toFixed(2)}\n`;
    message += `⏱️ مدة التسليم: ${calculation.duration.minDays}-${calculation.duration.maxDays} يوم\n`;
    message += `📦 الوزن: ${shipmentData.weight || 'N/A'} كجم\n`;
    message += `💵 قيمة البضاعة: $${shipmentData.value || 'N/A'}\n`;
    message += `\n_مع حاسبة ويبس للشحن الذكي_`;

    return message;
  }

  /**
   * Share results via WhatsApp
   */
  public shareViaWhatsApp(calculation: ShippingCalculation, shipmentData: any): void {
    const message = this.generateWhatsAppMessage(calculation, shipmentData);
    const whatsappUrl = `https://wa.me/9671510656?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, '_blank');
  }
}

export default ResultsRenderer;
