"use client";

import { useCreateMutation } from "@/shared/hooks/use-create-mutation";
import { useUpgradePrompt } from "@/features/subscription/hooks/use-upgrade-prompt";
import { UpgradePromptDialog } from "@/features/subscription/ui/upgrade-prompt-dialog";
import { STORE_ROOT_DOMAIN, StoreFormModal } from "./store-form-modal";
import type { CreateStorePayload } from "../types/store.type";
import type { StoreFormValues } from "../schema/stores.schema";

/** The create-store modal, plus the upgrade dialog a plan's store limit opens. */
export function CreateStoreDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const upgradePrompt = useUpgradePrompt();

  const createStore = useCreateMutation<CreateStorePayload>({
    endpoint: "/api/stores",
    successMessage: "Store created successfully",
    refetchKey: "stores accessible-stores",
    // Hitting maxStores opens the upgrade dialog instead of just the
    // generic error toast — an account owner can act on this immediately,
    // unlike the team-invite case (see use-verify-invitation.ts), where the
    // person hitting the limit can't upgrade themselves. Closes the
    // create-store modal first so the dialog replaces it, not stacks on it.
    onError: (_msg, rawError) => {
      const isLimitError = upgradePrompt.handleError(rawError);
      if (isLimitError) onOpenChange(false);
      return isLimitError;
    },
  });

  const handleSubmit = async (values: StoreFormValues) => {
    await createStore(
      {
        name: values.name,
        slug: values.slug,
        defaultCurrency: values.defaultCurrency,
        defaultLocale: values.defaultLocale,
        isActive: values.isActive,
        base64Image: values.base64Image,
        coverImageAltText: values.coverImageAltText,
        removeImage: values.removeImage,
        storeEmail: values.storeEmail,
        domain: values.subdomain
          ? `${values.subdomain}.${STORE_ROOT_DOMAIN}`
          : undefined,
      },
      undefined,
      undefined,
      () => onOpenChange(false),
    );
  };

  return (
    <>
      <StoreFormModal
        open={open}
        mode="create"
        store={null}
        onClose={() => onOpenChange(false)}
        onSubmit={handleSubmit}
      />
      <UpgradePromptDialog
        details={upgradePrompt.details}
        onOpenChange={upgradePrompt.onOpenChange}
      />
    </>
  );
}
