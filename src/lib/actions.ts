'use server';

import { accidentDetectionAndHospitalHighlight } from '@/ai/flows/accident-detection-hospital-highlight';

export async function checkRouteForAccident(routeDescription: string) {
  try {
    const result = await accidentDetectionAndHospitalHighlight({ routeDescription });
    return result;
  } catch (error) {
    console.error('Error in GenAI flow:', error);
    // In case of an error, we don't want to block the user, so we return a default safe state.
    return { accidentDetected: false, highlightHospitals: false };
  }
}
