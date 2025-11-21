'use client';

import { useEffect, useRef } from 'react';
import { Map, AdvancedMarker, useMap } from '@vis.gl/react-google-maps';
import type { Route, Hospital, Location } from '@/lib/types';
import { MapPin, Hospital as HospitalIcon } from 'lucide-react';
import { UserMarker } from './user-marker';

type MapDisplayProps = {
  routes: Route[];
  selectedRoute: Route | null;
  hospitals: Hospital[];
  userLocation: Location | null;
};

const getTrafficColor = (speed: string) => {
  switch (speed) {
    case 'NORMAL':
      return '#4CAF50'; // Green
    case 'SLOW':
      return '#FFC107'; // Amber
    case 'TRAFFIC_JAM':
      return '#F44336'; // Red
    default:
      return '#007BFF'; // Blue for unknown
  }
};


function Directions({ routes, selectedRoute }: { routes: Route[]; selectedRoute: Route | null }) {
  const map = useMap();
  const polylinesRef = useRef<google.maps.Polyline[]>([]);

  useEffect(() => {
    if (!map) return;

    // Clear existing polylines
    polylinesRef.current.forEach(polyline => polyline.setMap(null));
    polylinesRef.current = [];

    if (!routes || routes.length === 0) return;

    const bounds = new google.maps.LatLngBounds();

    routes.forEach(route => {
      const isSelected = route.id === selectedRoute?.id;
      
      if (route.trafficSegments && route.trafficSegments.length > 0) {
        // Render polylines with traffic colors
        route.trafficSegments.forEach((segment, index) => {
          const trafficPolyline = new google.maps.Polyline({
            path: segment.path,
            strokeColor: getTrafficColor(segment.speed),
            strokeOpacity: isSelected ? 1.0 : 0.5,
            strokeWeight: isSelected ? 8 : 6,
            zIndex: isSelected ? 2 : 1,
          });
          trafficPolyline.setMap(map);
          polylinesRef.current.push(trafficPolyline);
        });
      } else {
        // Fallback to a simple polyline if no traffic data
        const simplePolyline = new google.maps.Polyline({
          path: route.path,
          strokeColor: isSelected ? '#007BFF' : '#9DBFF9',
          strokeOpacity: isSelected ? 1.0 : 0.7,
          strokeWeight: isSelected ? 8 : 6,
          zIndex: isSelected ? 2 : 1,
        });
        simplePolyline.setMap(map);
        polylinesRef.current.push(simplePolyline);
      }
      
      route.path.forEach(latLng => bounds.extend(latLng));
    });

    if (!bounds.isEmpty()) {
      map.fitBounds(bounds, 100);
    }

    // Cleanup function
    return () => {
      polylinesRef.current.forEach(polyline => polyline.setMap(null));
    };
  }, [map, routes, selectedRoute]);

  return null;
}

function Markers({ routes, hospitals }: { routes: Route[], hospitals: Hospital[] }) {
  const route = routes[0]; // Use the first route for source/dest markers
  if (!route) return null;

  return (
    <>
      <AdvancedMarker position={route.source}>
        <div className="flex flex-col items-center">
          <MapPin className="h-8 w-8 text-green-600 drop-shadow-lg" fill="currentColor" />
          <span className="mt-1 rounded-md bg-background/80 px-2 py-1 text-xs font-semibold backdrop-blur-sm">
            Source
          </span>
        </div>
      </AdvancedMarker>
      <AdvancedMarker position={route.destination}>
        <div className="flex flex-col items-center">
          <MapPin className="h-8 w-8 text-red-600 drop-shadow-lg" fill="currentColor" />
          <span className="mt-1 rounded-md bg-background/80 px-2 py-1 text-xs font-semibold backdrop-blur-sm">
            Destination
          </span>
        </div>
      </AdvancedMarker>
      {hospitals.map(hospital => (
        <AdvancedMarker key={hospital.name} position={hospital.location}>
          <div className="flex flex-col items-center">
            <div className="rounded-full bg-accent p-2 shadow-lg">
              <HospitalIcon className="h-5 w-5 text-accent-foreground" />
            </div>
            <span className="mt-1 max-w-24 text-center rounded-md bg-background/80 px-2 py-1 text-xs font-semibold backdrop-blur-sm">
              {hospital.name}
            </span>
          </div>
        </AdvancedMarker>
      ))}
    </>
  );
}


export function MapDisplay({ routes, selectedRoute, hospitals, userLocation }: MapDisplayProps) {
  const map = useMap();
  const firstLoad = useRef(true);

  useEffect(() => {
    if (map && firstLoad.current && routes.length === 0) {
        // On initial load without a route, set a global view
        map.setCenter({ lat: 20, lng: 0 });
        map.setZoom(2);
        firstLoad.current = false;
    }
  }, [map, routes]);
  
  return (
    <div className="h-full w-full">
      <Map
        defaultZoom={2}
        defaultCenter={{ lat: 20, lng: 0 }}
        mapId={process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID || 'DEMO_MAP_ID'}
        streetViewControl={false}
        mapTypeControl={false}
        fullscreenControl={false}
        zoomControl={true}
        gestureHandling="greedy"
      >
        <Directions routes={routes} selectedRoute={selectedRoute} />
        <Markers routes={routes} hospitals={hospitals} />
        {userLocation && <UserMarker position={userLocation} />}
      </Map>
    </div>
  );
}
