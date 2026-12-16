import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, View } from 'react-native';
import { ChevronRight, MapPin } from 'lucide-react-native';
import { WebView, WebViewMessageEvent, WebViewProps } from 'react-native-webview';
import { ZiyaratSite } from '@bohra-sphere/shared-types';
import { ICON_SIZE, TOKENS } from '../../theme/tokens';
import { AppText } from '../ui/AppText';
import { Chip, StatusPill } from '../ui/Primitives';

const NativeWebView = WebView as unknown as React.ComponentType<
  WebViewProps & React.RefAttributes<WebView>
>;

interface Props {
  sites: ReadonlyArray<ZiyaratSite>;
  visitedSiteIds: Set<string>;
  onOpenSiteDetail: (site: ZiyaratSite) => void;
}

const REGION_CAMERAS = [
  { label: 'India', lng: 73.6, lat: 21.4, zoom: 5.3 },
  { label: 'World', lng: 56.5, lat: 23.0, zoom: 2.8 },
  { label: 'Yemen', lng: 43.7336, lat: 15.0725, zoom: 7.5 },
  { label: 'Iraq & Levant', lng: 44.0324, lat: 32.616, zoom: 7.5 },
  { label: 'Cairo', lng: 31.2638, lat: 30.0546, zoom: 8.5 },
] as const;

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
    () => sites.find((s) => s.id === selectedSiteId) || sites[0] || null,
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

  useEffect(() => {
    if (sites.length > 0 && (!selectedSiteId || !sites.some((s) => s.id === selectedSiteId))) {
      setSelectedSiteId(sites[0].id);
    }
  }, [sites, selectedSiteId]);

  const mapHtml = useMemo(() => {
    const markersJson = JSON.stringify(markersPayload);
    const cam = REGION_CAMERAS[activeCamIdx] || REGION_CAMERAS[0];
    return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link href="https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css" rel="stylesheet" />
  <script src="https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js"></script>
  <style>
    html, body, #map { margin: 0; padding: 0; width: 100%; height: 100%; background: #F6F7F9; font-family: system-ui, sans-serif; }
    .pin {
      width: 24px; height: 24px; border-radius: 999px;
      border: 2px solid #FFFFFF; cursor: pointer;
      box-shadow: 0 1px 4px rgba(15,23,42,0.22);
    }
    .pin-visited { background: #065F46; }
    .pin-default { background: #18181B; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    const markers = ${markersJson};
    const map = new maplibregl.Map({
      container: 'map',
      style: 'https://tiles.openfreemap.org/styles/positron',
      center: [${cam.lng}, ${cam.lat}],
      zoom: ${cam.zoom},
      attributionControl: false
    });
    markers.forEach((m) => {
      const el = document.createElement('div');
      el.className = 'pin ' + (m.visited ? 'pin-visited' : 'pin-default');
      el.onclick = () => {
        if (window.ReactNativeWebView) {
          window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'SELECT_SITE', siteId: m.id }));
        }
      };
      new maplibregl.Marker({ element: el }).setLngLat([m.lng, m.lat]).addTo(map);
    });
  </script>
</body>
</html>`;
  }, [markersPayload, activeCamIdx]);

  const handleWebViewMessage = (e: WebViewMessageEvent) => {
    try {
      const parsed = JSON.parse(e.nativeEvent.data) as {
        type?: string;
        siteId?: string;
      };
      if (parsed.type === 'SELECT_SITE' && parsed.siteId) {
        setSelectedSiteId(parsed.siteId);
      }
    } catch {
      // Ignore malformed WebView messages
    }
  };

  return (
    <View className="flex-1 flex-col bg-canvas">
      {/* Camera Filter Chips */}
      <View className="border-b border-hairline bg-surface py-1.5">
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerClassName="flex-row items-center gap-2 px-5"
        >
          {REGION_CAMERAS.map((cam, idx) => (
            <Chip
              key={cam.label}
              label={cam.label}
              active={activeCamIdx === idx}
              onPress={() => setActiveCamIdx(idx)}
            />
          ))}
        </ScrollView>
      </View>

      {/* Map Canvas */}
      <View className="flex-1">
        {Platform.OS === 'web' ? (
          React.createElement('iframe', {
            srcDoc: mapHtml,
            style: { width: '100%', height: '100%', border: 'none' },
            title: 'Ziyarat World Map',
          })
        ) : (
          <NativeWebView
            ref={webViewRef}
            originWhitelist={['*']}
            source={{ html: mapHtml }}
            onMessage={handleWebViewMessage}
            javaScriptEnabled
            domStorageEnabled
          />
        )}
      </View>

      {/* Selected Site 3-Data-Point Summary Card */}
      {selectedSite ? (
        <View className="border-t border-hairline bg-surface px-5 py-4">
          <Pressable
            onPress={() => onOpenSiteDetail(selectedSite)}
            className="flex-row items-center gap-3 rounded-xl border border-hairline bg-surface p-4 active:bg-canvas"
          >
            <MapPin size={ICON_SIZE} color={TOKENS.muted} />
            <View className="flex-1 flex-col gap-0.5">
              <AppText weight="medium" className="text-base text-ink" numberOfLines={1}>
                {selectedSite.name}
              </AppText>
              <AppText className="text-sm text-muted" numberOfLines={1}>
                {selectedSite.city}, {selectedSite.country}
              </AppText>
            </View>
            <StatusPill
              label={
                visitedSiteIds.has(selectedSite.id)
                  ? 'Visited'
                  : `+${selectedSite.noorPointsReward} NP`
              }
              tone={visitedSiteIds.has(selectedSite.id) ? 'active' : 'neutral'}
            />
            <ChevronRight size={ICON_SIZE} color={TOKENS.muted} />
          </Pressable>
        </View>
      ) : null}
    </View>
  );
};
