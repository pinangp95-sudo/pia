import {
  DeliveryPointRecord,
  OrderRecord,
  OutletRecord,
  OwnerAnalytics,
  PaymentMethod,
  PaymentStatus,
  PointStatus,
  ProductRecord,
  QrLookupResult,
  SpatialCheckResult,
  UserRecord,
} from '../types';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Permintaan gagal (${res.status})`);
  }
  return data as T;
}

export const api = {
  health: () =>
    request<{ ok: boolean; database: string; mode: 'mysql' | 'embedded' }>('/health'),

  getUsers: () => request<{ users: UserRecord[] }>('/users'),

  createSession: (payload: {
    user_id?: number;
    full_name?: string;
    phone_number?: string;
  }) =>
    request<{ token: string; user: UserRecord }>('/auth/session', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getOutlets: () => request<{ outlets: OutletRecord[] }>('/outlets'),

  getProducts: () => request<{ products: ProductRecord[] }>('/products'),

  getDeliveryPoints: () =>
    request<{ delivery_points: DeliveryPointRecord[] }>('/delivery-points'),

  lookupQr: (code: string) =>
    request<QrLookupResult>(`/delivery-points/by-qr/${encodeURIComponent(code)}`),

  checkCoverage: (lat: number, lng: number) =>
    request<SpatialCheckResult>('/spatial/check-coverage', {
      method: 'POST',
      body: JSON.stringify({ lat, lng }),
    }),

  checkoutQrOrder: (
    token: string,
    payload: {
      point_code: string;
      product_id: number;
      quantity: number;
      delivery_destination: string;
      delivery_notes: string;
      payment_method: PaymentMethod;
    }
  ) =>
    request<{ order: OrderRecord }>(
      '/orders/qr-checkout',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      token
    ),

  getOrders: (token: string, view: 'all' | 'qr_purchases' | 'payments' = 'all') =>
    request<{ orders: OrderRecord[]; viewer_role: string; viewer_user_id: number }>(
      `/orders?view=${view}`,
      {},
      token
    ),

  updateOrderStatus: (token: string, orderId: number, payment_status: PaymentStatus) =>
    request<{ order: OrderRecord }>(
      `/orders/${orderId}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ payment_status }),
      },
      token
    ),

  createDeliveryPoint: (
    token: string,
    payload: {
      outlet_id: number;
      point_code: string;
      point_name: string;
      address_note: string;
      status: PointStatus;
      lat: number;
      lng: number;
    }
  ) =>
    request<{ delivery_point: DeliveryPointRecord }>(
      '/delivery-points',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      token
    ),

  updateDeliveryPoint: (
    token: string,
    pointId: number,
    patch: { status?: PointStatus; point_name?: string; address_note?: string }
  ) =>
    request<{ delivery_point: DeliveryPointRecord }>(
      `/delivery-points/${pointId}`,
      {
        method: 'PATCH',
        body: JSON.stringify(patch),
      },
      token
    ),

  getOwnerAnalytics: (token: string) =>
    request<OwnerAnalytics>('/analytics/owner', {}, token),
};
