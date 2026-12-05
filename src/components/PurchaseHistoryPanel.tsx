import React, { useState } from 'react';
import { Check, CreditCard, QrCode, Receipt, Search, XCircle } from 'lucide-react';
import { OrderRecord, PaymentStatus, UserRecord } from '../types';
import { EmptyHistoryIllustration } from './Illustrations';

interface PurchaseHistoryPanelProps {
  currentUser: UserRecord | null;
  orders: OrderRecord[];
  qrOnlyOrders: OrderRecord[];
  loading: boolean;
  onOpenScanner: () => void;
  onUpdateStatus?: (orderId: number, status: PaymentStatus) => Promise<void>;
}

function formatRupiah(val: number): string {
  return `Rp ${Number(val).toLocaleString('id-ID')}`;
}

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function PurchaseHistoryPanel({
  currentUser,
  orders,
  qrOnlyOrders,
  loading,
  onOpenScanner,
  onUpdateStatus,
}: PurchaseHistoryPanelProps) {
  const isCustomer = currentUser?.role === 'CUSTOMER';
  const isAdmin = currentUser?.role === 'ADMIN';
  const isCourier = currentUser?.role === 'COURIER';

  const [buyerTab, setBuyerTab] = useState<'qr_purchases' | 'payments'>('qr_purchases');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | PaymentStatus>('ALL');
  const [busyId, setBusyId] = useState<number | null>(null);

  const baseList = isCustomer
    ? buyerTab === 'qr_purchases'
      ? qrOnlyOrders
      : orders
    : orders;

  const filtered = baseList.filter((item) => {
    const matchStatus = statusFilter === 'ALL' || item.payment_status === statusFilter;
    const q = searchTerm.trim().toLowerCase();
    const matchQuery =
      !q ||
      (item.customer_name || '').toLowerCase().includes(q) ||
      (item.product_name || '').toLowerCase().includes(q) ||
      (item.point_code || '').toLowerCase().includes(q) ||
      (item.delivery_destination || '').toLowerCase().includes(q) ||
      (item.outlet_name || '').toLowerCase().includes(q);
    return matchStatus && matchQuery;
  });

  async function handleStatusChange(orderId: number, status: PaymentStatus) {
    if (!onUpdateStatus) return;
    setBusyId(orderId);
    try {
      await onUpdateStatus(orderId, status);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section
      id="riwayat"
      className="border border-slate-200 rounded-xl bg-white overflow-hidden"
    >
      {/* Header Bar */}
      <div className="bg-[#0B1F3A] text-white px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            {isCustomer
              ? 'Riwayat Pembelian & Pembayaran Saya'
              : isAdmin
                ? 'Semua Riwayat Pembelian & Pembayaran (Admin)'
                : 'Daftar Pesanan & Pengantaran Aktif'}
          </h2>
          <p className="text-xs sm:text-sm text-blue-200">
            {isCustomer
              ? `Akun aktif: ${currentUser?.full_name} · Hanya menampilkan riwayat milik Anda`
              : isAdmin
                ? 'Akses penuh Admin Bakso Ikan untuk memantau dan memverifikasi seluruh transaksi pembeli'
                : 'Pantauan operasional outlet & titik pengantaran'}
          </p>
        </div>

        {isCustomer && (
          <div className="flex items-center gap-1 p-1 bg-[#090D16] rounded-lg border border-slate-700">
            <button
              type="button"
              onClick={() => setBuyerTab('qr_purchases')}
              className={`px-3 py-1.5 rounded-md text-xs sm:text-sm font-bold transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                buyerTab === 'qr_purchases'
                  ? 'bg-[#1D4ED8] text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <QrCode className="w-4 h-4" />
              Pembelian Scan QR ({qrOnlyOrders.length})
            </button>
            <button
              type="button"
              onClick={() => setBuyerTab('payments')}
              className={`px-3 py-1.5 rounded-md text-xs sm:text-sm font-bold transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                buyerTab === 'payments'
                  ? 'bg-[#1D4ED8] text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <CreditCard className="w-4 h-4" />
              Pembayaran Saya ({orders.length})
            </button>
          </div>
        )}
      </div>

      {/* Filter & Search Toolbar */}
      <div className="p-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2.5">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Cari menu, kode QR titik, alamat antar, atau nama pembeli..."
            className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-[#1D4ED8]"
          />
        </div>

        <div className="flex items-center gap-1 bg-white border border-slate-200 p-1 rounded-lg">
          {(['ALL', 'PAID', 'PENDING', 'CANCELLED'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-2.5 py-1 rounded text-xs font-bold transition-colors whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-[#090D16] text-white'
                  : 'text-slate-600 hover:text-[#090D16]'
              }`}
            >
              {st === 'ALL' ? 'Semua' : st}
            </button>
          ))}
        </div>
      </div>

      {/* Table / List Content */}
      <div className="p-3">
        {loading ? (
          <div className="space-y-2">
            {[1, 2, 3].map((idx) => (
              <div key={idx} className="h-14 rounded-lg bg-slate-100 animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-6 px-4 flex flex-col items-center text-center gap-2.5">
            <EmptyHistoryIllustration className="w-40 h-28" />
            <h3 className="text-lg font-extrabold text-[#090D16]">
              {isCustomer && buyerTab === 'qr_purchases'
                ? 'Belum Ada Riwayat Pembelian Scan QR'
                : 'Belum Ada Data Transaksi'}
            </h3>
            <p className="text-sm text-slate-600 max-w-md">
              {isCustomer && buyerTab === 'qr_purchases'
                ? 'Riwayat pembelian Anda otomatis tercatat setelah Anda memindai QR titik delivery point, memilih menu, dan menentukan tujuan pengantaran.'
                : 'Tidak ada data yang cocok dengan filter pencarian saat ini.'}
            </p>
            {isCustomer && (
              <button
                type="button"
                onClick={onOpenScanner}
                className="mt-1 px-5 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#0B1F3A] text-white text-sm font-bold flex items-center gap-2 transition-colors"
              >
                <QrCode className="w-4 h-4" />
                Scan QR Titik Sekarang
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-bold text-slate-500">
                  <th className="py-2.5 px-3">Order</th>
                  {!isCustomer && <th className="py-2.5 px-3">Pembeli</th>}
                  <th className="py-2.5 px-3">Menu & Qty</th>
                  <th className="py-2.5 px-3">Titik QR & Tujuan Antar</th>
                  <th className="py-2.5 px-3 text-right">Total & Metode</th>
                  <th className="py-2.5 px-3">Status</th>
                  {(isAdmin || isCourier) && (
                    <th className="py-2.5 px-3 text-right">Aksi</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((order) => (
                  <tr key={order.order_id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-2.5 px-3 align-top">
                      <div className="font-mono-tabular font-bold text-[#090D16]">
                        #{order.order_id}
                      </div>
                      <div className="text-xs text-slate-500 whitespace-nowrap">
                        {formatTime(order.order_time)}
                      </div>
                    </td>

                    {!isCustomer && (
                      <td className="py-2.5 px-3 align-top">
                        <div className="font-bold text-[#090D16]">
                          {order.customer_name}
                        </div>
                        <div className="text-xs font-mono-tabular text-slate-500">
                          {order.customer_phone}
                        </div>
                      </td>
                    )}

                    <td className="py-2.5 px-3 align-top">
                      <div className="font-bold text-[#090D16]">
                        {order.product_name}
                      </div>
                      <div className="text-xs text-slate-600">
                        {order.quantity} porsi · {order.outlet_name}
                      </div>
                    </td>

                    <td className="py-2.5 px-3 align-top">
                      <div className="flex items-center gap-1.5 text-xs font-mono-tabular font-bold text-[#1D4ED8]">
                        <Receipt className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {order.qr_scan_code
                            ? `QR ${order.qr_scan_code}`
                            : `${order.point_code} (Historis)`}
                        </span>
                      </div>
                      <div className="text-sm font-semibold text-[#090D16] mt-0.5">
                        {order.delivery_destination || 'Ambil di Titik Pos'}
                      </div>
                      {order.delivery_notes && (
                        <div className="text-xs text-slate-500">{order.delivery_notes}</div>
                      )}
                    </td>

                    <td className="py-2.5 px-3 align-top text-right">
                      <div className="font-mono-tabular font-extrabold text-[#090D16]">
                        {formatRupiah(order.total_amount)}
                      </div>
                      <div className="text-xs font-mono-tabular text-slate-500">
                        {order.payment_method}
                      </div>
                    </td>

                    <td className="py-2.5 px-3 align-top">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-xs font-mono-tabular font-bold ${
                          order.payment_status === 'PAID'
                            ? 'bg-blue-50 text-[#1D4ED8] border border-blue-200'
                            : order.payment_status === 'PENDING'
                              ? 'bg-slate-100 text-[#0B1F3A] border border-slate-300'
                              : 'bg-[#090D16] text-white'
                        }`}
                      >
                        {order.payment_status}
                      </span>
                    </td>

                    {(isAdmin || isCourier) && (
                      <td className="py-2.5 px-3 align-top text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {order.payment_status !== 'PAID' && (
                            <button
                              type="button"
                              disabled={busyId === order.order_id}
                              onClick={() => handleStatusChange(order.order_id, 'PAID')}
                              className="px-2.5 py-1 rounded bg-[#1D4ED8] hover:bg-[#0B1F3A] text-white text-xs font-bold flex items-center gap-1 transition-colors"
                            >
                              <Check className="w-3.5 h-3.5" />
                              Lunas
                            </button>
                          )}
                          {order.payment_status === 'PENDING' && (
                            <button
                              type="button"
                              disabled={busyId === order.order_id}
                              onClick={() =>
                                handleStatusChange(order.order_id, 'CANCELLED')
                              }
                              className="px-2.5 py-1 rounded bg-slate-200 hover:bg-[#090D16] hover:text-white text-[#090D16] text-xs font-bold flex items-center gap-1 transition-colors"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              Batal
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
