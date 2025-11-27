'use client';

import type { Route, LocationInfo } from '@/lib/types';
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
  Wind,
  Cloud,
  CircleGauge,
  Navigation,
} from 'lucide-react';
import { Skeleton } from './ui/skeleton';
import { cn } from '@/lib/utils';
import React, { useEffect, useRef, useState } from 'react';
import { useMap } from '@vis.gl/react-google-maps';
import { TrafficChatbot } from './traffic-chatbot';

type LocationInputProps = {
  label: string;
  onPlaceSelect: (place: google.maps.places.PlaceResult | null) => void;
  value?: string;
  disabled?: boolean;
};

function LocationInput({ label, onPlaceSelect, value, disabled }: LocationInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [inputValue, setInputValue] = useState(value || '');
  const map = useMap();
  const autocompleteRef = useRef<google.maps.places.Autocomplete | null>(null);

  useEffect(() => {
    if (value) {
      setInputValue(value);
    }
  }, [value]);

  useEffect(() => {
    if (!map || !inputRef.current || disabled) return;

    if (!autocompleteRef.current) {
      autocompleteRef.current = new google.maps.places.Autocomplete(
        inputRef.current,
        {
          fields: ['geometry', 'name', 'formatted_address'],
        }
      );

      autocompleteRef.current.addListener('place_changed', () => {
        const place = autocompleteRef.current?.getPlace();
        if (place) {
          onPlaceSelect(place);
          setInputValue(place.formatted_address || place.name || '');
        }
      });
    }
  }, [map, onPlaceSelect, disabled]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value);
    if (!e.target.value) {
        onPlaceSelect(null);
    }
  }

  return (
    <div className="grid gap-2">
      <Label htmlFor={label.toLowerCase()}>{label}</Label>
      <Input
        id={label.toLowerCase()}
        ref={inputRef}
        value={inputValue}
        onChange={handleInputChange}
        placeholder={disabled ? "" : "Enter a location"}
        disabled={disabled}
        className={cn(disabled && "font-medium")}
      />
    </div>
  );
}


type RoutePlannerProps = {
  routes: Route[];
  selectedRoute: Route | null;
  onRouteSelect: (route: Route) => void;
  onFindRoutes: (destination: google.maps.places.PlaceResult | null) => void;
  isFindingRoutes: boolean;
  isAiRunning: boolean;
  accidentDetected: boolean;
  locationInfo: LocationInfo | null;
  isNavigating: boolean;
  sourceAddress: string;
  onSourceSelect: (place: google.maps.places.PlaceResult | null) => void;
};


export function RoutePlanner({
  routes,
  selectedRoute,
  onRouteSelect,
  onFindRoutes,
  isFindingRoutes,
  isAiRunning,
  accidentDetected,
  locationInfo,
  isNavigating,
  sourceAddress,
  onSourceSelect,
}: RoutePlannerProps) {
  const [localDestination, setLocalDestination] = useState<google.maps.places.PlaceResult | null>(null);

  return (
    <div className="flex h-full flex-col border-r bg-card">
      <CardHeader>
        <CardTitle>Plan Your Route</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <LocationInput
            label="Source"
            value={sourceAddress}
            onPlaceSelect={onSourceSelect}
        />
        <LocationInput
          label="Destination"
          onPlaceSelect={setLocalDestination}
          value={selectedRoute?.destinationAddress}
        />
        <Button onClick={() => onFindRoutes(localDestination)} disabled={isFindingRoutes}>
          {isFindingRoutes && (
            <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
          )}
          {isFindingRoutes ? (
            'Finding Routes...'
          ) : (
            <>
              {' '}
              <Search className="mr-2" /> Find Routes
            </>
          )}
        </Button>
      </CardContent>
      <Separator />
      <ScrollArea className="flex-1">
        <div className="p-4 space-y-4">
          <div>
            <h3 className="mb-4 text-lg font-semibold">
              Bengaluru Traffic & Weather
            </h3>
            {locationInfo ? (
              <Card>
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-center gap-2 text-sm">
                    <Wind className="h-4 w-4 text-muted-foreground" />
                    <span className="font-semibold">AQI:</span>
                    <span>{locationInfo.aqi}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Cloud className="h-4 w-4 text-muted-foreground" />
                    <span className="font-semibold">Weather:</span>
                    <span>{locationInfo.weather}</span>
                  </div>
                  <div className="flex items-start gap-2 text-sm">
                    <CircleGauge className="h-4 w-4 text-muted-foreground mt-0.5" />
                    <div className='flex-1'>
                     <span className="font-semibold">Traffic:</span>
                     <p className='text-muted-foreground leading-snug'>{locationInfo.traffic}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Skeleton className="h-28 w-full" />
            )}
          </div>

          <Separator />
          
          <div>
             <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">Suggested Routes</h3>
                {isNavigating && (
                  <div className="flex items-center gap-2 text-sm text-primary font-medium">
                    <Navigation className="h-4 w-4 animate-pulse" />
                    <span>Navigating...</span>
                  </div>
                )}
            </div>

            {isFindingRoutes ? (
              <div className="space-y-4">
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-24 w-full" />
              </div>
            ) : routes.length > 0 ? (
              <div className="space-y-3">
                {routes.map(route => (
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
                        {accidentDetected &&
                          selectedRoute?.id === route.id &&
                          !isAiRunning && (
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
          {selectedRoute && (
            <>
              <Separator />
              <TrafficChatbot selectedRoute={selectedRoute} />
            </>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
