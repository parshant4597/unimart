// Distance helpers for "only deliverers near the shop get the request"
export const DELIVERY_RADIUS_M = 250;
// A student's shared location is ignored once it is older than this
export const LOCATION_MAX_AGE_MS = 10 * 60 * 1000;

export const isValidPoint = (lat, lng) =>
    Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;

// Great-circle distance in metres
export const distanceMetres = (a, b) => {
    const rad = (d) => (d * Math.PI) / 180;
    const dLat = rad(b.lat - a.lat);
    const dLng = rad(b.lng - a.lng);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
    return 2 * 6371000 * Math.asin(Math.sqrt(h));
};
