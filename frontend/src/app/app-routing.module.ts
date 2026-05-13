import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AuthGuard } from './guards/auth.guard';

import { LoginComponent } from './components/login/login.component';
import { ManagerDashboardComponent } from './components/manager/manager-dashboard/manager-dashboard.component';
import { ManagerOrdersComponent } from './components/manager/manager-orders/manager-orders.component';
import { ManagerCouriersComponent } from './components/manager/manager-couriers/manager-couriers.component';
import { ManagerCustomersComponent } from './components/manager/manager-customers/manager-customers.component';
import { CourierOrdersComponent } from './components/courier/courier-orders/courier-orders.component';

const routes: Routes = [
  { path: '', redirectTo: '/login', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },

  // Manager routes
  {
    path: 'manager',
    canActivate: [AuthGuard],
    data: { role: 'manager' },
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', component: ManagerDashboardComponent },
      { path: 'orders', component: ManagerOrdersComponent },
      { path: 'couriers', component: ManagerCouriersComponent },
      { path: 'customers', component: ManagerCustomersComponent }
    ]
  },

  // Courier routes
  {
    path: 'courier',
    canActivate: [AuthGuard],
    data: { role: 'courier' },
    children: [
      { path: '', redirectTo: 'my-orders', pathMatch: 'full' },
      { path: 'my-orders', component: CourierOrdersComponent }
    ]
  },

  { path: '**', redirectTo: '/login' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule {}
