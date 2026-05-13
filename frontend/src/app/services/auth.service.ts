import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { Router } from '@angular/router';
import { environment } from '../../environments/environment';
import { User, LoginRequest, LoginResponse, AuthState } from '../models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private apiUrl = environment.apiUrl;
  private readonly TOKEN_KEY = 'opti_token';
  private readonly USER_KEY = 'opti_user';

  private authState = new BehaviorSubject<AuthState>({
    user: null,
    token: null,
    isLoggedIn: false
  });

  authState$ = this.authState.asObservable();

  constructor(private http: HttpClient, private router: Router) {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    const token = localStorage.getItem(this.TOKEN_KEY);
    const userStr = localStorage.getItem(this.USER_KEY);
    if (token && userStr) {
      try {
        const user = JSON.parse(userStr) as User;
        this.authState.next({ user, token, isLoggedIn: true });
      } catch {
        this.clearStorage();
      }
    }
  }

  login(credentials: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.apiUrl}/auth/login`, credentials).pipe(
      tap(response => {
        if (response.success) {
          localStorage.setItem(this.TOKEN_KEY, response.token);
          localStorage.setItem(this.USER_KEY, JSON.stringify(response.user));
          this.authState.next({ user: response.user, token: response.token, isLoggedIn: true });
        }
      })
    );
  }

  logout(): void {
    this.clearStorage();
    this.authState.next({ user: null, token: null, isLoggedIn: false });
    this.router.navigate(['/login']);
  }

  private clearStorage(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
  }

  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  getCurrentUser(): User | null {
    return this.authState.value.user;
  }

  isManager(): boolean {
    return this.authState.value.user?.role === 'manager';
  }

  isCourier(): boolean {
    return this.authState.value.user?.role === 'courier';
  }

  isLoggedIn(): boolean {
    return this.authState.value.isLoggedIn;
  }
}
