import mysql, { Pool, RowDataPacket, ResultSetHeader } from 'mysql2/promise';
import {
  DeliveryPointRecord,
  LatLng,
  OrderRecord,
  OutletRecord,
  PaymentMethod,
  PaymentStatus,
  PointStatus,
  ProductRecord,
  QrScanLogRecord,
  UserRecord,
  UserRole,
} from './types.js';

// ---------------------------------------------------------------------------
// Spatial Utilities (SRID 4326 WGS84)
// ---------------------------------------------------------------------------
export function pointInPolygon(lat: number, lng: number, polygon: LatLng[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].lng;
    const yi = polygon[i].lat;
    const xj = polygon[j].lng;
    const yj = polygon[j].lat;

    const intersect =
      yi > lat !== yj > lat &&
      lng < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-15) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function haversineDistanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

// ---------------------------------------------------------------------------
// Seed State mirroring titikkunci_database.sql 1:1 (exact original rows)
// ---------------------------------------------------------------------------
function createInitialState() {
  const users: UserRecord[] = [
    {
      user_id: 1,
      full_name: 'Sepphia Mawar Gemelli',
      phone_number: '085925537523',
      role: 'CUSTOMER',
      created_at: '2026-11-02T01:00:00.000Z',
    },
    {
      user_id: 2,
      full_name: 'Kurir Ali Pangkalpinang',
      phone_number: '082188990011',
      role: 'COURIER',
      created_at: '2026-11-02T01:00:00.000Z',
    },
    {
      user_id: 3,
      full_name: 'Admin Dapur Pusat Bakso Ali',
      phone_number: '081177665544',
      role: 'ADMIN',
      created_at: '2026-11-02T01:00:00.000Z',
    },
    {
      user_id: 4,
      full_name: 'Ali Pangkalpinang (Pemilik Usaha)',
      phone_number: '081271008899',
      role: 'OWNER',
      created_at: '2026-11-03T12:15:00.000Z',
    },
  ];

  const outlets: OutletRecord[] = [
    {
      outlet_id: 1,
      outlet_name: 'Bakso Ikan Ali - Pusat Taman Merdeka',
      address: 'Jl. Merdeka No. 12, Pangkalpinang',
      polygon: [
        { lat: -2.122, lng: 106.111 },
        { lat: -2.12, lng: 106.118 },
        { lat: -2.128, lng: 106.119 },
        { lat: -2.129, lng: 106.112 },
        { lat: -2.122, lng: 106.111 },
      ],
      created_at: '2026-11-02T01:00:00.000Z',
    },
    {
      outlet_id: 2,
      outlet_name: 'Bakso Ikan Ali - Cabang Pasar Pagi',
      address: 'Jl. Pasar Pagi No. 45, Pangkalpinang',
      polygon: [
        { lat: -2.115, lng: 106.105 },
        { lat: -2.112, lng: 106.112 },
        { lat: -2.119, lng: 106.114 },
        { lat: -2.12, lng: 106.106 },
        { lat: -2.115, lng: 106.105 },
      ],
      created_at: '2026-11-02T01:00:00.000Z',
    },
    {
      outlet_id: 3,
      outlet_name: 'Bakso Ikan Ali - Cabang Semabung Baru',
      address: 'Jl. Tegal No. 386, Kel. Semabung Baru, Kec. Girimaya, Pangkalpinang',
      polygon: [
        { lat: -2.135, lng: 106.115 },
        { lat: -2.132, lng: 106.122 },
        { lat: -2.14, lng: 106.124 },
        { lat: -2.142, lng: 106.116 },
        { lat: -2.135, lng: 106.115 },
      ],
      created_at: '2026-11-03T12:06:09.000Z',
    },
  ];

  const products: ProductRecord[] = [
    {
      product_id: 1,
      product_name: 'Bakso Ikan Besar Frozen',
      price: 20000,
      category: 'Siap Saji',
    },
    {
      product_id: 2,
      product_name: 'Bakso Ikan Kecil Frozen (Isi 50 Pcs)',
      price: 65000,
      category: 'Frozen Food',
    },
    {
      product_id: 3,
      product_name: 'Empiang',
      price: 25000,
      category: 'Olahan',
    },
  ];

  const deliveryPoints: DeliveryPointRecord[] = [
    {
      point_id: 1,
      outlet_id: 1,
      point_code: 'POS-BIA-01',
      point_name: 'Pos Utama Alun-Alun Taman Merdeka',
      address_note: 'Area Taman Merdeka & Kantor Walikota, Pangkalpinang',
      qr_token: 'TITIKKUNCI:POS-BIA-01',
      status: 'AVAILABLE',
      lat: -2.123456,
      lng: 106.113456,
    },
    {
      point_id: 2,
      outlet_id: 1,
      point_code: 'POS-BIA-02',
      point_name: 'Pos Simpang Bukit Intan',
      address_note: 'Jl. Soekarno-Hatta Simpang Bukit Intan, Pangkalpinang',
      qr_token: 'TITIKKUNCI:POS-BIA-02',
      status: 'DELIVERING',
      lat: -2.1245,
      lng: 106.1142,
    },
    {
      point_id: 3,
      outlet_id: 2,
      point_code: 'POS-BIA-03',
      point_name: 'Pos Dermaga Pasar Pagi',
      address_note: 'Koridor Pasar Pagi & Jl. Trem, Pangkalpinang',
      qr_token: 'TITIKKUNCI:POS-BIA-03',
      status: 'AVAILABLE',
      lat: -2.1162,
      lng: 106.1081,
    },
    {
      point_id: 4,
      outlet_id: 3,
      point_code: 'POS-SMB-01',
      point_name: 'Pos Jl. Tegal Semabung Baru',
      address_note: 'Jl. Tegal No. 386, Semabung Baru, Kec. Girimaya',
      qr_token: 'TITIKKUNCI:POS-SMB-01',
      status: 'AVAILABLE',
      lat: -2.1365,
      lng: 106.1172,
    },
    {
      point_id: 5,
      outlet_id: 3,
      point_code: 'POS-SMB-02',
      point_name: 'Pos Bundaran Girimaya',
      address_note: 'Bundaran Girimaya & Akses Bandara Depati Amir',
      qr_token: 'TITIKKUNCI:POS-SMB-02',
      status: 'AVAILABLE',
      lat: -2.1381,
      lng: 106.1195,
    },
    {
      point_id: 6,
      outlet_id: 1,
      point_code: 'POS-BIA-04',
      point_name: 'Pos Halte RSUD Depati Hamzah',
      address_note: 'Jl. Soekarno-Hatta dekat RSUD Depati Hamzah, Pangkalpinang',
      qr_token: 'TITIKKUNCI:POS-BIA-04',
      status: 'AVAILABLE',
      lat: -2.1268,
      lng: 106.1156,
    },
    {
      point_id: 7,
      outlet_id: 2,
      point_code: 'POS-PP-02',
      point_name: 'Pos Sentra Kuliner Batin Tikal',
      address_note: 'Kawasan Batin Tikal, Kec. Taman Sari, Pangkalpinang',
      qr_token: 'TITIKKUNCI:POS-PP-02',
      status: 'AVAILABLE',
      lat: -2.1145,
      lng: 106.1102,
    },
    {
      point_id: 8,
      outlet_id: 3,
      point_code: 'POS-SMB-03',
      point_name: 'Pos Perumahan Semabung Indah',
      address_note: 'Gerbang Perumahan Semabung Indah, Kec. Girimaya',
      qr_token: 'TITIKKUNCI:POS-SMB-03',
      status: 'MAINTENANCE',
      lat: -2.1392,
      lng: 106.1211,
    },
  ];

  const orders: OrderRecord[] = [
    {
      order_id: 1,
      user_id: 1,
      outlet_id: 1,
      point_id: 1,
      product_id: 1,
      quantity: 1,
      order_time: '2026-11-02T02:30:00.000Z',
      total_amount: 85000,
      payment_status: 'PAID',
      payment_method: 'QRIS',
      delivery_destination: 'Taman Merdeka Pangkalpinang',
      delivery_notes: 'Data historis awal transaksi',
      qr_scan_code: null,
      scanned_at: null,
    },
    {
      order_id: 2,
      user_id: 1,
      outlet_id: 3,
      point_id: 3,
      product_id: 1,
      quantity: 1,
      order_time: '2026-11-03T12:10:18.000Z',
      total_amount: 45000,
      payment_status: 'PAID',
      payment_method: 'QRIS',
      delivery_destination: 'Semabung Baru Pangkalpinang',
      delivery_notes: 'Data historis awal transaksi',
      qr_scan_code: null,
      scanned_at: null,
    },
  ];

  const qrScanLogs: QrScanLogRecord[] = [];

  return {
    users,
    outlets,
    products,
    deliveryPoints,
    orders,
    qrScanLogs,
    nextUserId: 5,
    nextPointId: 9,
    nextOrderId: 3,
    nextScanId: 1,
  };
}

// ---------------------------------------------------------------------------
// Database Adapter (MySQL 8.4 Pool with Seamless Embedded Fallback)
// ---------------------------------------------------------------------------
class DatabaseRepository {
  private pool: Pool | null = null;
  private mode: 'mysql' | 'embedded' = 'embedded';
  private store = createInitialState();
  private initPromise: Promise<void> | null = null;

  async ensureInitialized(): Promise<'mysql' | 'embedded'> {
    if (this.initPromise) {
      await this.initPromise;
      return this.mode;
    }

    this.initPromise = (async () => {
      const host = process.env.DB_HOST?.trim();
      if (!host) {
        this.mode = 'embedded';
        return;
      }

      try {
        const pool = mysql.createPool({
          host,
          port: Number(process.env.DB_PORT || 3306),
          user: process.env.DB_USER || 'root',
          password: process.env.DB_PASSWORD || '',
          database: process.env.DB_NAME || 'titikkunci_database',
          waitForConnections: true,
          connectionLimit: 10,
          connectTimeout: 2500,
        });
        await pool.query('SELECT 1');
        this.pool = pool;
        this.mode = 'mysql';
      } catch {
        this.pool = null;
        this.mode = 'embedded';
      }
    })();

    await this.initPromise;
    return this.mode;
  }

  getMode(): 'mysql' | 'embedded' {
    return this.mode;
  }

  async getUsers(): Promise<UserRecord[]> {
    await this.ensureInitialized();
    if (this.mode === 'mysql' && this.pool) {
      const [rows] = await this.pool.execute<RowDataPacket[]>(
        'SELECT user_id, full_name, phone_number, role, created_at FROM users ORDER BY user_id ASC'
      );
      return rows as unknown as UserRecord[];
    }
    return [...this.store.users];
  }

  async getUserById(userId: number): Promise<UserRecord | null> {
    await this.ensureInitialized();
    if (this.mode === 'mysql' && this.pool) {
      const [rows] = await this.pool.execute<RowDataPacket[]>(
        'SELECT user_id, full_name, phone_number, role, created_at FROM users WHERE user_id = ?',
        [userId]
      );
      return (rows[0] as unknown as UserRecord) || null;
    }
    return this.store.users.find((u) => u.user_id === userId) || null;
  }

  async createCustomer(fullName: string, phoneNumber: string): Promise<UserRecord> {
    await this.ensureInitialized();
    if (this.mode === 'mysql' && this.pool) {
      const [existing] = await this.pool.execute<RowDataPacket[]>(
        'SELECT user_id, full_name, phone_number, role, created_at FROM users WHERE phone_number = ?',
        [phoneNumber]
      );
      if (existing.length > 0) {
        return existing[0] as unknown as UserRecord;
      }
      const [res] = await this.pool.execute<ResultSetHeader>(
        'INSERT INTO users (full_name, phone_number, role) VALUES (?, ?, ?)',
        [fullName, phoneNumber, 'CUSTOMER']
      );
      const created = await this.getUserById(res.insertId);
      if (!created) throw new Error('Gagal membaca user baru');
      return created;
    }

    const existing = this.store.users.find((u) => u.phone_number === phoneNumber);
    if (existing) return existing;

    const newUser: UserRecord = {
      user_id: this.store.nextUserId++,
      full_name: fullName,
      phone_number: phoneNumber,
      role: 'CUSTOMER' as UserRole,
      created_at: new Date().toISOString(),
    };
    this.store.users.push(newUser);
    return newUser;
  }

  async getOutlets(): Promise<OutletRecord[]> {
    await this.ensureInitialized();
    if (this.mode === 'mysql' && this.pool) {
      const [rows] = await this.pool.execute<RowDataPacket[]>(
        `SELECT o.outlet_id, o.outlet_name, o.address,
                ST_AsGeoJSON(o.delivery_coverage) AS coverage_geojson,
                o.created_at,
                COUNT(dp.point_id) AS delivery_points_count
         FROM outlets o
         LEFT JOIN delivery_points dp ON dp.outlet_id = o.outlet_id
         GROUP BY o.outlet_id
         ORDER BY o.outlet_id ASC`
      );
      return rows.map((row) => {
        const geo =
          typeof row.coverage_geojson === 'string'
            ? JSON.parse(row.coverage_geojson)
            : row.coverage_geojson;
        const ring: number[][] = geo?.coordinates?.[0] || [];
        return {
          outlet_id: Number(row.outlet_id),
          outlet_name: String(row.outlet_name),
          address: String(row.address),
          polygon: ring.map(([lng, lat]) => ({ lat: Number(lat), lng: Number(lng) })),
          created_at: String(row.created_at),
          delivery_points_count: Number(row.delivery_points_count || 0),
        };
      });
    }

    return this.store.outlets.map((o) => ({
      ...o,
      delivery_points_count: this.store.deliveryPoints.filter(
        (dp) => dp.outlet_id === o.outlet_id
      ).length,
    }));
  }

  async getProducts(): Promise<ProductRecord[]> {
    await this.ensureInitialized();
    if (this.mode === 'mysql' && this.pool) {
      const [rows] = await this.pool.execute<RowDataPacket[]>(
        'SELECT product_id, product_name, price, category FROM products ORDER BY product_id ASC'
      );
      return rows.map((r) => ({
        product_id: Number(r.product_id),
        product_name: String(r.product_name),
        price: Number(r.price),
        category: String(r.category),
      }));
    }
    return [...this.store.products];
  }

  async getDeliveryPoints(): Promise<DeliveryPointRecord[]> {
    await this.ensureInitialized();
    if (this.mode === 'mysql' && this.pool) {
      const [rows] = await this.pool.execute<RowDataPacket[]>(
        `SELECT dp.point_id, dp.outlet_id, o.outlet_name, dp.point_code,
                dp.point_name, dp.address_note, dp.qr_token, dp.status,
                ST_X(dp.location) AS lng, ST_Y(dp.location) AS lat
         FROM delivery_points dp
         JOIN outlets o ON o.outlet_id = dp.outlet_id
         ORDER BY dp.point_id ASC`
      );
      return rows.map((r) => ({
        point_id: Number(r.point_id),
        outlet_id: Number(r.outlet_id),
        outlet_name: String(r.outlet_name),
        point_code: String(r.point_code),
        point_name: String(r.point_name),
        address_note: String(r.address_note),
        qr_token: String(r.qr_token),
        status: r.status as PointStatus,
        lat: Number(r.lat),
        lng: Number(r.lng),
      }));
    }

    return this.store.deliveryPoints.map((dp) => {
      const outlet = this.store.outlets.find((o) => o.outlet_id === dp.outlet_id);
      return {
        ...dp,
        outlet_name: outlet?.outlet_name || 'Bakso Ikan Ali',
      };
    });
  }

  async findDeliveryPointByCode(rawCode: string): Promise<DeliveryPointRecord | null> {
    const cleaned = rawCode
      .trim()
      .replace(/^TITIKKUNCI:/i, '')
      .toUpperCase();
    const points = await this.getDeliveryPoints();
    return (
      points.find(
        (p) =>
          p.point_code.toUpperCase() === cleaned ||
          p.qr_token.toUpperCase() === rawCode.trim().toUpperCase()
      ) || null
    );
  }

  async createDeliveryPoint(input: {
    outlet_id: number;
    point_code: string;
    point_name: string;
    address_note: string;
    status: PointStatus;
    lat: number;
    lng: number;
  }): Promise<DeliveryPointRecord> {
    await this.ensureInitialized();
    const qrToken = `TITIKKUNCI:${input.point_code.toUpperCase()}`;

    if (this.mode === 'mysql' && this.pool) {
      const wkt = `POINT(${input.lng} ${input.lat})`;
      const [res] = await this.pool.execute<ResultSetHeader>(
        `INSERT INTO delivery_points
          (outlet_id, point_code, point_name, address_note, qr_token, status, location)
         VALUES (?, ?, ?, ?, ?, ?, ST_GeomFromText(?, 4326, 'axis-order=long-lat'))`,
        [
          input.outlet_id,
          input.point_code.toUpperCase(),
          input.point_name,
          input.address_note,
          qrToken,
          input.status,
          wkt,
        ]
      );
      const points = await this.getDeliveryPoints();
      const created = points.find((p) => p.point_id === res.insertId);
      if (!created) throw new Error('Gagal memuat titik delivery baru');
      return created;
    }

    if (
      this.store.deliveryPoints.some(
        (p) => p.point_code.toUpperCase() === input.point_code.toUpperCase()
      )
    ) {
      throw new Error('Kode titik sudah terdaftar');
    }
    const outlet = this.store.outlets.find((o) => o.outlet_id === input.outlet_id);
    if (!outlet) {
      throw new Error('Outlet tidak ditemukan');
    }

    const created: DeliveryPointRecord = {
      point_id: this.store.nextPointId++,
      outlet_id: input.outlet_id,
      outlet_name: outlet.outlet_name,
      point_code: input.point_code.toUpperCase(),
      point_name: input.point_name,
      address_note: input.address_note,
      qr_token: qrToken,
      status: input.status,
      lat: input.lat,
      lng: input.lng,
    };
    this.store.deliveryPoints.push(created);
    return created;
  }

  async updateDeliveryPoint(
    pointId: number,
    patch: { status?: PointStatus; point_name?: string; address_note?: string }
  ): Promise<DeliveryPointRecord | null> {
    await this.ensureInitialized();
    if (this.mode === 'mysql' && this.pool) {
      const fields: string[] = [];
      const values: (string | number)[] = [];
      if (patch.status) {
        fields.push('status = ?');
        values.push(patch.status);
      }
      if (patch.point_name) {
        fields.push('point_name = ?');
        values.push(patch.point_name);
      }
      if (patch.address_note) {
        fields.push('address_note = ?');
        values.push(patch.address_note);
      }
      if (fields.length > 0) {
        values.push(pointId);
        await this.pool.execute(
          `UPDATE delivery_points SET ${fields.join(', ')} WHERE point_id = ?`,
          values
        );
      }
      const all = await this.getDeliveryPoints();
      return all.find((p) => p.point_id === pointId) || null;
    }

    const target = this.store.deliveryPoints.find((p) => p.point_id === pointId);
    if (!target) return null;
    if (patch.status) target.status = patch.status;
    if (patch.point_name) target.point_name = patch.point_name;
    if (patch.address_note) target.address_note = patch.address_note;

    const outlet = this.store.outlets.find((o) => o.outlet_id === target.outlet_id);
    return { ...target, outlet_name: outlet?.outlet_name };
  }

  async checkSpatialCoverage(lat: number, lng: number) {
    const outlets = await this.getOutlets();
    const points = await this.getDeliveryPoints();

    let coveredOutlets: OutletRecord[] = [];

    if (this.mode === 'mysql' && this.pool) {
      const wkt = `POINT(${lng} ${lat})`;
      const [rows] = await this.pool.execute<RowDataPacket[]>(
        `SELECT outlet_id FROM outlets
         WHERE ST_Contains(delivery_coverage, ST_GeomFromText(?, 4326, 'axis-order=long-lat'))`,
        [wkt]
      );
      const ids = new Set(rows.map((r) => Number(r.outlet_id)));
      coveredOutlets = outlets.filter((o) => ids.has(o.outlet_id));
    } else {
      coveredOutlets = outlets.filter((o) => pointInPolygon(lat, lng, o.polygon));
    }

    const nearestPoints = points
      .map((p) => ({
        ...p,
        distance_meters: haversineDistanceMeters(lat, lng, p.lat, p.lng),
      }))
      .sort((a, b) => a.distance_meters - b.distance_meters);

    return {
      lat,
      lng,
      is_covered: coveredOutlets.length > 0,
      covered_outlets: coveredOutlets,
      nearest_point: nearestPoints[0] || null,
      nearest_points: nearestPoints.slice(0, 3),
    };
  }

  async createQrScanOrder(input: {
    user_id: number;
    point_id: number;
    outlet_id: number;
    product_id: number;
    quantity: number;
    total_amount: number;
    payment_status: PaymentStatus;
    payment_method: PaymentMethod;
    delivery_destination: string;
    delivery_notes: string;
    qr_scan_code: string;
  }): Promise<{ order: OrderRecord; scanLog: QrScanLogRecord }> {
    await this.ensureInitialized();
    const nowIso = new Date().toISOString();

    if (this.mode === 'mysql' && this.pool) {
      const conn = await this.pool.getConnection();
      try {
        await conn.beginTransaction();
        const [orderRes] = await conn.execute<ResultSetHeader>(
          `INSERT INTO orders
            (user_id, outlet_id, point_id, product_id, quantity, total_amount, payment_status, payment_method, delivery_destination, delivery_notes, qr_scan_code, scanned_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
          [
            input.user_id,
            input.outlet_id,
            input.point_id,
            input.product_id,
            input.quantity,
            input.total_amount,
            input.payment_status,
            input.payment_method,
            input.delivery_destination,
            input.delivery_notes,
            input.qr_scan_code,
          ]
        );
        const orderId = orderRes.insertId;
        const [scanRes] = await conn.execute<ResultSetHeader>(
          `INSERT INTO qr_scan_logs (user_id, point_id, outlet_id, order_id, qr_payload, scanned_at)
           VALUES (?, ?, ?, ?, ?, NOW())`,
          [
            input.user_id,
            input.point_id,
            input.outlet_id,
            orderId,
            `TITIKKUNCI:${input.qr_scan_code}`,
          ]
        );
        await conn.commit();

        const orders = await this.getOrdersForRole('ADMIN', input.user_id);
        const order = orders.find((o) => o.order_id === orderId)!;
        return {
          order,
          scanLog: {
            scan_id: scanRes.insertId,
            user_id: input.user_id,
            point_id: input.point_id,
            outlet_id: input.outlet_id,
            order_id: orderId,
            qr_payload: `TITIKKUNCI:${input.qr_scan_code}`,
            scanned_at: nowIso,
          },
        };
      } catch (err) {
        await conn.rollback();
        throw err;
      } finally {
        conn.release();
      }
    }

    const orderId = this.store.nextOrderId++;
    const order: OrderRecord = {
      order_id: orderId,
      user_id: input.user_id,
      outlet_id: input.outlet_id,
      point_id: input.point_id,
      product_id: input.product_id,
      quantity: input.quantity,
      order_time: nowIso,
      total_amount: input.total_amount,
      payment_status: input.payment_status,
      payment_method: input.payment_method,
      delivery_destination: input.delivery_destination,
      delivery_notes: input.delivery_notes,
      qr_scan_code: input.qr_scan_code,
      scanned_at: nowIso,
    };
    this.store.orders.unshift(order);

    const scanLog: QrScanLogRecord = {
      scan_id: this.store.nextScanId++,
      user_id: input.user_id,
      point_id: input.point_id,
      outlet_id: input.outlet_id,
      order_id: orderId,
      qr_payload: `TITIKKUNCI:${input.qr_scan_code}`,
      scanned_at: nowIso,
    };
    this.store.qrScanLogs.unshift(scanLog);

    return {
      order: this.hydrateOrder(order),
      scanLog,
    };
  }

  private hydrateOrder(o: OrderRecord): OrderRecord {
    const user = this.store.users.find((u) => u.user_id === o.user_id);
    const outlet = this.store.outlets.find((x) => x.outlet_id === o.outlet_id);
    const point = this.store.deliveryPoints.find((p) => p.point_id === o.point_id);
    const product = this.store.products.find((pr) => pr.product_id === o.product_id);
    return {
      ...o,
      customer_name: user?.full_name || 'Pembeli',
      customer_phone: user?.phone_number || '-',
      outlet_name: outlet?.outlet_name || '-',
      point_code: point?.point_code || '-',
      point_name: point?.point_name || '-',
      product_name: product?.product_name || '-',
      product_price: product?.price || 0,
    };
  }

  async getOrdersForRole(
    role: UserRole,
    userId: number,
    scope: 'all' | 'qr_purchases' | 'payments' = 'all'
  ): Promise<OrderRecord[]> {
    await this.ensureInitialized();

    if (this.mode === 'mysql' && this.pool) {
      let where = '1=1';
      const params: (string | number)[] = [];

      if (role === 'CUSTOMER') {
        where = 'o.user_id = ?';
        params.push(userId);
        if (scope === 'qr_purchases') {
          where += ' AND o.qr_scan_code IS NOT NULL';
        }
      }

      const [rows] = await this.pool.execute<RowDataPacket[]>(
        `SELECT o.order_id, o.user_id, u.full_name AS customer_name, u.phone_number AS customer_phone,
                o.outlet_id, ot.outlet_name, o.point_id, dp.point_code, dp.point_name,
                o.product_id, p.product_name, p.price AS product_price,
                o.quantity, o.order_time, o.total_amount, o.payment_status, o.payment_method,
                o.delivery_destination, o.delivery_notes, o.qr_scan_code, o.scanned_at
         FROM orders o
         JOIN users u ON u.user_id = o.user_id
         JOIN outlets ot ON ot.outlet_id = o.outlet_id
         JOIN delivery_points dp ON dp.point_id = o.point_id
         JOIN products p ON p.product_id = o.product_id
         WHERE ${where}
         ORDER BY o.order_time DESC, o.order_id DESC`,
        params
      );

      return rows.map((r) => ({
        order_id: Number(r.order_id),
        user_id: Number(r.user_id),
        customer_name: String(r.customer_name),
        customer_phone: String(r.customer_phone),
        outlet_id: Number(r.outlet_id),
        outlet_name: String(r.outlet_name),
        point_id: Number(r.point_id),
        point_code: String(r.point_code),
        point_name: String(r.point_name),
        product_id: Number(r.product_id),
        product_name: String(r.product_name),
        product_price: Number(r.product_price),
        quantity: Number(r.quantity),
        order_time: String(r.order_time),
        total_amount: Number(r.total_amount),
        payment_status: r.payment_status as PaymentStatus,
        payment_method: (r.payment_method || 'QRIS') as PaymentMethod,
        delivery_destination: r.delivery_destination ? String(r.delivery_destination) : null,
        delivery_notes: r.delivery_notes ? String(r.delivery_notes) : null,
        qr_scan_code: r.qr_scan_code ? String(r.qr_scan_code) : null,
        scanned_at: r.scanned_at ? String(r.scanned_at) : null,
      }));
    }

    let list = this.store.orders.map((o) => this.hydrateOrder(o));
    if (role === 'CUSTOMER') {
      list = list.filter((o) => o.user_id === userId);
      if (scope === 'qr_purchases') {
        list = list.filter((o) => o.qr_scan_code !== null);
      }
    }
    return list.sort((a, b) => b.order_id - a.order_id);
  }

  async updateOrderStatus(
    orderId: number,
    paymentStatus: PaymentStatus
  ): Promise<OrderRecord | null> {
    await this.ensureInitialized();
    if (this.mode === 'mysql' && this.pool) {
      await this.pool.execute(
        'UPDATE orders SET payment_status = ? WHERE order_id = ?',
        [paymentStatus, orderId]
      );
      const all = await this.getOrdersForRole('ADMIN', 0);
      return all.find((o) => o.order_id === orderId) || null;
    }

    const order = this.store.orders.find((o) => o.order_id === orderId);
    if (!order) return null;
    order.payment_status = paymentStatus;
    return this.hydrateOrder(order);
  }

  async getOwnerAnalytics() {
    const [outlets, points, products, orders] = await Promise.all([
      this.getOutlets(),
      this.getDeliveryPoints(),
      this.getProducts(),
      this.getOrdersForRole('ADMIN', 0),
    ]);

    const paidOrders = orders.filter((o) => o.payment_status === 'PAID');
    const totalRevenue = paidOrders.reduce((sum, o) => sum + Number(o.total_amount), 0);
    const qrOrdersCount = orders.filter((o) => Boolean(o.qr_scan_code)).length;

    const outletBreakdown = outlets.map((outlet) => {
      const outletOrders = orders.filter((o) => o.outlet_id === outlet.outlet_id);
      const outletRevenue = outletOrders
        .filter((o) => o.payment_status === 'PAID')
        .reduce((sum, o) => sum + Number(o.total_amount), 0);
      const outletPoints = points.filter((p) => p.outlet_id === outlet.outlet_id);
      return {
        outlet_id: outlet.outlet_id,
        outlet_name: outlet.outlet_name,
        address: outlet.address,
        orders_count: outletOrders.length,
        revenue: outletRevenue,
        points_total: outletPoints.length,
        points_available: outletPoints.filter((p) => p.status === 'AVAILABLE').length,
      };
    });

    const productBreakdown = products.map((product) => {
      const productOrders = orders.filter((o) => o.product_id === product.product_id);
      return {
        product_id: product.product_id,
        product_name: product.product_name,
        category: product.category,
        price: product.price,
        orders_count: productOrders.length,
        total_revenue: productOrders
          .filter((o) => o.payment_status === 'PAID')
          .reduce((sum, o) => sum + Number(o.total_amount), 0),
      };
    });

    return {
      total_revenue: totalRevenue,
      total_orders: orders.length,
      paid_orders: paidOrders.length,
      qr_orders_count: qrOrdersCount,
      outlets_count: outlets.length,
      points_summary: {
        total: points.length,
        available: points.filter((p) => p.status === 'AVAILABLE').length,
        delivering: points.filter((p) => p.status === 'DELIVERING').length,
        maintenance: points.filter((p) => p.status === 'MAINTENANCE').length,
      },
      outlet_breakdown: outletBreakdown,
      product_breakdown: productBreakdown,
    };
  }
}

export const db = new DatabaseRepository();
