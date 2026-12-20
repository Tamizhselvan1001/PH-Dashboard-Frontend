import { Injectable, signal } from '@angular/core';

export interface ToastItem {
  id: number;
  type: 'success' | 'error';
  message: string;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private static readonly DEDUPE_WINDOW_MS = 2000;

  readonly toasts = signal<ToastItem[]>([]);
  private nextId = 1;
  private timers = new Map<number, ReturnType<typeof setTimeout>>();
  private lastShown = new Map<string, number>();

  success(message: string, durationMs = 3500): void {
    this.show('success', message, durationMs);
  }

  error(message: string, durationMs = 4500): void {
    this.show('error', message, durationMs);
  }

  dismiss(id: number): void {
    const timer = this.timers.get(id);
    if (timer !== undefined) {
      clearTimeout(timer);
      this.timers.delete(id);
    }
    this.toasts.update((list) => list.filter((t) => t.id !== id));
  }

  private show(type: 'success' | 'error', message: string, durationMs: number): void {
    const clean = String(message || '').trim();
    if (!clean) return;

    const key = `${type}::${clean}`;
    const now = Date.now();
    const prev = this.lastShown.get(key);
    if (prev !== undefined && now - prev < ToastService.DEDUPE_WINDOW_MS) {
      return;
    }
    this.lastShown.set(key, now);

    const id = this.nextId++;
    this.toasts.update((list) => [...list.slice(-3), { id, type, message: clean }]);
    const timer = setTimeout(() => this.dismiss(id), durationMs);
    this.timers.set(id, timer);
  }
}
