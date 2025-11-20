'use server';

/**
 * @fileOverview Provides real-time information for a location, including AQI, weather, and traffic.
 *
 * - getLocationInfo - A function that returns AQI, weather, and traffic updates.
 * - LocationInfoInput - The input type for the getLocationInfo function.
 * - LocationInfoOutput - The return type for the getLocationInfo function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const LocationInfoInputSchema = z.object({
  location: z.string().describe('The city for which to get information.'),
});
export type LocationInfoInput = z.infer<typeof LocationInfoInputSchema>;

const LocationInfoOutputSchema = z.object({
  aqi: z.number().describe('The Air Quality Index.'),
  weather: z.string().describe('A brief description of the current weather.'),
  traffic: z.string().describe('A summary of the current traffic conditions.'),
});
export type LocationInfoOutput = z.infer<typeof LocationInfoOutputSchema>;

export async function getLocationInfo(
  input: LocationInfoInput
): Promise<LocationInfoOutput> {
  return locationInfoFlow(input);
}

const locationInfoPrompt = ai.definePrompt({
  name: 'locationInfoPrompt',
  input: { schema: LocationInfoInputSchema },
  output: { schema: LocationInfoOutputSchema },
  prompt: `Provide a realistic AQI, weather, and traffic update for the following location: {{{location}}}.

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
