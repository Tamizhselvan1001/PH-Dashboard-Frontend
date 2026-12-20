import { vi } from 'vitest';
import { ToastService } from './toast.service';

describe('ToastService', () => {
  let service: ToastService;

  beforeEach(() => {
    vi.useFakeTimers();
    service = new ToastService();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('deduplicates identical (type, message) toasts within 2000ms', () => {
    service.success('Saved successfully');
    service.success('Saved successfully');
    expect(service.toasts().length).toBe(1);

    // Same text with different type is allowed
    service.error('Saved successfully');
    expect(service.toasts().length).toBe(2);

    // After 2000ms, the same toast can appear again
    vi.advanceTimersByTime(2001);
    service.success('Saved successfully');
    expect(service.toasts().some((t) => t.type === 'success' && t.message === 'Saved successfully')).toBe(true);
  });

  it('clears timeout when a toast is manually dismissed', () => {
    const clearSpy = vi.spyOn(globalThis, 'clearTimeout');
    service.success('Hello', 5000);
    const id = service.toasts()[0].id;

    service.dismiss(id);
    expect(service.toasts().length).toBe(0);
    expect(clearSpy).toHaveBeenCalledTimes(1);

    // Advancing timers should not throw or affect later toasts
    vi.advanceTimersByTime(6000);
    expect(service.toasts().length).toBe(0);
  });
});
