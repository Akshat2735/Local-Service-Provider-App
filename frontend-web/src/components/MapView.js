import React, { useEffect, useMemo, useRef } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

delete L.Icon.Default.prototype._getIconUrl;

L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

const selectedProviderIcon = new L.Icon({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
  iconSize: [28, 46],
  iconAnchor: [14, 46],
  popupAnchor: [1, -36],
  shadowSize: [46, 46],
  className: 'leaflet-marker-selected',
});

const userLocationIcon = new L.DivIcon({
  className: 'user-location-marker',
  html:
    '<div style="width:20px;height:20px;border-radius:50%;background:#2563eb;border:3px solid #ffffff;box-shadow:0 0 0 6px rgba(37,99,235,0.18);"></div>',
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

function MapController({ center, selectedProvider, providerMarkerRefs }) {
  const map = useMap();

  useEffect(() => {
    if (center) {
      map.flyTo([center.lat, center.lng], 13, {
        animate: true,
        duration: 1,
      });
    }
  }, [center, map]);

  useEffect(() => {
    if (selectedProvider && providerMarkerRefs.current[selectedProvider.id]) {
      providerMarkerRefs.current[selectedProvider.id].openPopup();
    }
  }, [selectedProvider, providerMarkerRefs]);

  return null;
}

function MapView({
  userLocation,
  providers,
  selectedProvider,
  mapCenter,
  onProviderSelect,
}) {
  const providerMarkerRefs = useRef({});
  const center = mapCenter || userLocation || { lat: 13.0827, lng: 80.2707 };

  const providerMarkers = useMemo(
    () =>
      providers.map((provider) => (
        <Marker
          key={provider.id}
          position={[provider.location.lat, provider.location.lng]}
          icon={
            selectedProvider?.id === provider.id
              ? selectedProviderIcon
              : new L.Icon.Default()
          }
          eventHandlers={{
            click: () => onProviderSelect(provider),
          }}
          ref={(marker) => {
            if (marker) {
              providerMarkerRefs.current[provider.id] = marker;
            }
          }}
        >
          <Popup>
            <div className="map-info-window">
              <strong>{provider.name}</strong>
              <p>{provider.serviceType}</p>
              <p>{provider.priceLabel || provider.price}</p>
              <p>{provider.distanceText || 'Distance unavailable'}</p>
            </div>
          </Popup>
        </Marker>
      )),
    [onProviderSelect, providers, selectedProvider]
  );

  return (
    <aside className="map-panel">
      <div className="map-shell">
        <div className="map-header">
          <div>
            <h3>Live map view</h3>
            <p>Explore nearby providers with smooth zoom and highlighted selection.</p>
          </div>
          <span className="map-badge">{providers.length} providers</span>
        </div>

        <div className="map-canvas">
          <MapContainer
            center={[center.lat, center.lng]}
            zoom={13}
            scrollWheelZoom
            style={{ height: '100%', width: '100%' }}
          >
            <TileLayer
              attribution="&copy; OpenStreetMap contributors"
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            <MapController
              center={center}
              selectedProvider={selectedProvider}
              providerMarkerRefs={providerMarkerRefs}
            />

            {userLocation ? (
              <Marker position={[userLocation.lat, userLocation.lng]} icon={userLocationIcon}>
                <Popup>
                  <div className="map-info-window">
                    <strong>Your location</strong>
                    <p>Live browser location</p>
                  </div>
                </Popup>
              </Marker>
            ) : null}

            {providerMarkers}
          </MapContainer>
        </div>
      </div>
    </aside>
  );
}

export default React.memo(MapView);
