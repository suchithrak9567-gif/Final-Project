import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { ExternalLink, MapPin } from 'lucide-react';
import {
  buildGoogleMapsEmbedUrl,
  buildGoogleMapsExternalUrl,
} from '../../services/geocodingService';
import { StatusBadge } from './StatusBadge';

const PIN_HEX_MAP = {
  Resolved: '#10B981',
  'In Progress': '#F97316',
  Assigned: '#2563EB',
  'Under Review': '#F59E0B',
  Submitted: '#F43F5E',
  Rejected: '#64748B',
};

function createPinIcon(color = '#2563EB', isSelected = false) {
  const size = isSelected ? 34 : 28;
  return L.divIcon({
    className: 'civicsense-map-pin',
    html: `<div style="display:flex;align-items:center;justify-content:center;width:${size}px;height:${size}px;border-radius:9999px;background:${color};border:3px solid #ffffff;box-shadow:0 4px 12px rgba(15,23,42,0.35);"><span style="width:8px;height:8px;border-radius:9999px;background:#ffffff;"></span></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
}

function hasValidCoords(coords) {
  return (
    coords &&
    typeof coords.lat === 'number' &&
    typeof coords.lng === 'number' &&
    !Number.isNaN(coords.lat) &&
    !Number.isNaN(coords.lng)
  );
}

/**
 * Interactive Leaflet map + optional Google Maps toggle.
 * Used for multi-report dashboards and click/drag location picking.
 */
export function CityMapPreview({
  reports = [],
  pickerMode = false,
  selectedCoords = { lat: 12.9716, lng: 77.5946 },
  addressQuery = '',
  areaQuery = '',
  onPickLocation = null,
  heightClass = 'h-64',
  onSelectReport = null,
  allowGoogleToggle = false,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);

  const [mapEngine, setMapEngine] = useState('leaflet'); // 'leaflet' | 'google'
  const [activeReport, setActiveReport] = useState(reports[0] || null);

  const validSelectedCoords = hasValidCoords(selectedCoords)
    ? selectedCoords
    : { lat: 12.9716, lng: 77.5946 };

  const initialCenterRef = useRef([validSelectedCoords.lat, validSelectedCoords.lng]);

  // Initialize Leaflet map instance when in 'leaflet' mode
  useEffect(() => {
    if (mapEngine !== 'leaflet' || !containerRef.current) return;

    const map = L.map(containerRef.current, {
      center: initialCenterRef.current,
      zoom: pickerMode ? 15 : 12,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, [mapEngine, pickerMode]);

  // Attach click handler for picker mode
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !pickerMode || !onPickLocation || mapEngine !== 'leaflet') return;

    const handleClick = (e) => {
      const lat = Number(e.latlng.lat.toFixed(6));
      const lng = Number(e.latlng.lng.toFixed(6));
      onPickLocation({ lat, lng });
    };

    map.on('click', handleClick);
    return () => {
      map.off('click', handleClick);
    };
  }, [pickerMode, onPickLocation, mapEngine]);

  // Sync markers & map viewport
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group || mapEngine !== 'leaflet') return;

    group.clearLayers();

    if (pickerMode) {
      const marker = L.marker([validSelectedCoords.lat, validSelectedCoords.lng], {
        icon: createPinIcon('#2563EB', true),
        draggable: Boolean(onPickLocation),
      });

      if (onPickLocation) {
        marker.on('dragend', (e) => {
          const pos = e.target.getLatLng();
          onPickLocation({
            lat: Number(pos.lat.toFixed(6)),
            lng: Number(pos.lng.toFixed(6)),
          });
        });
      }

      marker.addTo(group);
      map.setView([validSelectedCoords.lat, validSelectedCoords.lng], Math.max(map.getZoom(), 15), {
        animate: true,
      });
      return;
    }

    const validReports = reports.filter((r) => hasValidCoords(r.coordinates));
    if (validReports.length === 0) {
      map.setView([validSelectedCoords.lat, validSelectedCoords.lng], 12);
      return;
    }

    const bounds = [];
    validReports.forEach((report) => {
      const { lat, lng } = report.coordinates;
      bounds.push([lat, lng]);
      const pinColor = PIN_HEX_MAP[report.status] || '#2563EB';
      const isSelected = activeReport?.id === report.id;

      const marker = L.marker([lat, lng], {
        icon: createPinIcon(pinColor, isSelected),
      });

      const popupContent = `
        <div style="min-width:170px;font-family:Inter,sans-serif;">
          <div style="font-size:11px;font-weight:700;color:#2563EB;">#${report.id} • ${report.status}</div>
          <div style="font-size:12px;font-weight:700;color:#0F172A;margin-top:2px;">${report.title}</div>
          <div style="font-size:11px;color:#475569;margin-top:2px;">${report.area} — ${report.address}</div>
        </div>
      `;

      marker.bindPopup(popupContent);
      marker.on('click', () => {
        setActiveReport(report);
        if (onSelectReport) onSelectReport(report);
      });
      marker.addTo(group);
    });

    if (bounds.length === 1) {
      map.setView(bounds[0], 15);
    } else if (bounds.length > 1) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 15 });
    }
  }, [
    reports,
    pickerMode,
    validSelectedCoords.lat,
    validSelectedCoords.lng,
    activeReport?.id,
    mapEngine,
    onPickLocation,
    onSelectReport,
  ]);

  const googleEmbedUrl = buildGoogleMapsEmbedUrl({
    coordinates: pickerMode ? validSelectedCoords : activeReport?.coordinates,
    address: pickerMode ? addressQuery : activeReport?.address,
    area: pickerMode ? areaQuery : activeReport?.area,
  });

  const googleExternalUrl = buildGoogleMapsExternalUrl({
    coordinates: pickerMode ? validSelectedCoords : activeReport?.coordinates,
    address: pickerMode ? addressQuery : activeReport?.address,
    area: pickerMode ? areaQuery : activeReport?.area,
  });

  const displayedReport = reports.find((r) => r.id === activeReport?.id) || reports[0] || null;

  return (
    <div className="space-y-2">
      {(allowGoogleToggle || pickerMode) && (
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => setMapEngine('leaflet')}
              className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                mapEngine === 'leaflet' ? 'bg-white text-blue-600 shadow-2xs' : 'text-slate-600'
              }`}
            >
              Interactive Pin Map
            </button>
            <button
              type="button"
              onClick={() => setMapEngine('google')}
              className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                mapEngine === 'google' ? 'bg-white text-blue-600 shadow-2xs' : 'text-slate-600'
              }`}
            >
              Google Map
            </button>
          </div>

          <a
            href={googleExternalUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:underline"
          >
            Open in Google Maps
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      )}

      <div className={`relative w-full ${heightClass} rounded-xl overflow-hidden border border-slate-200 bg-slate-100`}>
        {mapEngine === 'google' && googleEmbedUrl ? (
          <iframe
            title="Google Map Location"
            src={googleEmbedUrl}
            className="w-full h-full border-0"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        ) : (
          <div ref={containerRef} className="w-full h-full z-0" />
        )}

        {pickerMode && mapEngine === 'leaflet' && (
          <div className="absolute top-2.5 left-12 right-2.5 sm:right-auto bg-white/95 backdrop-blur-xs px-2.5 py-1 rounded-lg border border-slate-200 text-[11px] font-medium text-slate-700 shadow-xs z-[400] pointer-events-none">
            Click map or drag pin • {validSelectedCoords.lat}, {validSelectedCoords.lng}
          </div>
        )}

        {!pickerMode && displayedReport && mapEngine === 'leaflet' && (
          <div className="absolute bottom-2.5 left-2.5 right-2.5 sm:right-auto sm:max-w-sm bg-white/95 backdrop-blur-sm border border-slate-200 rounded-xl p-2.5 shadow-md flex items-center justify-between gap-3 z-[400]">
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-900 truncate">
                #{displayedReport.id} • {displayedReport.title}
              </p>
              <p className="text-[11px] text-slate-500 truncate flex items-center gap-1">
                <MapPin className="w-3 h-3 text-blue-600 shrink-0" />
                {displayedReport.area} — {displayedReport.address}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <StatusBadge status={displayedReport.status} size="xs" />
              <a
                href={buildGoogleMapsExternalUrl(displayedReport)}
                target="_blank"
                rel="noreferrer"
                title="Open in Google Maps"
                className="p-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
