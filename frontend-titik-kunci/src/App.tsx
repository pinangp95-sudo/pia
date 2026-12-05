import React, { useCallback, useEffect, useState } from 'react';
import { MapPin, QrCode, ShieldCheck, Store, Truck, UserPlus, Users } from 'lucide-react';
import { api } from './api/client';
import { AdminDeliveryManager } from './components/AdminDeliveryManager';
import { GeospatialMap } from './components/GeospatialMap';
import {
  HeroGeospatialIllustration,
  ProductVisualIllustration,
} from './components/Illustrations';
import { OwnerDashboard } from './components/OwnerDashboard';
import { PurchaseHistoryPanel } from './components/PurchaseHistoryPanel';
import { QrPosterModal } from './components/QrPosterModal';
import { QrScannerModal } from './components/QrScannerModal';
import {
  DeliveryPointRecord,
  OrderRecord,
  OutletRecord,
  OwnerAnalytics,
  PaymentStatus,
  PointStatus,
  ProductRecord,
  SpatialCheckResult,
  UserRecord,
  UserRole,
} from './types';

function formatRupiah(val: number): string {
  return `Rp ${Number(val).toLocaleString('id-ID')}`;
}

export default function App() {
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [currentUser, setCurrentUser] = useState<UserRecord | null>(null);
  const [token, setToken] = useState<string | null>(null);

  const [outlets, setOutlets] = useState<OutletRecord[]>([]);
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [deliveryPoints, setDeliveryPoints] = useState<DeliveryPointRecord[]>([]);

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [qrOnlyOrders, setQrOnlyOrders] = useState<OrderRecord[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ownerAnalytics, setOwnerAnalytics] = useState<OwnerAnalytics | null>(null);

  const [selectedOutletId, setSelectedOutletId] = useState<number | null>(null);
  const [selectedPointId, setSelectedPointId] = useState<number | null>(1);
  const [spatialResult, setSpatialResult] = useState<SpatialCheckResult | null>(null);

  // Modals & coordinate picker
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannerInitialCode, setScannerInitialCode] = useState<string | null>(null);
  const [posterPoint, setPosterPoint] = useState<DeliveryPointRecord | null>(null);
  const [pickCoordinateMode, setPickCoordinateMode] = useState(false);
  const [pickedCoord, setPickedCoord] = useState<{ lat: number; lng: number } | null>(null);

  // Quick new buyer registration state (to verify strict per-buyer history isolation)
  const [showNewBuyerForm, setShowNewBuyerForm] = useState(false);
  const [newBuyerName, setNewBuyerName] = useState('');
  const [newBuyerPhone, setNewBuyerPhone] = useState('');
  const [globalError, setGlobalError] = useState<string | null>(null);

  const loadOrdersAndAnalytics = useCallback(
    async (activeToken: string, role: UserRole) => {
      setOrdersLoading(true);
      try {
        if (role === 'CUSTOMER') {
          const [allRes, qrRes] = await Promise.all([
            api.getOrders(activeToken, 'payments'),
            api.getOrders(activeToken, 'qr_purchases'),
          ]);
          setOrders(allRes.orders);
          setQrOnlyOrders(qrRes.orders);
        } else {
          const allRes = await api.getOrders(activeToken, 'all');
          setOrders(allRes.orders);
          setQrOnlyOrders(allRes.orders.filter((o) => Boolean(o.qr_scan_code)));
        }

        if (role === 'OWNER' || role === 'ADMIN') {
          const analytics = await api.getOwnerAnalytics(activeToken);
          setOwnerAnalytics(analytics);
        } else {
          setOwnerAnalytics(null);
        }
      } catch (err) {
        setGlobalError((err as Error).message);
      } finally {
        setOrdersLoading(false);
      }
    },
    []
  );

  const switchSession = useCallback(
    async (userId: number) => {
      try {
        setGlobalError(null);
        const { token: newToken, user } = await api.createSession({ user_id: userId });
        setToken(newToken);
        setCurrentUser(user);
        setPickCoordinateMode(false);
        await loadOrdersAndAnalytics(newToken, user.role);
      } catch (err) {
        setGlobalError((err as Error).message);
      }
    },
    [loadOrdersAndAnalytics]
  );

  // Initial load
  useEffect(() => {
    let mounted = true;
    async function init() {
      try {
        const [usersRes, outletsRes, productsRes, pointsRes] = await Promise.all([
          api.getUsers(),
          api.getOutlets(),
          api.getProducts(),
          api.getDeliveryPoints(),
        ]);
        if (!mounted) return;
        setUsers(usersRes.users);
        setOutlets(outletsRes.outlets);
        setProducts(productsRes.products);
        setDeliveryPoints(pointsRes.delivery_points);

        // Start default session as Pembeli (Sepphia Mawar Gemelli, user_id=1)
        const defaultUser =
          usersRes.users.find((u) => u.role === 'CUSTOMER') || usersRes.users[0];
        if (defaultUser) {
          const { token: initToken, user } = await api.createSession({
            user_id: defaultUser.user_id,
          });
          if (!mounted) return;
          setToken(initToken);
          setCurrentUser(user);
          await loadOrdersAndAnalytics(initToken, user.role);
        }
      } catch (err) {
        if (mounted) setGlobalError((err as Error).message);
      }
    }
    init();
    return () => {
      mounted = false;
    };
  }, [loadOrdersAndAnalytics]);

  async function handleRegisterNewBuyer(e: React.FormEvent) {
    e.preventDefault();
    try {
      setGlobalError(null);
      const { token: newToken, user } = await api.createSession({
        full_name: newBuyerName.trim(),
        phone_number: newBuyerPhone.trim(),
      });
      const usersRes = await api.getUsers();
      setUsers(usersRes.users);
      setToken(newToken);
      setCurrentUser(user);
      setShowNewBuyerForm(false);
      setNewBuyerName('');
      setNewBuyerPhone('');
      await loadOrdersAndAnalytics(newToken, user.role);
    } catch (err) {
      setGlobalError((err as Error).message);
    }
  }

  async function handleCheckCoordinate(lat: number, lng: number) {
    try {
      const res = await api.checkCoverage(lat, lng);
      setSpatialResult(res);
      if (res.covered_outlets.length > 0) {
        setSelectedOutletId(res.covered_outlets[0].outlet_id);
      }
    } catch (err) {
      setGlobalError((err as Error).message);
    }
  }

  async function handleOrderCreated() {
    if (token && currentUser) {
      await loadOrdersAndAnalytics(token, currentUser.role);
    }
  }

  async function handleUpdateOrderStatus(orderId: number, status: PaymentStatus) {
    if (!token || !currentUser) return;
    await api.updateOrderStatus(token, orderId, status);
    await loadOrdersAndAnalytics(token, currentUser.role);
  }

  async function handleCreateDeliveryPoint(payload: {
    outlet_id: number;
    point_code: string;
    point_name: string;
    address_note: string;
    status: PointStatus;
    lat: number;
    lng: number;
  }) {
    if (!token || !currentUser) return;
    const { delivery_point } = await api.createDeliveryPoint(token, payload);
    const pointsRes = await api.getDeliveryPoints();
    setDeliveryPoints(pointsRes.delivery_points);
    setSelectedPointId(delivery_point.point_id);
    setPickCoordinateMode(false);
    await loadOrdersAndAnalytics(token, currentUser.role);
  }

  async function handleUpdatePointStatus(pointId: number, status: PointStatus) {
    if (!token || !currentUser) return;
    await api.updateDeliveryPoint(token, pointId, { status });
    const pointsRes = await api.getDeliveryPoints();
    setDeliveryPoints(pointsRes.delivery_points);
    await loadOrdersAndAnalytics(token, currentUser.role);
  }

  const visiblePoints = selectedOutletId
    ? deliveryPoints.filter((p) => p.outlet_id === selectedOutletId)
    : deliveryPoints;

  const isOwnerOrAdmin =
    currentUser?.role === 'OWNER' || currentUser?.role === 'ADMIN';
  const isAdminOrCourier =
    currentUser?.role === 'ADMIN' ||
    currentUser?.role === 'COURIER' ||
    currentUser?.role === 'OWNER';

  return (
    <div className="min-h-screen bg-white text-[#090D16]">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#beranda"
            className="text-xl font-extrabold tracking-tight text-[#090D16] whitespace-nowrap shrink-0"
          >
            Bakso Ikan Ali
          </a>

          {/* Zone 2: 4 Concise Single-Line Nav Links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-bold text-slate-600">
            <a
              href="#peta-lokasi"
              className="hover:text-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
            >
              Peta Lokasi
            </a>
            <a
              href="#menu-titik"
              className="hover:text-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
            >
              Menu & Titik
            </a>
            <a
              href="#riwayat"
              className="hover:text-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
            >
              Riwayat
            </a>
            <a
              href="#peran-akun"
              className="hover:text-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
            >
              Ganti Peran
            </a>
          </nav>

          {/* Zone 3: 1 Primary Action Button */}
          <button
            type="button"
            onClick={() => {
              setScannerInitialCode(null);
              setScannerOpen(true);
            }}
            className="px-4 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#0B1F3A] text-white text-sm font-bold transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <QrCode className="w-4 h-4" />
            Scan QR Titik
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-4 space-y-4">
        {globalError && (
          <div className="p-3 rounded-lg bg-[#090D16] text-white text-sm font-semibold flex items-center justify-between gap-3">
            <span>{globalError}</span>
            <button
              type="button"
              onClick={() => setGlobalError(null)}
              className="text-xs text-blue-300 underline"
            >
              Tutup
            </button>
          </div>
        )}

        {/* Workspace Role Switcher Toolbar */}
        <section
          id="peran-akun"
          className="border border-slate-200 rounded-xl bg-slate-50 p-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#0B1F3A] text-white flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-500">
                Mode Akses Pengguna (Data Asli Terjaga)
              </p>
              <p className="text-sm sm:text-base font-extrabold text-[#090D16]">
                {currentUser?.full_name || 'Memuat...'}{' '}
                <span className="font-mono-tabular text-xs text-[#1D4ED8]">
                  · {currentUser?.role}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {users.map((u) => {
              const active = currentUser?.user_id === u.user_id;
              const labelMap: Record<UserRole, string> = {
                CUSTOMER: 'Pembeli',
                COURIER: 'Kurir',
                ADMIN: 'Admin Bakso Ikan',
                OWNER: 'Pemilik Usaha',
              };
              return (
                <button
                  key={u.user_id}
                  type="button"
                  onClick={() => switchSession(u.user_id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                    active
                      ? 'bg-[#1D4ED8] text-white'
                      : 'bg-white border border-slate-200 text-[#090D16] hover:border-[#1D4ED8]'
                  }`}
                >
                  {u.role === 'ADMIN' && <ShieldCheck className="w-3.5 h-3.5" />}
                  {u.role === 'OWNER' && <Store className="w-3.5 h-3.5" />}
                  {u.role === 'COURIER' && <Truck className="w-3.5 h-3.5" />}
                  <span>
                    {labelMap[u.role]} ({u.full_name.split(' ')[0]})
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setShowNewBuyerForm((v) => !v)}
              className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#090D16] hover:bg-[#0B1F3A] text-white flex items-center gap-1.5 whitespace-nowrap"
            >
              <UserPlus className="w-3.5 h-3.5" />
              + Pembeli Baru
            </button>
          </div>
        </section>

        {showNewBuyerForm && (
          <form
            onSubmit={handleRegisterNewBuyer}
            className="border border-[#1D4ED8] rounded-xl bg-blue-50/40 p-3 flex flex-wrap items-end gap-2.5"
          >
            <div className="flex-1 min-w-[180px]">
              <label className="block text-xs font-bold text-[#090D16] mb-1">
                Nama Pembeli Baru
              </label>
              <input
                type="text"
                required
                value={newBuyerName}
                onChange={(e) => setNewBuyerName(e.target.value)}
                placeholder="Nama lengkap pembeli"
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div className="w-48">
              <label className="block text-xs font-bold text-[#090D16] mb-1">
                No. HP (8-15 digit)
              </label>
              <input
                type="text"
                required
                value={newBuyerPhone}
                onChange={(e) => setNewBuyerPhone(e.target.value)}
                placeholder="081234567890"
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm font-mono-tabular"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#1D4ED8] text-white text-sm font-bold hover:bg-[#0B1F3A]"
            >
              Masuk sebagai Pembeli
            </button>
          </form>
        )}

        {/* Compact Hero Section with Large Typography + Illustration */}
        <section
          id="beranda"
          className="border border-slate-200 rounded-xl bg-[#090D16] text-white overflow-hidden"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-6 p-5 sm:p-7 flex flex-col justify-center gap-3.5">
              <p className="text-xs sm:text-sm font-mono-tabular text-blue-300 font-bold">
                PANGKALPINANG GEOSPATIAL · BAKSO IKAN ALI
              </p>
              <h1
                className="text-3xl sm:text-5xl font-extrabold leading-[1.06] tracking-tight"
                style={{ textWrap: 'balance' }}
              >
                Lokasi Cabang & Pesan Cepat QR Titik Kunci
              </h1>
              <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
                Pantau wilayah jangkauan polygon tiap cabang Bakso Ikan Ali, scan QR pada
                titik antar, pilih menu favorit, dan tentukan lokasi pengantaran secara
                langsung.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setScannerInitialCode(null);
                    setScannerOpen(true);
                  }}
                  className="px-5 py-3 rounded-lg bg-[#1D4ED8] hover:bg-blue-600 text-white text-base font-extrabold flex items-center gap-2 transition-colors"
                >
                  <QrCode className="w-5 h-5" />
                  Scan QR & Pilih Menu
                </button>
                <a
                  href="#peta-lokasi"
                  className="px-5 py-3 rounded-lg bg-white/10 hover:bg-white/20 text-white text-base font-bold flex items-center gap-2 transition-colors"
                >
                  <MapPin className="w-5 h-5" />
                  Lihat Peta Outlet
                </a>
              </div>
            </div>

            <div className="lg:col-span-6 bg-[#0B1F3A] p-4 flex items-center justify-center">
              <HeroGeospatialIllustration className="w-full h-full max-h-[340px] object-contain" />
            </div>
          </div>

          {/* 4-column Key Metrics Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 border-t border-slate-800 bg-[#0B1F3A] divide-y lg:divide-y-0 lg:divide-x divide-slate-800">
            <div className="px-4 py-3">
              <p className="text-xs text-blue-200 font-semibold">Cabang Outlet</p>
              <p className="text-2xl font-mono-tabular font-extrabold text-white">
                {outlets.length} Lokasi
              </p>
            </div>
            <div className="px-4 py-3">
              <p className="text-xs text-blue-200 font-semibold">Titik Delivery QR</p>
              <p className="text-2xl font-mono-tabular font-extrabold text-white">
                {deliveryPoints.length} Titik
              </p>
            </div>
            <div className="px-4 py-3">
              <p className="text-xs text-blue-200 font-semibold">Varian Produk</p>
              <p className="text-2xl font-mono-tabular font-extrabold text-white">
                {products.length} Menu
              </p>
            </div>
            <div className="px-4 py-3">
              <p className="text-xs text-blue-200 font-semibold">Basis Data Spasial</p>
              <p className="text-2xl font-mono-tabular font-extrabold text-blue-300">
                SRID 4326
              </p>
            </div>
          </div>
        </section>

        {/* Owner Analytics (Visible to Pemilik Usaha & Admin) */}
        {isOwnerOrAdmin && <OwnerDashboard analytics={ownerAnalytics} />}

        {/* Interactive Geospatial Map + Outlet & Delivery Point Directory */}
        <section id="peta-lokasi" className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-8">
            <GeospatialMap
              outlets={outlets}
              deliveryPoints={visiblePoints}
              selectedOutletId={selectedOutletId}
              selectedPointId={selectedPointId}
              onSelectOutlet={(id) =>
                setSelectedOutletId((prev) => (prev === id ? null : id))
              }
              onSelectPoint={(pt) => setSelectedPointId(pt.point_id)}
              onScanPoint={(pt) => {
                setScannerInitialCode(pt.qr_token);
                setScannerOpen(true);
              }}
              onCheckCoordinate={handleCheckCoordinate}
              spatialResult={spatialResult}
              pickCoordinateMode={pickCoordinateMode}
              onPickCoordinate={(lat, lng) => {
                setPickedCoord({ lat, lng });
                setPickCoordinateMode(false);
              }}
            />
          </div>

          {/* Right Directory Column */}
          <div className="lg:col-span-4 border border-slate-200 rounded-xl bg-white overflow-hidden flex flex-col">
            <div className="bg-[#090D16] text-white px-4 py-2.5 flex items-center justify-between">
              <h2 className="text-lg font-extrabold">Cabang & Titik Pos</h2>
              {selectedOutletId !== null && (
                <button
                  type="button"
                  onClick={() => setSelectedOutletId(null)}
                  className="text-xs font-bold text-blue-300 hover:underline"
                >
                  Tampilkan Semua
                </button>
              )}
            </div>

            <div className="p-3 space-y-2.5 overflow-y-auto max-h-[500px]">
              {/* Outlet Filter Cards */}
              {outlets.map((outlet) => {
                const active = selectedOutletId === outlet.outlet_id;
                return (
                  <button
                    key={outlet.outlet_id}
                    type="button"
                    onClick={() =>
                      setSelectedOutletId((prev) =>
                        prev === outlet.outlet_id ? null : outlet.outlet_id
                      )
                    }
                    className={`w-full text-left p-3 rounded-lg border transition-colors ${
                      active
                        ? 'border-[#1D4ED8] bg-blue-50/70'
                        : 'border-slate-200 hover:border-slate-400 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-mono-tabular font-bold text-[#1D4ED8]">
                        OUTLET #{outlet.outlet_id} · {outlet.delivery_points_count} TITIK
                      </span>
                    </div>
                    <p className="text-sm font-extrabold text-[#090D16] mt-0.5">
                      {outlet.outlet_name}
                    </p>
                    <p className="text-xs text-slate-600">{outlet.address}</p>
                  </button>
                );
              })}

              <div className="border-t border-slate-200 pt-2.5 space-y-2">
                <p className="text-xs font-bold text-slate-500">
                  Titik Delivery Point ({visiblePoints.length})
                </p>
                {visiblePoints.map((pt) => {
                  const selected = selectedPointId === pt.point_id;
                  return (
                    <div
                      key={pt.point_id}
                      className={`p-2.5 rounded-lg border flex items-center justify-between gap-2 transition-colors ${
                        selected
                          ? 'border-[#1D4ED8] bg-blue-50/40'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedPointId(pt.point_id)}
                        className="text-left min-w-0 flex-1"
                      >
                        <div className="flex items-center gap-1.5 text-xs font-mono-tabular">
                          <span className="font-bold text-[#1D4ED8]">{pt.point_code}</span>
                          <span>·</span>
                          <span className="font-bold text-slate-600">{pt.status}</span>
                        </div>
                        <p className="text-sm font-bold text-[#090D16] truncate">
                          {pt.point_name}
                        </p>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        {isOwnerOrAdmin && (
                          <button
                            type="button"
                            onClick={() => setPosterPoint(pt)}
                            className="px-2 py-1.5 rounded border border-slate-200 hover:border-[#090D16] text-xs font-bold text-[#090D16]"
                          >
                            Poster
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={pt.status === 'MAINTENANCE'}
                          onClick={() => {
                            setScannerInitialCode(pt.qr_token);
                            setScannerOpen(true);
                          }}
                          className="px-2.5 py-1.5 rounded bg-[#1D4ED8] hover:bg-[#0B1F3A] disabled:bg-slate-300 text-white text-xs font-bold"
                        >
                          Scan
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Menu Bakso Ikan Ali Section */}
        <section
          id="menu-titik"
          className="border border-slate-200 rounded-xl bg-white overflow-hidden"
        >
          <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight text-[#090D16]">
                Menu Produk Bakso Ikan Ali
              </h2>
              <p className="text-sm text-slate-600">
                Scan QR titik delivery point untuk memesan menu dan memilih tujuan pengantaran
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setScannerInitialCode(null);
                setScannerOpen(true);
              }}
              className="px-4 py-2 rounded-lg bg-[#090D16] hover:bg-[#1D4ED8] text-white text-sm font-bold flex items-center gap-2 transition-colors"
            >
              <QrCode className="w-4 h-4" />
              Pesan via Scan QR
            </button>
          </div>

          <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-4">
            {products.map((product) => (
              <div
                key={product.product_id}
                className="border border-slate-200 rounded-xl p-3.5 flex flex-col justify-between gap-3 bg-white hover:border-[#1D4ED8] transition-colors"
              >
                <div className="space-y-2.5">
                  <ProductVisualIllustration
                    productId={product.product_id}
                    className="w-full h-36 object-cover rounded-lg"
                  />
                  <div>
                    <p className="text-xs font-semibold text-slate-500">
                      {product.category}
                    </p>
                    <h3 className="text-lg font-extrabold text-[#090D16] leading-snug">
                      {product.product_name}
                    </h3>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                  <span className="text-xl font-mono-tabular font-extrabold text-[#1D4ED8]">
                    {formatRupiah(product.price)}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setScannerInitialCode(null);
                      setScannerOpen(true);
                    }}
                    className="px-3.5 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#0B1F3A] text-white text-xs font-bold transition-colors whitespace-nowrap"
                  >
                    Scan & Pesan
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Purchase & Payment History (Role-Scoped) */}
        <PurchaseHistoryPanel
          currentUser={currentUser}
          orders={orders}
          qrOnlyOrders={qrOnlyOrders}
          loading={ordersLoading}
          onOpenScanner={() => {
            setScannerInitialCode(null);
            setScannerOpen(true);
          }}
          onUpdateStatus={isAdminOrCourier ? handleUpdateOrderStatus : undefined}
        />

        {/* Delivery Point Management (Admin / Owner / Courier) */}
        {isAdminOrCourier && (
          <AdminDeliveryManager
            outlets={outlets}
            deliveryPoints={deliveryPoints}
            pickedCoord={pickedCoord}
            pickMode={pickCoordinateMode}
            onTogglePickMode={() => setPickCoordinateMode((v) => !v)}
            onCreatePoint={handleCreateDeliveryPoint}
            onUpdatePointStatus={handleUpdatePointStatus}
            onOpenQrPoster={(pt) => setPosterPoint(pt)}
            onFocusPoint={(pt) => {
              setSelectedPointId(pt.point_id);
              document
                .getElementById('peta-lokasi')
                ?.scrollIntoView({ behavior: 'smooth' });
            }}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 mt-6 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
          <span className="font-bold text-[#090D16]">
            Bakso Ikan Ali Pangkalpinang · Sistem Informasi Geospasial Titik Kunci
          </span>
          <span>
            Basis Data MySQL 8.4 (titikkunci_database.sql) · Express.js + React + Tailwind
          </span>
        </div>
      </footer>

      {/* Modals */}
      <QrScannerModal
        isOpen={scannerOpen}
        initialPointCode={scannerInitialCode}
        token={token}
        currentUser={currentUser}
        deliveryPoints={deliveryPoints}
        onClose={() => setScannerOpen(false)}
        onOrderCreated={handleOrderCreated}
      />

      <QrPosterModal point={posterPoint} onClose={() => setPosterPoint(null)} />
    </div>
  );
}
