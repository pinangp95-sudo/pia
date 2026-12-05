import React from 'react';
import { BarChart3, MapPin, PackageCheck, TrendingUp } from 'lucide-react';
import { OwnerAnalytics } from '../types';

interface OwnerDashboardProps {
  analytics: OwnerAnalytics | null;
}

function formatRupiah(val: number): string {
  return `Rp ${Number(val).toLocaleString('id-ID')}`;
}

export function OwnerDashboard({ analytics }: OwnerDashboardProps) {
  if (!analytics) {
    return (
      <div className="border border-slate-200 rounded-xl p-6 bg-white text-center text-sm text-slate-600">
        Memuat analitik pemilik usaha Bakso Ikan Ali...
      </div>
    );
  }

  return (
    <section className="border border-slate-200 rounded-xl bg-white overflow-hidden">
      <div className="bg-[#0B1F3A] text-white px-4 py-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            Ringkasan Kinerja Usaha & Jangkauan Geospasial
          </h2>
          <p className="text-xs sm:text-sm text-blue-200">
            Pemantauan pendapatan cabang, efisiensi rantai pasok, dan utilisasi titik antar
          </p>
        </div>
        <span className="text-xs font-mono-tabular text-blue-200">
          {analytics.outlets_count} Cabang Aktif · Pangkalpinang
        </span>
      </div>

      {/* 4-column KPI strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 border-b border-slate-200">
        <div className="p-4">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>Total Pendapatan Lunas</span>
            <TrendingUp className="w-4 h-4 text-[#1D4ED8]" />
          </div>
          <p className="text-2xl sm:text-3xl font-mono-tabular font-extrabold text-[#090D16] mt-1">
            {formatRupiah(analytics.total_revenue)}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            {analytics.paid_orders} dari {analytics.total_orders} transaksi
          </p>
        </div>

        <div className="p-4">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>Transaksi Via Scan QR</span>
            <BarChart3 className="w-4 h-4 text-[#1D4ED8]" />
          </div>
          <p className="text-2xl sm:text-3xl font-mono-tabular font-extrabold text-[#1D4ED8] mt-1">
            {analytics.qr_orders_count}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            Tercatat otomatis dari pos QR
          </p>
        </div>

        <div className="p-4">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>Titik Delivery Tersedia</span>
            <MapPin className="w-4 h-4 text-[#0B1F3A]" />
          </div>
          <p className="text-2xl sm:text-3xl font-mono-tabular font-extrabold text-[#090D16] mt-1">
            {analytics.points_summary.available} / {analytics.points_summary.total}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            {analytics.points_summary.delivering} mengantar ·{' '}
            {analytics.points_summary.maintenance} perawatan
          </p>
        </div>

        <div className="p-4">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>Produk Katalog Aktif</span>
            <PackageCheck className="w-4 h-4 text-[#0B1F3A]" />
          </div>
          <p className="text-2xl sm:text-3xl font-mono-tabular font-extrabold text-[#090D16] mt-1">
            {analytics.product_breakdown.length}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            Siap Saji, Frozen Food & Olahan
          </p>
        </div>
      </div>

      {/* Outlet & Product Breakdown */}
      <div className="p-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="border border-slate-200 rounded-xl p-3.5">
          <h3 className="text-base font-extrabold text-[#090D16] mb-2.5">
            Performa per Cabang & Area Polygon
          </h3>
          <div className="divide-y divide-slate-100">
            {analytics.outlet_breakdown.map((ob) => (
              <div key={ob.outlet_id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#090D16] truncate">
                    {ob.outlet_name}
                  </p>
                  <p className="text-xs text-slate-500 truncate">
                    {ob.points_available}/{ob.points_total} titik aktif · {ob.orders_count}{' '}
                    order
                  </p>
                </div>
                <span className="font-mono-tabular font-extrabold text-sm text-[#1D4ED8] whitespace-nowrap">
                  {formatRupiah(ob.revenue)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="border border-slate-200 rounded-xl p-3.5">
          <h3 className="text-base font-extrabold text-[#090D16] mb-2.5">
            Penjualan per Menu Produk
          </h3>
          <div className="divide-y divide-slate-100">
            {analytics.product_breakdown.map((pb) => (
              <div key={pb.product_id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#090D16] truncate">
                    {pb.product_name}
                  </p>
                  <p className="text-xs text-slate-500">
                    {pb.category} · {formatRupiah(pb.price)} · {pb.orders_count} transaksi
                  </p>
                </div>
                <span className="font-mono-tabular font-extrabold text-sm text-[#090D16] whitespace-nowrap">
                  {formatRupiah(pb.total_revenue)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
