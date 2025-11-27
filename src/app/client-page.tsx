'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import type { Route, LocationInfo, Location } from '@/lib/types';
import { mockHospitals } from '@/lib/data';
import { Header } from '@/components/header';
import { RoutePlanner } from '@/components/route-planner';
import { MapDisplay } from '@/components/map-display';
import { APIProvider, useMapsLibrary } from '@vis.gl/react-google-maps';
import { checkRouteForAccident, getRealtimeInfo, getRoute, reroute } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';

type AccidentInfo = {
  accidentDetected: boolean;
  highlightHospitals: boolean;
};

// Threshold for how far the user can be from the route before rerouting (in meters)
const REROUTE_THRESHOLD_METERS = 20000;


export default function ClientPage() {
  const [routes, setRoutes] = useState<Route[]>([]);
  const [selectedRoute, setSelectedRoute] = useState<Route | null>(null);
  const [userLocation, setUserLocation] = useState<Location | null>(null);
  const [sourceLocation, setSourceLocation] = useState<Location | null>(null);
  const [userAddress, setUserAddress] = useState('Fetching address...');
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
  
  const geocodingApi = useMapsLibrary('geocoding');


  const getAddressFromLocation = useCallback((location: Location) => {
    if (!geocodingApi) {
      console.log('Geocoding API not ready yet.');
      return;
    }
  
    const geocoder = new geocodingApi.Geocoder();
    geocoder.geocode({ location }, (results, status) => {
      if (status === 'OK' && results?.[0]) {
        const addressResult = results[0];
        
        const postalCodeComponent = addressResult.address_components.find(
          (comp) => comp.types.includes('postal_code')
        );
        const postalCode = postalCodeComponent?.short_name;
  
        let fullAddress = addressResult.formatted_address;
        if (postalCode && !fullAddress.includes(postalCode)) {
           const addressParts = fullAddress.split(',');
            if (addressParts.length > 2) {
                addressParts.splice(addressParts.length - 1, 0, ` ${postalCode}`);
                fullAddress = addressParts.join(',');
            } else {
                fullAddress = `${fullAddress} (${postalCode})`;
            }
        }
        
        setUserAddress(fullAddress);
      } else {
        console.error('Geocoder failed due to: ' + status);
        setUserAddress('Could not determine address');
      }
    });
  }, [geocodingApi]);
  
  // Get user's initial position & fetch city-wide info
  useEffect(() => {
    setIsClient(true);
    
    // Fetch initial location info for the city
    const fetchLocationInfo = async () => {
      try {
        const info = await getRealtimeInfo('Bengaluru');
        setLocationInfo(info);
      } catch (error) {
        console.error('Failed to fetch location info', error);
      }
    };
    fetchLocationInfo();
    
    // Get user's initial GPS location
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const location: Location = {
              lat: position.coords.latitude,
              lng: position.coords.longitude,
          };
          setUserLocation(location);
        },
        (error) => {
          setUserAddress("Could not fetch location");
          toast({
            variant: "destructive",
            title: "Location Needed",
            description: "Please enable location services to use your live location as the source.",
          });
        }
      );
    } else {
        setUserAddress("Geolocation not supported");
    }

  }, [toast]);
  

  useEffect(() => {
    if (userLocation && geocodingApi) {
      getAddressFromLocation(userLocation);
      if (!sourceLocation) {
        setSourceLocation(userLocation);
      }
    }
  }, [userLocation, geocodingApi, getAddressFromLocation, sourceLocation]);


  // Effect to handle live geolocation watching during navigation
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
          getAddressFromLocation(newLocation); 
        },
        (error) => {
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
  }, [isNavigating, toast, getAddressFromLocation]);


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
        sourceAddress: userAddress, // Use the latest address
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
  }, [selectedRoute, toast, isRerouting, userAddress]);

  // Effect to handle automatic rerouting
  useEffect(() => {
    if (isNavigating && userLocation && selectedRoute && !isRerouting) {
        if (window.google && window.google.maps && window.google.maps.geometry && window.google.maps.geometry.poly) {
            const routePolyline = new google.maps.Polyline({ path: selectedRoute.path });
            const userLatLng = new google.maps.LatLng(userLocation.lat, userLocation.lng);

            const isUserOnRoute = window.google.maps.geometry.poly.isLocationOnEdge(
                userLatLng,
                routePolyline,
                REROUTE_THRESHOLD_METERS / 100000 
            );

            if (!isUserOnRoute) {
                 console.log("User is off route, rerouting...");
                 handleReroute(userLocation, selectedRoute.destination);
            }
        }
    }
  }, [userLocation, isNavigating, selectedRoute, handleReroute, isRerouting]);


  const handleFindRoutes = async (
    destination: google.maps.places.PlaceResult | null
  ) => {
    const startLocation = sourceLocation || userLocation;
    if (!startLocation) {
       toast({
        variant: 'destructive',
        title: 'Location not available',
        description: 'Could not determine your current location. Please ensure location services are enabled.',
      });
      return;
    }

    if (!destination?.geometry?.location) {
      toast({
        variant: 'destructive',
        title: 'Missing information',
        description: 'Please select a valid destination.',
      });
      return;
    }

    setIsFindingRoutes(true);
    setRoutes([]);
    setSelectedRoute(null);
    setIsNavigating(false);
    setAccidentInfo({ accidentDetected: false, highlightHospitals: false });

    try {
      const destinationLocation = {
        lat: destination.geometry.location.lat(),
        lng: destination.geometry.location.lng(),
      };

      const foundRoutes = await getRoute({ source: startLocation, destination: destinationLocation });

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
    // If the same route is selected, just toggle navigation state
    if (selectedRoute?.id === route.id) {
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

  const handleSourceSelect = (place: google.maps.places.PlaceResult | null) => {
    if (place?.geometry?.location) {
      const newSourceLocation = {
        lat: place.geometry.location.lat(),
        lng: place.geometry.location.lng(),
      };
      setSourceLocation(newSourceLocation);
      setUserAddress(place.formatted_address || place.name || 'Selected location');
    }
  };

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
            sourceAddress={userAddress}
            onSourceSelect={handleSourceSelect}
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
      <APIProvider apiKey={apiKey} libraries={['places', 'geometry', 'geocoding']}>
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
            .env
          </code>{' '}
          file.
        </p>
      </div>
    </div>
  );
}
