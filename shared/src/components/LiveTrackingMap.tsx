import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { realCoords } from '@shared/utils/geo';
import { 
  Maximize2, 
  Minimize2, 
  Crosshair, 
  RotateCw, 
  Layers, 
  Clock, 
  Navigation, 
  Battery, 
  ShieldCheck, 
  AlertTriangle 
} from 'lucide-react';

interface RoutePoint {
  lat: number;
  lng: number;
}

interface LiveTrackingMapProps {
  technicianLocation?: {
    latitude: number;
    longitude: number;
    accuracy?: number;
    heading?: number;
    speed?: number;
  };
  customerLocation?: {
    latitude: number;
    longitude: number;
    address?: string;
  };
  routePolyline?: RoutePoint[];
  technicianName?: string;
  etaMinutes?: number | null;
  distanceKm?: number | null;
  isJourneyActive?: boolean;
  statusText?: string;
  lastUpdated?: string | Date;
  batteryLevel?: number | null;
}

export const LiveTrackingMap: React.FC<LiveTrackingMapProps> = ({
  technicianLocation,
  customerLocation,
  routePolyline = [],
  technicianName = 'Technician',
  etaMinutes,
  distanceKm,
  isJourneyActive = false,
  statusText = 'En Route',
  lastUpdated,
  batteryLevel
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const techMarkerRef = useRef<L.Marker | null>(null);
  const customerMarkerRef = useRef<L.Marker | null>(null);
  const roadCasingRef = useRef<L.Polyline | null>(null);
  const roadCoreRef = useRef<L.Polyline | null>(null);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [mapLayerType, setMapLayerType] = useState<'streets' | 'carto'>('streets');
  const tileLayerRef = useRef<L.TileLayer | null>(null);

  // Initial view before any real position is known: Mumbai city centre (no marker is placed there)
  const initialCentre = realCoords(technicianLocation) || realCoords(customerLocation) || ([19.076, 72.8777] as [number, number]);

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: initialCentre,
        zoom: 14,
        zoomControl: false,
        attributionControl: false
      });

      // Default OpenStreetMap high-detail street tiles
      const tileLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19
      }).addTo(map);
      tileLayerRef.current = tileLayer;

      mapInstanceRef.current = map;
    }

    const map = mapInstanceRef.current;
    if (!map) return;

    // --- 1. Custom Technician Vehicle Marker with Dynamic Heading Rotation ---
    const heading = technicianLocation?.heading || 0;
    const speed = technicianLocation?.speed || 0;

    const techIconHtml = `
      <div style="position: relative; display: flex; align-items: center; justify-content: center; width: 48px; height: 48px;">
        <!-- Pulsing radar glow ring -->
        <span style="position: absolute; width: 48px; height: 48px; border-radius: 9999px; background: rgba(249, 201, 53, 0.45); animation: ping 1.8s cubic-bezier(0, 0, 0.2, 1) infinite;"></span>
        
        <!-- Rotating Vehicle Container -->
        <div style="position: relative; z-index: 10; width: 38px; height: 38px; border-radius: 9999px; background: #000000; border: 3px solid #F9C935; display: flex; align-items: center; justify-content: center; box-shadow: 0 6px 16px rgba(0,0,0,0.45); transform: rotate(${heading}deg); transition: transform 0.6s ease-out;">
          <!-- Motorbike / Vehicle Icon -->
          <svg style="width: 20px; height: 20px; color: #F9C935; fill: currentColor;" viewBox="0 0 24 24">
            <path d="M19 7c0-1.1-.9-2-2-2h-3v2h3v2.65L13.52 14H10V9H6c-2.21 0-4 1.79-4 4v3h2c0 1.66 1.34 3 3 3s3-1.34 3-3h4.48L19 10.35V7zM7 17c-.55 0-1-.45-1-1h2c0 .55-.45 1-1 1zm12-4c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3zm0 4c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1z"/>
          </svg>
        </div>

        <!-- Heading Direction Arrow -->
        <div style="position: absolute; top: -6px; width: 0; height: 0; border-left: 5px solid transparent; border-right: 5px solid transparent; border-bottom: 7px solid #F9C935; transform: rotate(${heading}deg); transform-origin: center 27px;"></div>
      </div>
    `;

    const techDivIcon = L.divIcon({
      className: 'mtap-live-tech-marker',
      html: techIconHtml,
      iconSize: [48, 48],
      iconAnchor: [24, 24]
    });

    // --- 2. Custom Customer Doorstep Marker ---
    const custIconHtml = `
      <div style="position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; width: 42px; height: 48px; transform: translate(-50%, -100%);">
        <div style="width: 36px; height: 36px; border-radius: 9999px; background: #000000; border: 3px solid #FFFFFF; display: flex; align-items: center; justify-content: center; box-shadow: 0 6px 14px rgba(0,0,0,0.4);">
          <svg style="width: 18px; height: 18px; color: #F9C935; fill: currentColor;" viewBox="0 0 24 24">
            <path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/>
          </svg>
        </div>
        <div style="width: 3px; height: 8px; background: #000000; border-radius: 1px;"></div>
      </div>
    `;

    const custDivIcon = L.divIcon({
      className: 'mtap-live-cust-marker',
      html: custIconHtml,
      iconSize: [42, 48],
      iconAnchor: [21, 48]
    });

    // Only real positions are drawn: no technician marker or route until a GPS fix exists,
    // no destination pin unless the customer pinned their location.
    const realTech = realCoords(technicianLocation);
    const realCust = realCoords(customerLocation);

    if (realTech) {
      if (techMarkerRef.current) {
        techMarkerRef.current.setIcon(techDivIcon);
        techMarkerRef.current.setLatLng(realTech);
      } else {
        techMarkerRef.current = L.marker(realTech, { icon: techDivIcon })
          .addTo(map)
          .bindPopup(`<b>${technicianName}</b><br/>Speed: ${Math.round(speed * 3.6)} km/h<br/>${statusText}`);
      }
    } else if (techMarkerRef.current) {
      techMarkerRef.current.remove();
      techMarkerRef.current = null;
    }

    if (realCust) {
      if (customerMarkerRef.current) {
        customerMarkerRef.current.setLatLng(realCust);
      } else {
        customerMarkerRef.current = L.marker(realCust, { icon: custDivIcon })
          .addTo(map)
          .bindPopup(`<b>Doorstep Destination</b><br/>${customerLocation?.address || 'Customer Location'}`);
      }
    } else if (customerMarkerRef.current) {
      customerMarkerRef.current.remove();
      customerMarkerRef.current = null;
    }

    // --- Road polyline: the real route when provided, otherwise a curved guide between two REAL points
    let polylineLatLngs: [number, number][] = [];
    if (routePolyline && routePolyline.length > 1) {
      polylineLatLngs = routePolyline.map(p => [p.lat, p.lng]);
    } else if (realTech && realCust) {
      const segments = 12;
      for (let i = 0; i <= segments; i++) {
        const fraction = i / segments;
        let lat = realTech[0] + (realCust[0] - realTech[0]) * fraction;
        let lng = realTech[1] + (realCust[1] - realTech[1]) * fraction;
        if (i > 0 && i < segments) {
          const curvature = Math.sin(fraction * Math.PI) * 0.0016 * ((i % 2 === 0) ? 1 : -0.7);
          lat += (realCust[1] - realTech[1]) * curvature;
          lng -= (realCust[0] - realTech[0]) * curvature;
        }
        polylineLatLngs.push([lat, lng]);
      }
    }

    if (polylineLatLngs.length > 1) {
      if (roadCasingRef.current) roadCasingRef.current.setLatLngs(polylineLatLngs);
      else roadCasingRef.current = L.polyline(polylineLatLngs, { color: '#F9C935', weight: 7, opacity: 0.9, lineCap: 'round', lineJoin: 'round' }).addTo(map);
      if (roadCoreRef.current) roadCoreRef.current.setLatLngs(polylineLatLngs);
      else roadCoreRef.current = L.polyline(polylineLatLngs, { color: '#000000', weight: 3.5, opacity: 0.95, lineCap: 'round', lineJoin: 'round' }).addTo(map);
    } else {
      roadCasingRef.current?.remove(); roadCasingRef.current = null;
      roadCoreRef.current?.remove(); roadCoreRef.current = null;
    }

    // Fit the view to whatever real points exist
    const points = [realTech, realCust].filter(Boolean) as [number, number][];
    if (points.length === 2) map.fitBounds(L.latLngBounds(points), { padding: [55, 55], maxZoom: 16 });
    else if (points.length === 1) map.setView(points[0], 15);

    setTimeout(() => {
      map.invalidateSize();
    }, 150);

  }, [
    technicianLocation?.latitude,
    technicianLocation?.longitude,
    technicianLocation?.heading,
    technicianLocation?.speed,
    customerLocation?.latitude,
    customerLocation?.longitude,
    routePolyline,
    technicianName,
    statusText
  ]);

  // Recenter Map Handler
  const handleRecenter = () => {
    if (!mapInstanceRef.current) return;
    const points = [realCoords(technicianLocation), realCoords(customerLocation)].filter(Boolean) as [number, number][];
    if (points.length === 2) mapInstanceRef.current.fitBounds(L.latLngBounds(points), { padding: [60, 60], maxZoom: 16 });
    else if (points.length === 1) mapInstanceRef.current.setView(points[0], 15);
  };

  // Toggle Tile Layer (Streets vs Carto Clean)
  const handleToggleMapLayer = () => {
    if (!mapInstanceRef.current || !tileLayerRef.current) return;
    mapInstanceRef.current.removeLayer(tileLayerRef.current);

    if (mapLayerType === 'streets') {
      const cartoLayer = L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
        maxZoom: 19
      }).addTo(mapInstanceRef.current);
      tileLayerRef.current = cartoLayer;
      setMapLayerType('carto');
    } else {
      const osmLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19
      }).addTo(mapInstanceRef.current);
      tileLayerRef.current = osmLayer;
      setMapLayerType('streets');
    }
  };

  return (
    <div className={`relative w-full rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 shadow-inner transition-all ${
      isFullscreen ? 'fixed inset-0 z-50 rounded-none h-screen' : 'h-[320px] sm:h-[420px]'
    }`}>
      {/* Interactive Map Viewport */}
      <div ref={mapContainerRef} className="w-full h-full" />

      {/* Floating Status & Real-time ETA Overlay */}
      <div className="absolute top-3 left-3 right-3 sm:right-auto z-[400] flex flex-wrap items-center gap-2">
        <div className="bg-white/95 backdrop-blur-md px-3.5 py-2.5 rounded-2xl shadow-xl border border-slate-200/90 flex items-center gap-3">
          <div className="relative flex items-center justify-center">
            <span className="w-3 h-3 rounded-full bg-emerald-500 animate-ping absolute" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 relative" />
          </div>

          <div>
            <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-slate-500">
              <Navigation className="w-3 h-3 text-slate-600" />
              <span>Real-Time GPS Route</span>
            </div>
            <div className="text-xs font-black text-black flex items-center gap-2">
              <span>{isJourneyActive ? 'Technician En Route' : statusText}</span>
              {typeof etaMinutes === 'number' && etaMinutes > 0 && (
                <span className="bg-[#F9C935] text-black font-extrabold px-2 py-0.5 rounded-md text-[11px] shadow-xs">
                  ~{etaMinutes} min ETA
                </span>
              )}
            </div>
          </div>

          {typeof distanceKm === 'number' && (
            <div className="pl-3 border-l border-slate-200 text-right">
              <div className="text-[10px] font-bold text-slate-400">Road Distance</div>
              <div className="text-xs font-black text-slate-900">{distanceKm} km</div>
            </div>
          )}
        </div>
      </div>

      {/* Map Action Controls (Recenter, Layers, Fullscreen) */}
      <div className="absolute top-3 right-3 z-[400] flex flex-col gap-2">
        <button
          type="button"
          onClick={handleRecenter}
          title="Recenter Route"
          className="w-9 h-9 bg-white/95 hover:bg-white text-slate-800 rounded-xl shadow-lg border border-slate-200 flex items-center justify-center transition-transform active:scale-90"
        >
          <Crosshair className="w-4 h-4 text-black" />
        </button>

        <button
          type="button"
          onClick={handleToggleMapLayer}
          title="Switch Map Tiles"
          className="w-9 h-9 bg-white/95 hover:bg-white text-slate-800 rounded-xl shadow-lg border border-slate-200 flex items-center justify-center transition-transform active:scale-90"
        >
          <Layers className="w-4 h-4 text-slate-700" />
        </button>

        <button
          type="button"
          onClick={() => setIsFullscreen(!isFullscreen)}
          title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Map'}
          className="w-9 h-9 bg-white/95 hover:bg-white text-slate-800 rounded-xl shadow-lg border border-slate-200 flex items-center justify-center transition-transform active:scale-90"
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4 text-black" /> : <Maximize2 className="w-4 h-4 text-black" />}
        </button>
      </div>

      {/* Bottom Telemetry Bar */}
      <div className="absolute bottom-2 left-2 right-2 z-[400] pointer-events-none flex items-center justify-between">
        <div className="bg-black/80 backdrop-blur-xs text-white text-[10px] font-mono px-2.5 py-1 rounded-lg flex items-center gap-2">
          <span className="flex items-center gap-1 text-[#F9C935]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#F9C935] animate-pulse" />
            Live Telemetry
          </span>
          <span className="text-slate-300">
            Speed: {Math.round((technicianLocation?.speed || 0) * 3.6)} km/h
          </span>
          {typeof batteryLevel === 'number' && batteryLevel > 0 && (
            <span className="flex items-center gap-1 text-slate-300">
              <Battery className="w-3 h-3 text-emerald-400" />
              {batteryLevel}%
            </span>
          )}
        </div>

        <div className="bg-black/80 backdrop-blur-xs text-white text-[10px] font-medium px-2 py-1 rounded-lg">
          Mtap Road Routing • Live
        </div>
      </div>
    </div>
  );
};
