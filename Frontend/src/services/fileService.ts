/**
 * File Service - Handles file uploads and parsing (PDF, Excel, Images)
 */

import type { FileUpload, ParsedFileData } from '../types';
import { ALLOWED_FILE_TYPES, MAX_FILE_SIZE } from '../config/constants';

declare global {
  interface Window {
    XLSX: any;
    pdfjsLib: any;
    mammoth: any;
    Tesseract: any;
  }
}

export class FileService {
  /**
   * Validate file type and size
   */
  public static validateFile(file: File): { valid: boolean; error?: string } {
    if (!ALLOWED_FILE_TYPES.includes(file.type)) {
      return {
        valid: false,
        error: 'نوع الملف غير مدعوم. الأنواع المدعومة: PDF, Excel, Word, صور',
      };
    }

    if (file.size > MAX_FILE_SIZE) {
      return {
        valid: false,
        error: `حجم الملف كبير جداً. الحد الأقصى ${MAX_FILE_SIZE / 1024 / 1024} ميجابايت`,
      };
    }

    return { valid: true };
  }

  /**
   * Parse uploaded file and extract data
   */
  public static async parseFile(file: File): Promise<ParsedFileData> {
    const extension = file.name.split('.').pop()?.toLowerCase();

    try {
      switch (extension) {
        case 'xlsx':
        case 'xls':
          return await this.parseExcel(file);
        case 'pdf':
          return await this.parsePDF(file);
        case 'docx':
        case 'doc':
          return await this.parseWord(file);
        case 'jpg':
        case 'jpeg':
        case 'png':
          return await this.parseImage(file);
        default:
          return await this.parsePDF(file); // Default to PDF
      }
    } catch (error) {
      console.error('Error parsing file:', error);
      throw new Error('فشل في تحليل الملف. يرجى المحاولة مرة أخرى.');
    }
  }

  /**
   * Parse Excel file
   */
  private static async parseExcel(file: File): Promise<ParsedFileData> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = async (e) => {
        try {
          const data = e.target?.result;
          const workbook = window.XLSX.read(data, { type: 'binary' });

          // Get first sheet
          const sheetName = workbook.SheetNames[0];
          const sheet = workbook.Sheets[sheetName];

          // Convert to JSON
          const jsonData = window.XLSX.utils.sheet_to_json(sheet, { header: 1 });

          // Extract data from rows
          const parsed = this.extractDataFromRows(jsonData);
          resolve(parsed);
        } catch (error) {
          reject(error);
        }
      };

      reader.onerror = () => reject(new Error('فشل في قراءة ملف Excel'));
      reader.readAsBinaryString(file);
    });
  }

  /**
   * Parse PDF file
   */
  private static async parsePDF(file: File): Promise<ParsedFileData> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = async (e) => {
        try {
          const typedArray = new Uint8Array(e.target?.result as ArrayBuffer);
          const pdf = await window.pdfjsLib.getDocument({ data: typedArray }).promise;

          let fullText = '';

          for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const textContent = await page.getTextContent();
            const pageText = textContent.items.map((item: any) => item.str).join(' ');
            fullText += pageText + '\n';
          }

          const parsed = this.extractDataFromText(fullText);
          resolve(parsed);
        } catch (error) {
          reject(error);
        }
      };

      reader.onerror = () => reject(new Error('فشل في قراءة ملف PDF'));
      reader.readAsArrayBuffer(file);
    });
  }

  /**
   * Parse Word document
   */
  private static async parseWord(file: File): Promise<ParsedFileData> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = async (e) => {
        try {
          const arrayBuffer = e.target?.result as ArrayBuffer;
          const result = await window.mammoth.extractRawText({ arrayBuffer });

          const parsed = this.extractDataFromText(result.value);
          resolve(parsed);
        } catch (error) {
          reject(error);
        }
      };

      reader.onerror = () => reject(new Error('فشل في قراءة ملف Word'));
      reader.readAsArrayBuffer(file);
    });
  }

  /**
   * Parse image using OCR (Tesseract)
   */
  private static async parseImage(file: File): Promise<ParsedFileData> {
    try {
      const result = await window.Tesseract.recognize(file, 'eng+ara', {
        logger: (m: any) => console.log(m),
      });

      const parsed = this.extractDataFromText(result.data.text);
      return parsed;
    } catch (error) {
      throw new Error('فشل في قراءة الصورة. يرجى المحاولة بصورة أوضح.');
    }
  }

  /**
   * Extract data from Excel rows
   */
  private static extractDataFromRows(rows: any[][]): ParsedFileData {
    const data: ParsedFileData = {};

    // Look for common patterns in invoice/data files
    for (const row of rows) {
      const rowText = row.join(' ').toLowerCase();

      // Customer name
      if (rowText.includes('customer') || rowText.includes('عميل')) {
        data.customer = { name: row[row.length - 1] || '' } as any;
      }

      // Product value
      if (rowText.includes('total') || rowText.includes('مجموع') || rowText.includes('amount')) {
        const value = parseFloat(row[row.length - 1]);
        if (!isNaN(value)) {
          data.product = { value } as any;
        }
      }

      // Product description
      if (rowText.includes('description') || rowText.includes('وصف')) {
        data.product = { ...data.product, description: row[row.length - 1] || '' } as any;
      }

      // Phone number
      const phoneMatch = rowText.match(/(\+?\d{10,15})/);
      if (phoneMatch) {
        data.customer = { ...data.customer, phone: phoneMatch[0] } as any;
      }
    }

    return data;
  }

  /**
   * Extract data from text content
   */
  private static extractDataFromText(text: string): ParsedFileData {
    const data: ParsedFileData = {};

    // Extract email
    const emailMatch = text.match(/[\w.-]+@[\w.-]+\.\w+/);
    if (emailMatch) {
      // Would be part of customer data
    }

    // Extract phone numbers
    const phoneMatches = text.match(/(\+?\d{10,15})/g);
    if (phoneMatches && phoneMatches.length > 0) {
      data.customer = { phone: phoneMatches[0] } as any;
    }

    // Extract monetary values (USD, $, etc.)
    const valueMatches = text.match(/(\$|USD|usd)\s*:?\s*([\d,]+\.?\d*)/g);
    if (valueMatches && valueMatches.length > 0) {
      const value = parseFloat(valueMatches[0].replace(/[^\d.]/g, ''));
      if (!isNaN(value)) {
        data.product = { value } as any;
      }
    }

    // Extract dimensions (L x W x H pattern)
    const dimensionMatch = text.match(/(\d+)\s*[x×]\s*(\d+)\s*[x×]\s*(\d+)/);
    if (dimensionMatch) {
      data.parcels = [{
        length: parseFloat(dimensionMatch[1]),
        width: parseFloat(dimensionMatch[2]),
        height: parseFloat(dimensionMatch[3]),
        weight: 1, // Default
        quantity: 1,
      }];
    }

    return data;
  }

  /**
   * Track upload progress
   */
  public static async uploadWithProgress(
    file: File,
    onProgress: (progress: number) => void
  ): Promise<ParsedFileData> {
    onProgress(0);

    // Simulate progress for better UX
    const progressInterval = setInterval(() => {
      onProgress(Math.random() * 50);
    }, 200);

    try {
      const result = await this.parseFile(file);
      clearInterval(progressInterval);
      onProgress(100);
      return result;
    } catch (error) {
      clearInterval(progressInterval);
      throw error;
    }
  }

  /**
   * Format file size for display
   */
  public static formatFileSize(bytes: number): string {
    if (bytes < 1024) return bytes + ' bytes';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }

  /**
   * Get file icon/type
   */
  public static getFileType(file: File): string {
    const extension = file.name.split('.').pop()?.toLowerCase();

    const types: Record<string, string> = {
      pdf: 'pdf',
      xlsx: 'excel',
      xls: 'excel',
      docx: 'word',
      doc: 'word',
      jpg: 'image',
      jpeg: 'image',
      png: 'image',
    };

    return types[extension || ''] || 'file';
  }
}

export default FileService;
