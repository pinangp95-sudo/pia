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

export interface QrScanLogRecord {
  scan_id: number;
  user_id: number;
  point_id: number;
  outlet_id: number;
  order_id: number | null;
  qr_payload: string;
  scanned_at: string;
}
