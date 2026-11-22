import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { MAP_CENTER, MAP_POLY_LONLAT } from '../data/rooms';
import { useLang } from '../i18n/LanguageContext';

export function MapSection() {
  const { t } = useLang();
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInst = useRef<L.Map | null>(null);
  const tipRef = useRef<L.Marker | null>(null);

  useEffect(() => {
    if (!mapRef.current || mapInst.current) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const C = MAP_CENTER;
    const poly = MAP_POLY_LONLAT.map(([lo, la]) => [la, lo] as [number, number]);
    const map = L.map(mapRef.current, {
      center: C,
      zoom: 16,
      scrollWheelZoom: false,
      zoomControl: true,
      attributionControl: true,
    });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap',
    }).addTo(map);
    L.polygon(poly, {
      color: '#8A6D4D',
      weight: 2,
      fillColor: '#8A6D4D',
      fillOpacity: 0.35,
    }).addTo(map);
    const icon = L.divIcon({
      className: 'pin',
      html: '<b></b><i></i>',
      iconSize: [14, 14],
    });
    const marker = L.marker(C, { icon, title: 'ECE Prestige' }).addTo(map);
    marker.bindTooltip('ECE Prestige', {
      permanent: true,
      direction: 'right',
      offset: [14, 0],
      className: 'pin-label',
    });
    tipRef.current = marker;
    mapInst.current = map;

    const io = new IntersectionObserver(
      (es, o) => {
        if (es[0].isIntersecting) {
          map.invalidateSize();
          map.flyTo(C, 17, { duration: reduce ? 0 : 2.2 });
          o.disconnect();
        }
      },
      { threshold: 0.4 },
    );
    io.observe(mapRef.current);

    return () => {
      io.disconnect();
      map.remove();
      mapInst.current = null;
    };
  }, []);

  useEffect(() => {
    tipRef.current?.setTooltipContent(t('map.tooltip'));
  }, [t]);

  return (
    <div className="loc__map reveal">
      <div id="map" ref={mapRef} role="region" aria-label={t('aria.map')} />
      <span className="loc__area">5202 / 4 · Karşıyaka</span>
    </div>
  );
}
