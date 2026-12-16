'use client';

import React, { useEffect, useRef, useState } from 'react';

interface Props {
  latitude: number;
  longitude: number;
  geofenceRadiusMeters: number;
  onChangeCoordinates: (lat: number, lng: number) => void;
}

interface LeafletLatLng {
  lat: number;
  lng: number;
}

interface LeafletMapInstance {
  setView: (center: [number, number], zoom?: number) => LeafletMapInstance;
  on: (event: string, handler: (e: { latlng: LeafletLatLng }) => void) => void;
  remove: () => void;
}

interface LeafletMarkerInstance {
  setLatLng: (coords: [number, number]) => void;
  getLatLng: () => LeafletLatLng;
  on: (event: string, handler: () => void) => void;
}

interface LeafletCircleInstance {
  setLatLng: (coords: [number, number]) => void;
  setRadius: (radius: number) => void;
}

interface LeafletGlobal {
  map: (el: HTMLElement) => LeafletMapInstance;
  tileLayer: (
    url: string,
    opts: { attribution: string; maxZoom: number },
  ) => { addTo: (m: LeafletMapInstance) => void };
  marker: (
    coords: [number, number],
    opts: { draggable: boolean },
  ) => { addTo: (m: LeafletMapInstance) => LeafletMarkerInstance };
  circle: (
    coords: [number, number],
    opts: {
      radius: number;
      color: string;
      fillColor: string;
      fillOpacity: number;
    },
  ) => { addTo: (m: LeafletMapInstance) => LeafletCircleInstance };
}

function getLeafletFromWindow(): LeafletGlobal | undefined {
  if (typeof window === 'undefined') return undefined;
  return (window as unknown as { L?: LeafletGlobal }).L;
}

export function OsmLocationPicker({
  latitude,
  longitude,
  geofenceRadiusMeters,
  onChangeCoordinates,
}: Props): React.JSX.Element {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletMapInstance | null>(null);
  const markerRef = useRef<LeafletMarkerInstance | null>(null);
  const circleRef = useRef<LeafletCircleInstance | null>(null);
  const callbackRef = useRef(onChangeCoordinates);
  callbackRef.current = onChangeCoordinates;

  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (!document.getElementById('leaflet-osm-css')) {
      const link = document.createElement('link');
      link.id = 'leaflet-osm-css';
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);
    }

    if (getLeafletFromWindow()) {
      setReady(true);
      return;
    }

    const existingScript = document.getElementById('leaflet-osm-js') as HTMLScriptElement | null;
    if (existingScript) {
      existingScript.addEventListener('load', () => setReady(true));
      return;
    }

    const script = document.createElement('script');
    script.id = 'leaflet-osm-js';
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    script.async = true;
    script.onload = () => setReady(true);
    document.body.appendChild(script);
  }, []);

  useEffect(() => {
    if (!ready || !containerRef.current || mapRef.current) return;
    const L = getLeafletFromWindow();
    if (!L) return;

    const safeLat = Number.isFinite(latitude) ? latitude : 18.9589;
    const safeLng = Number.isFinite(longitude) ? longitude : 72.8318;

    const map = L.map(containerRef.current).setView([safeLat, safeLng], 15);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const marker = L.marker([safeLat, safeLng], { draggable: true }).addTo(map);
    const circle = L.circle([safeLat, safeLng], {
      radius: geofenceRadiusMeters || 200,
      color: '#18181B',
      fillColor: '#2563EB',
      fillOpacity: 0.15,
    }).addTo(map);

    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      circle.setLatLng([pos.lat, pos.lng]);
      callbackRef.current(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
    });

    map.on('click', (e) => {
      const { lat, lng } = e.latlng;
      marker.setLatLng([lat, lng]);
      circle.setLatLng([lat, lng]);
      callbackRef.current(Number(lat.toFixed(6)), Number(lng.toFixed(6)));
    });

    mapRef.current = map;
    markerRef.current = marker;
    circleRef.current = circle;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
      circleRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  useEffect(() => {
    if (!mapRef.current || !markerRef.current || !circleRef.current) return;
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return;

    markerRef.current.setLatLng([latitude, longitude]);
    circleRef.current.setLatLng([latitude, longitude]);
    circleRef.current.setRadius(geofenceRadiusMeters || 200);
    mapRef.current.setView([latitude, longitude]);
  }, [latitude, longitude, geofenceRadiusMeters]);

  return (
    <div>
      <div
        ref={containerRef}
        className="h-56 w-full overflow-hidden rounded-lg border border-hairline bg-canvas"
      />
      <p className="mt-2 text-xs text-muted tabular-nums">
        Click anywhere on the map or drag the marker to set coordinates and preview the{' '}
        {geofenceRadiusMeters}m check-in geofence.
      </p>
    </div>
  );
}
