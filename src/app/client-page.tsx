'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import type { Route, LocationInfo, Location } from '@/lib/types';
import { mockHospitals } from '@/lib/data';
import { Header } from '@/components/header';
import { RoutePlanner } from '@/components/route-planner';
import { MapDisplay } from '@/components/map-display';
import { APIProvider } from '@vis.gl/react-google-maps';
import { checkRouteForAccident, getRealtimeInfo, getRoute, reroute } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';

type AccidentInfo = {
  accidentDetected: boolean;
  highlightHospitals: boolean;
};

// Threshold for how far the user can be from the route before rerouting (in meters)
const REROUTE_THRESHOLD_METERS = 50;

export default function ClientPage() {
  const [routes, setRoutes] = useState<Route[]>([]);
  const [selectedRoute, setSelectedRoute] = useState<Route | null>(null);
  const [userLocation, setUserLocation] = useState<Location | null>(null);
  const [isNavigating, setIsNavigating] = useState(false);
  const [isRerouting, setIsRerouting] = useState(false);
  const [accidentInfo, setAccidentInfo] = useState<AccidentInfo>({
    accidentDetected: false,
    highlightHospitals: false,
  });
  const [locationInfo, setLocationInfo] = useState<LocationInfo | null>(null);
  const [isFindingRoutes, setIsFindingRoutes] = useState(false);
  const [isAiRunning, setIsAiRunning] = useState(false);
  const [isClient, setIsClient] = useState(false);
  const { toast } = useToast();
  
  const watchId = useRef<number | null>(null);

  // Effect to handle geolocation watching
  useEffect(() => {
    if (isNavigating) {
      if (watchId.current) {
        navigator.geolocation.clearWatch(watchId.current);
      }
      
      watchId.current = navigator.geolocation.watchPosition(
        (position) => {
          const newLocation: Location = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          };
          setUserLocation(newLocation);
        },
        (error) => {
          console.error("Geolocation error:", error);
          toast({
            variant: "destructive",
            title: "Geolocation Error",
            description: "Could not get your location.",
          });
          setIsNavigating(false);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0,
        }
      );
    } else {
      if (watchId.current) {
        navigator.geolocation.clearWatch(watchId.current);
        watchId.current = null;
      }
    }

    return () => {
      if (watchId.current) {
        navigator.geolocation.clearWatch(watchId.current);
      }
    };
  }, [isNavigating, toast]);


  const handleReroute = useCallback(async (currentLocation: Location, destination: Location) => {
    if (!selectedRoute || isRerouting) return;
    
    setIsRerouting(true);

    try {
      const newRouteData = await reroute({currentLocation, destination});
      const newRoute: Route = {
        ...selectedRoute, // copy over old data like id, name etc.
        path: newRouteData.polyline,
        distance: newRouteData.distance,
        duration: newRouteData.duration,
        source: currentLocation, // new source is current location
        // traffic info will be lost on reroute with current setup, can be enhanced
        traffic: 'light',
        trafficSegments: [], 
      }
      setSelectedRoute(newRoute);
      setRoutes(prev => prev.map(r => r.id === newRoute.id ? newRoute : r));
       toast({
        title: "Rerouted",
        description: "You went off-track. A new route has been calculated.",
      });

    } catch (error) {
       console.error('Failed to reroute:', error);
       toast({
        variant: 'destructive',
        title: 'Error Rerouting',
        description: 'Could not calculate a new route.',
      });
    } finally {
        setIsRerouting(false);
    }
  }, [selectedRoute, toast, isRerouting]);

  // Effect to handle automatic rerouting
  useEffect(() => {
    if (isNavigating && userLocation && selectedRoute && !isRerouting) {
        const routePolyline = new google.maps.Polyline({ path: selectedRoute.path });
        const userLatLng = new google.maps.LatLng(userLocation.lat, userLocation.lng);

        if (google.maps.geometry && google.maps.geometry.poly) {
            const isUserOnRoute = google.maps.geometry.poly.isLocationOnEdge(userLatLng, routePolyline, 1e-3); // 1e-3 is tolerance

            if (!isUserOnRoute) {
                // Find the nearest point on the route to the user
                let nearestDistance = Infinity;
                
                // This is a simplification. A proper implementation would find the nearest point on the entire polyline.
                // For performance, we check against a subset of points or use a library.
                // Here, we just calculate distance to the first point as a proxy.
                const distanceToStart = google.maps.geometry.spherical.computeDistanceBetween(userLatLng, new google.maps.LatLng(selectedRoute.path[0]));

                // A more accurate but expensive way to find if user is off-route
                // is to check the distance to the closest edge of the polyline.
                // For this demo, a simple distance check is enough.
                let minDistance = Infinity;
                for (let i = 0; i < selectedRoute.path.length - 1; i++) {
                    const segment = new google.maps.Polyline({
                        path: [selectedRoute.path[i], selectedRoute.path[i+1]]
                    });
                    // This isn't a public API, but shows the intent. isLocationOnEdge is better.
                    // The logic here is simplified. A real app would project the point onto the line segment.
                }

                // Let's use isLocationOnEdge as the primary check and add a distance threshold as a fallback
                if (!google.maps.geometry.poly.isLocationOnEdge(userLatLng, routePolyline, REROUTE_THRESHOLD_METERS * 0.00001)) {
                     console.log("User is off route, rerouting...");
                     handleReroute(userLocation, selectedRoute.destination);
                }
            }
        }
    }
  }, [userLocation, isNavigating, selectedRoute, handleReroute, isRerouting]);

  useEffect(() => {
    setIsClient(true);
    const fetchLocationInfo = async () => {
      try {
        const info = await getRealtimeInfo('Bengaluru');
        setLocationInfo(info);
      } catch (error) {
        console.error('Failed to fetch location info', error);
      }
    };

    fetchLocationInfo();
  }, []);

  const handleFindRoutes = async (
    source: google.maps.places.PlaceResult | null,
    destination: google.maps.places.PlaceResult | null
  ) => {
    if (!source?.geometry?.location || !destination?.geometry?.location) {
      toast({
        variant: 'destructive',
        title: 'Missing information',
        description: 'Please select a valid source and destination.',
      });
      return;
    }

    setIsFindingRoutes(true);
    setRoutes([]);
    setSelectedRoute(null);
    setIsNavigating(false);
    setAccidentInfo({ accidentDetected: false, highlightHospitals: false });

    try {
      const sourceLocation = {
        lat: source.geometry.location.lat(),
        lng: source.geometry.location.lng(),
      };
      const destinationLocation = {
        lat: destination.geometry.location.lat(),
        lng: destination.geometry.location.lng(),
      };

      const foundRoutes = await getRoute({ source: sourceLocation, destination: destinationLocation });

      if (foundRoutes && foundRoutes.length > 0) {
        setRoutes(foundRoutes);
        handleRouteSelect(foundRoutes[0]);
      } else {
        toast({
          variant: 'destructive',
          title: 'No Routes Found',
          description: 'Could not find any routes between the selected locations.',
        });
      }
    } catch (error) {
      console.error('Failed to find routes:', error);
      toast({
        variant: 'destructive',
        title: 'Error Finding Routes',
        description: 'An error occurred while fetching route information.',
      });
    } finally {
      setIsFindingRoutes(false);
    }
  };

  const handleRouteSelect = useCallback(async (route: Route) => {
    if (selectedRoute?.id === route.id) {
       // If re-selecting the same route, start navigation
       if (!isNavigating) {
         setIsNavigating(true);
         toast({ title: "Navigation Started", description: "Live tracking is now active."});
       }
       return;
    };

    setSelectedRoute(route);
    setIsNavigating(true); // Auto-start navigation on new route selection
    toast({ title: "Navigation Started", description: "Live tracking is now active."});

    setIsAiRunning(true);
    setAccidentInfo({ accidentDetected: false, highlightHospitals: false });

    try {
      const routeDescription = `Route from ${route.sourceAddress} to ${route.destinationAddress}. Duration: ${route.duration}, Distance: ${route.distance}, Current Traffic: ${route.traffic}.`;
      const result = await checkRouteForAccident(routeDescription);
      setAccidentInfo(result);

      if (result.accidentDetected) {
        toast({
          variant: 'destructive',
          title: 'Accident Alert!',
          description:
            'A potential accident has been detected on your route. Consider alternative routes and proceed with caution.',
        });
      }
    } catch (error) {
      console.error('AI check failed:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Could not perform AI safety check at this time.',
      });
    } finally {
      setIsAiRunning(false);
    }
  }, [isNavigating, selectedRoute?.id, toast]);

  const hospitalsToShow = accidentInfo.highlightHospitals ? mockHospitals : [];
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

  if (!isClient) {
    return (
      <div className="flex h-screen w-full flex-col">
        <header className="flex h-16 shrink-0 items-center border-b px-4 md:px-6">
          <Skeleton className="h-8 w-36" />
        </header>
        <div className="flex-1 grid grid-cols-1 md:grid-cols-4">
          <div className="col-span-1 border-r p-4 space-y-4">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-12 w-full" />
            <Separator />
            <Skeleton className="h-8 w-40" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
          <div className="md:col-span-3">
            <Skeleton className="h-full w-full" />
          </div>
        </div>
      </div>
    );
  }

  const PageContent = () => (
    <div className="flex h-screen flex-col bg-background text-foreground">
      <Header />
      <main className="flex-1 grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 overflow-hidden">
        <div className="col-span-1 h-full overflow-y-auto">
          <RoutePlanner
            onFindRoutes={handleFindRoutes}
            routes={routes}
            selectedRoute={selectedRoute}
            onRouteSelect={handleRouteSelect}
            isFindingRoutes={isFindingRoutes}
            isAiRunning={isAiRunning}
            accidentDetected={accidentInfo.accidentDetected}
            locationInfo={locationInfo}
            isNavigating={isNavigating}
          />
        </div>
        <div className="col-span-1 md:col-span-2 lg:col-span-3 xl:col-span-4 h-full">
          <MapDisplay
            routes={routes}
            selectedRoute={selectedRoute}
            hospitals={hospitalsToShow}
            userLocation={userLocation}
          />
        </div>
      </main>
    </div>
  );

  if (apiKey && apiKey !== 'YOUR_GOOGLE_MAPS_API_KEY_HERE') {
    return (
      <APIProvider apiKey={apiKey} libraries={['places', 'geometry']}>
        <PageContent />
      </APIProvider>
    );
  }

  return (
    <div className="flex h-full items-center justify-center bg-muted/50 p-4">
      <div className="rounded-lg border bg-card p-6 text-center shadow-lg">
        <h3 className="text-lg font-semibold text-foreground">
          Map Unavailable
        </h3>
        <p className="mt-1 text-muted-foreground">
          Google Maps API Key is not configured correctly.
        </p>
        <p className="mt-4 text-sm text-muted-foreground">
          Please add your{' '}
          <code className="font-mono rounded bg-muted px-1 py-0.5">
            NEXT_PUBLIC_GOOGLE_MAPS_API_KEY
          </code>{' '}
          to the{' '}
          <code className="font-mono rounded bg-muted px-1 py-0.5">
            .env.local
          </code>{' '}
          file.
        </p>
      </div>
    </div>
  );
}
