export type UserRole = 'CUSTOMER' | 'COURIER' | 'ADMIN' | 'OWNER';
export type PointStatus = 'AVAILABLE' | 'DELIVERING' | 'MAINTENANCE';
export type PaymentStatus = 'PENDING' | 'PAID' | 'CANCELLED';
export type PaymentMethod = 'QRIS' | 'COD' | 'TRANSFER';

export interface UserRecord {
  user_id: number;
  full_name: string;
  phone_number: string;
  role: UserRole;
  created_at: string;
}

export interface LatLng {
  lat: number;
  lng: number;
}

export interface OutletRecord {
  outlet_id: number;
  outlet_name: string;
  address: string;
  polygon: LatLng[];
  created_at: string;
  delivery_points_count?: number;
}

export interface ProductRecord {
  product_id: number;
  product_name: string;
  price: number;
  category: string;
}

export interface DeliveryPointRecord {
  point_id: number;
  outlet_id: number;
  outlet_name?: string;
  point_code: string;
  point_name: string;
  address_note: string;
  qr_token: string;
  status: PointStatus;
  lat: number;
  lng: number;
}

export interface OrderRecord {
  order_id: number;
  user_id: number;
  customer_name?: string;
  customer_phone?: string;
  outlet_id: number;
  outlet_name?: string;
  point_id: number;
  point_code?: string;
  point_name?: string;
  product_id: number;
  product_name?: string;
  product_price?: number;
  quantity: number;
  order_time: string;
  total_amount: number;
  payment_status: PaymentStatus;
  payment_method: PaymentMethod;
  delivery_destination: string | null;
  delivery_notes: string | null;
  qr_scan_code: string | null;
  scanned_at: string | null;
}

export interface SpatialCheckResult {
  lat: number;
  lng: number;
  is_covered: boolean;
  covered_outlets: OutletRecord[];
  nearest_point: (DeliveryPointRecord & { distance_meters: number }) | null;
  nearest_points: (DeliveryPointRecord & { distance_meters: number })[];
}

export interface QrLookupResult {
  point: DeliveryPointRecord;
  outlet: OutletRecord | null;
  products: ProductRecord[];
  suggested_destinations: string[];
}

export interface OwnerAnalytics {
  total_revenue: number;
  total_orders: number;
  paid_orders: number;
  qr_orders_count: number;
  outlets_count: number;
  points_summary: {
    total: number;
    available: number;
    delivering: number;
    maintenance: number;
  };
  outlet_breakdown: {
    outlet_id: number;
    outlet_name: string;
    address: string;
    orders_count: number;
    revenue: number;
    points_total: number;
    points_available: number;
  }[];
  product_breakdown: {
    product_id: number;
    product_name: string;
    category: string;
    price: number;
    orders_count: number;
    total_revenue: number;
  }[];
}
