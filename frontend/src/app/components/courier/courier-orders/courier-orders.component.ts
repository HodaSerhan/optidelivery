import { Component, OnInit } from '@angular/core';
import { OrdersService } from '../../../services/orders.service';
import { Order, OrderStatus } from '../../../models';

@Component({
  standalone: false,
  selector: 'app-courier-orders',
  templateUrl: './courier-orders.component.html',
  styleUrls: ['./courier-orders.component.scss']
})
export class CourierOrdersComponent implements OnInit {
  orders: Order[] = [];
  filteredOrders: Order[] = [];
  selectedOrder: Order | null = null;
  isLoading = true;
  isUpdating = false;
  filterStatus = '';
  updateNote = '';
  showUpdateModal = false;
  pendingStatus: OrderStatus | null = null;
  successMessage = '';
  errorMessage = '';

  availableStatuses: { value: OrderStatus; label: string; icon: string }[] = [
    { value: 'in_transit', label: 'In Transit', icon: '🚗' },
    { value: 'delivered', label: 'Delivered', icon: '✅' },
    { value: 'failed', label: 'Failed', icon: '❌' }
  ];

  constructor(private ordersService: OrdersService) {}

  ngOnInit(): void {
    this.loadOrders();
  }

  loadOrders(): void {
    this.isLoading = true;
    this.ordersService.getOrders({ limit: 50 }).subscribe({
      next: res => {
        if (res.success) {
          this.orders = res.data || [];
          this.applyFilter();
        }
        this.isLoading = false;
      },
      error: () => { this.isLoading = false; }
    });
  }

  applyFilter(): void {
    this.filteredOrders = this.filterStatus
      ? this.orders.filter(o => o.status === this.filterStatus)
      : [...this.orders];
  }

  openOrder(order: Order): void {
    this.ordersService.getOrderById(order.id).subscribe({
      next: res => {
        if (res.success) this.selectedOrder = res.data!;
      }
    });
  }

  closeOrder(): void {
    this.selectedOrder = null;
    this.updateNote = '';
  }

  openUpdateModal(status: OrderStatus): void {
    this.pendingStatus = status;
    this.showUpdateModal = true;
  }

  closeUpdateModal(): void {
    this.showUpdateModal = false;
    this.pendingStatus = null;
    this.updateNote = '';
  }

  confirmStatusUpdate(): void {
    if (!this.selectedOrder || !this.pendingStatus) return;

    this.isUpdating = true;
    this.ordersService.updateStatus(this.selectedOrder.id, this.pendingStatus, this.updateNote).subscribe({
      next: res => {
        if (res.success) {
          const oldStatus = this.selectedOrder!.status;
          this.selectedOrder!.status = this.pendingStatus!;

          // Update in main list too
          const idx = this.orders.findIndex(o => o.id === this.selectedOrder!.id);
          if (idx >= 0) this.orders[idx].status = this.pendingStatus!;
          this.applyFilter();

          this.successMessage = `✅ Status updated from "${oldStatus}" to "${this.pendingStatus}"`;
          setTimeout(() => this.successMessage = '', 4000);
          this.closeUpdateModal();
        }
        this.isUpdating = false;
      },
      error: (err) => {
        this.errorMessage = err.error?.message || 'Update failed.';
        setTimeout(() => this.errorMessage = '', 4000);
        this.isUpdating = false;
      }
    });
  }

  canUpdateStatus(currentStatus: OrderStatus): boolean {
    return ['assigned', 'in_transit'].includes(currentStatus);
  }

  getStatusIcon(status: string): string {
    const icons: Record<string, string> = {
      pending: '⏳', assigned: '📋', in_transit: '🚗',
      delivered: '✅', cancelled: '🚫', failed: '❌'
    };
    return icons[status] || '📦';
  }
}
