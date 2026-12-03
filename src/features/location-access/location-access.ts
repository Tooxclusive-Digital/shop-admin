"use client";

// The locations people work at, on top of their store access.
// See docs/location-access/plan.md (backend #202).
import { useSession } from "next-auth/react";
import { useQuery } from "@tanstack/react-query";
import type { AxiosInstance } from "axios";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";

export type PersonLocation = {
  id: string;
  name: string;
  type: string;
  storeId: string;
  storeName: string;
  isHome: boolean;
  /** Can be "Working at": false for a warehouse in a store where the
   * person has a shop (it's for stock work). Older backends omit it. */
  workHere?: boolean;
};

export type MyLocations = {
  /** Their role has locations.all: every location in their stores. */
  allLocations: boolean;
  locations: PersonLocation[];
  /** Where they're working now; null when they have no locations. */
  currentLocationId: string | null;
};

export type MemberLocations = {
  allLocations: boolean;
  locations: PersonLocation[];
  homeLocationId: string | null;
};

export const MY_LOCATIONS_KEY = ["my-locations"] as const;

export async function fetchMyLocations(axios: AxiosInstance) {
  const res = await axios.get("/api/auth/my-locations");
  return res.data.data as MyLocations;
}

export async function saveCurrentLocation(
  axios: AxiosInstance,
  locationId: string,
) {
  const res = await axios.patch("/api/auth/my-locations/current", {
    locationId,
  });
  return res.data.data as MyLocations;
}

export async function saveMemberLocations(
  axios: AxiosInstance,
  userId: string,
  body: { locationIds: string[]; homeLocationId?: string | null },
) {
  const res = await axios.patch(`/api/auth/${userId}/locations`, {
    locationIds: body.locationIds,
    ...(body.homeLocationId ? { homeLocationId: body.homeLocationId } : {}),
  });
  return res.data.data as MemberLocations;
}

export function useMyLocations() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  return useQuery({
    queryKey: MY_LOCATIONS_KEY,
    enabled: !!session?.backendTokens?.accessToken,
    queryFn: () => fetchMyLocations(axios),
  });
}

export function useMemberLocations(userId?: string) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  return useQuery({
    queryKey: ["member-locations", userId],
    enabled: !!session?.backendTokens?.accessToken && !!userId,
    queryFn: async () => {
      const res = await axios.get(`/api/auth/${userId}/locations`);
      return res.data.data as MemberLocations;
    },
  });
}
