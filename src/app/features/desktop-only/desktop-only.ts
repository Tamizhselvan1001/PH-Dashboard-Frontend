import { Component, NgZone, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

@Component({
  selector: 'app-desktop-only',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="desktop-only-page">
      <div class="desktop-only-card">
        <div class="monitor-circle">
          <i class="bi bi-display"></i>
        </div>
        <h2 class="title">Desktop View Required</h2>
        <p class="subtitle">
          This page contains attendance controls, complex data tables, and management tools that are
          optimized for larger screens. Please access this section from a desktop or laptop for the
          best experience.
        </p>
        <div class="dots-row" aria-hidden="true">
          <span class="dot d1"></span>
          <span class="dot d2"></span>
          <span class="dot d3"></span>
        </div>
        <div class="hint-pill">
          <i class="bi bi-arrows-angle-expand"></i>
          <span>Please expand your window or switch device</span>
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .desktop-only-page {
        min-height: calc(100vh - 140px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 1.25rem;
        background: #f5f7fb;
      }
      .desktop-only-card {
        width: 100%;
        max-width: 420px;
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 18px;
        padding: 2.25rem 1.75rem;
        text-align: center;
        box-shadow: 0 12px 32px rgba(15, 23, 42, 0.08);
      }
      .monitor-circle {
        width: 84px;
        height: 84px;
        margin: 0 auto 1.25rem;
        border-radius: 50%;
        background: #f1eaf5;
        color: #1d6ef2;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 2.25rem;
      }
      .title {
        font-size: 1.35rem;
        font-weight: 800;
        color: #0f172a;
        margin: 0 0 0.75rem;
      }
      .subtitle {
        font-size: 0.9rem;
        line-height: 1.55;
        color: #64748b;
        margin: 0 0 1.4rem;
      }
      .dots-row {
        display: flex;
        justify-content: center;
        align-items: center;
        gap: 0.5rem;
        margin-bottom: 1.4rem;
      }
      .dot {
        border-radius: 50%;
        background: #93c5fd;
        display: inline-block;
      }
      .d1 { width: 12px; height: 12px; }
      .d2 { width: 11px; height: 11px; opacity: 0.85; }
      .d3 { width: 9px; height: 9px; opacity: 0.65; }
      .hint-pill {
        display: inline-flex;
        align-items: center;
        gap: 0.55rem;
        padding: 0.75rem 1.35rem;
        border-radius: 999px;
        background: #d6f5fc;
        color: #0284c7;
        font-size: 0.84rem;
        font-weight: 700;
        line-height: 1.35;
      }
    `,
  ],
})
export class DesktopOnlyComponent implements OnInit, OnDestroy {
  private readonly MIN_DESKTOP_WIDTH = 1024;
  private onResizeBound = () => this.checkDesktop();

  constructor(private router: Router, private ngZone: NgZone) {}

  ngOnInit(): void {
    this.checkDesktop();
    this.ngZone.runOutsideAngular(() => {
      window.addEventListener('resize', this.onResizeBound);
      window.addEventListener('orientationchange', this.onResizeBound);
    });
  }

  ngOnDestroy(): void {
    window.removeEventListener('resize', this.onResizeBound);
    window.removeEventListener('orientationchange', this.onResizeBound);
  }

  private checkDesktop(): void {
    const isMobileUa = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
      navigator.userAgent || ''
    );
    if (!isMobileUa && window.innerWidth >= this.MIN_DESKTOP_WIDTH) {
      this.ngZone.run(() => {
        this.router.navigate(['/dashboard/hr-dashboard']);
      });
    }
  }
}
