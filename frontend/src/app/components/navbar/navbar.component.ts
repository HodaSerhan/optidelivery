import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { NotificationsService } from '../../services/notifications.service';
import { User, Notification } from '../../models';

@Component({
  standalone: false,
  selector: 'app-navbar',
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.scss']
})
export class NavbarComponent implements OnInit, OnDestroy {
  currentUser: User | null = null;
  notifications: Notification[] = [];
  unreadCount = 0;
  showNotifications = false;
  showUserMenu = false;
  private subs = new Subscription();

  constructor(
    public authService: AuthService,
    private notifService: NotificationsService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.currentUser = this.authService.getCurrentUser();
    this.loadNotifications();

    this.subs.add(
      this.notifService.unreadCount$.subscribe(count => this.unreadCount = count)
    );

    // Poll every 30s
    this.subs.add(
      this.notifService.startPolling().subscribe(res => {
        if (res.success) {
          this.notifications = res.data || [];
          this.notifService.updateUnreadCount(res.unread_count || 0);
        }
      })
    );
  }

  loadNotifications(): void {
    this.notifService.getNotifications().subscribe(res => {
      if (res.success) {
        this.notifications = res.data || [];
        this.notifService.updateUnreadCount(res.unread_count || 0);
      }
    });
  }

  toggleNotifications(): void {
    this.showNotifications = !this.showNotifications;
    this.showUserMenu = false;
  }

  toggleUserMenu(): void {
    this.showUserMenu = !this.showUserMenu;
    this.showNotifications = false;
  }

  markAsRead(id: number, event: Event): void {
    event.stopPropagation();
    this.notifService.markAsRead(id).subscribe(() => {
      const notif = this.notifications.find(n => n.id === id);
      if (notif) notif.is_read = true;
      this.unreadCount = Math.max(0, this.unreadCount - 1);
      this.notifService.updateUnreadCount(this.unreadCount);
    });
  }

  markAllRead(): void {
    this.notifService.markAllAsRead().subscribe(() => {
      this.notifications.forEach(n => n.is_read = true);
      this.notifService.updateUnreadCount(0);
    });
  }

  logout(): void {
    this.authService.logout();
  }

  get dashboardRoute(): string {
    return this.authService.isManager() ? '/manager/dashboard' : '/courier/my-orders';
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }
}
