'use client';

import { useState, useMemo, useEffect } from 'react';
import type { Route, LocationInfo } from '@/lib/types';
import { mockRoutes, mockHospitals } from '@/lib/data';
import { Header } from '@/components/header';
import { RoutePlanner } from '@/components/route-planner';
import { MapDisplay } from '@/components/map-display';
import { APIProvider } from '@vis.gl/react-google-maps';
import { checkRouteForAccident, getRealtimeInfo } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';

type AccidentInfo = {
  accidentDetected: boolean;
  highlightHospitals: boolean;
};

export default function ClientPage() {
  const [routes, setRoutes] = useState<Route[]>([]);
  const [selectedRoute, setSelectedRoute] = useState<Route | null>(null);
  const [accidentInfo, setAccidentInfo] = useState<AccidentInfo>({
    accidentDetected: false,
    highlightHospitals: false,
  });
  const [locationInfo, setLocationInfo] = useState<LocationInfo | null>(null);
  const [isFindingRoutes, setIsFindingRoutes] = useState(false);
  const [isAiRunning, setIsAiRunning] = useState(false);
  const [isClient, setIsClient] = useState(false);
  const { toast } = useToast();
  const [source, setSource] = useState<google.maps.places.PlaceResult | null>(
    null
  );
  const [destination, setDestination] =
    useState<google.maps.places.PlaceResult | null>(null);
  const [sourceAddress, setSourceAddress] = useState('');
  const [destinationAddress, setDestinationAddress] = useState('');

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

  const handleFindRoutes = () => {
    if (!source || !destination) {
      toast({
        variant: 'destructive',
        title: 'Missing information',
        description: 'Please select a source and destination.',
      });
      return;
    }

    setIsFindingRoutes(true);
    setRoutes([]);
    setSelectedRoute(null);
    setAccidentInfo({ accidentDetected: false, highlightHospitals: false });

    // Simulate API call to fetch routes
    setTimeout(() => {
      const sourceLocation = {
        lat: source.geometry?.location?.lat() || 0,
        lng: source.geometry?.location?.lng() || 0,
      };
      const destinationLocation = {
        lat: destination.geometry?.location?.lat() || 0,
        lng: destination.geometry?.location?.lng() || 0,
      };
      
      const currentSourceAddress = source.formatted_address || source.name || '';
      const currentDestinationAddress = destination.formatted_address || destination.name || '';


      const updatedRoutes = mockRoutes.map(route => ({
        ...route,
        source: sourceLocation,
        destination: destinationLocation,
        sourceAddress: currentSourceAddress,
        destinationAddress:
        currentDestinationAddress,
        // Make the path a direct line for simplicity
        path: [sourceLocation, destinationLocation],
      }));

      setRoutes(updatedRoutes);
      // Automatically select the first route
      if (updatedRoutes.length > 0) {
        handleRouteSelect(updatedRoutes[0]);
      }
      setIsFindingRoutes(false);
    }, 1500);
  };

  const handleRouteSelect = async (route: Route) => {
    if (selectedRoute?.id === route.id) return;

    setSelectedRoute(route);
    setIsAiRunning(true);
    setAccidentInfo({ accidentDetected: false, highlightHospitals: false }); // Reset previous info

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
  };

  const hospitalsToShow = useMemo(() => {
    return accidentInfo.highlightHospitals ? mockHospitals : [];
  }, [accidentInfo.highlightHospitals]);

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
            routes={routes}
            selectedRoute={selectedRoute}
            onRouteSelect={handleRouteSelect}
            onFindRoutes={handleFindRoutes}
            isFindingRoutes={isFindingRoutes}
            isAiRunning={isAiRunning}
            accidentDetected={accidentInfo.accidentDetected}
            setSource={setSource}
            setDestination={setDestination}
            locationInfo={locationInfo}
            setSourceAddress={setSourceAddress}
            setDestinationAddress={setDestinationAddress}
          />
        </div>
        <div className="col-span-1 md:col-span-2 lg:col-span-3 xl:col-span-4 h-full">
          <MapDisplay
            routes={routes}
            selectedRoute={selectedRoute}
            hospitals={hospitalsToShow}
          />
        </div>
      </main>
    </div>
  );

  if (apiKey && apiKey !== 'YOUR_GOOGLE_MAPS_API_KEY_HERE') {
    return (
      <APIProvider apiKey={apiKey} libraries={['places']}>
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
