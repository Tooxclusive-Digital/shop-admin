"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { X } from "lucide-react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { fetchUsers } from "@/features/settings/team-security/api/users.api";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { SettingsGroup } from "@/shared/ui/settings-group";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Skeleton } from "@/shared/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { useStoreEmailRecipients } from "../hooks/use-store-email-recipients";

type TeamMember = {
  id: string;
  email: string;
  firstName?: string | null;
  lastName?: string | null;
  isActive: boolean;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Who gets the store's emails: order paid, payment proof, quote and
 * booking requests, and contact form messages. The store email always
 * does; the merchant adds anyone else. Saves as it goes, apart from the
 * store form's Save bar.
 */
export function StoreEmailRecipients({
  storeId,
  storeEmail,
}: {
  storeId: string;
  storeEmail: string;
}) {
  const axios = useAxiosAuth();
  const { data: session } = useSession();
  const { permissions } = useAuthPermissions();
  const canEdit = permissions.includes("stores.update");

  const { recipients, isLoading, add, remove } =
    useStoreEmailRecipients(storeId);

  const { data: team = [] } = useQuery<TeamMember[]>({
    queryKey: ["users"],
    queryFn: async () => fetchUsers(axios),
    enabled: !!session?.backendTokens?.accessToken && canEdit,
  });

  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);

  const listedUserIds = new Set(recipients.map((r) => r.userId));
  const addableMembers = team.filter(
    (m) =>
      m.isActive &&
      !listedUserIds.has(m.id) &&
      m.email.toLowerCase() !== storeEmail.trim().toLowerCase(),
  );

  const addEmail = () => {
    const value = email.trim();
    if (!EMAIL_PATTERN.test(value)) {
      setEmailError("Enter a valid email address.");
      return;
    }
    setEmailError(null);
    add.mutate({ email: value }, { onSuccess: () => setEmail("") });
  };

  const nameOf = (r: { firstName?: string | null; lastName?: string | null }) =>
    [r.firstName, r.lastName].filter(Boolean).join(" ");

  return (
    <SettingsGroup
      title="Who gets store emails"
      description="Paid orders, payment proofs, quote and booking requests, and contact form messages. Saved as you add or remove someone."
    >
      <div className="col-span-full space-y-4">
        <p className="text-sm text-muted-foreground">
          They always go to{" "}
          <span className="font-medium text-foreground">
            {storeEmail || "the store email"}
          </span>
          {canEdit ? ". Add anyone else who should get them." : "."}
        </p>

        {isLoading ? (
          <Skeleton className="h-10 w-full" />
        ) : recipients.length ? (
          <ul className="divide-y rounded-md border">
            {recipients.map((r) => {
              const name = nameOf(r);
              return (
                <li
                  key={r.id}
                  className="flex items-center justify-between gap-3 px-3 py-2.5"
                >
                  <div className="min-w-0">
                    {name ? (
                      <p className="truncate text-sm font-medium">{name}</p>
                    ) : null}
                    <p
                      className={
                        name
                          ? "truncate text-xs text-muted-foreground"
                          : "truncate text-sm"
                      }
                    >
                      {r.email}
                    </p>
                  </div>
                  {canEdit ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-8 shrink-0 text-muted-foreground"
                      aria-label={`Remove ${name || r.email}`}
                      disabled={remove.isPending && remove.variables === r.id}
                      onClick={() => remove.mutate(r.id)}
                    >
                      <X className="size-4" />
                    </Button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        ) : null}

        {canEdit ? (
          <div className="space-y-3">
            {addableMembers.length ? (
              <Select
                value=""
                onValueChange={(userId) => add.mutate({ userId })}
                disabled={add.isPending}
              >
                <SelectTrigger size="default" className="w-full">
                  <SelectValue placeholder="Add a team member" />
                </SelectTrigger>
                <SelectContent>
                  {addableMembers.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {nameOf(m) ? `${nameOf(m)} · ${m.email}` : m.email}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : null}

            <div className="flex gap-2">
              <Input
                type="email"
                placeholder="Or add another email address"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (emailError) setEmailError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addEmail();
                  }
                }}
              />
              <Button
                type="button"
                variant="outline"
                className="h-10 shrink-0 px-4"
                onClick={addEmail}
                disabled={!email.trim() || add.isPending}
              >
                Add
              </Button>
            </div>
            {emailError ? (
              <p className="text-sm text-destructive">{emailError}</p>
            ) : null}

            <p className="text-[13px] text-muted-foreground">
              Team members can still turn order or booking emails off for
              themselves in their profile.
            </p>
          </div>
        ) : null}
      </div>
    </SettingsGroup>
  );
}
