"use client";

import { AdvancedMarker } from "@vis.gl/react-google-maps";
import type { Location } from "@/lib/types";

export const UserMarker = ({ position }: { position: Location }) => {
  return (
    <AdvancedMarker position={position}>
      <div className="w-4 h-4 rounded-full bg-blue-500 border-2 border-white shadow-md" />
    </AdvancedMarker>
  );
};
