import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { UsersService } from '../../../services/users.service';
import { User } from '../../../models';

@Component({
  standalone: false,
  selector: 'app-manager-couriers',
  templateUrl: './manager-couriers.component.html',
  styleUrls: ['./manager-couriers.component.scss']
})
export class ManagerCouriersComponent implements OnInit {
  couriers: any[] = [];
  isLoading = true;
  showForm = false;
  isCreating = false;
  successMsg = '';
  errorMsg = '';
  courierForm!: FormGroup;

  constructor(private usersService: UsersService, private fb: FormBuilder) {}

  ngOnInit(): void {
    this.buildForm();
    this.loadCouriers();
  }

  buildForm(): void {
    this.courierForm = this.fb.group({
      full_name: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      phone: [''],
      role: ['courier']
    });
  }

  loadCouriers(): void {
    this.isLoading = true;
    this.usersService.getCouriers().subscribe({
      next: res => { if (res.success) this.couriers = res.data || []; this.isLoading = false; },
      error: () => { this.isLoading = false; }
    });
  }

  createCourier(): void {
    if (this.courierForm.invalid) { this.courierForm.markAllAsTouched(); return; }
    this.isCreating = true;

    this.usersService.createUser(this.courierForm.value).subscribe({
      next: res => {
        if (res.success) {
          this.successMsg = '✅ Courier created successfully!';
          setTimeout(() => this.successMsg = '', 4000);
          this.showForm = false;
          this.courierForm.reset({ role: 'courier' });
          this.loadCouriers();
        }
        this.isCreating = false;
      },
      error: (err) => {
        this.errorMsg = err.error?.message || 'Failed to create courier.';
        setTimeout(() => this.errorMsg = '', 4000);
        this.isCreating = false;
      }
    });
  }

  deactivateCourier(id: number): void {
    if (!confirm('Deactivate this courier?')) return;
    this.usersService.deleteUser(id).subscribe(() => {
      this.couriers = this.couriers.filter(c => c.id !== id);
    });
  }
}
