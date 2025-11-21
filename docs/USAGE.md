# Usage Guide

This document provides examples of how to call the server actions from your client-side code.

## Calling Server Actions from the Client

You can use the standard `fetch` API or any HTTP client library to call the server actions. The actions are exposed as POST endpoints under `/api/flows`.

### 1. Get Initial Route (`getRoute`)

This action retrieves the initial route between a source and a destination.

**Endpoint**: `/api/flows/getRouteFlow`

**Example Request (`fetch`)**:

```javascript
async function fetchInitialRoute(source, destination) {
  try {
    const response = await fetch('/api/flows/getRouteFlow', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        source: { lat: source.lat, lng: source.lng },
        destination: { lat: destination.lat, lng: destination.lng },
      }),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    console.log('Route data:', data);
    // data will contain: { polyline: [...], distance: "...", duration: "..." }
    return data;
  } catch (error) {
    console.error('Error fetching initial route:', error);
  }
}
```

**Example Request (`curl`)**:

```bash
curl -X POST https://your-app-url.com/api/flows/getRouteFlow \
-H "Content-Type: application/json" \
-d '{
  "source": { "lat": 37.7749, "lng": -122.4194 },
  "destination": { "lat": 34.0522, "lng": -118.2437 }
}'
```

### 2. Get a New Route (`reroute`)

This action is used when the user deviates from the original path and a new route is needed from their current location.

**Endpoint**: `/api/flows/rerouteFlow`

**Example Request (`fetch`)**:

```javascript
async function fetchReroute(currentLocation, destination) {
  try {
    const response = await fetch('/api/flows/rerouteFlow', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        currentLocation: { lat: currentLocation.lat, lng: currentLocation.lng },
        destination: { lat: destination.lat, lng: destination.lng },
      }),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    console.log('Reroute data:', data);
    // data will contain: { polyline: [...], distance: "...", duration: "..." }
    return data;
  } catch (error) {
    console.error('Error fetching reroute:', error);
  }
}
```

**Example Request (`curl`)**:

```bash
curl -X POST https://your-app-url.com/api/flows/rerouteFlow \
-H "Content-Type: application/json" \
-d '{
  "currentLocation": { "lat": 37.789, "lng": -122.425 },
  "destination": { "lat": 34.0522, "lng": -118.2437 }
}'
```
