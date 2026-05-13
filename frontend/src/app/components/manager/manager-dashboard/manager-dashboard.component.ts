import { Component, OnInit } from '@angular/core';
import { OrdersService } from '../../../services/orders.service';
import { DashboardStats, Order } from '../../../models';

@Component({
  standalone: false,
  selector: 'app-manager-dashboard',
  templateUrl: './manager-dashboard.component.html',
  styleUrls: ['./manager-dashboard.component.scss']
})
export class ManagerDashboardComponent implements OnInit {
  stats: DashboardStats | null = null;
  recentOrders: Order[] = [];
  isLoadingStats = true;
  isLoadingOrders = true;

  statusColors: Record<string, string> = {
    pending: '#ff9800',
    assigned: '#2196f3',
    in_transit: '#9c27b0',
    delivered: '#4caf50',
    cancelled: '#f44336',
    failed: '#795548'
  };

  constructor(private ordersService: OrdersService) {}

  ngOnInit(): void {
    this.loadStats();
    this.loadRecentOrders();
  }

  loadStats(): void {
    this.isLoadingStats = true;
    this.ordersService.getStats().subscribe({
      next: res => {
        if (res.success) this.stats = res.data!;
        this.isLoadingStats = false;
      },
      error: () => { this.isLoadingStats = false; }
    });
  }

  loadRecentOrders(): void {
    this.isLoadingOrders = true;
    this.ordersService.getOrders({ limit: 8 }).subscribe({
      next: res => {
        if (res.success) this.recentOrders = res.data || [];
        this.isLoadingOrders = false;
      },
      error: () => { this.isLoadingOrders = false; }
    });
  }

  getStatusCount(statusKey: string): number {
    const found = this.stats?.statusCounts.find(s => s.status === statusKey);
    return found?.count || 0;
  }

  getStatusColor(status: string): string {
    return this.statusColors[status] || '#607d8b';
  }
}
