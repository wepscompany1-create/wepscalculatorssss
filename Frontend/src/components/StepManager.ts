/**
 * Step Manager - Manages the 6-step form wizard
 */

import { STEPS } from '../config/constants';

export class StepManager {
  private currentStep = 1;
  private totalSteps = STEPS.length;
  private stepElements: Map<number, HTMLElement> = new Map();

  /**
   * Initialize step manager
   */
  public initialize(): void {
    // Cache step elements
    for (let i = 1; i <= this.totalSteps; i++) {
      const stepElement = document.querySelector(`[data-step="${i}"]`) as HTMLElement;
      if (stepElement) {
        this.stepElements.set(i, stepElement);
      }
    }

    // Initialize first step as expanded
    this.expandStep(1);
  }

  /**
   * Go to a specific step
   */
  public goToStep(stepNumber: number): boolean {
    if (stepNumber < 1 || stepNumber > this.totalSteps) {
      return false;
    }

    // Validate current step before moving forward
    if (stepNumber > this.currentStep) {
      if (!this.validateStep(this.currentStep)) {
        return false;
      }
    }

    // Collapse current step
    this.collapseStep(this.currentStep);

    // Update and expand new step
    this.currentStep = stepNumber;
    this.expandStep(stepNumber);

    // Scroll to step
    this.scrollToStep(stepNumber);

    return true;
  }

  /**
   * Go to next step
   */
  public nextStep(): boolean {
    if (this.currentStep < this.totalSteps) {
      return this.goToStep(this.currentStep + 1);
    }
    return false;
  }

  /**
   * Go to previous step
   */
  public previousStep(): boolean {
    if (this.currentStep > 1) {
      return this.goToStep(this.currentStep - 1);
    }
    return false;
  }

  /**
   * Get current step number
   */
  public getCurrentStep(): number {
    return this.currentStep;
  }

  /**
   * Get total steps
   */
  public getTotalSteps(): number {
    return this.totalSteps;
  }

  /**
   * Expand a step
   */
  private expandStep(stepNumber: number): void {
    const stepElement = this.stepElements.get(stepNumber);
    if (stepElement) {
      stepElement.classList.remove('collapsed');
      const button = stepElement.querySelector('.step-header-btn') as HTMLButtonElement;
      if (button) {
        button.setAttribute('aria-expanded', 'true');
      }
    }
  }

  /**
   * Collapse a step
   */
  private collapseStep(stepNumber: number): void {
    const stepElement = this.stepElements.get(stepNumber);
    if (stepElement) {
      stepElement.classList.add('collapsed');
      const button = stepElement.querySelector('.step-header-btn') as HTMLButtonElement;
      if (button) {
        button.setAttribute('aria-expanded', 'false');
      }
    }
  }

  /**
   * Validate a step's required fields
   */
  public validateStep(stepNumber: number): boolean {
    const stepElement = this.stepElements.get(stepNumber);
    if (!stepElement) return true;

    const requiredFields = stepElement.querySelectorAll('[required]');
    let isValid = true;

    for (const field of Array.from(requiredFields)) {
      const input = field as HTMLInputElement;

      // تجاهل الحقول المخفية أو الحقول داخل عناصر أب مخفية
      if (this.isFieldHidden(input)) {
        continue;
      }

      if (!input.value.trim()) {
        input.classList.add('invalid');
        isValid = false;
      } else {
        input.classList.remove('invalid');
      }
    }

    if (!isValid) {
      this.showStepError(stepNumber);
    }

    return isValid;
  }

  /**
   * Check if a field or any of its parents are hidden
   */
  private isFieldHidden(field: HTMLElement): boolean {
    // Check if field itself is hidden
    const style = window.getComputedStyle(field);
    if (style.display === 'none') {
      return true;
    }

    // Check if any parent is hidden
    let parent = field.parentElement;
    while (parent) {
      const parentStyle = window.getComputedStyle(parent);
      if (parentStyle.display === 'none') {
        return true;
      }
      parent = parent.parentElement;
    }

    return false;
  }

  /**
   * Validate all steps
   */
  public validateAll(): boolean {
    for (let i = 1; i <= this.totalSteps; i++) {
      if (!this.validateStep(i)) {
        this.goToStep(i);
        return false;
      }
    }
    return true;
  }

  /**
   * Show error message for step
   */
  private showStepError(stepNumber: number): void {
    const stepInfo = STEPS.find(s => s.id === stepNumber);
    const message = stepInfo
      ? `يرجى ملء جميع الحقول المطلوبة في: ${stepInfo.title}`
      : 'يرجى ملء جميع الحقول المطلوبة';

    // Use toast or inline error
    const errorElement = document.getElementById('inputError');
    if (errorElement) {
      errorElement.textContent = message;
      errorElement.style.display = 'block';
    }
  }

  /**
   * Scroll to a step
   */
  private scrollToStep(stepNumber: number): void {
    const stepElement = this.stepElements.get(stepNumber);
    if (stepElement) {
      stepElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  /**
   * Get step data as object
   */
  public getStepData(stepNumber: number): Record<string, string> {
    const stepElement = this.stepElements.get(stepNumber);
    if (!stepElement) return {};

    const inputs = stepElement.querySelectorAll('input, select, textarea');
    const data: Record<string, string> = {};

    for (const input of Array.from(inputs)) {
      const element = input as HTMLInputElement;
      if (element.id) {
        data[element.id] = element.value;
      }
    }

    return data;
  }

  /**
   * Get all form data
   */
  public getAllData(): Record<string, string> {
    const allData: Record<string, string> = {};

    for (let i = 1; i <= this.totalSteps; i++) {
      Object.assign(allData, this.getStepData(i));
    }

    return allData;
  }

  /**
   * Reset all steps
   */
  public reset(): void {
    for (let i = 1; i <= this.totalSteps; i++) {
      this.collapseStep(i);
    }

    this.currentStep = 1;
    this.expandStep(1);
  }
}

export default StepManager;
