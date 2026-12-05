import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Crosshair, Layers, MapPin, Navigation, QrCode } from 'lucide-react';
import { DeliveryPointRecord, OutletRecord, SpatialCheckResult } from '../types';

interface GeospatialMapProps {
  outlets: OutletRecord[];
  deliveryPoints: DeliveryPointRecord[];
  selectedOutletId: number | null;
  selectedPointId: number | null;
  onSelectOutlet: (outletId: number | null) => void;
  onSelectPoint: (point: DeliveryPointRecord) => void;
  onScanPoint: (point: DeliveryPointRecord) => void;
  onCheckCoordinate: (lat: number, lng: number) => void;
  spatialResult: SpatialCheckResult | null;
  pickCoordinateMode?: boolean;
  onPickCoordinate?: (lat: number, lng: number) => void;
}

const OUTLET_COLORS: Record<number, { fill: string; stroke: string }> = {
  1: { fill: '#1D4ED8', stroke: '#1D4ED8' },
  2: { fill: '#0B1F3A', stroke: '#2563EB' },
  3: { fill: '#090D16', stroke: '#3B82F6' },
};

const STATUS_LABEL: Record<string, { text: string; bg: string; fg: string }> = {
  AVAILABLE: { text: 'Tersedia', bg: '#1D4ED8', fg: '#FFFFFF' },
  DELIVERING: { text: 'Mengantar', bg: '#0B1F3A', fg: '#FFFFFF' },
  MAINTENANCE: { text: 'Perawatan', bg: '#090D16', fg: '#FFFFFF' },
};

export function GeospatialMap({
  outlets,
  deliveryPoints,
  selectedOutletId,
  selectedPointId,
  onSelectOutlet,
  onSelectPoint,
  onScanPoint,
  onCheckCoordinate,
  spatialResult,
  pickCoordinateMode = false,
  onPickCoordinate,
}: GeospatialMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const [mapMode, setMapMode] = useState<'leaflet' | 'schematic'>('leaflet');

  // Initialize Leaflet once
  useEffect(() => {
    if (mapMode !== 'leaflet' || !mapContainerRef.current) return;
    if (mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [-2.126, 106.114],
      zoom: 14,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap Pangkalpinang',
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      layerGroupRef.current = null;
    };
  }, [mapMode]);

  // Bind map click listener
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const handleClick = (e: L.LeafletMouseEvent) => {
      const lat = Number(e.latlng.lat.toFixed(6));
      const lng = Number(e.latlng.lng.toFixed(6));
      if (pickCoordinateMode && onPickCoordinate) {
        onPickCoordinate(lat, lng);
      } else {
        onCheckCoordinate(lat, lng);
      }
    };

    map.on('click', handleClick);
    return () => {
      map.off('click', handleClick);
    };
  }, [pickCoordinateMode, onPickCoordinate, onCheckCoordinate, mapMode]);

  // Render polygons & markers onto Leaflet
  useEffect(() => {
    const map = mapInstanceRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    // Draw outlet coverage polygons
    outlets.forEach((outlet) => {
      const palette = OUTLET_COLORS[outlet.outlet_id] || OUTLET_COLORS[1];
      const isSelected = selectedOutletId === outlet.outlet_id;
      const latlngs = outlet.polygon.map((p) => [p.lat, p.lng] as [number, number]);

      const poly = L.polygon(latlngs, {
        color: palette.stroke,
        weight: isSelected ? 3.5 : 2,
        fillColor: palette.fill,
        fillOpacity: isSelected ? 0.3 : 0.14,
      });

      poly.on('click', (ev) => {
        L.DomEvent.stopPropagation(ev);
        onSelectOutlet(outlet.outlet_id);
      });

      poly.bindTooltip(outlet.outlet_name, { sticky: true });
      poly.addTo(group);
    });

    // Draw delivery points
    deliveryPoints.forEach((point) => {
      const isSelected = selectedPointId === point.point_id;
      const statusColor =
        point.status === 'AVAILABLE'
          ? '#1D4ED8'
          : point.status === 'DELIVERING'
            ? '#0B1F3A'
            : '#090D16';

      const marker = L.circleMarker([point.lat, point.lng], {
        radius: isSelected ? 12 : 9,
        color: '#FFFFFF',
        weight: isSelected ? 3.5 : 2.5,
        fillColor: statusColor,
        fillOpacity: 1,
      });

      marker.on('click', (ev) => {
        L.DomEvent.stopPropagation(ev);
        onSelectPoint(point);
      });

      marker.bindTooltip(`${point.point_code} — ${point.point_name}`);
      marker.addTo(group);
    });

    // Draw clicked spatial probe marker
    if (spatialResult) {
      const probe = L.circleMarker([spatialResult.lat, spatialResult.lng], {
        radius: 8,
        color: '#090D16',
        weight: 2.5,
        fillColor: spatialResult.is_covered ? '#2563EB' : '#FFFFFF',
        fillOpacity: 1,
      });
      probe.bindTooltip(
        spatialResult.is_covered
          ? `Dalam Jangkauan (${spatialResult.covered_outlets[0]?.outlet_name})`
          : 'Di Luar Area Polygon Outlet'
      );
      probe.addTo(group);
    }
  }, [
    outlets,
    deliveryPoints,
    selectedOutletId,
    selectedPointId,
    spatialResult,
    onSelectOutlet,
    onSelectPoint,
    mapMode,
  ]);

  // Pan to selected point
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !selectedPointId) return;
    const target = deliveryPoints.find((p) => p.point_id === selectedPointId);
    if (target) {
      map.panTo([target.lat, target.lng], { animate: true });
    }
  }, [selectedPointId, deliveryPoints]);

  // Bounding projection for schematic SVG view
  const minLng = 106.103;
  const maxLng = 106.126;
  const maxLat = -2.11;
  const minLat = -2.144;
  const project = (lat: number, lng: number) => {
    const x = ((lng - minLng) / (maxLng - minLng)) * 760;
    const y = ((maxLat - lat) / (maxLat - minLat)) * 420;
    return { x, y };
  };

  const activePoint = deliveryPoints.find((p) => p.point_id === selectedPointId) || null;

  return (
    <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
      {/* Compact Map Header Bar */}
      <div className="bg-[#0B1F3A] text-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <MapPin className="w-5 h-5 text-blue-400 shrink-0" />
          <span className="text-base font-bold tracking-tight">
            Peta Geospasial Outlet & Titik Kunci Pangkalpinang
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center bg-[#090D16] p-0.5 rounded-lg border border-slate-700">
            <button
              type="button"
              onClick={() => setMapMode('leaflet')}
              className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                mapMode === 'leaflet'
                  ? 'bg-[#1D4ED8] text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Peta Interaktif
            </button>
            <button
              type="button"
              onClick={() => setMapMode('schematic')}
              className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                mapMode === 'schematic'
                  ? 'bg-[#1D4ED8] text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Skema Polygon
            </button>
          </div>
        </div>
      </div>

      {/* Map Viewport */}
      <div className="relative h-[380px] sm:h-[420px] w-full bg-[#0B1F3A]">
        {mapMode === 'leaflet' ? (
          <div ref={mapContainerRef} className="h-full w-full z-0" />
        ) : (
          <svg
            viewBox="0 0 760 420"
            className="h-full w-full bg-[#090D16] cursor-crosshair"
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const rx = ((e.clientX - rect.left) / rect.width) * 760;
              const ry = ((e.clientY - rect.top) / rect.height) * 420;
              const lng = Number((minLng + (rx / 760) * (maxLng - minLng)).toFixed(6));
              const lat = Number((maxLat - (ry / 420) * (maxLat - minLat)).toFixed(6));
              if (pickCoordinateMode && onPickCoordinate) {
                onPickCoordinate(lat, lng);
              } else {
                onCheckCoordinate(lat, lng);
              }
            }}
          >
            {/* Grid */}
            <g stroke="#1E3A5F" strokeWidth="1" opacity="0.45">
              {[1, 2, 3, 4, 5, 6, 7].map((i) => (
                <line key={`vx-${i}`} x1={i * 95} y1="0" x2={i * 95} y2="420" />
              ))}
              {[1, 2, 3, 4, 5].map((i) => (
                <line key={`hy-${i}`} x1="0" y1={i * 70} x2="760" y2={i * 70} />
              ))}
            </g>

            {/* Outlet Polygons */}
            {outlets.map((outlet) => {
              const pts = outlet.polygon
                .map((p) => {
                  const pt = project(p.lat, p.lng);
                  return `${pt.x},${pt.y}`;
                })
                .join(' ');
              const isSelected = selectedOutletId === outlet.outlet_id;
              return (
                <g key={outlet.outlet_id}>
                  <polygon
                    points={pts}
                    fill="#1D4ED8"
                    fillOpacity={isSelected ? 0.42 : 0.2}
                    stroke={isSelected ? '#FFFFFF' : '#60A5FA'}
                    strokeWidth={isSelected ? 3 : 2}
                    onClick={(ev) => {
                      ev.stopPropagation();
                      onSelectOutlet(outlet.outlet_id);
                    }}
                    className="cursor-pointer"
                  />
                </g>
              );
            })}

            {/* Delivery Points */}
            {deliveryPoints.map((point) => {
              const { x, y } = project(point.lat, point.lng);
              const isSelected = selectedPointId === point.point_id;
              const fill =
                point.status === 'AVAILABLE'
                  ? '#2563EB'
                  : point.status === 'DELIVERING'
                    ? '#FFFFFF'
                    : '#64748B';
              return (
                <g
                  key={point.point_id}
                  transform={`translate(${x}, ${y})`}
                  onClick={(ev) => {
                    ev.stopPropagation();
                    onSelectPoint(point);
                  }}
                  className="cursor-pointer"
                >
                  <circle
                    r={isSelected ? 12 : 9}
                    fill={fill}
                    stroke="#FFFFFF"
                    strokeWidth="2.5"
                  />
                  <text
                    x="14"
                    y="4"
                    fill="#FFFFFF"
                    fontSize="11"
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight="700"
                  >
                    {point.point_code}
                  </text>
                </g>
              );
            })}

            {/* Spatial Probe Pin */}
            {spatialResult && (
              <g
                transform={`translate(${project(spatialResult.lat, spatialResult.lng).x}, ${
                  project(spatialResult.lat, spatialResult.lng).y
                })`}
              >
                <circle r="8" fill="#FFFFFF" stroke="#2563EB" strokeWidth="3" />
              </g>
            )}
          </svg>
        )}

        {/* Mode Hint Overlay */}
        <div className="pointer-events-none absolute bottom-3 left-3 z-[400] bg-[#090D16]/90 text-white px-3 py-1.5 rounded-lg border border-slate-700 text-xs font-medium flex items-center gap-2">
          <Crosshair className="w-3.5 h-3.5 text-blue-400" />
          <span>
            {pickCoordinateMode
              ? 'Klik area di peta untuk menentukan koordinat titik pengantaran baru'
              : 'Klik area mana saja di peta untuk cek jangkauan Polygon outlet (ST_Contains)'}
          </span>
        </div>
      </div>

      {/* Bottom Spatial Readout & Selected Point Action Strip */}
      <div className="p-3 bg-slate-50 border-t border-slate-200 grid grid-cols-1 lg:grid-cols-2 gap-3">
        {/* Selected Point Card */}
        <div className="bg-white border border-slate-200 rounded-lg p-3 flex items-center justify-between gap-3">
          {activePoint ? (
            <>
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs font-mono-tabular text-slate-600">
                  <span className="font-bold text-[#1D4ED8]">{activePoint.point_code}</span>
                  <span>·</span>
                  <span>
                    {STATUS_LABEL[activePoint.status]?.text || activePoint.status}
                  </span>
                </div>
                <p className="text-base font-bold text-[#090D16] truncate">
                  {activePoint.point_name}
                </p>
                <p className="text-xs text-slate-600 truncate">
                  {activePoint.address_note} · ({activePoint.lat.toFixed(4)},{' '}
                  {activePoint.lng.toFixed(4)})
                </p>
              </div>
              <button
                type="button"
                onClick={() => onScanPoint(activePoint)}
                disabled={activePoint.status === 'MAINTENANCE'}
                className="px-3.5 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#0B1F3A] disabled:bg-slate-300 text-white text-sm font-bold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <QrCode className="w-4 h-4" />
                Scan QR Titik
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2.5 text-sm text-slate-600">
              <Layers className="w-4 h-4 text-[#1D4ED8] shrink-0" />
              <span>Pilih pin titik delivery point pada peta untuk melihat detail dan Scan QR.</span>
            </div>
          )}
        </div>

        {/* Spatial Point-in-Polygon Check Readout */}
        <div className="bg-white border border-slate-200 rounded-lg p-3 flex items-center justify-between gap-3">
          {spatialResult ? (
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs font-mono-tabular text-slate-600">
                <span>
                  ({spatialResult.lat.toFixed(5)}, {spatialResult.lng.toFixed(5)})
                </span>
                <span>·</span>
                <span
                  className={
                    spatialResult.is_covered
                      ? 'font-bold text-[#1D4ED8]'
                      : 'font-bold text-[#090D16]'
                  }
                >
                  {spatialResult.is_covered
                    ? 'Masuk Area Jangkauan'
                    : 'Di Luar Area Polygon'}
                </span>
              </div>
              <p className="text-sm font-bold text-[#090D16] truncate">
                {spatialResult.is_covered
                  ? spatialResult.covered_outlets.map((o) => o.outlet_name).join(', ')
                  : 'Belum tercakup area polygon outlet aktif'}
              </p>
              {spatialResult.nearest_point && (
                <p className="text-xs text-slate-600 truncate">
                  Titik terdekat: {spatialResult.nearest_point.point_code} (
                  {spatialResult.nearest_point.distance_meters} m)
                </p>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2.5 text-sm text-slate-600">
              <Navigation className="w-4 h-4 text-[#0B1F3A] shrink-0" />
              <span>
                Klik sembarang koordinat di peta untuk verifikasi cakupan pengiriman (SRID 4326).
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
