import crypto from 'crypto';
import express, { NextFunction, Request, Response } from 'express';
import { db } from './db.js';
import { PaymentMethod, PaymentStatus, PointStatus, UserRole } from './types.js';

const SESSION_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

interface SessionPayload {
  user_id: number;
  role: UserRole;
  full_name: string;
  exp: number;
}

interface AuthenticatedRequest extends Request {
  authUser?: SessionPayload;
}

function signToken(payload: SessionPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as SessionPayload;
    if (Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Sesi login diperlukan (Bearer token tidak ditemukan).' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Token sesi tidak valid atau kedaluwarsa.' });
    return;
  }
  req.authUser = payload;
  next();
}

function requireRoles(allowed: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.authUser || !allowed.includes(req.authUser.role)) {
      res.status(403).json({
        error: 'Akses ditolak. Peran Anda tidak memiliki izin untuk tindakan ini.',
      });
      return;
    }
    next();
  };
}

// Rekomendasi tujuan pengantaran di Pangkalpinang berdasarkan outlet/titik
const DESTINATION_PRESETS: Record<number, string[]> = {
  1: [
    'Alun-Alun Taman Merdeka (Area Duduk Utama)',
    'Kantor Walikota Pangkalpinang',
    'Jl. Merdeka No. 12 - Taman Sari',
    'RSUD Depati Hamzah Pangkalpinang',
    'Kawasan Perkantoran Bukit Intan',
  ],
  2: [
    'Pasar Pagi Pangkalpinang (Pintu Utama)',
    'Jl. Trem / Dermaga Pasar Pagi',
    'Sentra Kuliner Batin Tikal',
    'Kampung Bintang Pangkalpinang',
  ],
  3: [
    'Jl. Tegal Semabung Baru, Kec. Girimaya',
    'Bundaran Girimaya Pangkalpinang',
    'Perumahan Semabung Indah',
    'Area Bandara Depati Amir',
  ],
};

export function createApiRouter(): express.Router {
  const router = express.Router();

  router.get('/health', async (_req, res) => {
    const mode = await db.ensureInitialized();
    res.json({
      ok: true,
      database: 'titikkunci_database',
      mode,
      timestamp: new Date().toISOString(),
    });
  });

  // List available accounts for role preview / login
  router.get('/users', async (_req, res) => {
    try {
      const users = await db.getUsers();
      res.json({ users });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // Issue signed Bearer token session for existing user or new customer registration
  router.post('/auth/session', async (req, res) => {
    try {
      const { user_id, full_name, phone_number } = req.body as {
        user_id?: number;
        full_name?: string;
        phone_number?: string;
      };

      let user = null;
      if (typeof user_id === 'number' && Number.isInteger(user_id)) {
        user = await db.getUserById(user_id);
        if (!user) {
          res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
          return;
        }
      } else if (
        typeof full_name === 'string' &&
        typeof phone_number === 'string' &&
        full_name.trim().length >= 2 &&
        phone_number.trim().length >= 8 &&
        phone_number.trim().length <= 15
      ) {
        user = await db.createCustomer(full_name.trim(), phone_number.trim());
      } else {
        res.status(400).json({ error: 'Pilih pengguna atau isi nama & nomor HP valid.' });
        return;
      }

      const payload: SessionPayload = {
        user_id: user.user_id,
        role: user.role,
        full_name: user.full_name,
        exp: Date.now() + 1000 * 60 * 60 * 12,
      };
      const token = signToken(payload);
      res.json({ token, user });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  router.get('/outlets', async (_req, res) => {
    try {
      const outlets = await db.getOutlets();
      res.json({ outlets });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  router.get('/products', async (_req, res) => {
    try {
      const products = await db.getProducts();
      res.json({ products });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  router.get('/delivery-points', async (_req, res) => {
    try {
      const delivery_points = await db.getDeliveryPoints();
      res.json({ delivery_points });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // Lookup delivery point when Buyer scans QR code
  router.get('/delivery-points/by-qr/:code', async (req, res) => {
    try {
      const raw = decodeURIComponent(req.params.code || '');
      let normalized = raw;
      if (raw.startsWith('{')) {
        try {
          const parsed = JSON.parse(raw) as { point_code?: string; qr_token?: string };
          normalized = parsed.point_code || parsed.qr_token || raw;
        } catch {
          // keep raw
        }
      }

      const point = await db.findDeliveryPointByCode(normalized);
      if (!point) {
        res.status(404).json({
          error: 'QR Titik Delivery Point tidak dikenali. Pastikan QR milik Bakso Ikan Ali.',
        });
        return;
      }

      const [outlets, products] = await Promise.all([db.getOutlets(), db.getProducts()]);
      const outlet = outlets.find((o) => o.outlet_id === point.outlet_id) || null;
      const destinations = DESTINATION_PRESETS[point.outlet_id] || [
        point.point_name,
        outlet?.address || 'Pangkalpinang',
      ];

      res.json({
        point,
        outlet,
        products,
        suggested_destinations: destinations,
      });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  router.post('/spatial/check-coverage', async (req, res) => {
    try {
      const lat = Number(req.body?.lat);
      const lng = Number(req.body?.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
        res.status(400).json({ error: 'Koordinat lat dan lng harus berupa angka valid.' });
        return;
      }
      const result = await db.checkSpatialCoverage(lat, lng);
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // Pembeli scan QR -> pilih menu -> pilih mau diantarkan ke mana -> buat riwayat pembelian & pembayaran
  router.post('/orders/qr-checkout', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const authUser = req.authUser!;
      const {
        point_code,
        product_id,
        quantity,
        delivery_destination,
        delivery_notes,
        payment_method,
      } = req.body as {
        point_code?: string;
        product_id?: number;
        quantity?: number;
        delivery_destination?: string;
        delivery_notes?: string;
        payment_method?: PaymentMethod;
      };

      if (!point_code || typeof point_code !== 'string') {
        res.status(400).json({ error: 'Kode titik QR wajib disertakan.' });
        return;
      }

      const point = await db.findDeliveryPointByCode(point_code);
      if (!point) {
        res.status(404).json({ error: 'Titik delivery point tidak ditemukan.' });
        return;
      }
      if (point.status === 'MAINTENANCE') {
        res.status(409).json({
          error: `Titik ${point.point_code} sedang dalam perawatan (MAINTENANCE). Pilih titik QR lain.`,
        });
        return;
      }

      const products = await db.getProducts();
      const product = products.find((p) => p.product_id === Number(product_id));
      if (!product) {
        res.status(404).json({ error: 'Menu produk tidak ditemukan.' });
        return;
      }

      const safeQty = Math.floor(Number(quantity));
      if (!Number.isFinite(safeQty) || safeQty < 1 || safeQty > 99) {
        res.status(400).json({ error: 'Jumlah pesanan harus antara 1 sampai 99.' });
        return;
      }

      const dest = typeof delivery_destination === 'string' ? delivery_destination.trim() : '';
      if (dest.length < 3 || dest.length > 255) {
        res.status(400).json({
          error: 'Tujuan pengantaran wajib diisi (minimal 3 karakter).',
        });
        return;
      }

      const allowedMethods: PaymentMethod[] = ['QRIS', 'COD', 'TRANSFER'];
      const safeMethod: PaymentMethod = allowedMethods.includes(payment_method as PaymentMethod)
        ? (payment_method as PaymentMethod)
        : 'QRIS';

      // Server computes authoritative total_amount from DB price
      const totalAmount = Number(product.price) * safeQty;
      const paymentStatus: PaymentStatus = safeMethod === 'COD' ? 'PENDING' : 'PAID';

      const created = await db.createQrScanOrder({
        user_id: authUser.user_id,
        point_id: point.point_id,
        outlet_id: point.outlet_id,
        product_id: product.product_id,
        quantity: safeQty,
        total_amount: totalAmount,
        payment_status: paymentStatus,
        payment_method: safeMethod,
        delivery_destination: dest,
        delivery_notes:
          typeof delivery_notes === 'string' ? delivery_notes.trim().slice(0, 500) : '',
        qr_scan_code: point.point_code,
      });

      res.status(201).json(created);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // Strict server-side scoping:
  // - CUSTOMER: only their own records; scope=qr_purchases filters only QR-scanned orders
  // - ADMIN: sees ALL purchase & payment histories
  // - OWNER / COURIER: operational view
  router.get('/orders', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const authUser = req.authUser!;
      const viewParam = req.query.view === 'qr_purchases' ? 'qr_purchases' : req.query.view === 'payments' ? 'payments' : 'all';
      const orders = await db.getOrdersForRole(authUser.role, authUser.user_id, viewParam);
      res.json({
        orders,
        viewer_role: authUser.role,
        viewer_user_id: authUser.user_id,
      });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  router.patch(
    '/orders/:id/status',
    requireAuth,
    requireRoles(['ADMIN', 'COURIER']),
    async (req, res) => {
      try {
        const orderId = Number(req.params.id);
        const status = req.body?.payment_status as PaymentStatus;
        if (!['PENDING', 'PAID', 'CANCELLED'].includes(status)) {
          res.status(400).json({ error: 'Status pembayaran tidak valid.' });
          return;
        }
        const updated = await db.updateOrderStatus(orderId, status);
        if (!updated) {
          res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
          return;
        }
        res.json({ order: updated });
      } catch (err) {
        res.status(500).json({ error: (err as Error).message });
      }
    }
  );

  router.post(
    '/delivery-points',
    requireAuth,
    requireRoles(['ADMIN', 'OWNER']),
    async (req, res) => {
      try {
        const { outlet_id, point_code, point_name, address_note, status, lat, lng } =
          req.body as {
            outlet_id?: number;
            point_code?: string;
            point_name?: string;
            address_note?: string;
            status?: PointStatus;
            lat?: number;
            lng?: number;
          };

        if (
          !outlet_id ||
          !point_code ||
          !point_name ||
          !Number.isFinite(Number(lat)) ||
          !Number.isFinite(Number(lng))
        ) {
          res.status(400).json({
            error: 'Outlet, kode titik, nama titik, latitude, dan longitude wajib diisi.',
          });
          return;
        }

        const allowedStatus: PointStatus[] = ['AVAILABLE', 'DELIVERING', 'MAINTENANCE'];
        const safeStatus: PointStatus = allowedStatus.includes(status as PointStatus)
          ? (status as PointStatus)
          : 'AVAILABLE';

        const created = await db.createDeliveryPoint({
          outlet_id: Number(outlet_id),
          point_code: String(point_code).trim(),
          point_name: String(point_name).trim(),
          address_note: String(address_note || 'Kota Pangkalpinang').trim(),
          status: safeStatus,
          lat: Number(lat),
          lng: Number(lng),
        });
        res.status(201).json({ delivery_point: created });
      } catch (err) {
        res.status(400).json({ error: (err as Error).message });
      }
    }
  );

  router.patch(
    '/delivery-points/:id',
    requireAuth,
    requireRoles(['ADMIN', 'OWNER', 'COURIER']),
    async (req, res) => {
      try {
        const pointId = Number(req.params.id);
        const { status, point_name, address_note } = req.body as {
          status?: PointStatus;
          point_name?: string;
          address_note?: string;
        };

        if (status && !['AVAILABLE', 'DELIVERING', 'MAINTENANCE'].includes(status)) {
          res.status(400).json({ error: 'Status titik tidak valid.' });
          return;
        }

        const updated = await db.updateDeliveryPoint(pointId, {
          status,
          point_name: point_name?.trim(),
          address_note: address_note?.trim(),
        });
        if (!updated) {
          res.status(404).json({ error: 'Titik delivery point tidak ditemukan.' });
          return;
        }
        res.json({ delivery_point: updated });
      } catch (err) {
        res.status(500).json({ error: (err as Error).message });
      }
    }
  );

  router.get(
    '/analytics/owner',
    requireAuth,
    requireRoles(['OWNER', 'ADMIN']),
    async (_req, res) => {
      try {
        const analytics = await db.getOwnerAnalytics();
        res.json(analytics);
      } catch (err) {
        res.status(500).json({ error: (err as Error).message });
      }
    }
  );

  return router;
}
