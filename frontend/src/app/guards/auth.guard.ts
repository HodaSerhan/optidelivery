import { Injectable } from '@angular/core';
import { CanActivate, Router, ActivatedRouteSnapshot } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Injectable({ providedIn: 'root' })
export class AuthGuard implements CanActivate {
  constructor(private authService: AuthService, private router: Router) {}

  canActivate(route: ActivatedRouteSnapshot): boolean {
    if (!this.authService.isLoggedIn()) {
      this.router.navigate(['/login']);
      return false;
    }

    const requiredRole = route.data['role'];
    if (requiredRole && this.authService.getCurrentUser()?.role !== requiredRole) {
      // Redirect to correct dashboard
      const role = this.authService.getCurrentUser()?.role;
      this.router.navigate([role === 'manager' ? '/manager' : '/courier']);
      return false;
    }

    return true;
  }
}
