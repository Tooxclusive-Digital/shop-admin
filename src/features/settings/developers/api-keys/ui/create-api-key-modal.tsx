/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Checkbox } from "@/shared/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";

import { CreateApiKeySchema } from "../schema/create-api-key.schema";
import { useCreateApiKey } from "../hooks/use-api-keys";
import { isAxiosError } from "@/shared/api/axios";
import { getErrorMessage } from "@/shared/utils/get-error-message";
import { API_SCOPES, type ApiScope } from "../config/api-scopes";
import { useStoreScope } from "@/lib/providers/store-scope-provider";

const defaultScopes = () =>
  new Set<ApiScope>(
    API_SCOPES.filter((s) => s.defaultChecked).map((s) => s.scope)
  );

export function CreateApiKeyModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
  const create = useCreateApiKey(session, axios);

  const [submitError, setSubmitError] = useState<string | null>(null);
  const [planUpgradeNeeded, setPlanUpgradeNeeded] = useState(false);
  const [createdRawKey, setCreatedRawKey] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [prefix, setPrefix] = useState("pk_live");
  const [allowedOrigins, setAllowedOrigins] = useState("");
  const [scopes, setScopes] = useState<Set<ApiScope>>(defaultScopes);

  const canSubmit = useMemo(
    () => name.trim().length >= 2 && scopes.size > 0,
    [name, scopes]
  );

  const reset = () => {
    setSubmitError(null);
    setPlanUpgradeNeeded(false);
    setCreatedRawKey(null);
    setName("");
    setPrefix("pk_live");
    setAllowedOrigins("");
    setScopes(defaultScopes());
  };

  const toggleScope = (scope: ApiScope, checked: boolean) => {
    setScopes((prev) => {
      const next = new Set(prev);
      if (checked) next.add(scope);
      else next.delete(scope);
      return next;
    });
  };

  const copy = async () => {
    if (!createdRawKey) return;
    await navigator.clipboard.writeText(createdRawKey);
  };

  const submit = async () => {
    setSubmitError(null);
    setPlanUpgradeNeeded(false);

    const parsed = CreateApiKeySchema.safeParse({
      name,
      prefix,
      allowedOrigins,
    });

    if (!parsed.success) {
      setSubmitError(parsed.error.issues[0]?.message ?? "Invalid input");
      return;
    }

    try {
      const v = parsed.data;
      const res = await create.mutateAsync({
        name: v.name,
        prefix: v.prefix,
        scopes: Array.from(scopes),
        allowedOrigins: v.allowedOrigins,
        storeId: activeStoreId,
      });

      setCreatedRawKey(res.rawKey);
    } catch (err: any) {
      if (isAxiosError(err) && err.response) {
        const code =
          err.response.data?.error?.code ?? err.response.data?.code;
        if (code === "PLAN_UPGRADE_REQUIRED") {
          setPlanUpgradeNeeded(true);
          return;
        }
        setSubmitError(getErrorMessage(err.response.data?.error));
        return;
      }
      setSubmitError(getErrorMessage(err));
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          onClose();
          reset();
        }
      }}
    >
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Create API key</DialogTitle>
        </DialogHeader>

        {createdRawKey ? (
          <div className="space-y-3">
            <p className="text-sm">
              Copy this key now — you won’t be able to see it again.
            </p>

            <div className="rounded-md border p-3 bg-muted/30">
              <p className="font-mono text-xs break-all">{createdRawKey}</p>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={copy}>
                Copy
              </Button>
              <Button
                onClick={() => {
                  onClose();
                  reset();
                }}
              >
                Done
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="space-y-1">
              <label className="text-xs font-medium">Name</label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Respond.io integration"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium">Prefix</label>
              <Input
                value={prefix}
                onChange={(e) => setPrefix(e.target.value)}
                placeholder="pk_live"
                disabled
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium">Permissions</label>
              <div className="space-y-2 rounded-md border p-3">
                {API_SCOPES.map((s) => (
                  <label
                    key={s.scope}
                    className="flex items-start gap-2 cursor-pointer"
                  >
                    <Checkbox
                      checked={scopes.has(s.scope)}
                      onCheckedChange={(checked) =>
                        toggleScope(s.scope, checked === true)
                      }
                      className="mt-0.5"
                    />
                    <span className="space-y-0.5">
                      <span className="block text-sm font-medium leading-none">
                        {s.label}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        {s.description}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
              {scopes.size === 0 ? (
                <p className="text-xs text-red-600">
                  Select at least one permission.
                </p>
              ) : null}
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium">
                Allowed origins (comma separated, optional)
              </label>
              <Input
                value={allowedOrigins}
                onChange={(e) => setAllowedOrigins(e.target.value)}
                placeholder="https://example.com, http://localhost:3000"
              />
              <p className="text-xs text-muted-foreground">
                Leave empty for server-to-server integrations.
              </p>
            </div>

            <p className="rounded-md bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
              Each API call made with this key uses 1 credit from your
              balance.
            </p>

            {planUpgradeNeeded ? (
              <div className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm dark:border-amber-700 dark:bg-amber-950/40">
                API access is available on the Growth plan and above.{" "}
                <Link
                  href="/billing/plans"
                  className="font-medium underline underline-offset-2"
                >
                  Upgrade your plan
                </Link>{" "}
                to create API keys.
              </div>
            ) : null}

            {submitError ? (
              <p className="text-sm text-red-600">{submitError}</p>
            ) : null}

            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="outline"
                onClick={() => {
                  onClose();
                  reset();
                }}
              >
                Cancel
              </Button>
              <Button
                disabled={!canSubmit || create.isPending}
                onClick={submit}
              >
                {create.isPending ? "Creating..." : "Create key"}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
