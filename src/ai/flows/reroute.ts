'use server';
/**
 * @fileOverview A flow for getting a new route if the user goes off-track.
 *
 * - reroute - A function that fetches a new route.
 * - RerouteInput - The input type for the reroute function.
 * - RerouteOutput - The return type for the reroute function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import {
  Client,
  DirectionsRequest,
  TravelMode,
} from '@googlemaps/google-maps-services-js';
import * as polyline from 'polyline';

const LatLngSchema = z.object({
  lat: z.number(),
  lng: z.number(),
});

export const RerouteInputSchema = z.object({
  currentLocation: LatLngSchema,
  destination: LatLngSchema,
});
export type RerouteInput = z.infer<typeof RerouteInputSchema>;

export const RerouteOutputSchema = z.object({
  polyline: z.array(LatLngSchema),
  distance: z.string(),
  duration: z.string(),
});
export type RerouteOutput = z.infer<typeof RerouteOutputSchema>;

export async function reroute(input: RerouteInput): Promise<RerouteOutput> {
  return rerouteFlow(input);
}

const rerouteFlow = ai.defineFlow(
  {
    name: 'rerouteFlow',
    inputSchema: RerouteInputSchema,
    outputSchema: RerouteOutputSchema,
  },
  async (input) => {
    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
    if (!apiKey) {
      throw new Error('Google Maps API key is not configured.');
    }

    const client = new Client({});

    const request: DirectionsRequest = {
      params: {
        origin: input.currentLocation,
        destination: input.destination,
        mode: TravelMode.driving,
        key: apiKey,
      },
    };

    try {
      const response = await client.directions(request);

      if (response.data.routes.length === 0) {
        throw new Error('No routes found for rerouting.');
      }

      const route = response.data.routes[0];
      const leg = route.legs[0];
      
      if (!route.overview_polyline || !leg.distance || !leg.duration) {
        throw new Error('Invalid route data received from Google Maps API for rerouting.');
      }

      const decodedPolyline = polyline
        .decode(route.overview_polyline.points)
        .map(([lat, lng]) => ({ lat, lng }));

      return {
        polyline: decodedPolyline,
        distance: leg.distance.text,
        duration: leg.duration.text,
      };
    } catch (error: any) {
      console.error('Error fetching reroute directions:', error.response?.data || error.message);
      throw new Error('Failed to get reroute from Google Maps API.');
    }
  }
);
