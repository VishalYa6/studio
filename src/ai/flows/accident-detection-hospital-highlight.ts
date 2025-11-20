'use server';

/**
 * @fileOverview Detects potential accidents along the route and highlights nearby hospitals.
 *
 * - accidentDetectionAndHospitalHighlight - A function that handles accident detection and hospital highlighting.
 * - AccidentDetectionAndHospitalHighlightInput - The input type for the accidentDetectionAndHospitalHighlight function.
 * - AccidentDetectionAndHospitalHighlightOutput - The return type for the accidentDetectionAndHospitalHighlight function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AccidentDetectionAndHospitalHighlightInputSchema = z.object({
  routeDescription: z
    .string()
    .describe('A description of the route, including traffic data.'),
});
export type AccidentDetectionAndHospitalHighlightInput = z.infer<
  typeof AccidentDetectionAndHospitalHighlightInputSchema
>;

const AccidentDetectionAndHospitalHighlightOutputSchema = z.object({
  accidentDetected: z
    .boolean()
    .describe('Whether an accident is likely to have occurred on the route.'),
  highlightHospitals: z
    .boolean()
    .describe('Whether nearby hospitals should be highlighted.'),
});
export type AccidentDetectionAndHospitalHighlightOutput = z.infer<
  typeof AccidentDetectionAndHospitalHighlightOutputSchema
>;

export async function accidentDetectionAndHospitalHighlight(
  input: AccidentDetectionAndHospitalHighlightInput
): Promise<AccidentDetectionAndHospitalHighlightOutput> {
  return accidentDetectionAndHospitalHighlightFlow(input);
}

const accidentDetectionPrompt = ai.definePrompt({
  name: 'accidentDetectionPrompt',
  input: {schema: AccidentDetectionAndHospitalHighlightInputSchema},
  output: {schema: AccidentDetectionAndHospitalHighlightOutputSchema},
  prompt: `Based on the following route description and traffic data, determine if an accident is likely to have occurred. Also, determine if nearby hospitals should be highlighted.

Route Description and Traffic Data: {{{routeDescription}}}

Consider factors such as sudden stops, significant traffic slowdowns, and reports of accidents in the area.

Return a JSON object indicating whether an accident is detected and whether hospitals should be highlighted.

{
  "accidentDetected": true or false,
  "highlightHospitals": true or false
}`,
});

const accidentDetectionAndHospitalHighlightFlow = ai.defineFlow(
  {
    name: 'accidentDetectionAndHospitalHighlightFlow',
    inputSchema: AccidentDetectionAndHospitalHighlightInputSchema,
    outputSchema: AccidentDetectionAndHospitalHighlightOutputSchema,
  },
  async input => {
    const {output} = await accidentDetectionPrompt(input);
    return output!;
  }
);
