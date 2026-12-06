import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { WebView, WebViewMessageEvent, WebViewProps } from 'react-native-webview';
import { ZiyaratSite } from '@bohra-sphere/shared-types';

const NativeWebView = WebView as unknown as React.ComponentType<
  WebViewProps & React.RefAttributes<WebView>
>;

interface Props {
  sites: ReadonlyArray<ZiyaratSite>;
  visitedSiteIds: Set<string>;
  onOpenSiteDetail: (site: ZiyaratSite) => void;
}

const REGION_CAMERAS = [
  { label: '🇮🇳 India Mazars', lng: 73.6, lat: 21.4, zoom: 5.3 },
  { label: '🌍 All World', lng: 56.5, lat: 23.0, zoom: 2.8 },
  { label: '⛰️ Yemen', lng: 43.7336, lat: 15.0725, zoom: 7.5 },
  { label: '🌙 Karbala', lng: 44.0324, lat: 32.616, zoom: 7.5 },
  { label: '🏺 Cairo', lng: 31.2638, lat: 30.0546, zoom: 8.5 },
];

export const OpenFreeMapView: React.FC<Props> = ({
  sites,
  visitedSiteIds,
  onOpenSiteDetail,
}) => {
  const webViewRef = useRef<WebView | null>(null);
  const [selectedSiteId, setSelectedSiteId] = useState<string | null>(
    sites[0]?.id ?? null,
  );
  const [activeCamIdx, setActiveCamIdx] = useState(0);

  const selectedSite = useMemo(
    () => sites.find((s) => s.id === selectedSiteId) || null,
    [sites, selectedSiteId],
  );

  const markersPayload = useMemo(
    () =>
      sites.map((s) => ({
        id: s.id,
        name: s.name,
        city: s.city,
        lat: s.latitude,
        lng: s.longitude,
        visited: visitedSiteIds.has(s.id),
      })),
    [sites, visitedSiteIds],
  );

  // Listen to postMessage from iframe when running on Expo Web
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const handler = (event: MessageEvent) => {
      try {
        const parsed =
          typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
        if (parsed?.type === 'SELECT_SITE' && parsed.siteId) {
          setSelectedSiteId(parsed.siteId);
        }
      } catch {}
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, []);

  const initialCamera = REGION_CAMERAS[activeCamIdx];

  const mapHtml = useMemo(() => {
    const serialized = JSON.stringify(markersPayload);
    const initSelected = JSON.stringify(selectedSiteId);
    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link href="https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css" rel="stylesheet" />
  <script src="https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js"></script>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body, #map { width: 100%; height: 100%; background: #e5e7eb; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
    .airbnb-pin {
      background: #ffffff;
      color: #111827;
      padding: 6px 11px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 800;
      box-shadow: 0 4px 12px rgba(0,0,0,0.18);
      border: 1.5px solid rgba(0,0,0,0.08);
      white-space: nowrap;
      cursor: pointer;
      transition: transform 0.18s ease, background 0.18s ease;
      display: flex;
      align-items: center;
      gap: 4px;
    }
    .airbnb-pin.visited {
      background: #ecfdf5;
      color: #065f46;
      border-color: #10b981;
    }
    .airbnb-pin.selected {
      background: #111827 !important;
      color: #ffffff !important;
      border-color: #111827 !important;
      transform: scale(1.1);
      z-index: 999;
    }
    .maplibregl-ctrl-attrib { font-size: 9px !important; opacity: 0.65; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    const SITES = ${serialized};
    let currentSelected = ${initSelected};
    const markerEls = {};

    const map = new maplibregl.Map({
      container: 'map',
      style: 'https://tiles.openfreemap.org/styles/positron',
      center: [${initialCamera.lng}, ${initialCamera.lat}],
      zoom: ${initialCamera.zoom},
      attributionControl: true
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');

    function updateSelectedStyle(nextId) {
      currentSelected = nextId;
      Object.keys(markerEls).forEach((id) => {
        if (id === nextId) markerEls[id].classList.add('selected');
        else markerEls[id].classList.remove('selected');
      });
    }

    function sendSelection(site) {
      updateSelectedStyle(site.id);
      map.flyTo({ center: [site.lng, site.lat], zoom: Math.max(map.getZoom(), 5.8), speed: 1.2 });
      const msg = JSON.stringify({ type: 'SELECT_SITE', siteId: site.id });
      if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
        window.ReactNativeWebView.postMessage(msg);
      } else if (window.parent) {
        window.parent.postMessage(msg, '*');
      }
    }

    SITES.forEach((site) => {
      const el = document.createElement('div');
      el.className = 'airbnb-pin' + (site.visited ? ' visited' : '') + (site.id === currentSelected ? ' selected' : '');
      el.innerHTML = (site.visited ? '✓ ' : '🕌 ') + site.city;
      el.onclick = (e) => {
        e.stopPropagation();
        sendSelection(site);
      };
      markerEls[site.id] = el;
      new maplibregl.Marker({ element: el, anchor: 'bottom' })
        .setLngLat([site.lng, site.lat])
        .addTo(map);
    });

    window.flyToCamera = function(lng, lat, zoom) {
      map.flyTo({ center: [lng, lat], zoom: zoom, speed: 1.4 });
    };
  </script>
</body>
</html>`;
  }, [markersPayload, initialCamera.lng, initialCamera.lat, initialCamera.zoom]);

  const handleWebViewMessage = (e: WebViewMessageEvent) => {
    try {
      const parsed = JSON.parse(e.nativeEvent.data);
      if (parsed?.type === 'SELECT_SITE' && parsed.siteId) {
        setSelectedSiteId(parsed.siteId);
      }
    } catch {}
  };

  const handleSelectRegionCamera = (idx: number) => {
    setActiveCamIdx(idx);
    const cam = REGION_CAMERAS[idx];
    if (Platform.OS !== 'web' && webViewRef.current) {
      webViewRef.current.injectJavaScript(
        `window.flyToCamera && window.flyToCamera(${cam.lng}, ${cam.lat}, ${cam.zoom}); true;`,
      );
    }
  };

  return (
    <View style={styles.container}>
      {/* Interactive Vector Map (OpenFreeMap + MapLibre GL JS) */}
      {Platform.OS === 'web' ? (
        React.createElement('iframe', {
          srcDoc: mapHtml,
          style: {
            width: '100%',
            height: '100%',
            border: 'none',
          },
          title: 'OpenFreeMap Ziyarat Atlas',
        })
      ) : (
        <NativeWebView
          ref={webViewRef}
          originWhitelist={['*']}
          source={{ html: mapHtml }}
          onMessage={handleWebViewMessage}
          style={styles.webview}
          javaScriptEnabled
          domStorageEnabled
        />
      )}

      {/* Floating Top Camera Region Pills */}
      <View style={styles.topRegionOverlay}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.regionChipsScroll}
        >
          {REGION_CAMERAS.map((cam, idx) => {
            const active = activeCamIdx === idx;
            return (
              <TouchableOpacity
                key={cam.label}
                activeOpacity={0.85}
                onPress={() => handleSelectRegionCamera(idx)}
                style={[styles.camChip, active && styles.camChipActive]}
              >
                <Text
                  style={[styles.camChipText, active && styles.camChipTextActive]}
                >
                  {cam.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Airbnb Floating Bottom Preview Card when a Pin is Selected */}
      {selectedSite && (
        <TouchableOpacity
          activeOpacity={0.92}
          onPress={() => onOpenSiteDetail(selectedSite)}
          style={styles.previewCard}
        >
          <View
            style={[
              styles.previewThumbWrap,
              { backgroundColor: selectedSite.accentColor },
            ]}
          >
            <Image
              source={{ uri: selectedSite.heroImages[0] }}
              style={styles.previewThumb}
            />
            {visitedSiteIds.has(selectedSite.id) && (
              <View style={styles.stampedMiniBadge}>
                <Text style={styles.stampedMiniText}>✓ Visited</Text>
              </View>
            )}
          </View>

          <View style={styles.previewInfo}>
            <Text style={styles.previewName} numberOfLines={1}>
              {selectedSite.name}
            </Text>
            <Text style={styles.previewSub} numberOfLines={1}>
              {selectedSite.subtitle}
            </Text>
            <Text style={styles.previewLocation}>
              📍 {selectedSite.city}, {selectedSite.country}
            </Text>
            <View style={styles.previewFooterRow}>
              <Text style={styles.previewNp}>+{selectedSite.noorPointsReward} NP</Text>
              <Text style={styles.previewCta}>Explore Mazar ›</Text>
            </View>
          </View>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: 'relative',
    backgroundColor: '#e5e7eb',
  },
  webview: {
    flex: 1,
  },
  topRegionOverlay: {
    position: 'absolute',
    top: 12,
    left: 0,
    right: 0,
  },
  regionChipsScroll: {
    paddingHorizontal: 14,
    gap: 8,
  },
  camChip: {
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 3,
  },
  camChipActive: {
    backgroundColor: '#111827',
  },
  camChipText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#111827',
  },
  camChipTextActive: {
    color: '#ffffff',
  },
  previewCard: {
    position: 'absolute',
    bottom: 136,
    left: 16,
    right: 16,
    backgroundColor: '#ffffff',
    borderRadius: 20,
    flexDirection: 'row',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 6,
    borderWidth: 1,
    borderColor: '#f3f4f6',
  },
  previewThumbWrap: {
    width: 108,
    height: 112,
    position: 'relative',
  },
  previewThumb: {
    width: '100%',
    height: '100%',
  },
  stampedMiniBadge: {
    position: 'absolute',
    top: 7,
    left: 7,
    backgroundColor: 'rgba(6, 95, 70, 0.92)',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 999,
  },
  stampedMiniText: {
    color: '#ffffff',
    fontSize: 9.5,
    fontWeight: '800',
  },
  previewInfo: {
    flex: 1,
    padding: 12,
    justifyContent: 'space-between',
  },
  previewName: {
    fontSize: 15.5,
    fontWeight: '900',
    color: '#111827',
  },
  previewSub: {
    fontSize: 11.5,
    color: '#6b7280',
    fontWeight: '600',
    marginTop: 1,
  },
  previewLocation: {
    fontSize: 11.5,
    color: '#374151',
    fontWeight: '700',
    marginTop: 3,
  },
  previewFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  previewNp: {
    fontSize: 11.5,
    fontWeight: '900',
    color: '#d97706',
  },
  previewCta: {
    fontSize: 12,
    fontWeight: '800',
    color: '#1b4d3e',
  },
});
