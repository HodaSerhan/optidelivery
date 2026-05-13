import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, interval } from 'rxjs';
import { switchMap, startWith } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { Notification, ApiResponse } from '../models';

@Injectable({ providedIn: 'root' })
export class NotificationsService {
  private apiUrl = `${environment.apiUrl}/notifications`;

  unreadCount$ = new BehaviorSubject<number>(0);

  constructor(private http: HttpClient) {}

  getNotifications(unreadOnly = false): Observable<ApiResponse<Notification[]>> {
    const params = unreadOnly ? '?unread_only=true' : '';
    return this.http.get<ApiResponse<Notification[]>>(`${this.apiUrl}${params}`);
  }

  markAsRead(id: number): Observable<ApiResponse> {
    return this.http.patch<ApiResponse>(`${this.apiUrl}/${id}/read`, {});
  }

  markAllAsRead(): Observable<ApiResponse> {
    return this.http.patch<ApiResponse>(`${this.apiUrl}/read-all`, {});
  }

  // Poll for new notifications every 30 seconds
  startPolling(): Observable<ApiResponse<Notification[]>> {
    return interval(30000).pipe(
      startWith(0),
      switchMap(() => this.getNotifications())
    );
  }

  updateUnreadCount(count: number): void {
    this.unreadCount$.next(count);
  }
}
