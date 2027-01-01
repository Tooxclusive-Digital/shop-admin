"use client";

import Modal from "@/shared/ui/modal";
import { PLUGIN_DETAILS } from "../config/plugin-details";
import type { PluginRow } from "../types/plugin.type";

/** "Deactivate Reviews?": what stops, and that nothing is deleted. */
export function DeactivatePluginDialog({
  plugin,
  open,
  onClose,
  onConfirm,
  isPending,
}: {
  plugin: PluginRow;
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  isPending: boolean;
}) {
  const details = PLUGIN_DETAILS[plugin.key];
  return (
    <Modal
      isOpen={open}
      onClose={onClose}
      title={`Deactivate ${plugin.label}?`}
      confirmText="Deactivate"
      onConfirm={onConfirm}
      isLoading={isPending}
    >
      <p className="text-sm leading-relaxed text-muted-foreground">
        {details?.whenOff ? `${details.whenOff} ` : ""}
        Nothing is deleted: activate it again and everything is back.
      </p>
    </Modal>
  );
}

/** Why a plugin can't be deactivated, or why it can't be activated. */
export function PluginLockedDialog({
  plugin,
  open,
  onClose,
}: {
  plugin: PluginRow;
  open: boolean;
  onClose: () => void;
}) {
  const details = PLUGIN_DETAILS[plugin.key];
  const needsAddon = plugin.requiresAddon && !plugin.available;
  return (
    <Modal
      isOpen={open}
      onClose={onClose}
      title={
        needsAddon
          ? `${plugin.label} is a paid add-on`
          : `${plugin.label} can't be deactivated`
      }
      cancelText="Got it"
    >
      <p className="text-sm leading-relaxed text-muted-foreground">
        {needsAddon
          ? `${details?.cost ?? "It's billed on top of your plan."} Contact SalesCenta to add it to your account, then you can activate it here.`
          : (plugin.inUseReason ?? "It's in use, so it can't be deactivated.")}
      </p>
    </Modal>
  );
}
