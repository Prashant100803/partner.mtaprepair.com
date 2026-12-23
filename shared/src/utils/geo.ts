// Real coordinates only. The server sends null for unknown positions (including placeholder points
// stored on older records), so here we only reject missing or invalid values - never invent a point.
export function realCoords(o?: { latitude?: number | null; longitude?: number | null } | null): [number, number] | null {
  const lat = Number(o?.latitude);
  const lng = Number(o?.longitude);
  if (!o || o.latitude == null || o.longitude == null || !Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < 6 || lat > 38 || lng < 65 || lng > 99) return null;
  return [lat, lng];
}
