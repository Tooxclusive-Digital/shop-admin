"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { Label } from "@/shared/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { getApiErrorMessage } from "@/shared/lib/get-api-error-message";

// Must match backend's BOUGHT_BY_MIN_SETTING and BOUGHT_BY_MINIMUMS
// (src/domains/catalog/services/bought-by.service.ts).
const KEY = "bought_by.min_buyers";
const MINIMUMS = [10, 25, 50, 100] as const;
const DEFAULT_MIN = 10;
const QUERY_KEY = ["company-settings", "key", KEY];

/**
 * The Bought by plugin's setting: how many customers a product needs
 * before "Bought by 120+ customers" shows on its page.
 */
export function BoughtBySetting() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  const { data: min } = useQuery({
    queryKey: QUERY_KEY,
    enabled: !!session?.backendTokens?.accessToken,
    queryFn: async (): Promise<number> => {
      const res = await axios.get("/api/company-settings/key", {
        params: { key: KEY },
      });
      const value = Number((res.data.data ?? res.data)?.value);
      return (MINIMUMS as readonly number[]).includes(value)
        ? value
        : DEFAULT_MIN;
    },
  });

  const save = useMutation({
    mutationFn: async (value: number) => {
      await axios.patch("/api/company-settings", { key: KEY, value });
    },
    onSuccess: (_, value) => {
      qc.setQueryData(QUERY_KEY, value);
      toast.success(`Shows from ${value} buyers`);
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  if (min === undefined) return null;

  return (
    <div className="flex items-start justify-between gap-4">
      <div className="space-y-1">
        <Label htmlFor="bought-by-min">Show from</Label>
        <p className="max-w-xl text-xs leading-relaxed text-muted-foreground">
          A product needs at least this many customers before the line shows on
          its page.
        </p>
      </div>
      <Select
        value={String(min)}
        onValueChange={(v) => save.mutate(Number(v))}
        disabled={save.isPending}
      >
        <SelectTrigger id="bought-by-min" className="h-9 w-36">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {MINIMUMS.map((n) => (
            <SelectItem key={n} value={String(n)}>
              {n} buyers
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
