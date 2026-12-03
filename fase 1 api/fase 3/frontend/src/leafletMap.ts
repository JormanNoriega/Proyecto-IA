import * as L from "leaflet";
import "leaflet/dist/leaflet.css";

/** Create a map with the attribution required by the OpenStreetMap tile service. */
export function createLeafletMap(container: HTMLElement, onTileError?: () => void): L.Map {
  const map = L.map(container, {zoomControl: false}).setView([4.6, -74.3], 5);
  L.control.zoom({position: "topright"}).addTo(map);
  const tiles = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  });
  if (onTileError) tiles.on("tileerror", onTileError);
  tiles.addTo(map);
  return map;
}
