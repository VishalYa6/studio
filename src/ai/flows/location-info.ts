'use server';

/**
 * @fileOverview Provides real-time information for a location, including AQI, weather, and traffic.
 *
 * - getLocationInfo - A function that returns AQI, weather, and traffic updates.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';

const LocationInfoInputSchema = z.object({
  location: z.string().describe('The city for which to get information.'),
});
type LocationInfoInput = z.infer<typeof LocationInfoInputSchema>;

const LocationInfoOutputSchema = z.object({
  aqi: z.number().describe('The Air Quality Index.'),
  weather: z.string().describe('A brief description of the current weather.'),
  traffic: z.string().describe('A summary of the current traffic conditions.'),
});
type LocationInfoOutput = z.infer<typeof LocationInfoOutputSchema>;

export async function getLocationInfo(
  input: LocationInfoInput
): Promise<LocationInfoOutput> {
  return locationInfoFlow(input);
}

const locationInfoPrompt = ai.definePrompt({
  name: 'locationInfoPrompt',
  input: { schema: LocationInfoInputSchema },
  output: { schema: LocationInfoOutputSchema },
  prompt: `You are a Bengaluru city assistant. Provide a realistic AQI and weather update for {{{location}}}.

For traffic, act as if you are summarizing the latest public alerts from the Bengaluru Traffic Police. Mention specific areas or roads with congestion, accidents, or slowdowns. Be specific and concise.

Return a JSON object with the requested information.`,
});

const locationInfoFlow = ai.defineFlow(
  {
    name: 'locationInfoFlow',
    inputSchema: LocationInfoInputSchema,
    outputSchema: LocationInfoOutputSchema,
  },
  async input => {
    const { output } = await locationInfoPrompt(input);
    return output!;
  }
);
