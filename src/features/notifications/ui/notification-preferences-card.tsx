"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/ui/card";
import { Switch } from "@/shared/ui/switch";
import { Skeleton } from "@/shared/ui/skeleton";
import {
  useNotificationPreferences,
  useUpdateNotificationPreference,
} from "../hooks/use-notification-preferences";

/**
 * Your own choices: email and push per category. Notifications inside
 * SalesCenta always show; these only decide what follows you out of it.
 */
export function NotificationPreferencesCard() {
  const { data: prefs, isLoading, isError } = useNotificationPreferences();
  const update = useUpdateNotificationPreference();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Notifications</CardTitle>
        <CardDescription>
          Choose what reaches you by email and on your phone. You&apos;ll always
          see notifications here in SalesCenta.
        </CardDescription>
      </CardHeader>

      <CardContent>
        {isError ? (
          <p className="text-sm text-destructive">
            Couldn&apos;t load your notification settings.
          </p>
        ) : (
          <div>
            <div className="grid grid-cols-[1fr_3.5rem_3.5rem] items-end gap-x-2 border-b pb-2 text-xs font-medium text-muted-foreground">
              <span />
              <span className="text-center">Email</span>
              <span className="text-center">Push</span>
            </div>

            {isLoading || !prefs
              ? Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="border-b py-4 last:border-b-0">
                    <Skeleton className="h-4 w-40" />
                    <Skeleton className="mt-2 h-3 w-64" />
                  </div>
                ))
              : prefs.map((pref) => (
                  <div
                    key={pref.category}
                    className="grid grid-cols-[1fr_3.5rem_3.5rem] items-center gap-x-2 border-b py-4 last:border-b-0"
                  >
                    <div className="min-w-0 pr-2">
                      <p className="text-sm font-medium">{pref.label}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {pref.description}
                      </p>
                    </div>
                    <div className="flex justify-center">
                      {pref.email !== null && (
                        <Switch
                          checked={pref.email}
                          aria-label={`${pref.label} by email`}
                          onCheckedChange={(email) =>
                            update.mutate({ category: pref.category, email })
                          }
                        />
                      )}
                    </div>
                    <div className="flex justify-center">
                      {pref.push !== null && (
                        <Switch
                          checked={pref.push}
                          aria-label={`${pref.label} by push`}
                          onCheckedChange={(push) =>
                            update.mutate({ category: pref.category, push })
                          }
                        />
                      )}
                    </div>
                  </div>
                ))}

            <p className="mt-4 text-xs text-muted-foreground">
              Login codes, password resets and invitations always come by email.
              Billing emails still reach one owner if every owner turns them
              off. Push needs the SalesCenta app on your phone.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
