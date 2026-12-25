/**
 * Orthographic globe projection math.
 *
 * A point at (lat, lon) is projected relative to the globe centre
 * (centerLat, centerLon) — the point facing the viewer. The shop marker
 * uses exactly the same projection as every land dot, so the pin is
 * locked to its real coordinates: when the animation lands with the
 * centre on the shop, the pin sits dead-centre of the globe, and when
 * the user drags the globe the pin moves with the surface and hides
 * once it rotates to the far side (cosC <= 0).
 */

export interface ProjectedPoint {
  /** -1..1 across the globe disc (0 = centre). */
  x: number;
  /** -1..1 up the globe disc (0 = centre, positive = north). */
  y: number;
  /** Cosine of the angular distance from the centre; > 0 = facing viewer. */
  cosC: number;
}

const toRad = (deg: number) => (deg * Math.PI) / 180;

export function projectLatLon(
  lat: number,
  lon: number,
  centerLat: number,
  centerLon: number,
): ProjectedPoint {
  const phi = toRad(lat);
  const phi0 = toRad(centerLat);
  const deltaLambda = toRad(lon - centerLon);

  const x = Math.cos(phi) * Math.sin(deltaLambda);
  const y =
    Math.cos(phi0) * Math.sin(phi) -
    Math.sin(phi0) * Math.cos(phi) * Math.cos(deltaLambda);
  const cosC =
    Math.sin(phi0) * Math.sin(phi) +
    Math.cos(phi0) * Math.cos(phi) * Math.cos(deltaLambda);

  return { x, y, cosC };
}

/** Famous Bag House — exact shop coordinates supplied by the owner. */
export const SHOP_LAT = 19.21981014609564;
export const SHOP_LON = 73.08989005356486;
