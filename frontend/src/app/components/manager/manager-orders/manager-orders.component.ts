import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { OrdersService } from '../../../services/orders.service';
import { UsersService } from '../../../services/users.service';
import { CustomersService } from '../../../services/customers.service';
import { Order, User, Customer, OrderStatus } from '../../../models';

@Component({
  standalone: false,
  selector: 'app-manager-orders',
  templateUrl: './manager-orders.component.html',
  styleUrls: ['./manager-orders.component.scss']
})
export class ManagerOrdersComponent implements OnInit {
  orders: Order[] = [];
  couriers: User[] = [];
  customers: Customer[] = [];
  isLoading = true;
  showCreateForm = false;
  isCreating = false;
  filterStatus = '';
  successMsg = '';
  errorMsg = '';
  orderForm!: FormGroup;
  totalOrders = 0;
  currentPage = 1;

  statuses: OrderStatus[] = ['pending','assigned','in_transit','delivered','cancelled','failed'];

  constructor(
    private ordersService: OrdersService,
    private usersService: UsersService,
    private customersService: CustomersService,
    private fb: FormBuilder
  ) {}

  ngOnInit(): void {
    this.buildForm();
    this.loadAll();
  }

  buildForm(): void {
    this.orderForm = this.fb.group({
      customer_id: ['', Validators.required],
      courier_id: [''],
      weight: ['', [Validators.required, Validators.min(0.1)]],
      description: [''],
      pickup_address: ['', Validators.required],
      delivery_address: ['', Validators.required],
      time_window_start: [''],
      time_window_end: [''],
      priority: ['normal'],
      notes: ['']
    });
  }

  loadAll(): void {
    this.loadOrders();
    this.usersService.getCouriers().subscribe(res => {
      if (res.success) this.couriers = res.data || [];
    });
    this.customersService.getCustomers().subscribe(res => {
      if (res.success) this.customers = res.data || [];
    });
  }

  loadOrders(): void {
    this.isLoading = true;
    const params: any = { page: this.currentPage, limit: 15 };
    if (this.filterStatus) params.status = this.filterStatus;

    this.ordersService.getOrders(params).subscribe({
      next: res => {
        if (res.success) {
          this.orders = res.data || [];
          this.totalOrders = res.pagination?.total || 0;
        }
        this.isLoading = false;
      },
      error: () => { this.isLoading = false; }
    });
  }

  createOrder(): void {
    if (this.orderForm.invalid) { this.orderForm.markAllAsTouched(); return; }
    this.isCreating = true;

    this.ordersService.createOrder(this.orderForm.value).subscribe({
      next: res => {
        if (res.success) {
          this.successMsg = `✅ Order ${res['order_number']} created successfully!`;
          setTimeout(() => this.successMsg = '', 4000);
          this.showCreateForm = false;
          this.orderForm.reset({ priority: 'normal' });
          this.loadOrders();
        }
        this.isCreating = false;
      },
      error: (err) => {
        this.errorMsg = err.error?.message || 'Failed to create order.';
        setTimeout(() => this.errorMsg = '', 4000);
        this.isCreating = false;
      }
    });
  }

  deleteOrder(id: number, event: Event): void {
    event.stopPropagation();
    if (!confirm('Delete this order? This cannot be undone.')) return;
    this.ordersService.deleteOrder(id).subscribe(() => {
      this.orders = this.orders.filter(o => o.id !== id);
    });
  }

  getStatusColor(status: string): string {
    const colors: Record<string, string> = {
      pending: '#ff9800', assigned: '#2196f3', in_transit: '#9c27b0',
      delivered: '#4caf50', cancelled: '#f44336', failed: '#795548'
    };
    return colors[status] || '#607d8b';
  }
}
