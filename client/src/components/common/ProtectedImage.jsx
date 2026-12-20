import React, { useEffect, useState } from 'react';
import api from '../../services/api';

/**
 * Fetches JWT-protected attachment images via Axios and renders an object URL.
 */
export function ProtectedImage({ src, alt, className = '' }) {
  const isDirectUrl = Boolean(src && (src.startsWith('data:') || src.startsWith('blob:')));
  const [objectUrl, setObjectUrl] = useState(null);

  useEffect(() => {
    if (!src || isDirectUrl) return;

    let active = true;
    let createdUrl = null;
    const relativePath = src.startsWith('/api') ? src.slice(4) : src;

    api
      .get(relativePath, { responseType: 'blob' })
      .then(({ data }) => {
        if (!active) return;
        createdUrl = URL.createObjectURL(data);
        setObjectUrl(createdUrl);
      })
      .catch(() => {
        if (active) setObjectUrl(null);
      });

    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [src, isDirectUrl]);

  const displaySrc = isDirectUrl ? src : objectUrl;

  if (!displaySrc) {
    return (
      <div className="w-full h-36 bg-slate-100 flex items-center justify-center text-xs text-slate-400">
        Loading attachment...
      </div>
    );
  }

  return <img src={displaySrc} alt={alt} className={className} />;
}
