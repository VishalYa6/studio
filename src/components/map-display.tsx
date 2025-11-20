'use client';

import { useEffect, useMemo, useState } from 'react';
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

  useEffect(() => {
    if (!map || !route) return;

    const polyline = new google.maps.Polyline({
      path: route.path,
      strokeColor: '#42A5F5',
      strokeOpacity: 0.8,
      strokeWeight: 6,
    });

    polyline.setMap(map);

    return () => {
      polyline.setMap(null);
    };
  }, [map, route]);

  return null;
}


function RouteAndMarkers({ selectedRoute, hospitals }: MapDisplayProps) {
  const map = useMap();

  useEffect(() => {
    if (map && selectedRoute) {
      const bounds = new window.google.maps.LatLngBounds();
      selectedRoute.path.forEach((loc) => bounds.extend(loc));
      hospitals.forEach(h => bounds.extend(h.location));
      map.fitBounds(bounds, 100);
    } else if (map && !selectedRoute) {
        // Reset to default view when no route is selected
        map.setCenter({ lat: 37.7749, lng: -122.4194 });
        map.setZoom(12);
    }
  }, [map, selectedRoute, hospitals]);

  if (!selectedRoute) return null;

  return (
    <>
      <Directions route={selectedRoute} />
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
    if (selectedRoute) {
      return selectedRoute.source;
    }
    return { lat: 37.7749, lng: -122.4194 }; // Default to SF
  }, [selectedRoute]);
  
  return (
    <div className="h-full w-full">
      <Map
        zoom={12}
        center={center}
        mapId={process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID || 'DEMO_MAP_ID'} // Replace with your Map ID
        streetViewControl={false}
        mapTypeControl={false}
        fullscreenControl={false}
        zoomControl={false}
        gestureHandling="greedy"
      >
        <RouteAndMarkers selectedRoute={selectedRoute} hospitals={hospitals} />
      </Map>
    </div>
  );
}
