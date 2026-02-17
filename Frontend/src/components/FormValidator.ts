/**
 * Form Validator - Validates form inputs
 */

import type { FieldValidation, ValidationResult } from '../types';
import { VALIDATION, ERROR_MESSAGES } from '../config/constants';

export class FormValidator {
  private errors: Record<string, string> = {};
  private touched: Record<string, boolean> = {};

  /**
   * Validate a single field
   */
  public validateField(
    value: string,
    fieldName: string,
    validation: FieldValidation
  ): { valid: boolean; error?: string } {
    // Check required
    if (validation.required && !value.trim()) {
      return { valid: false, error: ERROR_MESSAGES.required };
    }

    // Skip other validations if empty and not required
    if (!value.trim() && !validation.required) {
      return { valid: true };
    }

    // Check pattern
    if (validation.pattern && !validation.pattern.test(value)) {
      if (fieldName === 'phone' || fieldName.includes('Phone')) {
        return { valid: false, error: ERROR_MESSAGES.invalidPhone };
      } else if (fieldName === 'email' || fieldName.includes('Email')) {
        return { valid: false, error: ERROR_MESSAGES.invalidEmail };
      } else if (fieldName === 'name' || fieldName.includes('Name')) {
        return { valid: false, error: ERROR_MESSAGES.invalidName };
      }
      return { valid: false, error: ERROR_MESSAGES.required };
    }

    // Check min/max for numbers
    if (validation.min !== undefined) {
      const numValue = parseFloat(value);
      if (!isNaN(numValue) && numValue < validation.min) {
        return { valid: false, error: `القيمة يجب أن تكون ${validation.min} على الأقل` };
      }
    }

    if (validation.max !== undefined) {
      const numValue = parseFloat(value);
      if (!isNaN(numValue) && numValue > validation.max) {
        return { valid: false, error: `القيمة يجب أن تكون ${validation.max} على الأكثر` };
      }
    }

    // Custom validation
    if (validation.custom) {
      const customResult = validation.custom(value);
      if (customResult !== true) {
        return { valid: false, error: typeof customResult === 'string' ? customResult : ERROR_MESSAGES.required };
      }
    }

    return { valid: true };
  }

  /**
   * Validate phone number (Yemen format)
   */
  public validatePhone(phone: string, country = 'YE'): { valid: boolean; error?: string } {
    const cleaned = phone.replace(/[\s\-\(\)]/g, '');

    if (country === 'YE') {
      const valid = VALIDATION.phone.yemen.test(cleaned);
      return {
        valid,
        error: valid ? undefined : ERROR_MESSAGES.invalidPhone,
      };
    }

    const valid = VALIDATION.phone.general.test(cleaned);
    return {
      valid,
      error: valid ? undefined : ERROR_MESSAGES.invalidPhone,
    };
  }

  /**
   * Validate email
   */
  public validateEmail(email: string): { valid: boolean; error?: string } {
    const valid = VALIDATION.email.test(email);
    return {
      valid,
      error: valid ? undefined : ERROR_MESSAGES.invalidEmail,
    };
  }

  /**
   * Validate name (letters only)
   */
  public validateName(name: string): { valid: boolean; error?: string } {
    const valid = VALIDATION.name.test(name);
    return {
      valid,
      error: valid ? undefined : ERROR_MESSAGES.invalidName,
    };
  }

  /**
   * Validate coordinates
   */
  public validateCoordinates(lat: string, lng: string): { valid: boolean; error?: string } {
    const latNum = parseFloat(lat);
    const lngNum = parseFloat(lng);

    if (isNaN(latNum) || isNaN(lngNum)) {
      return { valid: false, error: ERROR_MESSAGES.invalidCoordinates };
    }

    if (latNum < VALIDATION.coordinates.lat.min || latNum > VALIDATION.coordinates.lat.max) {
      return { valid: false, error: 'خط العرض يجب أن يكون بين -90 و 90' };
    }

    if (lngNum < VALIDATION.coordinates.lng.min || lngNum > VALIDATION.coordinates.lng.max) {
      return { valid: false, error: 'خط الطول يجب أن يكون بين -180 و 180' };
    }

    return { valid: true };
  }

  /**
   * Validate dimensions (L, W, H)
   */
  public validateDimensions(length: string, width: string, height: string): { valid: boolean; error?: string } {
    const l = parseFloat(length);
    const w = parseFloat(width);
    const h = parseFloat(height);

    if (isNaN(l) || isNaN(w) || isNaN(h)) {
      return { valid: false, error: 'يرجى إدخال أبعاد صحيحة' };
    }

    if (l <= 0 || w <= 0 || h <= 0) {
      return { valid: false, error: 'الأبعاد يجب أن تكون أكبر من صفر' };
    }

    if (l > 300 || w > 300 || h > 300) {
      return { valid: false, error: 'الأبعاد كبيرة جداً. يرجى التواصل معنا' };
    }

    return { valid: true };
  }

  /**
   * Validate weight
   */
  public validateWeight(weight: string): { valid: boolean; error?: string } {
    const w = parseFloat(weight);

    if (isNaN(w)) {
      return { valid: false, error: 'يرجى إدخال وزن صحيح' };
    }

    if (w <= 0) {
      return { valid: false, error: 'الوزن يجب أن يكون أكبر من صفر' };
    }

    if (w > 10000) {
      return { valid: false, error: 'الوزن كبير جداً. يرجى التواصل معنا' };
    }

    return { valid: true };
  }

  /**
   * Mark field as touched
   */
  public markTouched(fieldName: string): void {
    this.touched[fieldName] = true;
  }

  /**
   * Check if field is touched
   */
  public isTouched(fieldName: string): boolean {
    return this.touched[fieldName] || false;
  }

  /**
   * Set error for a field
   */
  public setError(fieldName: string, error: string): void {
    this.errors[fieldName] = error;
  }

  /**
   * Clear error for a field
   */
  public clearError(fieldName: string): void {
    delete this.errors[fieldName];
  }

  /**
   * Get error for a field
   */
  public getError(fieldName: string): string | undefined {
    return this.errors[fieldName];
  }

  /**
   * Get all errors
   */
  public getErrors(): Record<string, string> {
    return { ...this.errors };
  }

  /**
   * Check if form is valid
   */
  public isValid(): boolean {
    return Object.keys(this.errors).length === 0;
  }

  /**
   * Reset validator
   */
  public reset(): void {
    this.errors = {};
    this.touched = {};
  }

  /**
   * Show error on input element
   */
  public showErrorOnInput(inputId: string, error?: string): void {
    const input = document.getElementById(inputId) as HTMLInputElement;
    if (!input) return;

    if (error) {
      input.classList.add('invalid');
      input.setAttribute('aria-invalid', 'true');

      // Add error message element if not exists
      let errorElement = document.getElementById(`${inputId}-error`);
      if (!errorElement) {
        errorElement = document.createElement('div');
        errorElement.id = `${inputId}-error`;
        errorElement.className = 'field-error';
        input.parentElement?.appendChild(errorElement);
      }
      errorElement.textContent = error;
    } else {
      input.classList.remove('invalid');
      input.setAttribute('aria-invalid', 'false');

      const errorElement = document.getElementById(`${inputId}-error`);
      if (errorElement) {
        errorElement.remove();
      }
    }
  }

  /**
   * Clear all error displays
   */
  public clearAllErrorDisplays(): void {
    const invalidInputs = document.querySelectorAll('.invalid');
    for (const input of Array.from(invalidInputs)) {
      input.classList.remove('invalid');
      input.removeAttribute('aria-invalid');
    }

    const errorElements = document.querySelectorAll('.field-error');
    for (const error of Array.from(errorElements)) {
      error.remove();
    }
  }
}

export default FormValidator;
