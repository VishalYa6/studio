'use client';

import { useEffect, useMemo, useRef } from 'react';
import {
  Map,
  AdvancedMarker,
  useMap,
} from '@vis.gl/react-google-maps';
import type { Route, Hospital } from '@/lib/types';
import { MapPin, Hospital as HospitalIcon } from 'lucide-react';

type MapDisplayProps = {
  selectedRoute: Route | null;
  hospitals: Hospital[];
};

function Directions({ route }: { route: Route }) {
  const map = useMap();
  const polylineRef = useRef<google.maps.Polyline | null>(null);

  useEffect(() => {
    if (!map) return;

    // Remove old polyline if it exists
    if (polylineRef.current) {
      polylineRef.current.setMap(null);
    }

    if (!route) return;

    // Create and set new polyline
    const polyline = new google.maps.Polyline({
      path: route.path,
      strokeColor: '#007BFF', // A more vibrant blue
      strokeOpacity: 1.0, // Fully opaque
      strokeWeight: 6, // Thicker line
    });

    polyline.setMap(map);
    polylineRef.current = polyline;
    
    // Fit bounds to the new route
    const bounds = new window.google.maps.LatLngBounds();
    route.path.forEach((loc) => bounds.extend(loc));
    map.fitBounds(bounds, 100);

    return () => {
      if (polylineRef.current) {
        polylineRef.current.setMap(null);
      }
    };
  }, [map, route]);

  return null;
}


function Markers({ selectedRoute, hospitals }: MapDisplayProps) {
  const map = useMap();
  const firstLoad = useRef(true);

  useEffect(() => {
    if (map && !selectedRoute && firstLoad.current) {
        // On initial load without a route, set a global view
        map.setCenter({ lat: 20, lng: 0 });
        map.setZoom(2);
        firstLoad.current = false;
    }
  }, [map, selectedRoute]);

  if (!selectedRoute) return null;

  return (
    <>
      <AdvancedMarker position={selectedRoute.source}>
        <div className="flex flex-col items-center">
            <MapPin className="h-8 w-8 text-green-600 drop-shadow-lg" fill="currentColor" />
            <span className="mt-1 rounded-md bg-background/80 px-2 py-1 text-xs font-semibold backdrop-blur-sm">Source</span>
        </div>
      </AdvancedMarker>
      <AdvancedMarker position={selectedRoute.destination}>
        <div className="flex flex-col items-center">
            <MapPin className="h-8 w-8 text-red-600 drop-shadow-lg" fill="currentColor" />
             <span className="mt-1 rounded-md bg-background/80 px-2 py-1 text-xs font-semibold backdrop-blur-sm">Destination</span>
        </div>
      </AdvancedMarker>
      {hospitals.map((hospital) => (
        <AdvancedMarker key={hospital.name} position={hospital.location}>
          <div className="flex flex-col items-center">
            <div className="rounded-full bg-accent p-2 shadow-lg">
                <HospitalIcon className="h-5 w-5 text-accent-foreground" />
            </div>
            <span className="mt-1 max-w-24 text-center rounded-md bg-background/80 px-2 py-1 text-xs font-semibold backdrop-blur-sm">{hospital.name}</span>
          </div>
        </AdvancedMarker>
      ))}
    </>
  );
}


export function MapDisplay({ selectedRoute, hospitals }: MapDisplayProps) {
  const center = useMemo(() => {
    // Default to a global view if no route is selected
    return { lat: 20, lng: 0 };
  }, []);
  
  return (
    <div className="h-full w-full">
      <Map
        zoom={2}
        center={center}
        mapId={process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID || 'DEMO_MAP_ID'}
        streetViewControl={false}
        mapTypeControl={false}
        fullscreenControl={false}
        zoomControl={true}
        gestureHandling="greedy"
      >
        {selectedRoute && <Directions route={selectedRoute} />}
        <Markers selectedRoute={selectedRoute} hospitals={hospitals} />
      </Map>
    </div>
  );
}
