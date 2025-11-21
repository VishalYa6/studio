'use server';
/**
 * @fileOverview A flow for getting a route from the Google Maps Directions API.
 *
 * - getRoute - A function that fetches a route.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import {
  Client,
  DirectionsRequest,
  TravelMode,
  TrafficModel,
  UnitSystem,
} from '@googlemaps/google-maps-services-js';
import * as polyline from 'polyline';
import { LatLng } from '@/lib/types';

const LatLngSchema = z.object({
  lat: z.number(),
  lng: z.number(),
});

const GetRouteInputSchema = z.object({
  source: LatLngSchema,
  destination: LatLngSchema,
});

const TrafficSegmentSchema = z.object({
  path: z.array(LatLngSchema),
  speed: z.string(),
});

const RouteSchema = z.object({
  id: z.string(),
  name: z.string(),
  source: LatLngSchema,
  destination: LatLngSchema,
  sourceAddress: z.string(),
  destinationAddress: z.string(),
  path: z.array(LatLngSchema),
  duration: z.string(),
  distance: z.string(),
  traffic: z.enum(['light', 'moderate', 'heavy']),
  trafficSegments: z.array(TrafficSegmentSchema),
});

const GetRouteOutputSchema = z.array(RouteSchema);

export async function getRoute(
  input: z.infer<typeof GetRouteInputSchema>
): Promise<z.infer<typeof GetRouteOutputSchema>> {
  return getRouteFlow(input);
}

// Helper to classify traffic
const classifyTraffic = (durationInTraffic: number, duration: number): 'light' | 'moderate' | 'heavy' => {
  const ratio = durationInTraffic / duration;
  if (ratio < 1.2) return 'light';
  if (ratio < 1.6) return 'moderate';
  return 'heavy';
}

const getRouteFlow = ai.defineFlow(
  {
    name: 'getRouteFlow',
    inputSchema: GetRouteInputSchema,
    outputSchema: GetRouteOutputSchema,
  },
  async (input) => {
    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
    if (!apiKey) {
      throw new Error('Google Maps API key is not configured.');
    }

    const client = new Client({});

    const request: DirectionsRequest = {
      params: {
        origin: input.source,
        destination: input.destination,
        mode: TravelMode.driving,
        key: apiKey,
        alternatives: true,
        units: UnitSystem.metric,
        departure_time: 'now',
        traffic_model: TrafficModel.best_guess
      },
    };

    try {
      const response = await client.directions(request);

      if (response.data.routes.length === 0) {
        throw new Error('No routes found.');
      }
      
      const routes = response.data.routes.map((route, index) => {
        const leg = route.legs[0];
        if (!route.overview_polyline || !leg.distance || !leg.duration || !leg.start_address || !leg.end_address) {
          throw new Error('Invalid route data received from Google Maps API.');
        }

        const trafficSegments: { path: LatLng[], speed: string }[] = [];
        let overallTraffic: 'light' | 'moderate' | 'heavy' = 'light';
        
        if (leg.duration_in_traffic) {
          overallTraffic = classifyTraffic(leg.duration_in_traffic.value, leg.duration.value);

          leg.steps.forEach(step => {
              const path = polyline.decode(step.polyline.points).map(([lat, lng]) => ({ lat, lng }));
              // Fallback to NORMAL speed if traffic data is unavailable for a step
              const speed = step.traffic_speed_entry?.speed || 'NORMAL';
              trafficSegments.push({ path, speed });
          });
        }
        
        const decodedPolyline = polyline
          .decode(route.overview_polyline.points)
          .map(([lat, lng]) => ({ lat, lng }));
        
        return {
          id: `route-${index}`,
          name: route.summary || `Route ${index + 1}`,
          source: leg.start_location,
          destination: leg.end_location,
          sourceAddress: leg.start_address,
          destinationAddress: leg.end_address,
          path: decodedPolyline,
          distance: leg.distance.text,
          duration: leg.duration_in_traffic ? leg.duration_in_traffic.text : leg.duration.text,
          traffic: overallTraffic,
          trafficSegments: trafficSegments,
        };
      });

      return routes;

    } catch (error: any) {
      console.error('Error fetching directions:', error.response?.data || error.message);
      throw new Error('Failed to get route from Google Maps API.');
    }
  }
);
