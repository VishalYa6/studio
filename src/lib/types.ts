export type Location = {
  lat: number;
  lng: number;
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
