import React, { useEffect, useState } from 'react';
import { Crosshair, MapPinPlus, QrCode, RefreshCw } from 'lucide-react';
import { DeliveryPointRecord, OutletRecord, PointStatus } from '../types';

interface AdminDeliveryManagerProps {
  outlets: OutletRecord[];
  deliveryPoints: DeliveryPointRecord[];
  pickedCoord: { lat: number; lng: number } | null;
  pickMode: boolean;
  onTogglePickMode: () => void;
  onCreatePoint: (payload: {
    outlet_id: number;
    point_code: string;
    point_name: string;
    address_note: string;
    status: PointStatus;
    lat: number;
    lng: number;
  }) => Promise<void>;
  onUpdatePointStatus: (pointId: number, status: PointStatus) => Promise<void>;
  onOpenQrPoster: (point: DeliveryPointRecord) => void;
  onFocusPoint: (point: DeliveryPointRecord) => void;
}

export function AdminDeliveryManager({
  outlets,
  deliveryPoints,
  pickedCoord,
  pickMode,
  onTogglePickMode,
  onCreatePoint,
  onUpdatePointStatus,
  onOpenQrPoster,
  onFocusPoint,
}: AdminDeliveryManagerProps) {
  const [outletId, setOutletId] = useState<number>(outlets[0]?.outlet_id || 1);
  const [pointCode, setPointCode] = useState('');
  const [pointName, setPointName] = useState('');
  const [addressNote, setAddressNote] = useState('');
  const [status, setStatus] = useState<PointStatus>('AVAILABLE');
  const [lat, setLat] = useState('-2.1255');
  const [lng, setLng] = useState('106.1145');
  const [submitting, setSubmitting] = useState(false);
  const [formMsg, setFormMsg] = useState<string | null>(null);

  useEffect(() => {
    if (pickedCoord) {
      setLat(String(pickedCoord.lat));
      setLng(String(pickedCoord.lng));
    }
  }, [pickedCoord]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFormMsg(null);
    try {
      await onCreatePoint({
        outlet_id: outletId,
        point_code: pointCode.trim().toUpperCase(),
        point_name: pointName.trim(),
        address_note: addressNote.trim() || 'Kota Pangkalpinang',
        status,
        lat: Number(lat),
        lng: Number(lng),
      });
      setPointCode('');
      setPointName('');
      setAddressNote('');
      setFormMsg('Titik delivery point baru berhasil ditambahkan ke database.');
    } catch (err) {
      setFormMsg((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="border border-slate-200 rounded-xl bg-white overflow-hidden">
      <div className="bg-[#090D16] text-white px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            Manajemen Tabel Delivery Points & QR Titik Kunci
          </h2>
          <p className="text-xs sm:text-sm text-slate-300">
            Tambah titik pos baru, ubah status ketersediaan, atau cetak stiker QR tiap titik
          </p>
        </div>
        <button
          type="button"
          onClick={onTogglePickMode}
          className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-2 transition-colors ${
            pickMode
              ? 'bg-[#1D4ED8] text-white'
              : 'bg-white/10 text-white hover:bg-white/20'
          }`}
        >
          <Crosshair className="w-4 h-4" />
          {pickMode ? 'Mode Pilih Peta Aktif' : 'Ambil Koordinat dari Peta'}
        </button>
      </div>

      <div className="p-4 grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Form Tambah Delivery Point */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-4 border border-slate-200 rounded-xl p-3.5 bg-slate-50 space-y-2.5"
        >
          <h3 className="text-base font-extrabold text-[#090D16] flex items-center gap-2">
            <MapPinPlus className="w-4 h-4 text-[#1D4ED8]" />
            Tambah Titik Delivery Point
          </h3>

          {formMsg && (
            <div className="p-2.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold">
              {formMsg}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">
              Outlet Induk
            </label>
            <select
              value={outletId}
              onChange={(e) => setOutletId(Number(e.target.value))}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
            >
              {outlets.map((o) => (
                <option key={o.outlet_id} value={o.outlet_id}>
                  {o.outlet_name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                Kode Titik
              </label>
              <input
                type="text"
                required
                value={pointCode}
                onChange={(e) => setPointCode(e.target.value)}
                placeholder="POS-PKP-09"
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm font-mono-tabular"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                Status Awal
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as PointStatus)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
              >
                <option value="AVAILABLE">AVAILABLE</option>
                <option value="DELIVERING">DELIVERING</option>
                <option value="MAINTENANCE">MAINTENANCE</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">
              Nama Lokasi Titik
            </label>
            <input
              type="text"
              required
              value={pointName}
              onChange={(e) => setPointName(e.target.value)}
              placeholder="Pos Kampus / Perkantoran..."
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">
              Catatan Alamat
            </label>
            <input
              type="text"
              value={addressNote}
              onChange={(e) => setAddressNote(e.target.value)}
              placeholder="Patokan lokasi di Pangkalpinang"
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                Latitude
              </label>
              <input
                type="number"
                step="0.000001"
                required
                value={lat}
                onChange={(e) => setLat(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm font-mono-tabular"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                Longitude
              </label>
              <input
                type="number"
                step="0.000001"
                required
                value={lng}
                onChange={(e) => setLng(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm font-mono-tabular"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#0B1F3A] disabled:bg-slate-400 text-white text-sm font-extrabold transition-colors"
          >
            {submitting ? 'Menyimpan...' : 'Simpan Titik Delivery Baru'}
          </button>
        </form>

        {/* Tabel Daftar Delivery Points */}
        <div className="lg:col-span-8 overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-bold text-slate-500">
                <th className="py-2 px-2.5">Kode & Nama Titik</th>
                <th className="py-2 px-2.5">Outlet</th>
                <th className="py-2 px-2.5">Koordinat (SRID 4326)</th>
                <th className="py-2 px-2.5">Status</th>
                <th className="py-2 px-2.5 text-right">QR & Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {deliveryPoints.map((pt) => (
                <tr key={pt.point_id} className="hover:bg-slate-50">
                  <td className="py-2.5 px-2.5">
                    <button
                      type="button"
                      onClick={() => onFocusPoint(pt)}
                      className="text-left group"
                    >
                      <span className="font-mono-tabular font-bold text-[#1D4ED8] group-hover:underline">
                        {pt.point_code}
                      </span>
                      <p className="font-bold text-[#090D16]">{pt.point_name}</p>
                      <p className="text-xs text-slate-500">{pt.address_note}</p>
                    </button>
                  </td>
                  <td className="py-2.5 px-2.5 text-xs font-medium text-slate-700">
                    {pt.outlet_name}
                  </td>
                  <td className="py-2.5 px-2.5 font-mono-tabular text-xs text-slate-600 whitespace-nowrap">
                    {pt.lat.toFixed(5)}, {pt.lng.toFixed(5)}
                  </td>
                  <td className="py-2.5 px-2.5">
                    <select
                      value={pt.status}
                      onChange={(e) =>
                        onUpdatePointStatus(pt.point_id, e.target.value as PointStatus)
                      }
                      className="px-2 py-1 border border-slate-300 rounded text-xs font-mono-tabular font-bold bg-white"
                      aria-label={`Ubah status ${pt.point_code}`}
                    >
                      <option value="AVAILABLE">AVAILABLE</option>
                      <option value="DELIVERING">DELIVERING</option>
                      <option value="MAINTENANCE">MAINTENANCE</option>
                    </select>
                  </td>
                  <td className="py-2.5 px-2.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onOpenQrPoster(pt)}
                        className="px-2.5 py-1.5 rounded bg-[#090D16] hover:bg-[#1D4ED8] text-white text-xs font-bold inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                      >
                        <QrCode className="w-3.5 h-3.5" />
                        Cetak QR
                      </button>
                      <button
                        type="button"
                        onClick={() => onFocusPoint(pt)}
                        className="p-1.5 rounded border border-slate-200 hover:border-[#1D4ED8] text-slate-700"
                        title="Lihat di Peta"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
