import React, { useState } from 'react';
import { ExternalLink, MapPin } from 'lucide-react';
import {
  buildGoogleMapsEmbedUrl,
  buildGoogleMapsExternalUrl,
} from '../../services/geocodingService';
import { CityMapPreview } from './CityMapPreview';

/**
 * Displays a single report's verified location on Google Maps (default) or Leaflet,
 * showing the exact entered map address and coordinates.
 */
export function LocationMapCard({ report, heightClass = 'h-56' }) {
  const [viewMode, setViewMode] = useState('google');

  if (!report) return null;

  const googleEmbedUrl = buildGoogleMapsEmbedUrl(report);
  const googleExternalUrl = buildGoogleMapsExternalUrl(report);
  const hasCoords =
    report.coordinates &&
    typeof report.coordinates.lat === 'number' &&
    typeof report.coordinates.lng === 'number';

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Live Report Map Address
          </p>
          <p className="text-xs font-semibold text-slate-800 flex items-center gap-1.5 mt-0.5">
            <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
            <span className="truncate">
              {report.area} — {report.address}
            </span>
          </p>
          {hasCoords && (
            <p className="text-[11px] text-slate-500 pl-5">
              Coordinates: {report.coordinates.lat}, {report.coordinates.lng}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="inline-flex rounded-lg bg-white border border-slate-200 p-0.5 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => setViewMode('google')}
              className={`px-2.5 py-1 rounded-md cursor-pointer ${
                viewMode === 'google' ? 'bg-[#1D63ED] text-white' : 'text-slate-600'
              }`}
            >
              Google Map
            </button>
            <button
              type="button"
              onClick={() => setViewMode('leaflet')}
              className={`px-2.5 py-1 rounded-md cursor-pointer ${
                viewMode === 'leaflet' ? 'bg-[#1D63ED] text-white' : 'text-slate-600'
              }`}
            >
              Pin Map
            </button>
          </div>

          <a
            href={googleExternalUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-blue-500 text-[11px] font-semibold text-blue-600"
          >
            Open
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>

      {viewMode === 'google' && googleEmbedUrl ? (
        <div className={`w-full ${heightClass} rounded-xl overflow-hidden border border-slate-200 bg-white`}>
          <iframe
            title={`Google Map for #${report.id}`}
            src={googleEmbedUrl}
            className="w-full h-full border-0"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      ) : (
        <CityMapPreview
          reports={[report]}
          selectedCoords={report.coordinates}
          heightClass={heightClass}
        />
      )}
    </div>
  );
}
