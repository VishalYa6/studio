'use client';

import { AdvancedMarker } from '@vis.gl/react-google-maps';
import type { Location } from '@/lib/types';
import { Car } from 'lucide-react';

export const UserMarker = ({ position }: { position: Location }) => {
  return (
    <AdvancedMarker position={position}>
      <div className="relative">
        <Car className="h-8 w-8 text-blue-600 drop-shadow-lg" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-8 w-8 bg-blue-500 rounded-full animate-pulse opacity-25"></div>
      </div>
    </AdvancedMarker>
  );
};
