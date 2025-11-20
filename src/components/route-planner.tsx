'use client';

import type { Route } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Clock,
  Milestone,
  Siren,
  TrafficCone,
  LoaderCircle,
  MapPin,
  Search,
} from 'lucide-react';
import { Skeleton } from './ui/skeleton';
import { cn } from '@/lib/utils';
import React, { useEffect, useRef, useState } from 'react';
import { useMap } from '@vis.gl/react-google-maps';

type RoutePlannerProps = {
  routes: Route[];
  selectedRoute: Route | null;
  onRouteSelect: (route: Route) => void;
  onFindRoutes: () => void;
  isFindingRoutes: boolean;
  isAiRunning: boolean;
  accidentDetected: boolean;
  setSource: (place: google.maps.places.PlaceResult | null) => void;
  setDestination: (place: google.maps.places.PlaceResult | null) => void;
  sourceAddress: string;
  setSourceAddress: (address: string) => void;
  destinationAddress: string;
  setDestinationAddress: (address: string) => void;
};

function LocationInput({
  label,
  onPlaceSelect,
  address,
  setAddress
}: {
  label: string;
  onPlaceSelect: (place: google.maps.places.PlaceResult | null) => void;
  address: string;
  setAddress: (address: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const map = useMap();
  const [inputValue, setInputValue] = useState(address);

  // When the parent `address` prop changes, update our local `inputValue`.
  useEffect(() => {
    setInputValue(address);
  }, [address]);

  useEffect(() => {
    if (!map || !inputRef.current) return;

    const autocomplete = new google.maps.places.Autocomplete(inputRef.current, {
      fields: ['geometry', 'name', 'formatted_address'],
    });

    const placeChangedListener = autocomplete.addListener('place_changed', () => {
      const place = autocomplete.getPlace();
      onPlaceSelect(place);
      const newAddress = place.formatted_address || place.name || '';
      setInputValue(newAddress); // Update local state
      setAddress(newAddress); // Update parent state
    });
    
    return () => {
      google.maps.event.removeListener(placeChangedListener);
    }

  }, [map, onPlaceSelect, setAddress]);
  
  // Handles user typing in the input field.
  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    setInputValue(value); // Update local state for immediate feedback
    setAddress(value);   // Update parent state
  };


  return (
    <div className="grid gap-2">
      <Label htmlFor={label.toLowerCase()}>{label}</Label>
      <Input
        id={label.toLowerCase()}
        ref={inputRef}
        value={inputValue}
        onChange={handleInputChange}
        placeholder="Enter a location"
      />
    </div>
  );
}


export function RoutePlanner({
  routes,
  selectedRoute,
  onRouteSelect,
  onFindRoutes,
  isFindingRoutes,
  isAiRunning,
  accidentDetected,
  setSource,
  setDestination,
  sourceAddress,
  setSourceAddress,
  destinationAddress,
  setDestinationAddress
}: RoutePlannerProps) {
  return (
    <div className="flex h-full flex-col border-r bg-card">
      <CardHeader>
        <CardTitle>Plan Your Route</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <LocationInput
          label="Source"
          onPlaceSelect={setSource}
          address={sourceAddress}
          setAddress={setSourceAddress}
        />
        <LocationInput
          label="Destination"
          onPlaceSelect={setDestination}
          address={destinationAddress}
          setAddress={setDestinationAddress}
        />
        <Button onClick={onFindRoutes} disabled={isFindingRoutes}>
          {isFindingRoutes && <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />}
          {isFindingRoutes ? 'Finding Routes...' : <> <Search className="mr-2"/> Find Routes</>}
        </Button>
      </CardContent>
      <Separator />
      <ScrollArea className="flex-1">
        <div className="p-4">
          <h3 className="mb-4 text-lg font-semibold">Suggested Routes</h3>
          {isFindingRoutes ? (
            <div className="space-y-4">
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
            </div>
          ) : routes.length > 0 ? (
            <div className="space-y-3">
              {routes.map((route) => (
                <Card
                  key={route.id}
                  className={cn(
                    'cursor-pointer transition-all hover:shadow-md',
                    selectedRoute?.id === route.id
                      ? 'border-primary ring-2 ring-primary'
                      : 'border-border'
                  )}
                  onClick={() => onRouteSelect(route)}
                >
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start">
                      <h4 className="font-semibold">{route.name}</h4>
                      {isAiRunning && selectedRoute?.id === route.id && (
                        <LoaderCircle className="h-5 w-5 animate-spin text-primary" />
                      )}
                      {accidentDetected && selectedRoute?.id === route.id && !isAiRunning && (
                        <div className="flex items-center gap-1 rounded-full bg-destructive/10 px-2 py-1 text-xs text-destructive">
                           <Siren className="h-4 w-4" />
                           <span>Alert</span>
                        </div>
                      )}
                    </div>
                    <div className="mt-2 space-y-2 text-sm text-muted-foreground">
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4" />
                        <span>{route.duration}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Milestone className="h-4 w-4" />
                        <span>{route.distance}</span>
                      </div>
                      <div className="flex items-center gap-2 capitalize">
                        <TrafficCone
                          className={cn(
                            'h-4 w-4',
                            route.traffic === 'heavy' && 'text-destructive',
                            route.traffic === 'moderate' && 'text-yellow-500'
                          )}
                        />
                        <span>{route.traffic} Traffic</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-muted bg-muted/50 p-8 text-center">
              <MapPin className="h-12 w-12 text-muted-foreground" />
              <p className="mt-4 text-sm text-muted-foreground">
                Your routes will appear here.
              </p>
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
