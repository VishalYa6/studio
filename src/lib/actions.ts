'use server';

import { accidentDetectionAndHospitalHighlight } from '@/ai/flows/accident-detection-hospital-highlight';
import { getLocationInfo } from '@/ai/flows/location-info';
import { getRoute } from '@/ai/flows/get-route';
import { reroute } from '@/ai/flows/reroute';
import { getTrafficChatResponse } from '@/ai/flows/traffic-chat';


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


export async function getRealtimeInfo(location: string) {
  try {
    const result = await getLocationInfo({ location });
    return result;
  } catch (error) {
    console.error('Error in GenAI flow:', error);
    // Return a default or null state in case of an error
    return null;
  }
}

export { getRoute, reroute, getTrafficChatResponse };
