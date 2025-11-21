export type Location = {
  lat: number;
  lng: number;
};

export type TrafficSegment = {
  path: Location[];
  speed: string; // e.g., 'NORMAL', 'SLOW', 'TRAFFIC_JAM'
};

export type Route = {
  id: string;
  name: string;
  source: Location;
  destination: Location;
  sourceAddress: string;
  destinationAddress: string;
  path: Location[];
  duration: string;
  distance: string;
  traffic: 'light' | 'moderate' | 'heavy';
  trafficSegments: TrafficSegment[];
};

export type Hospital = {
  name: string;
  location: Location;
};

export type LocationInfo = {
  aqi: number;
  weather: string;
  traffic: string;
};

export type Message = {
  id: string;
  role: 'user' | 'bot';
  content: string;
};
