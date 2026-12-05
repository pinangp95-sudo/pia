import React from 'react';

export function HeroGeospatialIllustration({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 560 400"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Ilustrasi peta geospasial dan bakso ikan Ali Pangkalpinang"
    >
      {/* Deep Navy Backdrop */}
      <rect width="560" height="400" rx="16" fill="#0B1F3A" />
      <rect x="12" y="12" width="536" height="376" rx="12" fill="#090D16" stroke="#1E3A5F" strokeWidth="1.5" />

      {/* Subtle Spatial Grid */}
      <g opacity="0.22" stroke="#2563EB" strokeWidth="1">
        <line x1="80" y1="12" x2="80" y2="388" />
        <line x1="160" y1="12" x2="160" y2="388" />
        <line x1="240" y1="12" x2="240" y2="388" />
        <line x1="320" y1="12" x2="320" y2="388" />
        <line x1="400" y1="12" x2="400" y2="388" />
        <line x1="480" y1="12" x2="480" y2="388" />
        <line x1="12" y1="80" x2="548" y2="80" />
        <line x1="12" y1="160" x2="548" y2="160" />
        <line x1="12" y1="240" x2="548" y2="240" />
        <line x1="12" y1="320" x2="548" y2="320" />
      </g>

      {/* Road Network Lines */}
      <path d="M24 290 C130 250, 210 175, 310 165 C400 155, 470 110, 535 60" stroke="#1E3A5F" strokeWidth="10" strokeLinecap="round" />
      <path d="M120 25 C155 130, 215 245, 360 365" stroke="#1E3A5F" strokeWidth="8" strokeLinecap="round" />

      {/* Polygon Coverage Zone 1: Taman Merdeka */}
      <polygon
        points="160,115 295,95 325,215 185,235"
        fill="#1D4ED8"
        fillOpacity="0.28"
        stroke="#3B82F6"
        strokeWidth="2.5"
      />
      {/* Polygon Coverage Zone 2: Pasar Pagi */}
      <polygon
        points="42,58 148,44 166,138 62,150"
        fill="#2563EB"
        fillOpacity="0.18"
        stroke="#60A5FA"
        strokeWidth="2"
        strokeDasharray="6 4"
      />
      {/* Polygon Coverage Zone 3: Semabung Baru */}
      <polygon
        points="310,235 450,210 475,335 335,355"
        fill="#1D4ED8"
        fillOpacity="0.22"
        stroke="#93C5FD"
        strokeWidth="2"
      />

      {/* Route Connectors */}
      <path d="M235 162 L105 98" stroke="#60A5FA" strokeWidth="2" strokeDasharray="5 5" />
      <path d="M235 162 L385 280" stroke="#60A5FA" strokeWidth="2" strokeDasharray="5 5" />

      {/* Delivery Point Pins */}
      <g transform="translate(105, 98)">
        <circle r="13" fill="#2563EB" />
        <circle r="5" fill="#FFFFFF" />
      </g>
      <g transform="translate(385, 280)">
        <circle r="13" fill="#2563EB" />
        <circle r="5" fill="#FFFFFF" />
      </g>

      {/* Main Focal Bowl of Bakso Ikan inside Pin Marker */}
      <g transform="translate(235, 152)">
        <circle r="54" fill="#FFFFFF" stroke="#2563EB" strokeWidth="4" />
        {/* Bowl */}
        <path d="M-30 2 C-30 22, -16 32, 0 32 C16 32, 30 22, 30 2 Z" fill="#0B1F3A" />
        <rect x="-14" y="31" width="28" height="5" rx="2" fill="#1D4ED8" />
        {/* Soup surface */}
        <ellipse cx="0" cy="2" rx="30" ry="8" fill="#DBEAFE" stroke="#090D16" strokeWidth="2" />
        {/* Fish Meatballs */}
        <circle cx="-11" cy="-2" r="9" fill="#FFFFFF" stroke="#090D16" strokeWidth="2.2" />
        <circle cx="10" cy="-1" r="9" fill="#FFFFFF" stroke="#090D16" strokeWidth="2.2" />
        <circle cx="0" cy="-9" r="10" fill="#EFF6FF" stroke="#1D4ED8" strokeWidth="2.4" />
        {/* Steam Waves */}
        <path d="M-12 -25 C-15 -31, -8 -35, -11 -41" stroke="#2563EB" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M0 -28 C-3 -34, 4 -38, 1 -44" stroke="#2563EB" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M12 -25 C9 -31, 16 -35, 13 -41" stroke="#2563EB" strokeWidth="2.4" strokeLinecap="round" />
      </g>

      {/* QR Scan Card Overlay Bottom-Right */}
      <g transform="translate(358, 34)">
        <rect width="166" height="94" rx="10" fill="#FFFFFF" stroke="#2563EB" strokeWidth="2" />
        {/* Mini QR Matrix */}
        <rect x="14" y="16" width="58" height="58" rx="6" fill="#090D16" />
        <rect x="20" y="22" width="16" height="16" rx="2" fill="#FFFFFF" />
        <rect x="24" y="26" width="8" height="8" fill="#1D4ED8" />
        <rect x="50" y="22" width="16" height="16" rx="2" fill="#FFFFFF" />
        <rect x="54" y="26" width="8" height="8" fill="#1D4ED8" />
        <rect x="20" y="52" width="16" height="16" rx="2" fill="#FFFFFF" />
        <rect x="24" y="56" width="8" height="8" fill="#090D16" />
        <rect x="42" y="42" width="8" height="8" fill="#FFFFFF" />
        <rect x="54" y="46" width="10" height="10" fill="#3B82F6" />
        <rect x="42" y="58" width="8" height="8" fill="#FFFFFF" />
        {/* Text Lines */}
        <rect x="84" y="22" width="68" height="10" rx="2" fill="#090D16" />
        <rect x="84" y="38" width="52" height="7" rx="2" fill="#1D4ED8" />
        <rect x="84" y="54" width="64" height="20" rx="4" fill="#EFF6FF" stroke="#1D4ED8" strokeWidth="1.5" />
      </g>

      {/* Coordinate Pill Strip Bottom-Left */}
      <g transform="translate(28, 326)">
        <rect width="232" height="42" rx="8" fill="#FFFFFF" />
        <rect x="10" y="10" width="22" height="22" rx="4" fill="#1D4ED8" />
        <circle cx="21" cy="21" r="4" fill="#FFFFFF" />
        <rect x="42" y="12" width="120" height="8" rx="2" fill="#090D16" />
        <rect x="42" y="24" width="170" height="6" rx="2" fill="#64748B" />
      </g>
    </svg>
  );
}

export function ProductVisualIllustration({
  productId,
  className = '',
}: {
  productId: number;
  className?: string;
}) {
  if (productId === 1) {
    // Bakso Ikan Besar Frozen
    return (
      <svg viewBox="0 0 220 140" fill="none" className={className} aria-label="Ilustrasi Bakso Ikan Besar Frozen">
        <rect width="220" height="140" rx="10" fill="#0B1F3A" />
        <circle cx="110" cy="70" r="52" fill="#1D4ED8" fillOpacity="0.22" />
        {/* Large Fish Meatballs */}
        <circle cx="76" cy="74" r="24" fill="#FFFFFF" stroke="#090D16" strokeWidth="2.5" />
        <circle cx="144" cy="74" r="24" fill="#EFF6FF" stroke="#090D16" strokeWidth="2.5" />
        <circle cx="110" cy="56" r="28" fill="#FFFFFF" stroke="#2563EB" strokeWidth="3" />
        {/* Ice crystal lines */}
        <path d="M34 32 L46 32 M40 26 L40 38" stroke="#93C5FD" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M174 36 L186 36 M180 30 L180 42" stroke="#93C5FD" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M98 52 C102 46, 114 44, 120 48" stroke="#CBD5E1" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }
  if (productId === 2) {
    // Bakso Ikan Kecil Frozen (Isi 50 Pcs)
    return (
      <svg viewBox="0 0 220 140" fill="none" className={className} aria-label="Ilustrasi Bakso Ikan Kecil Frozen">
        <rect width="220" height="140" rx="10" fill="#090D16" />
        <rect x="44" y="24" width="132" height="92" rx="14" fill="#0B1F3A" stroke="#2563EB" strokeWidth="2.5" />
        {/* Cluster of small meatballs */}
        <circle cx="76" cy="54" r="13" fill="#FFFFFF" stroke="#1D4ED8" strokeWidth="2" />
        <circle cx="104" cy="50" r="13" fill="#EFF6FF" stroke="#1D4ED8" strokeWidth="2" />
        <circle cx="132" cy="54" r="13" fill="#FFFFFF" stroke="#1D4ED8" strokeWidth="2" />
        <circle cx="90" cy="78" r="13" fill="#FFFFFF" stroke="#1D4ED8" strokeWidth="2" />
        <circle cx="118" cy="78" r="13" fill="#EFF6FF" stroke="#1D4ED8" strokeWidth="2" />
        <circle cx="146" cy="76" r="13" fill="#FFFFFF" stroke="#1D4ED8" strokeWidth="2" />
        <circle cx="72" cy="84" r="11" fill="#DBEAFE" stroke="#1D4ED8" strokeWidth="2" />
      </svg>
    );
  }
  // Empiang
  return (
    <svg viewBox="0 0 220 140" fill="none" className={className} aria-label="Ilustrasi Empiang Khas Bangka">
      <rect width="220" height="140" rx="10" fill="#1D4ED8" />
      <ellipse cx="110" cy="82" rx="76" ry="30" fill="#090D16" />
      <ellipse cx="110" cy="76" rx="70" ry="26" fill="#FFFFFF" stroke="#0B1F3A" strokeWidth="2.5" />
      {/* Empiang discs */}
      <ellipse cx="86" cy="72" rx="22" ry="12" fill="#EFF6FF" stroke="#090D16" strokeWidth="2" />
      <ellipse cx="128" cy="76" rx="22" ry="12" fill="#DBEAFE" stroke="#090D16" strokeWidth="2" />
      <ellipse cx="108" cy="60" rx="22" ry="12" fill="#FFFFFF" stroke="#2563EB" strokeWidth="2.5" />
      {/* Dipping bowl */}
      <circle cx="164" cy="40" r="16" fill="#0B1F3A" stroke="#FFFFFF" strokeWidth="2" />
      <circle cx="164" cy="40" r="9" fill="#2563EB" />
    </svg>
  );
}

export function QrWorkflowIllustration({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 420 110" fill="none" className={className} aria-label="Alur Scan QR, Pilih Menu, dan Pilih Lokasi Pengantaran">
      {/* Step 1: QR */}
      <rect x="8" y="12" width="104" height="86" rx="10" fill="#0B1F3A" />
      <rect x="34" y="26" width="52" height="52" rx="6" fill="#FFFFFF" />
      <rect x="41" y="33" width="14" height="14" fill="#090D16" />
      <rect x="65" y="33" width="14" height="14" fill="#1D4ED8" />
      <rect x="41" y="57" width="14" height="14" fill="#1D4ED8" />
      <rect x="63" y="55" width="16" height="16" fill="#090D16" />

      <path d="M122 55 L146 55" stroke="#2563EB" strokeWidth="3" strokeLinecap="round" />
      <path d="M140 48 L148 55 L140 62" stroke="#2563EB" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />

      {/* Step 2: Menu */}
      <rect x="158" y="12" width="104" height="86" rx="10" fill="#1D4ED8" />
      <circle cx="210" cy="52" r="26" fill="#FFFFFF" />
      <circle cx="202" cy="49" r="7" fill="#0B1F3A" />
      <circle cx="218" cy="49" r="7" fill="#0B1F3A" />
      <circle cx="210" cy="60" r="7" fill="#2563EB" />

      <path d="M272 55 L296 55" stroke="#2563EB" strokeWidth="3" strokeLinecap="round" />
      <path d="M290 48 L298 55 L290 62" stroke="#2563EB" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />

      {/* Step 3: Delivery Pin */}
      <rect x="308" y="12" width="104" height="86" rx="10" fill="#090D16" />
      <path d="M360 28 C347 28, 337 38, 337 51 C337 68, 360 86, 360 86 C360 86, 383 68, 383 51 C383 38, 373 28, 360 28 Z" fill="#2563EB" />
      <circle cx="360" cy="50" r="9" fill="#FFFFFF" />
    </svg>
  );
}

export function EmptyHistoryIllustration({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 180 120" fill="none" className={className} aria-label="Belum ada riwayat scan QR">
      <rect x="20" y="16" width="140" height="88" rx="12" fill="#EFF6FF" stroke="#BFDBFE" strokeWidth="2" />
      <rect x="42" y="34" width="44" height="44" rx="6" fill="#0B1F3A" />
      <rect x="50" y="42" width="10" height="10" fill="#FFFFFF" />
      <rect x="68" y="42" width="10" height="10" fill="#3B82F6" />
      <rect x="50" y="60" width="10" height="10" fill="#3B82F6" />
      <rect x="98" y="40" width="46" height="9" rx="3" fill="#090D16" />
      <rect x="98" y="56" width="34" height="7" rx="3" fill="#2563EB" />
      <rect x="98" y="70" width="40" height="7" rx="3" fill="#94A3B8" />
    </svg>
  );
}
