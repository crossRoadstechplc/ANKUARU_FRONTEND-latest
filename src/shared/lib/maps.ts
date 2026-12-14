import { translate } from "@/shared/i18n/translate";

/**
 * Map links for a place, given as either its name/address ("Skylight Hotel, Addis
 * Ababa") or a map link someone pasted (Google Maps, OpenStreetMap, a short link).
 * No API key is needed for any of them.
 */

export const isUrl = (value: string) => /^https?:\/\//i.test(value.trim());

/** Opens the place in Google Maps (the app on phones). */
export function mapsSearchUrl(place: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.trim())}`;
}

/** Where a location links to: the pasted map link itself, or a map search for the name. */
export function mapsLink(location: string): string {
  return isUrl(location) ? location.trim() : mapsSearchUrl(location);
}

/** Directions from wherever the reader is to the place. */
export function mapsDirectionsUrl(location: string): string {
  const query = mapQuery(location);
  if (!query) return mapsLink(location);
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(query)}`;
}

/**
 * What to search the map for: the place name, or the coordinates or place a map
 * link points at. Null for links it cannot read (short links such as maps.app.goo.gl).
 */
export function mapQuery(location: string): string | null {
  const value = location.trim();
  if (!value) return null;
  if (!isUrl(value)) return value;
  try {
    const url = new URL(value);
    const at = url.pathname.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
    if (at) return `${at[1]},${at[2]}`;
    const param =
      url.searchParams.get("q") ??
      url.searchParams.get("query") ??
      url.searchParams.get("destination") ??
      url.searchParams.get("ll");
    if (param) return param;
    // OpenStreetMap: #map=zoom/lat/lng or ?mlat=..&mlon=..
    const mlat = url.searchParams.get("mlat");
    const mlon = url.searchParams.get("mlon");
    if (mlat && mlon) return `${mlat},${mlon}`;
    const osm = url.hash.match(/map=\d+\/(-?\d+(?:\.\d+)?)\/(-?\d+(?:\.\d+)?)/);
    if (osm) return `${osm[1]},${osm[2]}`;
    const place = url.pathname.match(/\/place\/([^/]+)/);
    if (place?.[1]) return decodeURIComponent(place[1].replace(/\+/g, " "));
  } catch {
    // Not a readable URL.
  }
  return null;
}

/** A map to show in the page, or null when the location cannot be placed on one. */
export function mapsEmbedUrl(location: string): string | null {
  const query = mapQuery(location);
  return query
    ? `https://maps.google.com/maps?q=${encodeURIComponent(query)}&z=15&output=embed`
    : null;
}

/** The text to show for a location: the name, or "View on map" for a bare link. */
export function locationLabel(location: string): string {
  if (!isUrl(location)) return location;
  const query = mapQuery(location);
  return query && !/^-?\d/.test(query) ? query : translate("maps.viewOnMap");
}
