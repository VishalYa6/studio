'use server';

/**
 * @fileOverview A chatbot for answering questions about traffic and routes.
 *
 * - getTrafficChatResponse - A function that returns a response from the chatbot.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';

const TrafficChatInputSchema = z.object({
  query: z.string().describe('The user\'s question about traffic or the route.'),
  routeContext: z.string().describe('A summary of the current route, including source, destination, duration, and traffic conditions.'),
});

const TrafficChatOutputSchema = z.object({
  response: z.string().describe('The chatbot\'s answer to the user\'s question.'),
});

export async function getTrafficChatResponse(
  input: z.infer<typeof TrafficChatInputSchema>
): Promise<z.infer<typeof TrafficChatOutputSchema>> {
  return trafficChatFlow(input);
}

const trafficChatPrompt = ai.definePrompt({
  name: 'trafficChatPrompt',
  input: { schema: TrafficChatInputSchema },
  output: { schema: TrafficChatOutputSchema },
  prompt: `You are a helpful and friendly traffic assistant. Your expertise is in real-time road conditions, route planning, and points of interest.

Based on the current route context, answer the user's question concisely.

Current Route Context: {{{routeContext}}}

User's Question: {{{query}}}

Provide a direct and helpful answer.`,
});

const trafficChatFlow = ai.defineFlow(
  {
    name: 'trafficChatFlow',
    inputSchema: TrafficChatInputSchema,
    outputSchema: TrafficChatOutputSchema,
  },
  async (input) => {
    const { output } = await trafficChatPrompt(input);
    return output!;
  }
);
