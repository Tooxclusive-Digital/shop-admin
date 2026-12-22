"use client";

import Loading from "@/shared/ui/loading";
import { Input } from "@/shared/ui/input";
import {
  SETTINGS_WIDTH,
  SettingsGroup,
  SettingsHint,
  SettingsLabel,
  SwitchRow,
  SwitchRows,
} from "@/shared/ui/settings-group";
import { Textarea } from "@/shared/ui/textarea";
import { cn } from "@/lib/utils";

import { useSecuritySettings } from "../hooks/use-security-settings";

function clampNumber(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

export default function SecuritySettingsSection() {
  const {
    sessionStatus,
    settings,
    setSettings,
    debouncedUpdate,
    isLoading,
    isError,
  } = useSecuritySettings();

  if (sessionStatus === "loading" || isLoading || !settings) return <Loading />;
  if (isError)
    return (
      <p className="text-sm text-destructive">
        Security settings didn&apos;t load. Refresh the page to try again.
      </p>
    );

  return (
    <div className={cn(SETTINGS_WIDTH, "space-y-9 pb-6")}>
      <SettingsGroup
        title="Two-step sign in"
        description="A code by email as well as the password. Everything on this tab saves as you change it."
      >
        <SwitchRows>
          <SwitchRow
            label="Ask for a code at sign in"
            description="Anyone who hasn't signed in for two days gets a code by email to finish signing in."
            checked={settings.twoFactorAuthRequiredForAdmins}
            onCheckedChange={(checked) => {
              setSettings((prev) =>
                prev
                  ? { ...prev, twoFactorAuthRequiredForAdmins: checked }
                  : prev,
              );
              debouncedUpdate("twoFactorAuthRequiredForAdmins", checked);
            }}
          />
          <SwitchRow
            label="Let staff choose it for themselves"
            description="Staff can turn it on for their own account when it isn't required."
            checked={settings.twoFactorAuthOptionalForStaff}
            onCheckedChange={(checked) => {
              setSettings((prev) =>
                prev
                  ? { ...prev, twoFactorAuthOptionalForStaff: checked }
                  : prev,
              );
              debouncedUpdate("twoFactorAuthOptionalForStaff", checked);
            }}
          />
        </SwitchRows>
      </SettingsGroup>

      <SettingsGroup
        title="Session length"
        description="How long a sign in lasts."
      >
        <div className="grid gap-2">
          <SettingsLabel htmlFor="session-timeout">Minutes</SettingsLabel>
          <Input
            id="session-timeout"
            type="number"
            min={5}
            max={60 * 24 * 7}
            value={settings.sessionTimeoutMinutes}
            onChange={(e) => {
              const n = clampNumber(
                Number(e.target.value || 0),
                5,
                60 * 24 * 7,
              );
              setSettings((prev) =>
                prev ? { ...prev, sessionTimeoutMinutes: n } : prev,
              );
            }}
            onBlur={() =>
              debouncedUpdate(
                "sessionTimeoutMinutes",
                settings.sessionTimeoutMinutes,
              )
            }
          />
          <SettingsHint>
            480 is 8 hours. From 5 minutes up to 7 days.
          </SettingsHint>
        </div>
      </SettingsGroup>

      <SettingsGroup
        title="Allowed networks"
        description="The IP addresses your team works from. Leave it empty for anywhere."
      >
        <div className="col-span-full grid gap-2">
          <SettingsLabel htmlFor="allowed-ips">IP addresses</SettingsLabel>
          <Textarea
            id="allowed-ips"
            placeholder={`One on each line, such as\n10.0.0.0/8\n192.168.1.0/24`}
            rows={4}
            value={(settings.allowedIpRanges ?? []).join("\n")}
            onChange={(e) => {
              const list = e.target.value
                .split("\n")
                .map((s) => s.trim())
                .filter(Boolean);

              setSettings((prev) =>
                prev ? { ...prev, allowedIpRanges: list } : prev,
              );
            }}
            onBlur={() =>
              debouncedUpdate("allowedIpRanges", settings.allowedIpRanges)
            }
          />
          <SettingsHint>
            One range on each line. Your internet provider can give you yours.
          </SettingsHint>
        </div>
      </SettingsGroup>

      <SettingsGroup
        title="Request limit"
        description="The most requests allowed from one place in a set time."
      >
        <SwitchRows>
          <SwitchRow
            label="Limit requests"
            checked={settings.rateLimitEnabled}
            onCheckedChange={(checked) => {
              setSettings((prev) =>
                prev ? { ...prev, rateLimitEnabled: checked } : prev,
              );
              debouncedUpdate("rateLimitEnabled", checked);
            }}
          />
        </SwitchRows>

        <div className="grid gap-2">
          <SettingsLabel htmlFor="rate-max">Most requests</SettingsLabel>
          <Input
            id="rate-max"
            type="number"
            min={10}
            max={10000}
            value={settings.rateLimitMaxRequests}
            disabled={!settings.rateLimitEnabled}
            onChange={(e) => {
              const n = clampNumber(Number(e.target.value || 0), 10, 10000);
              setSettings((prev) =>
                prev ? { ...prev, rateLimitMaxRequests: n } : prev,
              );
            }}
            onBlur={() =>
              debouncedUpdate(
                "rateLimitMaxRequests",
                settings.rateLimitMaxRequests,
              )
            }
          />
        </div>
        <div className="grid gap-2">
          <SettingsLabel htmlFor="rate-window">
            In this many seconds
          </SettingsLabel>
          <Input
            id="rate-window"
            type="number"
            min={10}
            max={60 * 60}
            value={settings.rateLimitWindowSeconds}
            disabled={!settings.rateLimitEnabled}
            onChange={(e) => {
              const n = clampNumber(Number(e.target.value || 0), 10, 60 * 60);
              setSettings((prev) =>
                prev ? { ...prev, rateLimitWindowSeconds: n } : prev,
              );
            }}
            onBlur={() =>
              debouncedUpdate(
                "rateLimitWindowSeconds",
                settings.rateLimitWindowSeconds,
              )
            }
          />
        </div>
      </SettingsGroup>
    </div>
  );
}
