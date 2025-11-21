'use server';
/**
 * @fileOverview A flow for getting a route from the Google Maps Directions API.
 *
 * - getRoute - A function that fetches a route.
 * - GetRouteInput - The input type for the getRoute function.
 * - GetRouteOutput - The return type for the getRoute function.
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

export const GetRouteInputSchema = z.object({
  source: LatLngSchema,
  destination: LatLngSchema,
});
export type GetRouteInput = z.infer<typeof GetRouteInputSchema>;

export const GetRouteOutputSchema = z.object({
  polyline: z.array(LatLngSchema),
  distance: z.string(),
  duration: z.string(),
});
export type GetRouteOutput = z.infer<typeof GetRouteOutputSchema>;

export async function getRoute(input: GetRouteInput): Promise<GetRouteOutput> {
  return getRouteFlow(input);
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
      },
    };

    try {
      const response = await client.directions(request);

      if (response.data.routes.length === 0) {
        throw new Error('No routes found.');
      }

      const route = response.data.routes[0];
      const leg = route.legs[0];

      if (!route.overview_polyline || !leg.distance || !leg.duration) {
        throw new Error('Invalid route data received from Google Maps API.');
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
      console.error('Error fetching directions:', error.response?.data || error.message);
      throw new Error('Failed to get route from Google Maps API.');
    }
  }
);
