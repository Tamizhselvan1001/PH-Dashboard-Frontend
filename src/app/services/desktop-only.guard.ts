import { Injectable, NgZone } from '@angular/core';
import { CanActivate, Router } from '@angular/router';

@Injectable({
  providedIn: 'root'
})
export class DesktopOnlyGuard implements CanActivate {

  private readonly MIN_DESKTOP_WIDTH = 1024;

  constructor(
    private router: Router,
    private ngZone: NgZone
  ) {
    this.listenResize();
  }

  canActivate(): boolean {
    if (!this.isDesktop()) {
      this.router.navigate(['/desktop-only']);
      return false;
    }
    return true;
  }

  private isDesktop(): boolean {
    return window.innerWidth >= this.MIN_DESKTOP_WIDTH;
  }

  /** ✅ Auto re-check on resize & orientation */
  private listenResize() {
    this.ngZone.runOutsideAngular(() => {
      window.addEventListener('resize', () => {
        if (!this.isDesktop()) {
          this.ngZone.run(() => {
            this.router.navigate(['/desktop-only']);
          });
        }
      });

      window.addEventListener('orientationchange', () => {
        if (!this.isDesktop()) {
          this.ngZone.run(() => {
            this.router.navigate(['/desktop-only']);
          });
        }
      });
    });
  }
}
