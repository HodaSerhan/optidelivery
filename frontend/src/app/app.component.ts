import { Component } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { AuthService } from './services/auth.service';

@Component({
  standalone: false,
  selector: 'app-root',
  template: `
    <app-navbar *ngIf="showNavbar"></app-navbar>
    <main [class.with-nav]="showNavbar">
      <router-outlet></router-outlet>
    </main>
  `,
  styles: [`
    main { min-height: 100vh; background: #f5f6fa; }
    main.with-nav { min-height: calc(100vh - 64px); }
  `]
})
export class AppComponent {
  showNavbar = false;

  constructor(private router: Router, private authService: AuthService) {
    this.router.events.pipe(
      filter(e => e instanceof NavigationEnd)
    ).subscribe((e: any) => {
      this.showNavbar = this.authService.isLoggedIn() && !e.url.includes('/login');
    });
  }
}
