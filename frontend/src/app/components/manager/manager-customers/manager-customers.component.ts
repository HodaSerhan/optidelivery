import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { CustomersService } from '../../../services/customers.service';
import { Customer } from '../../../models';

@Component({
  standalone: false,
  selector: 'app-manager-customers',
  templateUrl: './manager-customers.component.html',
  styleUrls: ['./manager-customers.component.scss']
})
export class ManagerCustomersComponent implements OnInit {
  customers: Customer[] = [];
  isLoading = true;
  showForm = false;
  isCreating = false;
  successMsg = '';
  errorMsg = '';
  customerForm!: FormGroup;

  constructor(private customersService: CustomersService, private fb: FormBuilder) {}

  ngOnInit(): void {
    this.buildForm();
    this.loadCustomers();
  }

  buildForm(): void {
    this.customerForm = this.fb.group({
      name: ['', Validators.required],
      email: ['', Validators.email],
      phone: ['', Validators.required],
      address: ['', Validators.required]
    });
  }

  loadCustomers(): void {
    this.isLoading = true;
    this.customersService.getCustomers().subscribe({
      next: res => { if (res.success) this.customers = res.data || []; this.isLoading = false; },
      error: () => { this.isLoading = false; }
    });
  }

  createCustomer(): void {
    if (this.customerForm.invalid) { this.customerForm.markAllAsTouched(); return; }
    this.isCreating = true;

    this.customersService.createCustomer(this.customerForm.value).subscribe({
      next: res => {
        if (res.success) {
          this.successMsg = '✅ Customer added successfully!';
          setTimeout(() => this.successMsg = '', 4000);
          this.showForm = false;
          this.customerForm.reset();
          this.loadCustomers();
        }
        this.isCreating = false;
      },
      error: (err) => {
        this.errorMsg = err.error?.message || 'Failed to add customer.';
        setTimeout(() => this.errorMsg = '', 4000);
        this.isCreating = false;
      }
    });
  }

  deleteCustomer(id: number): void {
    if (!confirm('Delete this customer?')) return;
    this.customersService.deleteCustomer(id).subscribe(() => {
      this.customers = this.customers.filter(c => c.id !== id);
    });
  }
}
