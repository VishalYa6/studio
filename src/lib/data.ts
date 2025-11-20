import type { Route, Hospital } from './types';

export const mockRoutes: Route[] = [
  {
    id: 'route-1',
    name: 'Fastest Route',
    source: { lat: 37.7749, lng: -122.4194 },
    destination: { lat: 37.8074, lng: -122.4175 },
    sourceAddress: 'SF City Hall, San Francisco',
    destinationAddress: "Fisherman's Wharf, San Francisco",
    path: [
      { lat: 37.7749, lng: -122.4194 },
      { lat: 37.78, lng: -122.41 },
      { lat: 37.79, lng: -122.415 },
      { lat: 37.8074, lng: -122.4175 },
    ],
    duration: '20 min',
    distance: '3.5 mi',
    traffic: 'moderate',
  },
  {
    id: 'route-2',
    name: 'Scenic Route',
    source: { lat: 37.7749, lng: -122.4194 },
    destination: { lat: 37.8074, lng: -122.4175 },
    sourceAddress: 'SF City Hall, San Francisco',
    destinationAddress: "Fisherman's Wharf, San Francisco",
    path: [
      { lat: 37.7749, lng: -122.4194 },
      { lat: 37.77, lng: -122.43 },
      { lat: 37.78, lng: -122.44 },
      { lat: 37.80, lng: -122.42 },
      { lat: 37.8074, lng: -122.4175 },
    ],
    duration: '35 min',
    distance: '5.2 mi',
    traffic: 'light',
  },
  {
    id: 'route-3',
    name: 'Avoid Highways',
    source: { lat: 37.7749, lng: -122.4194 },
    destination: { lat: 37.8074, lng: -122.4175 },
    sourceAddress: 'SF City Hall, San Francisco',
    destinationAddress: "Fisherman's Wharf, San Francisco",
    path: [
      { lat: 37.7749, lng: -122.4194 },
      { lat: 37.785, lng: -122.425 },
      { lat: 37.795, lng: -122.42 },
      { lat: 37.8074, lng: -122.4175 },
    ],
    duration: '28 min',
    distance: '4.1 mi',
    traffic: 'heavy',
  },
];

export const mockHospitals: Hospital[] = [
  { name: 'Zuckerberg San Francisco General', location: { lat: 37.7554, lng: -122.4044 } },
  { name: 'UCSF Medical Center', location: { lat: 37.7634, lng: -122.4578 } },
  { name: 'Saint Francis Memorial Hospital', location: { lat: 37.7872, lng: -122.4211 } },
  { name: 'Kaiser Permanente San Francisco', location: { lat: 37.788, lng: -122.4418 } },
];
