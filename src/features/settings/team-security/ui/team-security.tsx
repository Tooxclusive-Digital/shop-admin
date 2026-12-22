/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useMemo, useState, useEffect } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/shared/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import PageHeader from "@/shared/ui/page-header";
import Loading from "@/shared/ui/loading";
import { useSession } from "next-auth/react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/ui/alert-dialog";

import { useUsersAndRoles } from "../hooks/use-users-and-roles";
import { useUserRoles } from "../hooks/use-user-roles";

import { UsersTable } from "./users-table";
import { RolesTable } from "./roles-table";
import SecuritySettingsSection from "./security-settings";
import SecurityHistoryTab from "../../audit/ui/security-history-tab";

const TAB_VALUES = [
  "users",
  "roles",
  "two-factor",
  "security-history",
] as const;
type TabValue = (typeof TAB_VALUES)[number];

function isTabValue(v: string | null): v is TabValue {
  return !!v && (TAB_VALUES as readonly string[]).includes(v);
}

const TABS: { value: TabValue; label: string }[] = [
  { value: "users", label: "Users" },
  { value: "roles", label: "Roles" },
  { value: "two-factor", label: "Security" },
  { value: "security-history", label: "Security history" },
];

export default function TeamAndSecurity() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const tabFromUrl = searchParams.get("tab");
  const initialTab: TabValue = isTabValue(tabFromUrl) ? tabFromUrl : "users";

  const [activeTab, setActiveTab] = useState<TabValue>(initialTab);

  useEffect(() => {
    const t = searchParams.get("tab");
    if (isTabValue(t) && t !== activeTab) setActiveTab(t);
    if (!t && activeTab !== "users") setActiveTab("users");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const { data: session } = useSession();

  const {
    users,
    isLoading,
    isError,
    fetchError,
    removingUser,
    setRemovingUser,
    confirmRemove,
    isRemoving,
    restoreUser,
  } = useUsersAndRoles();

  const {
    data: roles = [],
    isLoading: rolesLoading,
    isError: rolesIsError,
    error: rolesError,
  } = useUserRoles(true);

  const rolesData = useMemo(() => {
    return roles.map((r: any) => ({
      name: r.displayName ?? r.name,
      description: r.description ?? "",
    }));
  }, [roles]);

  const handleTabChange = (next: string) => {
    const nextTab: TabValue = isTabValue(next) ? next : "users";
    setActiveTab(nextTab);

    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", nextTab);

    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  if (isLoading || rolesLoading) return <Loading />;

  if (isError) {
    return (
      <p className="text-sm text-destructive">
        Users didn&apos;t load: {fetchError}
      </p>
    );
  }

  if (rolesIsError) {
    return (
      <p className="text-sm text-destructive">
        Roles didn&apos;t load:{" "}
        {(rolesError as any)?.message ?? "Unknown error"}
      </p>
    );
  }

  const inviteHref = `/settings/invite?returnTo=${encodeURIComponent(
    "/settings/access-control",
  )}&tab=${encodeURIComponent(activeTab)}`;

  return (
    <div>
      <PageHeader title="Users & access">
        <Button asChild>
          <Link href={inviteHref}>Invite user</Link>
        </Button>
      </PageHeader>

      <div>
        <Tabs
          value={activeTab}
          onValueChange={handleTabChange}
          className="mt-0 w-full"
        >
          {/* Scrolls sideways on a phone, where all four don't fit. */}
          <div className="no-scrollbar mb-4 overflow-x-auto">
            <TabsList>
              {TABS.map((tab) => (
                <TabsTrigger key={tab.value} value={tab.value}>
                  {tab.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>

          <TabsContent value="users">
            <UsersTable
              data={users}
              onEdit={(u) => router.push(`/settings/access-control/${u.id}`)}
              onRemove={setRemovingUser}
              onRestore={restoreUser}
              currentUserId={session?.user?.id}
            />
          </TabsContent>

          <TabsContent value="roles">
            <RolesTable data={rolesData} />
          </TabsContent>

          <TabsContent value="two-factor">
            <SecuritySettingsSection />
          </TabsContent>

          <TabsContent value="security-history">
            <SecurityHistoryTab enabled={true} />
          </TabsContent>
        </Tabs>

        <AlertDialog
          open={!!removingUser}
          onOpenChange={(open) => {
            if (!open) setRemovingUser(null);
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Remove this user?</AlertDialogTitle>
              <AlertDialogDescription>
                {removingUser?.first_name} {removingUser?.last_name} will lose
                access to this account immediately. Their record and past
                activity are kept, and you can restore access later.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={confirmRemove}
                disabled={isRemoving}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                {isRemoving ? "Removing…" : "Yes, remove"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}
