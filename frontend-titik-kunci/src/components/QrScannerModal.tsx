import React, { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import QRCode from 'qrcode';
import {
  Camera,
  CheckCircle2,
  MapPin,
  Minus,
  Plus,
  QrCode,
  ShoppingBag,
  Upload,
  X,
} from 'lucide-react';
import { api } from '../api/client';
import {
  DeliveryPointRecord,
  OrderRecord,
  PaymentMethod,
  QrLookupResult,
  UserRecord,
} from '../types';
import { ProductVisualIllustration, QrWorkflowIllustration } from './Illustrations';

interface QrScannerModalProps {
  isOpen: boolean;
  initialPointCode?: string | null;
  token: string | null;
  currentUser: UserRecord | null;
  deliveryPoints: DeliveryPointRecord[];
  onClose: () => void;
  onOrderCreated: (order: OrderRecord) => void;
}

function formatRupiah(val: number): string {
  return `Rp ${Number(val).toLocaleString('id-ID')}`;
}

export function QrScannerModal({
  isOpen,
  initialPointCode,
  token,
  currentUser,
  deliveryPoints,
  onClose,
  onOrderCreated,
}: QrScannerModalProps) {
  const [step, setStep] = useState<'scan' | 'configure' | 'success'>('scan');
  const [scanTab, setScanTab] = useState<'quick' | 'camera' | 'upload'>('quick');
  const [manualCode, setManualCode] = useState('');
  const [qrLookup, setQrLookup] = useState<QrLookupResult | null>(null);
  const [qrThumbnails, setQrThumbnails] = useState<Record<string, string>>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Order configuration state (after QR scanned)
  const [selectedProductId, setSelectedProductId] = useState<number>(1);
  const [quantity, setQuantity] = useState<number>(1);
  const [selectedDestination, setSelectedDestination] = useState<string>('');
  const [customDestination, setCustomDestination] = useState<string>('');
  const [deliveryNotes, setDeliveryNotes] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('QRIS');
  const [createdOrder, setCreatedOrder] = useState<OrderRecord | null>(null);

  // Camera refs
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraActive, setCameraActive] = useState(false);

  // Generate QR preview thumbnails for available delivery points
  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    Promise.all(
      deliveryPoints.map(async (p) => {
        const url = await QRCode.toDataURL(p.qr_token, {
          width: 140,
          margin: 1,
          color: { dark: '#090D16', light: '#FFFFFF' },
        });
        return [p.point_code, url] as const;
      })
    ).then((entries) => {
      if (active) {
        setQrThumbnails(Object.fromEntries(entries));
      }
    });
    return () => {
      active = false;
    };
  }, [isOpen, deliveryPoints]);

  // Stop camera helper
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  // Handle initialPointCode when opened directly from map or card
  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      return;
    }
    setErrorMsg(null);
    setCreatedOrder(null);
    if (initialPointCode) {
      handleResolveQr(initialPointCode);
    } else {
      setStep('scan');
      setQrLookup(null);
    }
  }, [isOpen, initialPointCode]);

  // Camera live scanning loop
  useEffect(() => {
    if (!isOpen || scanTab !== 'camera' || step !== 'scan') {
      stopCamera();
      return;
    }

    let cancelled = false;
    let rafId = 0;

    async function startCam() {
      try {
        setErrorMsg(null);
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          setCameraActive(true);
        }

        const scanFrame = () => {
          if (cancelled) return;
          const video = videoRef.current;
          const canvas = canvasRef.current;
          if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
              const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
              const decoded = jsQR(imgData.data, imgData.width, imgData.height);
              if (decoded?.data) {
                stopCamera();
                handleResolveQr(decoded.data);
                return;
              }
            }
          }
          rafId = requestAnimationFrame(scanFrame);
        };
        rafId = requestAnimationFrame(scanFrame);
      } catch {
        setErrorMsg(
          'Kamera tidak tersedia atau izin ditolak. Gunakan Upload Gambar QR atau Pilih Titik QR di bawah.'
        );
      }
    }

    startCam();
    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      stopCamera();
    };
  }, [isOpen, scanTab, step]);

  async function handleResolveQr(code: string) {
    if (!code.trim()) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const result = await api.lookupQr(code.trim());
      if (result.point.status === 'MAINTENANCE') {
        setErrorMsg(
          `Titik ${result.point.point_code} (${result.point.point_name}) sedang MAINTENANCE. Silakan scan titik lain.`
        );
        setLoading(false);
        return;
      }
      setQrLookup(result);
      if (result.products.length > 0) {
        setSelectedProductId(result.products[0].product_id);
      }
      if (result.suggested_destinations.length > 0) {
        setSelectedDestination(result.suggested_destinations[0]);
      }
      setCustomDestination('');
      setQuantity(1);
      setStep('configure');
    } catch (err) {
      setErrorMsg((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  function handleUploadQrImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);

    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const decoded = jsQR(imageData.data, imageData.width, imageData.height);
      URL.revokeObjectURL(url);
      if (decoded?.data) {
        handleResolveQr(decoded.data);
      } else {
        setErrorMsg('QR Code tidak terbaca pada gambar tersebut. Coba gambar PNG QR yang lebih jelas.');
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setErrorMsg('Gagal membaca file gambar.');
    };
    img.src = url;
  }

  async function handleConfirmOrder(e: React.FormEvent) {
    e.preventDefault();
    if (!qrLookup) return;
    if (!token || !currentUser) {
      setErrorMsg('Sesi pengguna belum aktif. Pilih akun Pembeli terlebih dahulu.');
      return;
    }

    const finalDestination =
      selectedDestination === '__CUSTOM__'
        ? customDestination.trim()
        : selectedDestination.trim();

    if (finalDestination.length < 3) {
      setErrorMsg('Pilih atau tulis tujuan pengantaran minimal 3 karakter.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const { order } = await api.checkoutQrOrder(token, {
        point_code: qrLookup.point.point_code,
        product_id: selectedProductId,
        quantity,
        delivery_destination: finalDestination,
        delivery_notes: deliveryNotes.trim(),
        payment_method: paymentMethod,
      });
      setCreatedOrder(order);
      setStep('success');
      onOrderCreated(order);
    } catch (err) {
      setErrorMsg((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  if (!isOpen) return null;

  const chosenProduct =
    qrLookup?.products.find((p) => p.product_id === selectedProductId) || null;
  const totalAmount = chosenProduct ? chosenProduct.price * quantity : 0;

  return (
    <div
      className="fixed inset-0 z-[1000] bg-[#090D16]/80 flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Scan QR Titik Kunci Bakso Ikan Ali"
    >
      <div className="bg-white border border-slate-200 rounded-xl max-w-3xl w-full overflow-hidden shadow-2xl my-auto">
        {/* Modal Header */}
        <div className="bg-[#0B1F3A] text-white px-5 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <QrCode className="w-6 h-6 text-blue-400 shrink-0" />
            <div>
              <h2 className="text-xl font-extrabold leading-tight">
                {step === 'scan' && 'Scan QR Titik Delivery Point'}
                {step === 'configure' &&
                  `Titik ${qrLookup?.point.point_code} Terbaca — Pilih Menu & Lokasi Antar`}
                {step === 'success' && 'Pembelian Berhasil & Tersimpan'}
              </h2>
              <p className="text-xs text-blue-200">
                Pembeli aktif: {currentUser?.full_name || 'Belum dipilih'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="p-2 rounded-lg hover:bg-white/10 transition-colors"
            aria-label="Tutup pemindai QR"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 max-h-[82vh] overflow-y-auto space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-[#090D16] text-white text-sm font-medium flex items-center justify-between gap-3">
              <span>{errorMsg}</span>
              <button
                type="button"
                onClick={() => setErrorMsg(null)}
                className="text-xs text-blue-300 underline shrink-0"
              >
                Tutup
              </button>
            </div>
          )}

          {/* STEP 1: SCAN QR */}
          {step === 'scan' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-xl p-3">
                <QrWorkflowIllustration className="w-full sm:w-72 h-auto shrink-0" />
                <div className="text-sm text-slate-700 space-y-1">
                  <p className="text-base font-extrabold text-[#090D16]">
                    Alur Cepat Pesan via QR
                  </p>
                  <p>
                    1. Scan QR pada pos titik antar Bakso Ikan Ali. 2. Pilih menu bakso
                    ikan/empiang. 3. Pilih tujuan pengantaran & konfirmasi pembayaran.
                  </p>
                </div>
              </div>

              {/* Scan Mode Tabs */}
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setScanTab('quick')}
                  className={`flex-1 px-3 py-2 rounded-md text-sm font-bold transition-colors flex items-center justify-center gap-2 ${
                    scanTab === 'quick'
                      ? 'bg-[#1D4ED8] text-white'
                      : 'text-slate-700 hover:text-[#090D16]'
                  }`}
                >
                  <QrCode className="w-4 h-4" />
                  Scan QR Titik Langsung
                </button>
                <button
                  type="button"
                  onClick={() => setScanTab('camera')}
                  className={`flex-1 px-3 py-2 rounded-md text-sm font-bold transition-colors flex items-center justify-center gap-2 ${
                    scanTab === 'camera'
                      ? 'bg-[#1D4ED8] text-white'
                      : 'text-slate-700 hover:text-[#090D16]'
                  }`}
                >
                  <Camera className="w-4 h-4" />
                  Kamera Live
                </button>
                <button
                  type="button"
                  onClick={() => setScanTab('upload')}
                  className={`flex-1 px-3 py-2 rounded-md text-sm font-bold transition-colors flex items-center justify-center gap-2 ${
                    scanTab === 'upload'
                      ? 'bg-[#1D4ED8] text-white'
                      : 'text-slate-700 hover:text-[#090D16]'
                  }`}
                >
                  <Upload className="w-4 h-4" />
                  Upload Gambar QR
                </button>
              </div>

              {/* Tab 1: Direct Scannable QR Points + Manual Code */}
              {scanTab === 'quick' && (
                <div className="space-y-3">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleResolveQr(manualCode);
                    }}
                    className="flex gap-2"
                  >
                    <input
                      type="text"
                      value={manualCode}
                      onChange={(e) => setManualCode(e.target.value)}
                      placeholder="Masukkan kode titik QR (contoh: POS-BIA-01)"
                      className="flex-1 px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm font-mono-tabular focus:outline-none focus:border-[#1D4ED8]"
                    />
                    <button
                      type="submit"
                      disabled={loading || !manualCode.trim()}
                      className="px-5 py-2.5 rounded-lg bg-[#090D16] hover:bg-[#1D4ED8] disabled:bg-slate-300 text-white text-sm font-bold transition-colors whitespace-nowrap"
                    >
                      Scan Kode
                    </button>
                  </form>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                    {deliveryPoints.map((pt) => {
                      const isMaint = pt.status === 'MAINTENANCE';
                      return (
                        <button
                          key={pt.point_id}
                          type="button"
                          disabled={isMaint || loading}
                          onClick={() => handleResolveQr(pt.qr_token)}
                          className={`text-left border rounded-xl p-3 transition-colors flex items-center gap-3 ${
                            isMaint
                              ? 'border-slate-200 bg-slate-50 opacity-60 cursor-not-allowed'
                              : 'border-slate-200 hover:border-[#1D4ED8] hover:bg-blue-50/40 bg-white'
                          }`}
                        >
                          {qrThumbnails[pt.point_code] ? (
                            <img
                              src={qrThumbnails[pt.point_code]}
                              alt={`QR ${pt.point_code}`}
                              className="w-14 h-14 rounded border border-slate-200 shrink-0"
                            />
                          ) : (
                            <div className="w-14 h-14 rounded bg-slate-100 shrink-0" />
                          )}
                          <div className="min-w-0">
                            <p className="text-xs font-mono-tabular font-bold text-[#1D4ED8]">
                              {pt.point_code} · {pt.status}
                            </p>
                            <p className="text-sm font-bold text-[#090D16] truncate">
                              {pt.point_name}
                            </p>
                            <p className="text-xs text-slate-500 truncate">
                              {pt.outlet_name}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Tab 2: Live Camera */}
              {scanTab === 'camera' && (
                <div className="border border-slate-200 rounded-xl overflow-hidden bg-[#090D16] flex flex-col items-center p-4 gap-3">
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    className="w-full max-w-md h-64 object-cover rounded-lg bg-black border border-blue-500"
                  />
                  <canvas ref={canvasRef} className="hidden" />
                  <p className="text-sm text-blue-200 text-center">
                    {cameraActive
                      ? 'Arahkan kamera ke stiker QR Titik Kunci (POS-BIA-01, dll)...'
                      : 'Mengaktifkan kamera...'}
                  </p>
                </div>
              )}

              {/* Tab 3: Upload QR Image */}
              {scanTab === 'upload' && (
                <label className="border-2 border-dashed border-slate-300 hover:border-[#1D4ED8] rounded-xl p-6 flex flex-col items-center justify-center gap-2 cursor-pointer bg-slate-50">
                  <Upload className="w-8 h-8 text-[#1D4ED8]" />
                  <span className="text-base font-bold text-[#090D16]">
                    Pilih File Gambar QR (PNG / JPG)
                  </span>
                  <span className="text-xs text-slate-600">
                    Bisa menggunakan gambar QR yang diunduh dari menu Kelola Titik Delivery.
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleUploadQrImage}
                    className="hidden"
                  />
                </label>
              )}
            </div>
          )}

          {/* STEP 2: PILIH MENU & PILIH MAU DIANTARKAN KE MANA */}
          {step === 'configure' && qrLookup && (
            <form onSubmit={handleConfirmOrder} className="space-y-4">
              {/* Scanned Point Summary */}
              <div className="bg-[#0B1F3A] text-white rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-mono-tabular text-blue-300">
                    QR TERVERIFIKASI · {qrLookup.point.point_code}
                  </p>
                  <p className="text-lg font-extrabold">{qrLookup.point.point_name}</p>
                  <p className="text-xs text-slate-300">
                    {qrLookup.outlet?.outlet_name} · {qrLookup.point.address_note}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setStep('scan')}
                  className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold transition-colors"
                >
                  Scan Titik Lain
                </button>
              </div>

              {/* 1. Opsi Pilih Menu */}
              <div className="space-y-2">
                <h3 className="text-lg font-extrabold text-[#090D16] flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-[#1D4ED8]" />
                  1. Pilih Menu Bakso Ikan Ali
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {qrLookup.products.map((prod) => {
                    const active = prod.product_id === selectedProductId;
                    return (
                      <button
                        key={prod.product_id}
                        type="button"
                        onClick={() => setSelectedProductId(prod.product_id)}
                        className={`text-left border rounded-xl p-2.5 transition-colors flex flex-col gap-2 ${
                          active
                            ? 'border-[#1D4ED8] bg-blue-50/70 ring-2 ring-[#1D4ED8]'
                            : 'border-slate-200 hover:border-slate-400 bg-white'
                        }`}
                      >
                        <ProductVisualIllustration
                          productId={prod.product_id}
                          className="w-full h-24 object-cover rounded-lg"
                        />
                        <div>
                          <p className="text-xs font-semibold text-slate-500">
                            {prod.category}
                          </p>
                          <p className="text-sm font-extrabold text-[#090D16] leading-snug">
                            {prod.product_name}
                          </p>
                          <p className="text-base font-mono-tabular font-bold text-[#1D4ED8] mt-0.5">
                            {formatRupiah(prod.price)}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Quantity Stepper */}
                <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5">
                  <span className="text-sm font-bold text-[#090D16]">Jumlah Pesanan</span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="w-8 h-8 rounded-md bg-white border border-slate-300 flex items-center justify-center hover:bg-slate-100"
                      aria-label="Kurangi jumlah"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="text-lg font-mono-tabular font-extrabold w-8 text-center">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.min(99, q + 1))}
                      className="w-8 h-8 rounded-md bg-white border border-slate-300 flex items-center justify-center hover:bg-slate-100"
                      aria-label="Tambah jumlah"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* 2. Pilihan Mau Diantarkan Ke Mana */}
              <div className="space-y-2">
                <h3 className="text-lg font-extrabold text-[#090D16] flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-[#1D4ED8]" />
                  2. Pilih Mau Diantarkan Ke Mana
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {qrLookup.suggested_destinations.map((dest) => (
                    <button
                      key={dest}
                      type="button"
                      onClick={() => setSelectedDestination(dest)}
                      className={`text-left px-3.5 py-2.5 rounded-lg border text-sm font-semibold transition-colors ${
                        selectedDestination === dest
                          ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                          : 'bg-white text-[#090D16] border-slate-200 hover:border-[#1D4ED8]'
                      }`}
                    >
                      {dest}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setSelectedDestination('__CUSTOM__')}
                    className={`text-left px-3.5 py-2.5 rounded-lg border text-sm font-semibold transition-colors ${
                      selectedDestination === '__CUSTOM__'
                        ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                        : 'bg-white text-[#1D4ED8] border-slate-200 hover:border-[#1D4ED8]'
                    }`}
                  >
                    + Alamat Pengantaran Khusus Lainnya
                  </button>
                </div>

                {selectedDestination === '__CUSTOM__' && (
                  <input
                    type="text"
                    required
                    value={customDestination}
                    onChange={(e) => setCustomDestination(e.target.value)}
                    placeholder="Tulis alamat lengkap di Pangkalpinang (jalan, nomor rumah, patokan)"
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-[#1D4ED8]"
                  />
                )}

                <input
                  type="text"
                  value={deliveryNotes}
                  onChange={(e) => setDeliveryNotes(e.target.value)}
                  placeholder="Catatan kurir (opsional, misal: pagar biru / ekstra kuah)"
                  className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>

              {/* 3. Payment Method & Total */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1.5">
                  <p className="text-xs font-bold text-slate-600">Metode Pembayaran</p>
                  <div className="flex items-center gap-2">
                    {(['QRIS', 'TRANSFER', 'COD'] as PaymentMethod[]).map((method) => (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setPaymentMethod(method)}
                        className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors ${
                          paymentMethod === method
                            ? 'bg-[#090D16] text-white'
                            : 'bg-white border border-slate-300 text-slate-700'
                        }`}
                      >
                        {method}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4">
                  <div className="text-right">
                    <p className="text-xs text-slate-500">Total Pembayaran</p>
                    <p className="text-2xl font-mono-tabular font-extrabold text-[#1D4ED8]">
                      {formatRupiah(totalAmount)}
                    </p>
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-5 py-3 rounded-lg bg-[#1D4ED8] hover:bg-[#0B1F3A] disabled:bg-slate-400 text-white text-sm font-extrabold transition-colors whitespace-nowrap"
                  >
                    {loading ? 'Memproses...' : 'Bayar & Simpan Riwayat'}
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* STEP 3: SUCCESS RECEIPT */}
          {step === 'success' && createdOrder && (
            <div className="border border-slate-200 rounded-xl p-5 bg-slate-50 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-lg bg-[#1D4ED8] text-white flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-xs font-mono-tabular text-[#1D4ED8] font-bold">
                    ORDER #{createdOrder.order_id} · QR {createdOrder.qr_scan_code}
                  </p>
                  <h3 className="text-xl font-extrabold text-[#090D16]">
                    Pesanan Tercatat di Riwayat Pembelian Anda
                  </h3>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-white border border-slate-200 rounded-lg p-4 text-sm">
                <div>
                  <p className="text-xs text-slate-500">Menu Dipilih</p>
                  <p className="font-bold text-[#090D16]">
                    {createdOrder.product_name} × {createdOrder.quantity}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Tujuan Pengantaran</p>
                  <p className="font-bold text-[#090D16]">
                    {createdOrder.delivery_destination}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Titik Scan & Outlet</p>
                  <p className="font-semibold text-slate-700">
                    {createdOrder.point_code} · {createdOrder.outlet_name}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Status Pembayaran</p>
                  <p className="font-mono-tabular font-bold text-[#1D4ED8]">
                    {createdOrder.payment_status} ({createdOrder.payment_method}) ·{' '}
                    {formatRupiah(createdOrder.total_amount)}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setStep('scan')}
                  className="px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-sm font-bold text-[#090D16] hover:bg-slate-100"
                >
                  Scan QR Lainnya
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 rounded-lg bg-[#090D16] hover:bg-[#1D4ED8] text-white text-sm font-bold"
                >
                  Lihat Riwayat Pembelian
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
