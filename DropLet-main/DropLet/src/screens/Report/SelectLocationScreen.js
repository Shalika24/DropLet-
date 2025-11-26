import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

let WebViewComponent = null;
if (Platform.OS !== 'web') {
  try {
    const { WebView } = require('react-native-webview');
    WebViewComponent = WebView;
  } catch (error) {
    console.warn('react-native-webview not available');
  }
}

const MAPTILER_API_KEY = 'Ksu8FHpCN3Sj89MIZzko';
const DEFAULT_CENTER = { latitude: 21.74799, longitude: -90.24017 };

const clampCoord = (value, { fallback, min, max }) => {
  if (typeof value !== 'number' || Number.isNaN(value) || !Number.isFinite(value)) {
    return fallback;
  }

  if (typeof min === 'number') {
    value = Math.max(min, value);
  }

  if (typeof max === 'number') {
    value = Math.min(max, value);
  }

  return value;
};

const normaliseLocationString = (value) => {
  if (!value || typeof value !== 'string') {
    return null;
  }

  const matches = value.match(/(-?\d+\.?\d*)\s*,\s*(-?\d+\.?\d*)/);
  if (!matches) {
    return null;
  }

  const latitude = parseFloat(matches[1]);
  const longitude = parseFloat(matches[2]);

  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return null;
  }

  return { latitude, longitude };
};

const buildMapHtml = ({ latitude, longitude }) => {
  const safeLat = clampCoord(latitude, {
    fallback: DEFAULT_CENTER.latitude,
    min: -85,
    max: 85,
  });
  const safeLng = clampCoord(longitude, {
    fallback: DEFAULT_CENTER.longitude,
    min: -180,
    max: 180,
  });

  return `<!DOCTYPE html>
  <html lang="en">
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <title>Select Location</title>
      <link
        rel="stylesheet"
        href="https://cdn.jsdelivr.net/npm/maplibre-gl@3.6.1/dist/maplibre-gl.css"
      />
      <style>
        html, body { margin: 0; padding: 0; height: 100%; width: 100%; }
        #map { position: absolute; inset: 0; }
        #hint {
          position: absolute;
          top: 12px;
          left: 50%;
          transform: translateX(-50%);
          background: rgba(255, 255, 255, 0.92);
          padding: 10px 16px;
          border-radius: 999px;
          font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
          font-size: 14px;
          color: #1F2937;
          box-shadow: 0 10px 30px rgba(15, 23, 42, 0.12);
          z-index: 5;
        }
      </style>
    </head>
    <body>
      <div id="map"></div>
      <div id="hint">Tap anywhere on the map to drop a pin</div>
      <script src="https://cdn.jsdelivr.net/npm/maplibre-gl@3.6.1/dist/maplibre-gl.js"></script>
      <script>
        const initialCenter = [${safeLng}, ${safeLat}];
        const map = new maplibregl.Map({
          container: 'map',
          style: 'https://api.maptiler.com/maps/streets/style.json?key=${MAPTILER_API_KEY}',
          center: initialCenter,
          zoom: 4,
          cooperativeGestures: true,
        });

        map.addControl(new maplibregl.NavigationControl(), 'top-right');
        map.getCanvas().style.cursor = 'crosshair';
        let marker = null;

        function sendSelection(lngLat) {
          const payload = JSON.stringify({ lat: lngLat.lat, lng: lngLat.lng });
          if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
            window.ReactNativeWebView.postMessage(payload);
          }
          if (window.parent && window.parent !== window) {
            window.parent.postMessage(payload, '*');
          }
        }

        function setMarker(lngLat) {
          if (!marker) {
            marker = new maptilersdk.Marker({ color: '#2979FF' }).setLngLat(lngLat).addTo(map);
          } else {
            marker.setLngLat(lngLat);
          }
          sendSelection(lngLat);
        }

        map.on('click', function (event) {
          setMarker(event.lngLat);
        });
      </script>
    </body>
  </html>`;
};

export default function SelectLocationScreen({ navigation, route }) {
  const initialLocation = route?.params?.initialLocation;
  const initialCoords = useMemo(() => {
    if (typeof initialLocation === 'object' && initialLocation) {
      const { latitude, longitude } = initialLocation;
      if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
        return { latitude, longitude };
      }
    }

    return normaliseLocationString(typeof initialLocation === 'string' ? initialLocation : null);
  }, [initialLocation]);

  const [selectedCoords, setSelectedCoords] = useState(null);
  const [loading, setLoading] = useState(false);

  const mapHtml = useMemo(
    () => buildMapHtml(initialCoords || DEFAULT_CENTER),
    [initialCoords]
  );

  const handleLocationMessage = useCallback((payload) => {
    try {
      const data = typeof payload === 'string' ? JSON.parse(payload) : payload;
      if (!data || typeof data !== 'object') {
        return;
      }

      const { lat, lng } = data;
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
        return;
      }

      setSelectedCoords({
        latitude: lat,
        longitude: lng,
        label: `Lat ${lat.toFixed(5)}, Lng ${lng.toFixed(5)}`,
      });
    } catch (error) {
      console.warn('Failed to parse map selection payload', error);
    }
  }, []);

  useEffect(() => {
    if (Platform.OS === 'web') {
      const listener = (event) => {
        handleLocationMessage(event.data);
      };
      window.addEventListener('message', listener);
      return () => window.removeEventListener('message', listener);
    }
    return undefined;
  }, [handleLocationMessage]);

  const handleConfirm = useCallback(() => {
    if (!selectedCoords) {
      return;
    }

    setLoading(true);

    const returnScreen = route?.params?.returnScreen || 'EditReport';

    navigation.navigate({
      name: returnScreen,
      params: {
        selectedLocation: selectedCoords,
      },
      merge: true,
    });

    navigation.goBack();
  }, [navigation, selectedCoords]);

  const mapContent = useMemo(() => {
    if (Platform.OS === 'web') {
      return React.createElement('iframe', {
        key: 'map-iframe',
        srcDoc: mapHtml,
        style: {
          width: '100%',
          height: '100%',
          border: '0',
          borderRadius: 16,
        },
        sandbox: 'allow-scripts allow-same-origin allow-popups allow-forms',
      });
    }

    if (WebViewComponent) {
      return (
        <WebViewComponent
          source={{ html: mapHtml }}
          originWhitelist={['*']}
          onMessage={(event) => handleLocationMessage(event.nativeEvent.data)}
          style={styles.webView}
        />
      );
    }

    return (
      <View style={[styles.mapFallback, styles.centered]}>
        <Ionicons name="warning" size={28} color="#EF4444" />
        <Text style={styles.mapFallbackText}>Interactive map is unavailable on this device.</Text>
      </View>
    );
  }, [handleLocationMessage, mapHtml]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="arrow-back" size={20} color="#2979FF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Select Location</Text>
        <View style={styles.headerPlaceholder} />
      </View>

      <View style={styles.instructions}>
        <Ionicons name="information-circle-outline" size={18} color="#2979FF" />
        <Text style={styles.instructionsText}>
          Tap the map to drop a pin. Confirm when you're happy with the spot.
        </Text>
      </View>

      <View style={styles.mapContainer}>{mapContent}</View>

      <View style={styles.selectionSummary}>
        <Ionicons name="location" size={18} color="#2979FF" />
        <Text style={styles.selectionText}>
          {selectedCoords ? selectedCoords.label : 'No location selected yet'}
        </Text>
      </View>

      <View style={styles.footerButtons}>
        <TouchableOpacity
          style={[styles.secondaryButton]}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.secondaryButtonText}>Cancel</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.primaryButton, (!selectedCoords || loading) && styles.primaryButtonDisabled]}
          onPress={handleConfirm}
          disabled={!selectedCoords || loading}
        >
          {loading ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <Text style={styles.primaryButtonText}>Use this location</Text>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#EAF2FF',
    paddingBottom: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(41, 121, 255, 0.08)',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#212121',
  },
  headerPlaceholder: {
    width: 36,
    height: 36,
  },
  instructions: {
    marginHorizontal: 16,
    marginBottom: 12,
    backgroundColor: '#F2F6FF',
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  instructionsText: {
    fontSize: 14,
    color: '#1F2937',
    flex: 1,
  },
  mapContainer: {
    flex: 1,
    marginHorizontal: 16,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#CBD5F5',
  },
  webView: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  mapFallback: {
    flex: 1,
    padding: 24,
    backgroundColor: '#FEE2E2',
  },
  centered: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapFallbackText: {
    marginTop: 12,
    fontSize: 14,
    color: '#7F1D1D',
    textAlign: 'center',
  },
  selectionSummary: {
    marginHorizontal: 16,
    marginTop: 16,
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  selectionText: {
    fontSize: 14,
    color: '#1F2937',
    flex: 1,
    fontWeight: '600',
  },
  footerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginHorizontal: 16,
    marginTop: 16,
  },
  secondaryButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
  },
  secondaryButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#4B5563',
  },
  primaryButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#2979FF',
    alignItems: 'center',
  },
  primaryButtonDisabled: {
    opacity: 0.6,
  },
  primaryButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#ffffff',
  },
});
