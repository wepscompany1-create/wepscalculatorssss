/**
 * Toast Component - Display notifications
 */

import type { ToastNotification } from '../types';
import { TOAST_DURATION } from '../config/constants';

export class ToastManager {
  private container: HTMLElement | null = null;
  private toasts: Map<string, HTMLElement> = new Map();

  /**
   * Initialize toast container
   */
  public initialize(): void {
    this.container = document.getElementById('toastContainer');
    if (!this.container) {
      this.container = document.createElement('div');
      this.container.id = 'toastContainer';
      this.container.className = 'toast-container';
      document.body.appendChild(this.container);
    }
  }

  /**
   * Show a toast notification
   */
  public show(toast: Omit<ToastNotification, 'id'>): string {
    if (!this.container) {
      this.initialize();
    }

    const id = this.generateId();
    const toastElement = this.createToastElement({ ...toast, id });

    this.container?.appendChild(toastElement);
    this.toasts.set(id, toastElement);

    // Auto-dismiss after duration
    const duration = toast.duration || TOAST_DURATION;
    setTimeout(() => this.dismiss(id), duration);

    return id;
  }

  /**
   * Dismiss a toast
   */
  public dismiss(id: string): void {
    const toastElement = this.toasts.get(id);
    if (toastElement) {
      toastElement.style.animation = 'slideOut 0.3s ease forwards';
      setTimeout(() => {
        toastElement.remove();
        this.toasts.delete(id);
      }, 300);
    }
  }

  /**
   * Dismiss all toasts
   */
  public dismissAll(): void {
    for (const id of this.toasts.keys()) {
      this.dismiss(id);
    }
  }

  /**
   * Show success toast
   */
  public success(title: string, message: string): string {
    return this.show({
      type: 'success',
      title,
      message,
    });
  }

  /**
   * Show error toast
   */
  public error(title: string, message: string): string {
    return this.show({
      type: 'error',
      title,
      message,
    });
  }

  /**
   * Show warning toast
   */
  public warning(title: string, message: string): string {
    return this.show({
      type: 'warning',
      title,
      message,
    });
  }

  /**
   * Show info toast
   */
  public info(title: string, message: string): string {
    return this.show({
      type: 'info',
      title,
      message,
    });
  }

  /**
   * Create toast DOM element
   */
  private createToastElement(toast: ToastNotification): HTMLElement {
    const element = document.createElement('div');
    element.className = `toast toast-${toast.type}`;
    element.innerHTML = `
      <div class="toast-icon">${this.getIcon(toast.type)}</div>
      <div class="toast-content">
        <div class="toast-title">${this.escapeHtml(toast.title)}</div>
        <div class="toast-message">${this.escapeHtml(toast.message)}</div>
      </div>
      <button class="toast-close" aria-label="إغلاق" onclick="this.parentElement.remove()">×</button>
    `;

    return element;
  }

  /**
   * Get icon for toast type
   */
  private getIcon(type: ToastNotification['type']): string {
    const icons: Record<ToastNotification['type'], string> = {
      success: '✓',
      error: '✕',
      warning: '⚠',
      info: 'ℹ',
    };
    return icons[type] || 'ℹ';
  }

  /**
   * Escape HTML to prevent XSS
   */
  private escapeHtml(text: string): string {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  /**
   * Generate unique ID
   */
  private generateId(): string {
    return `toast-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}

// Global instance
export const toast = new ToastManager();

export default ToastManager;
