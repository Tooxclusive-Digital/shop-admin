"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { UserIcon } from "lucide-react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { AppImage } from "@/shared/ui/app-image";
import { Badge } from "@/shared/ui/badge";
import { BackButton } from "@/shared/ui/back-button";
import { Button } from "@/shared/ui/button";
import { useDone } from "@/shared/hooks/use-done";
import { EmptyState } from "@/shared/ui/empty-state";
import { FormActionBar } from "@/shared/ui/form-action-bar";
import FormError from "@/shared/ui/form-error";
import Loading from "@/shared/ui/loading";
import PageHeader from "@/shared/ui/page-header";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { SETTINGS_WIDTH, SettingsGroup } from "@/shared/ui/settings-group";
import { useStores } from "@/features/settings/stores/core/hooks/use-stores";
import { useUserStores } from "@/features/settings/stores/core/hooks/use-accessible-stores";
import {
  saveMemberLocations,
  useMemberLocations,
} from "@/features/location-access/location-access";
import { fetchUsers } from "../api/users.api";
import { useUserRoles } from "../hooks/use-user-roles";
import type { User } from "../types/user.type";
import { StoreLocationAccess } from "./store-location-access";

const TEAM_HREF = "/settings/access-control";

type Role = {
  id: string;
  name: string;
  displayName?: string | null;
  allLocations?: boolean;
};

/**
 * A team member's role, the stores they can use and the locations they
 * work at. It was a modal; with locations under each store it scrolls,
 * so it's a page now, laid out like settings/locations/new.
 */
export function EditTeamMemberClient({ userId }: { userId: string }) {
  const router = useRouter();
  const axios = useAxiosAuth();
  const queryClient = useQueryClient();
  const { data: session } = useSession();

  const { data: users = [], isLoading: usersLoading } = useQuery<User[]>({
    queryKey: ["users"],
    enabled: !!session?.backendTokens?.accessToken,
    queryFn: () => fetchUsers(axios),
  });
  const user = users.find((u) => u.id === userId) ?? null;

  const { stores } = useStores();
  const { data: roles = [], isLoading: rolesLoading } = useUserRoles(true);
  const { data: userStores, isLoading: storesLoading } = useUserStores(userId);
  const { data: member, isLoading: memberLoading } = useMemberLocations(userId);

  const [companyRoleId, setCompanyRoleId] = useState("");
  const [storeIds, setStoreIds] = useState<string[]>([]);
  const [locationIds, setLocationIds] = useState<string[]>([]);
  const [homeLocationId, setHomeLocationId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const saved = useDone();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Fill the form once, when everything about the member has loaded.
  // company-users sends the role's name, not its id, so match on that.
  useEffect(() => {
    // roles.length, not rolesLoading: a query that hasn't started yet
    // (no session) isn't loading either.
    if (ready || !user || !userStores || !member || roles.length === 0) return;
    setCompanyRoleId(
      user.companyRoleId ??
        (roles as Role[]).find((r) => r.name === user.role)?.id ??
        "",
    );
    setStoreIds(userStores.map((s) => s.id));
    setLocationIds(member.locations.map((l) => l.id));
    setHomeLocationId(member.homeLocationId);
    setReady(true);
  }, [ready, user, userStores, member, roles]);

  const isOwner = user?.role === "owner";
  // company-users sends firstName/lastName; the User type predates that.
  const named = user as
    (User & { firstName?: string; lastName?: string }) | null;
  const fullName = [
    named?.first_name ?? named?.firstName,
    named?.last_name ?? named?.lastName,
  ]
    .filter(Boolean)
    .join(" ");
  const role = (roles as Role[]).find((r) => r.id === companyRoleId);
  // The chosen role decides; before roles load, fall back to the member's.
  const allLocations = role?.allLocations ?? member?.allLocations ?? false;

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user || isOwner) return;
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      await axios.patch(`/api/auth/${user.id}/stores`, { storeIds });

      // A role with All locations works everywhere; their assignments are
      // left as they were rather than cleared.
      if (!allLocations) {
        await saveMemberLocations(axios, user.id, {
          locationIds,
          homeLocationId,
        });
      }

      // Owner's role can't be reassigned from here — every company must
      // keep exactly one owner, and this page has no path to hand that
      // off safely (no "transfer ownership" confirmation/flow).
      const currentRoleId =
        user.companyRoleId ??
        (roles as Role[]).find((r) => r.name === user.role)?.id;
      if (!isOwner && companyRoleId && companyRoleId !== currentRoleId) {
        await axios.patch(`/api/auth/edit-user-role/${user.id}`, {
          companyRoleId,
        });
      }

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["users"] }),
        queryClient.invalidateQueries({ queryKey: ["user-stores", user.id] }),
        queryClient.invalidateQueries({
          queryKey: ["member-locations", user.id],
        }),
      ]);
      saved.leave(() => router.push(TEAM_HREF));
    } catch (err: unknown) {
      const e = err as {
        response?: {
          data?: { error?: { message?: string }; message?: string };
        };
      };
      setSubmitError(
        e?.response?.data?.error?.message ??
          e?.response?.data?.message ??
          "Failed to update user.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (usersLoading) return <Loading />;
  if (!user) {
    return (
      <EmptyState
        icon={<UserIcon />}
        title="Team member not found"
        description="They may have been removed, or the link is no longer valid."
        primaryAction={{ label: "Back to users", href: TEAM_HREF }}
      />
    );
  }

  return (
    <div className={SETTINGS_WIDTH}>
      <BackButton href={TEAM_HREF} label="Back to users" />
      <PageHeader title={isOwner ? "Team member" : "Edit team member"} />

      <form onSubmit={onSubmit} className="mt-6 space-y-9 pb-6">
        <SettingsGroup title="Who it is">
          <div className="col-span-full flex items-center gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted">
              {user.avatar ? (
                <AppImage
                  src={user.avatar}
                  alt={fullName || user.email}
                  width={44}
                  height={44}
                  className="object-cover"
                />
              ) : (
                <UserIcon className="size-5 text-muted-foreground" />
              )}
            </div>
            <div className="min-w-0">
              {fullName && <p className="truncate font-medium">{fullName}</p>}
              <p className="truncate text-sm text-muted-foreground">
                {user.email}
              </p>
            </div>
            <Badge variant="outline" className="ml-auto shrink-0 capitalize">
              {user.role}
            </Badge>
          </div>
        </SettingsGroup>

        <SettingsGroup title="Role" description="What they can see and change.">
          {isOwner ? (
            <p className="col-span-full text-sm text-muted-foreground">
              The account owner&apos;s role can&apos;t be changed here.
            </p>
          ) : rolesLoading ? (
            <div className="h-10 w-full animate-pulse rounded-md bg-muted" />
          ) : (
            <Select value={companyRoleId} onValueChange={setCompanyRoleId}>
              <SelectTrigger
                size="default"
                className="w-full"
                aria-label="Role"
              >
                <SelectValue placeholder="Choose a role" />
              </SelectTrigger>
              <SelectContent className="capitalize">
                {(roles as Role[]).map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    {r.displayName ?? r.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </SettingsGroup>

        <SettingsGroup
          title="Stores and locations"
          description="The stores they can use, where they work in each, and their home location, which the admin opens at for them."
        >
          <div className="col-span-full">
            <StoreLocationAccess
              stores={stores}
              storeIds={storeIds}
              onStoreIdsChange={setStoreIds}
              locationIds={locationIds}
              onLocationIdsChange={setLocationIds}
              homeLocationId={homeLocationId}
              onHomeLocationIdChange={setHomeLocationId}
              allLocations={allLocations}
              loading={!ready && (storesLoading || memberLoading)}
              readOnly={isOwner}
            />
          </div>
        </SettingsGroup>

        <FormError message={submitError ?? undefined} />

        <FormActionBar>
          {!isOwner && (
            <Button
              type="submit"
              isLoading={isSubmitting}
              busyLabel="Saving"
              doneLabel="Saved"
              isDone={saved.isDone}
              disabled={!ready}
            >
              Save changes
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push(TEAM_HREF)}
            disabled={isSubmitting}
          >
            {isOwner ? "Back to users" : "Cancel"}
          </Button>
        </FormActionBar>
      </form>
    </div>
  );
}
