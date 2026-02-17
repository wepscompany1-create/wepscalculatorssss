/**
 * Map Service - Handles Mapbox integration
 */

import type { Location, MapConfig, Marker } from '../types';
import { MAPBOX_CONFIG } from '../config/constants';

declare global {
  interface Window {
    mapboxgl: any;
    MapboxGeocoder: any;
  }
}

export class MapService {
  maps: Map<string, any> = new Map();
  private geocoders: Map<string, any> = new Map();

  /**
   * Initialize Mapbox
   */
  public static initialize(): void {
    if (window.mapboxgl) {
      window.mapboxgl.accessToken = MAPBOX_CONFIG.accessToken;
    }
  }

  /**
   * Create a new map
   */
  public createMap(
    containerId: string,
    config?: Partial<MapConfig>
  ): any | null {
    try {
      if (!window.mapboxgl) {
        console.error('Mapbox GL JS not loaded');
        return null;
      }

      const map = new window.mapboxgl.Map({
        container: containerId,
        style: config?.style || MAPBOX_CONFIG.style,
        center: config?.center || MAPBOX_CONFIG.defaultCenter,
        zoom: config?.zoom || MAPBOX_CONFIG.defaultZoom,
        RTLTextPlugin: 'https://api.mapbox.com/mapbox-gl-js/plugins/mapbox-gl-rtl-text/v0.2.3/mapbox-gl-rtl-text.js',
      });

      this.maps.set(containerId, map);
      return map;
    } catch (error) {
      console.error('Error creating map:', error);
      return null;
    }
  }

  /**
   * Add geocoder (search) to a map
   */
  public addGeocoder(mapId: string, inputId: string): any | null {
    try {
      const map = this.maps.get(mapId);
      if (!map || !window.MapboxGeocoder) {
        return null;
      }

      const geocoder = new window.MapboxGeocoder({
        accessToken: MAPBOX_CONFIG.accessToken,
        mapboxgl: window.mapboxgl,
        marker: false,
        placeholder: 'ابحث عن موقع...',
      });

      document.getElementById(inputId)?.appendChild(geocoder.onAdd(map));
      this.geocoders.set(mapId, geocoder);

      return geocoder;
    } catch (error) {
      console.error('Error adding geocoder:', error);
      return null;
    }
  }

  /**
   * Add a marker to a map
   */
  public addMarker(mapId: string, marker: Marker): any | null {
    try {
      const map = this.maps.get(mapId);
      if (!map || !window.mapboxgl) {
        return null;
      }

      const el = document.createElement('div');
      el.className = `warehouse-marker marker-${marker.type}`;
      el.style.width = '30px';
      el.style.height = '30px';
      el.style.background = this.getMarkerColor(marker.type);
      el.style.borderRadius = '50%';
      el.style.border = '3px solid white';
      el.style.boxShadow = '0 2px 8px rgba(0,0,0,0.3)';

      const popup = new window.mapboxgl.Popup({ offset: 25 })
        .setHTML(`<div style="text-align: right; direction: rtl;"><strong>${marker.label || marker.type}</strong></div>`);

      const markerObj = new window.mapboxgl.Marker({ element: el })
        .setLngLat([marker.location.lng, marker.location.lat])
        .setPopup(popup)
        .addTo(map);

      return markerObj;
    } catch (error) {
      console.error('Error adding marker:', error);
      return null;
    }
  }

  /**
   * Get marker color by type
   */
  private getMarkerColor(type: string): string {
    const colors: Record<string, string> = {
      origin: '#f58220',
      destination: '#00c9a7',
      warehouse: '#3b82f6',
      supplier: '#ef4444',
    };
    return colors[type] || '#6b7280';
  }

  /**
   * Fly to a location on the map
   */
  public flyTo(mapId: string, location: Location, zoom?: number): void {
    const map = this.maps.get(mapId);
    if (map) {
      map.flyTo({
        center: [location.lng, location.lat],
        zoom: zoom || 12,
        essential: true,
      });
    }
  }

  /**
   * Get current map center
   */
  public getCenter(mapId: string): Location | null {
    const map = this.maps.get(mapId);
    if (!map) return null;

    const center = map.getCenter();
    return {
      lat: center.lat,
      lng: center.lng,
    };
  }

  /**
   * Get map instance by ID
   */
  public getMap(mapId: string): any | null {
    return this.maps.get(mapId) || null;
  }

  /**
   * Get distance between two locations (in km)
   */
  public static calculateDistance(from: Location, to: Location): number {
    const R = 6371; // Earth's radius in km
    const dLat = this.toRad(to.lat - from.lat);
    const dLng = this.toRad(to.lng - from.lng);

    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRad(from.lat)) *
        Math.cos(this.toRad(to.lat)) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  /**
   * Convert degrees to radians
   */
  private static toRad(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  /**
   * Get user's current location
   */
  public static getCurrentLocation(): Promise<Location> {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation not supported'));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
        },
        (error) => {
          reject(error);
        }
      );
    });
  }

  /**
   * Cleanup map resources
   */
  public cleanup(mapId: string): void {
    const map = this.maps.get(mapId);
    if (map) {
      map.remove();
      this.maps.delete(mapId);
      this.geocoders.delete(mapId);
    }
  }

  /**
   * Cleanup all maps
   */
  public cleanupAll(): void {
    for (const mapId of this.maps.keys()) {
      this.cleanup(mapId);
    }
  }

  /**
   * Geocoding API - Convert address to coordinates
   */
  public static async geocode(query: string): Promise<Location | null> {
    try {
      const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json?access_token=${MAPBOX_CONFIG.accessToken}&limit=1&language=ar,en`;
      const response = await fetch(url);
      const data = await response.json();
      
      if (data.features && data.features.length > 0) {
        const feature = data.features[0];
        const [lng, lat] = feature.center;
        return {
          lat,
          lng,
          address: feature.place_name,
        };
      }
      return null;
    } catch (error) {
      console.error('Geocoding error:', error);
      return null;
    }
  }

  /**
   * Directions API - Get route between two locations
   */
  public static async getDirections(
    origin: Location,
    destination: Location
  ): Promise<any | null> {
    try {
      const url = `https://api.mapbox.com/directions/v5/mapbox/driving/${origin.lng},${origin.lat};${destination.lng},${destination.lat}?geometries=geojson&overview=full&language=ar&access_token=${MAPBOX_CONFIG.accessToken}`;
      const response = await fetch(url);
      const data = await response.json();
      
      if (data.routes && data.routes.length > 0) {
        return data.routes[0];
      }
      return null;
    } catch (error) {
      console.error('Directions error:', error);
      return null;
    }
  }

  /**
   * Reverse Geocoding - Convert coordinates to address
   */
  public static async reverseGeocode(location: Location): Promise<string | null> {
    try {
      const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${location.lng},${location.lat}.json?access_token=${MAPBOX_CONFIG.accessToken}&limit=1&language=ar,en`;
      const response = await fetch(url);
      const data = await response.json();
      
      if (data.features && data.features.length > 0) {
        return data.features[0].place_name;
      }
      return null;
    } catch (error) {
      console.error('Reverse geocoding error:', error);
      return null;
    }
  }
}

export default MapService;
