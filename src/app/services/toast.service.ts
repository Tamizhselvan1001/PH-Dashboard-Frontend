import { Injectable, signal } from '@angular/core';

export interface ToastItem {
  id: number;
  type: 'success' | 'error';
  message: string;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly toasts = signal<ToastItem[]>([]);
  private nextId = 1;

  success(message: string, durationMs = 3500): void {
    this.show('success', message, durationMs);
  }

  error(message: string, durationMs = 4500): void {
    this.show('error', message, durationMs);
  }

  dismiss(id: number): void {
    this.toasts.update((list) => list.filter((t) => t.id !== id));
  }

  private show(type: 'success' | 'error', message: string, durationMs: number): void {
    const clean = String(message || '').trim();
    if (!clean) return;
    const id = this.nextId++;
    this.toasts.update((list) => [...list.slice(-3), { id, type, message: clean }]);
    setTimeout(() => this.dismiss(id), durationMs);
  }
}
