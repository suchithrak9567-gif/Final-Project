/**
 * Geocoding & Google Maps URL helpers using OpenStreetMap Nominatim + Google Maps Embed.
 */

export async function searchAddressOnMap(query) {
  const clean = (query || '').trim();
  if (clean.length < 3) return [];

  const url = `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=5&q=${encodeURIComponent(
    clean
  )}`;
  const res = await fetch(url, {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error('Unable to search address right now.');
  }

  const data = await res.json();
  return (data || []).map((item) => {
    const addr = item.address || {};
    const area =
      addr.suburb ||
      addr.neighbourhood ||
      addr.city_district ||
      addr.town ||
      addr.city ||
      addr.county ||
      '';
    return {
      lat: Number(Number(item.lat).toFixed(6)),
      lng: Number(Number(item.lon).toFixed(6)),
      displayName: item.display_name,
      area: area || clean.split(',')[0].trim(),
      address: item.display_name,
    };
  });
}

export async function reverseGeocodeCoords(lat, lng) {
  const url = `https://nominatim.openstreetmap.org/reverse?format=json&addressdetails=1&lat=${encodeURIComponent(
    lat
  )}&lon=${encodeURIComponent(lng)}`;
  const res = await fetch(url, {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error('Unable to resolve street address.');
  }
  const item = await res.json();
  const addr = item.address || {};
  const area =
    addr.suburb ||
    addr.neighbourhood ||
    addr.city_district ||
    addr.town ||
    addr.city ||
    addr.state_district ||
    '';

  return {
    lat: Number(Number(lat).toFixed(6)),
    lng: Number(Number(lng).toFixed(6)),
    area,
    address: item.display_name || `${lat}, ${lng}`,
  };
}

export function buildGoogleMapsQuery({ coordinates, address, area }) {
  if (
    coordinates &&
    typeof coordinates.lat === 'number' &&
    typeof coordinates.lng === 'number' &&
    !Number.isNaN(coordinates.lat) &&
    !Number.isNaN(coordinates.lng)
  ) {
    return `${coordinates.lat},${coordinates.lng}`;
  }
  return [address, area].filter(Boolean).join(', ');
}

export function buildGoogleMapsEmbedUrl({ coordinates, address, area }) {
  const query = buildGoogleMapsQuery({ coordinates, address, area });
  if (!query) return null;
  return `https://maps.google.com/maps?q=${encodeURIComponent(query)}&z=16&output=embed`;
}

export function buildGoogleMapsExternalUrl({ coordinates, address, area }) {
  const query = buildGoogleMapsQuery({ coordinates, address, area });
  if (!query) return 'https://maps.google.com';
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
