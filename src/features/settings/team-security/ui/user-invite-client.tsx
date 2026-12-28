/* eslint-disable @typescript-eslint/no-explicit-any */
// app/(admin)/team-security/invite/user-invite-client.tsx
"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Button } from "@/shared/ui/button";
import { useDone } from "@/shared/hooks/use-done";
import { Input } from "@/shared/ui/input";
import FormError from "@/shared/ui/form-error";

import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/ui/form";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import {
  SETTINGS_WIDTH,
  SettingsGroup,
  SwitchRow,
  SwitchRows,
} from "@/shared/ui/settings-group";
import { BackButton } from "@/shared/ui/back-button";
import { FormActionBar } from "@/shared/ui/form-action-bar";
import PageHeader from "@/shared/ui/page-header";
import Loading from "@/shared/ui/loading";
import { useCreateMutation } from "@/shared/hooks/use-create-mutation";
import { usePermissions } from "@/features/settings/permissions/hooks/use-permissions";
import { useStores } from "@/features/settings/stores/core/hooks/use-stores";

import { z } from "zod";
import { PermissionSwitchSelector } from "./permission-level-selector";
import { StoreLocationAccess } from "./store-location-access";
import { useQueryClient } from "@tanstack/react-query";

const TEAM_HREF = "/settings/access-control";

const inviteSchema = z
  .object({
    name: z.string().min(1, "Name is required"),
    email: z.email("Invalid email"),
    mode: z.enum(["existing", "new"]),
    companyRoleId: z.string().optional(),
    roleName: z.string().optional(),
  })
  .superRefine((val, ctx) => {
    if (val.mode === "existing" && !val.companyRoleId) {
      ctx.addIssue({
        code: "custom",
        path: ["companyRoleId"],
        message: "Select a role",
      });
    }
    if (
      val.mode === "new" &&
      (!val.roleName || val.roleName.trim().length === 0)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["roleName"],
        message: "Role name is required",
      });
    }
  });

type InviteValues = z.infer<typeof inviteSchema>;

export default function UserInviteClient() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [error, setError] = React.useState<string | null>(null);
  const [permissionIds, setPermissionIds] = React.useState<string[]>([]);
  const [storeIds, setStoreIds] = React.useState<string[]>([]);
  const [locationIds, setLocationIds] = React.useState<string[]>([]);
  const [homeLocationId, setHomeLocationId] = React.useState<string | null>(
    null,
  );

  const {
    sessionStatus,
    roles,
    permissions,
    data: permissionsData,
    isLoading,
    isError,
    fetchError,
  } = usePermissions();

  const { stores } = useStores();

  const form = useForm<InviteValues>({
    resolver: zodResolver(inviteSchema),
    defaultValues: {
      name: "",
      email: "",
      mode: "existing",
      companyRoleId: "",
      roleName: "",
    },
  });

  const watchedMode = useWatch({
    control: form.control,
    name: "mode",
    defaultValue: "existing",
  });

  const mode = watchedMode || "existing";

  const saved = useDone();
  const inviteUser = useCreateMutation({
    endpoint: "/api/auth/invite",
    successMessage: null,
    refetchKey: ["users", "roles"],
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      queryClient.invalidateQueries({ queryKey: ["roles"] });
    },
  });

  const watchedRoleId = useWatch({
    control: form.control,
    name: "companyRoleId",
  });
  // A role with All locations works everywhere, so there are no
  // locations to pick: an existing role says so itself, and a new one
  // does when its permissions include locations.all.
  const allLocationsId = permissions.find(
    (p: any) => p.key === "locations.all",
  )?.id;
  const allLocations =
    !!allLocationsId &&
    (mode === "existing"
      ? !!(permissionsData as any)?.rolePermissions?.[
          watchedRoleId ?? ""
        ]?.includes(allLocationsId)
      : permissionIds.includes(allLocationsId));

  if (sessionStatus === "loading" || isLoading) return <Loading />;
  if (isError)
    return <FormError message={fetchError ?? "Failed to load data."} />;

  const onSubmit = form.handleSubmit(async (values) => {
    setError(null);

    const locationFields =
      !allLocations && locationIds.length
        ? {
            locationIds,
            ...(homeLocationId ? { homeLocationId } : {}),
          }
        : {};

    const payload: any =
      values.mode === "existing"
        ? {
            email: values.email,
            name: values.name,
            companyRoleId: values.companyRoleId,
            storeIds,
            ...locationFields,
          }
        : {
            email: values.email,
            name: values.name,
            createRole: true,
            roleName: values.roleName,
            permissionIds,
            storeIds,
            ...locationFields,
          };

    await inviteUser(payload, setError, undefined, () =>
      saved.leave(() => router.push("/settings/access-control?tab=roles")),
    );
  });

  return (
    <div className={SETTINGS_WIDTH}>
      <BackButton href={TEAM_HREF} label="Back to users" />
      <PageHeader title="Invite user" />

      <Form {...form}>
        <form onSubmit={onSubmit} className="mt-6 space-y-9 pb-6">
          <SettingsGroup
            title="Who you're inviting"
            description="We email them a link to set their password."
          >
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>Name</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>Email</FormLabel>
                  <FormControl>
                    <Input type="email" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </SettingsGroup>

          <SettingsGroup
            title="Role"
            description="What they can see and change."
          >
            {mode === "existing" ? (
              <FormField
                control={form.control}
                name="companyRoleId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel required>Role</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger size="default" className="w-full">
                          <SelectValue placeholder="Choose a role" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="capitalize">
                        {roles.map((r: any) => (
                          <SelectItem key={r.id} value={r.id}>
                            {r.displayName ?? r.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            ) : (
              <FormField
                control={form.control}
                name="roleName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel required>New role name</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. Warehouse Manager" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <SwitchRows>
              <FormField
                control={form.control}
                name="mode"
                render={({ field }) => (
                  <SwitchRow
                    label="Create a new role"
                    description="If none of your roles fit, make one here and choose what it can do."
                    checked={field.value === "new"}
                    onCheckedChange={(checked) =>
                      field.onChange(checked ? "new" : "existing")
                    }
                  />
                )}
              />
            </SwitchRows>

            {mode === "new" && (
              <PermissionSwitchSelector
                permissions={permissions}
                value={permissionIds}
                onChange={setPermissionIds}
                className="col-span-full"
              />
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
              />
            </div>
          </SettingsGroup>

          <FormError message={error ?? undefined} />

          <FormActionBar>
            <Button
              type="submit"
              isLoading={form.formState.isSubmitting}
              busyLabel="Sending"
              doneLabel="Sent"
              isDone={saved.isDone}
            >
              Send invite
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
              disabled={form.formState.isSubmitting}
            >
              Cancel
            </Button>
          </FormActionBar>
        </form>
      </Form>
    </div>
  );
}
