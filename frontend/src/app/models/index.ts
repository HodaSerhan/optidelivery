// ============ USER ============
export interface User {
  id: number;
  full_name: string;
  email: string;
  role: 'manager' | 'courier';
  phone?: string;
  is_active?: boolean;
  created_at?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  success: boolean;
  token: string;
  user: User;
  message?: string;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isLoggedIn: boolean;
}

// ============ ORDER ============
export type OrderStatus = 'pending' | 'assigned' | 'in_transit' | 'delivered' | 'cancelled' | 'failed';
export type OrderPriority = 'low' | 'normal' | 'high' | 'urgent';

export interface Order {
  id: number;
  order_number: string;
  customer_id: number;
  customer_name?: string;
  customer_phone?: string;
  courier_id?: number;
  courier_name?: string;
  vehicle_id?: number;
  vehicle_plate?: string;
  weight: number;
  description?: string;
  pickup_address: string;
  delivery_address: string;
  delivery_latitude?: number;
  delivery_longitude?: number;
  time_window_start?: string;
  time_window_end?: string;
  status: OrderStatus;
  priority: OrderPriority;
  notes?: string;
  created_at: string;
  updated_at: string;
  delivered_at?: string;
  history?: StatusHistory[];
}

export interface CreateOrderRequest {
  customer_id: number;
  courier_id?: number;
  vehicle_id?: number;
  weight: number;
  description?: string;
  pickup_address: string;
  delivery_address: string;
  delivery_latitude?: number;
  delivery_longitude?: number;
  time_window_start?: string;
  time_window_end?: string;
  priority?: OrderPriority;
  notes?: string;
}

// ============ STATUS HISTORY ============
export interface StatusHistory {
  id: number;
  order_id: number;
  old_status?: string;
  new_status: string;
  changed_by: number;
  changed_by_name?: string;
  note?: string;
  changed_at: string;
}

// ============ CUSTOMER ============
export interface Customer {
  id: number;
  name: string;
  email?: string;
  phone: string;
  address: string;
  latitude?: number;
  longitude?: number;
  created_at?: string;
}

// ============ NOTIFICATION ============
export interface Notification {
  id: number;
  user_id: number;
  order_id?: number;
  order_number?: string;
  title: string;
  message: string;
  type: 'status_update' | 'new_order' | 'route_assigned' | 'general';
  is_read: boolean;
  created_at: string;
}

// ============ DASHBOARD STATS ============
export interface DashboardStats {
  statusCounts: { status: string; count: number }[];
  todayOrders: number;
  activeCouriers: number;
  deliveredToday: number;
}

// ============ API RESPONSE ============
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  order_number?: string;
  unread_count?: number;
  pagination?: {
    total: number;
    page: number;
    limit: number;
    pages: number;
  };
}
