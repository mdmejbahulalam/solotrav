'use client';

import 'leaflet/dist/leaflet.css';
import type * as Leaflet from 'leaflet';
import { useEffect, useRef, useState } from 'react';
import { mapColors } from '@solotrav/ui-tokens';

export type MarkerKind = 'planned' | 'completed' | 'saved' | 'destination';
export interface MapMarker { id: string; lat: number; lng: number; kind: MarkerKind; label?: string; title: string; onSelect?: () => void }

const COLOR: Record<MarkerKind, string> = { planned: mapColors.planned, completed: mapColors.completed, saved: mapColors.saved, destination: mapColors.destination };

function dot(L: typeof Leaflet, color: string, label = '') {
  const el = document.createElement('div');
  el.className = 'flex size-6 items-center justify-center rounded-full border-2 border-white text-[11px] font-bold text-white shadow';
  el.style.background = color;
  el.textContent = label; // textContent, so a label can never inject markup
  return L.divIcon({ html: el, className: '', iconSize: [24, 24], iconAnchor: [12, 12] });
}

/**
 * Interactive OpenStreetMap map (Leaflet): needs no API key.
 * OpenStreetMap requires the visible attribution and allows only light use of its tile server.
 */
export function MapView({ markers, path, dashedPath, route, className = 'h-[380px]', showLocate = false }: {
  markers: MapMarker[]; path?: Array<[number, number]>; dashedPath?: boolean; route?: Array<[number, number]>; className?: string; showLocate?: boolean;
}) {
  const el = useRef<HTMLDivElement>(null);
  const fitted = useRef('');
  const [view, setView] = useState<{ L: typeof Leaflet; map: Leaflet.Map } | null>(null);
  const [me, setMe] = useState<[number, number] | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    let map: Leaflet.Map | undefined;
    let cancelled = false;
    // Imported here because Leaflet touches `window` as soon as it loads, which breaks server rendering.
    void import('leaflet').then((L) => {
      if (cancelled || !el.current) return;
      map = L.map(el.current).setView([23.8, 90.4], 7);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>' }).addTo(map);
      setView({ L, map });
    });
    return () => { cancelled = true; fitted.current = ''; map?.remove(); setView(null); };
  }, []);

  useEffect(() => {
    if (!view) return;
    const { L, map } = view;
    const layer = L.layerGroup().addTo(map);
    if (path && path.length > 1) L.polyline(path, { color: mapColors.planned, weight: 4, dashArray: dashedPath ? '4 10' : undefined }).addTo(layer);
    if (route && route.length > 1) L.polyline(route, { color: mapColors.route, weight: 4 }).addTo(layer);
    for (const m of markers) {
      const marker = L.marker([m.lat, m.lng], { icon: dot(L, COLOR[m.kind], m.label), title: m.title, alt: m.title }).addTo(layer);
      if (m.onSelect) marker.on('click', m.onSelect);
    }
    if (me) L.marker(me, { icon: dot(L, '#1769FF'), title: 'Your current location', alt: 'Your current location' }).addTo(layer);
    return () => { layer.remove(); };
  }, [view, markers, path, dashedPath, route, me]);

  // Refit only when the stops move, so a re-render never undoes the traveller's own pan or zoom.
  const key = markers.map((m) => `${m.lat},${m.lng}`).join('|');
  useEffect(() => {
    if (!view || !key || fitted.current === key) return;
    fitted.current = key;
    const points = key.split('|').map((p) => p.split(',').map(Number) as [number, number]);
    if (points.length === 1) view.map.setView(points[0]!, 11);
    else view.map.fitBounds(points, { padding: [40, 40] });
  }, [view, key]);

  function locate() {
    if (!('geolocation' in navigator)) { setMsg('Location is not available in this browser.'); return; }
    navigator.geolocation.getCurrentPosition(
      (p) => { const ll: [number, number] = [p.coords.latitude, p.coords.longitude]; setMe(ll); view?.map.setView(ll, 14); setMsg(null); },
      (e) => setMsg(e.code === e.PERMISSION_DENIED ? 'Location permission is off. Enable it in your browser settings to use this.' : 'Could not get your location.'),
      { timeout: 10_000 },
    );
  }

  return (
    // `isolate` keeps Leaflet's high z-indexes from covering menus and search results.
    <div className={`relative isolate overflow-hidden rounded-2xl border border-line ${className}`}>
      <div ref={el} className="h-full w-full bg-fill" />
      {showLocate && (
        <div className="absolute top-2 right-2 z-[1000] flex flex-col items-end gap-2">
          <button type="button" aria-label="Show my location" className="flex size-12 items-center justify-center rounded-xl border border-line bg-surface shadow" onClick={locate}>◎</button>
          {msg && <p role="status" className="max-w-56 rounded-lg bg-surface p-2 text-xs shadow">{msg}</p>}
        </div>
      )}
    </div>
  );
}
