export const MAP_STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";

// MapLibre GL orders coordinates as [lng, lat] (GeoJSON convention) -- the reverse of Leaflet's
// [lat, lng]. Every coordinate tuple in the map components follows that convention now.
export const MOSCOW_CENTER: [number, number] = [37.618423, 55.751244];

export const FOCUS_ZOOM = 16;

/** Builds the little colored-dot marker element -- a plain styled div (see map-theme.css'
 *  .date-marker* classes) handed to maplibre-gl's `Marker({ element })`, same visual language as
 *  the old Leaflet divIcons. */
export function createPlaceMarkerElement(isEvent: boolean): HTMLDivElement {
  const el = document.createElement("div");
  el.className = `date-marker date-marker--${isEvent ? "date" : "venue"}`;
  el.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg>';
  return el;
}

/** The larger yellow dot used by LocationPicker's single pick-a-spot marker. */
export function createPickerMarkerElement(): HTMLDivElement {
  const el = document.createElement("div");
  el.className = "date-marker date-marker--picker";
  return el;
}
