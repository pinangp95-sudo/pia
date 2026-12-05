import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Download, Printer, X } from 'lucide-react';
import { DeliveryPointRecord } from '../types';

interface QrPosterModalProps {
  point: DeliveryPointRecord | null;
  onClose: () => void;
}

export function QrPosterModal({ point, onClose }: QrPosterModalProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  useEffect(() => {
    if (!point) return;
    QRCode.toDataURL(point.qr_token, {
      width: 320,
      margin: 2,
      color: {
        dark: '#090D16',
        light: '#FFFFFF',
      },
    })
      .then((url) => setQrDataUrl(url))
      .catch(() => setQrDataUrl(''));
  }, [point]);

  if (!point) return null;

  const handleDownload = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `QR-${point.point_code}.png`;
    link.click();
  };

  return (
    <div
      className="fixed inset-0 z-[1000] bg-[#090D16]/75 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Poster QR ${point.point_code}`}
    >
      <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full overflow-hidden shadow-2xl">
        <div className="bg-[#0B1F3A] text-white px-5 py-3.5 flex items-center justify-between">
          <div>
            <p className="text-xs font-mono-tabular text-blue-300">QR TITIK KUNCI</p>
            <h3 className="text-xl font-extrabold">{point.point_code}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-white/10 transition-colors"
            aria-label="Tutup modal QR"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 flex flex-col items-center text-center gap-3">
          {qrDataUrl ? (
            <div className="p-3 bg-white border-2 border-[#090D16] rounded-xl">
              <img
                src={qrDataUrl}
                alt={`Kode QR ${point.point_code}`}
                className="w-56 h-56 object-contain"
              />
            </div>
          ) : (
            <div className="w-56 h-56 bg-slate-100 rounded-xl flex items-center justify-center text-sm text-slate-500">
              Menghasilkan QR...
            </div>
          )}

          <div>
            <p className="text-lg font-extrabold text-[#090D16]">{point.point_name}</p>
            <p className="text-sm text-slate-600">{point.outlet_name}</p>
            <p className="text-xs font-mono-tabular text-[#1D4ED8] mt-1">
              Payload: {point.qr_token}
            </p>
          </div>

          <div className="w-full grid grid-cols-2 gap-2.5 pt-2">
            <button
              type="button"
              onClick={handleDownload}
              className="px-4 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#0B1F3A] text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors"
            >
              <Download className="w-4 h-4" />
              Unduh PNG
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2.5 rounded-lg bg-[#090D16] hover:bg-slate-800 text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors"
            >
              <Printer className="w-4 h-4" />
              Cetak Poster
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
