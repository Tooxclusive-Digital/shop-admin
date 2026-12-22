"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import PageHeader from "@/shared/ui/page-header";
import Loading from "@/shared/ui/loading";
import { Button } from "@/shared/ui/button";
import { FiLink, FiPlus } from "react-icons/fi";
import {
  usePaymentLinks,
  type CreatePaymentLinkPayload,
  type PaymentLink,
} from "../hooks/use-payment-links";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { DataTable } from "@/shared/ui/data-table";
import {
  paymentLinkColumns,
  type PaymentLinkHandlers,
} from "./payment-link-columns";
import { PaymentLinkMobileRow } from "./payment-link-mobile-row";
import { PaymentLinkPaymentsSheet } from "./payment-link-payments-sheet";
import { useFormatMoney } from "@/shared/utils/format-money";
import { FormModal } from "@/shared/ui/form-modal";
import { Label } from "@/shared/ui/label";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/shared/ui/select";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/shared/ui/alert-dialog";

type CreateFormState = {
  title: string;
  description: string;
  currency: string;
  amount: string;
  maxUses: string;
  expiresAt: string;
};

const defaultForm: CreateFormState = {
  title: "",
  description: "",
  currency: "NGN",
  amount: "",
  maxUses: "",
  expiresAt: "",
};

export function PaymentLinksClient() {
  const { data: session } = useSession();
  const { activeStoreId } = useStoreScope();
  const { fromMinor } = useFormatMoney();
  const { list, create, deactivate, activate, remove } = usePaymentLinks();
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState<CreateFormState>(defaultForm);
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<PaymentLink | null>(null);
  const [paymentsTarget, setPaymentsTarget] = useState<PaymentLink | null>(
    null,
  );

  if (!session || list.isLoading) return <Loading />;

  const links = list.data ?? [];

  const handleCreate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!activeStoreId) return;

    const amountMajor = parseFloat(form.amount);
    if (isNaN(amountMajor) || amountMajor <= 0) return;

    const dto: CreatePaymentLinkPayload = {
      storeId: activeStoreId!,
      title: form.title.trim(),
      description: form.description.trim() || undefined,
      currency: form.currency,
      amountMinor: Math.round(amountMajor * 100),
      maxUses: form.maxUses ? parseInt(form.maxUses, 10) : undefined,
      expiresAt: form.expiresAt || undefined,
    };

    try {
      setSubmitting(true);
      await create.mutateAsync(dto);
      setCreateOpen(false);
      setForm(defaultForm);
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggle = (link: PaymentLink) => {
    if (link.status === "active") {
      deactivate.mutate(link.id);
    } else {
      activate.mutate(link.id);
    }
  };

  // The desktop columns and the phone rows share these.
  const handlers: PaymentLinkHandlers = {
    onToggle: handleToggle,
    onDelete: (link) => setDeleteTarget(link),
    onViewPayments: (link) => setPaymentsTarget(link),
  };
  const columns = paymentLinkColumns({ ...handlers, fromMinor });

  return (
    <div className="space-y-4">
      <PageHeader title="Payment Links">
        <Button
          onClick={() => setCreateOpen(true)}
          className="gap-1.5"
          disabled={!activeStoreId}
          title={!activeStoreId ? "Select a store first" : undefined}
        >
          <FiPlus className="w-4 h-4" />
          New Link
        </Button>
      </PageHeader>

      <div className="mt-10">
        <DataTable
          columns={columns}
          data={links}
          mobileRow={PaymentLinkMobileRow}
          onRowClick={handlers.onViewPayments}
          tableMeta={handlers}
          filterKey="title"
          filterPlaceholder="Search links..."
          defaultPageSize={20}
          pageSizeOptions={[10, 20, 50, 100]}
          allowCustomPageSize
          emptyState={{
            title: "No payment links yet",
            description:
              "Create a link and share it on social media, WhatsApp, or email.",
            action: (
              <Button
                onClick={() => setCreateOpen(true)}
                variant="outline"
                className="mt-2 gap-1.5"
              >
                <FiLink className="w-4 h-4" />
                Create your first link
              </Button>
            ),
          }}
        />
      </div>

      {/* Create modal */}
      <FormModal
        open={createOpen}
        title="New Payment Link"
        description="Create a shareable link for customers to pay a fixed amount."
        mode="create"
        onClose={() => {
          setCreateOpen(false);
          setForm(defaultForm);
        }}
        onSubmit={handleCreate}
        isSubmitting={submitting}
        submitLabel="Create Link"
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="pl-title">Title *</Label>
            <Input
              id="pl-title"
              placeholder="e.g. Deposit for Custom Order"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pl-description">Description</Label>
            <Textarea
              id="pl-description"
              placeholder="Optional description shown to the customer"
              rows={2}
              className="resize-none"
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="pl-amount">Amount *</Label>
              <Input
                id="pl-amount"
                type="number"
                min="0"
                step="0.01"
                placeholder="5000"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pl-currency">Currency</Label>
              <Select
                value={form.currency}
                onValueChange={(v) => setForm({ ...form, currency: v })}
              >
                <SelectTrigger id="pl-currency" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NGN">NGN</SelectItem>
                  <SelectItem value="USD">USD</SelectItem>
                  <SelectItem value="GBP">GBP</SelectItem>
                  <SelectItem value="EUR">EUR</SelectItem>
                  <SelectItem value="GHS">GHS</SelectItem>
                  <SelectItem value="KES">KES</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="pl-max-uses">Max uses</Label>
              <Input
                id="pl-max-uses"
                type="number"
                min="1"
                placeholder="Unlimited"
                value={form.maxUses}
                onChange={(e) => setForm({ ...form, maxUses: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pl-expires">Expiry date</Label>
              <Input
                id="pl-expires"
                type="date"
                value={form.expiresAt}
                onChange={(e) =>
                  setForm({ ...form, expiresAt: e.target.value })
                }
              />
            </div>
          </div>
        </div>
      </FormModal>

      {/* Delete confirm */}
      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete payment link?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget &&
                `"${deleteTarget.title}" will be permanently removed. This can't be undone.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={remove.isPending}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (!deleteTarget) return;
                await remove.mutateAsync(deleteTarget.id);
                setDeleteTarget(null);
              }}
              disabled={remove.isPending}
              className="bg-destructive hover:bg-destructive/90 text-white"
            >
              {remove.isPending ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Payments panel */}
      <PaymentLinkPaymentsSheet
        link={paymentsTarget}
        onClose={() => setPaymentsTarget(null)}
      />
    </div>
  );
}
