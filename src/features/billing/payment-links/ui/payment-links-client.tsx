"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import PageHeader from "@/shared/ui/page-header";
import Loading from "@/shared/ui/loading";
import { Button } from "@/shared/ui/button";
import { FiLink, FiPlus, FiCopy, FiCheck, FiToggleLeft, FiToggleRight, FiTrash2, FiExternalLink } from "react-icons/fi";
import { usePaymentLinks, type CreatePaymentLinkPayload } from "../hooks/use-payment-links";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { FilterChips } from "@/shared/ui/filter-chips";
import { FormModal } from "@/shared/ui/form-modal";
import { cn } from "@/lib/utils";

type StatusFilter = "all" | "active" | "inactive";

function formatAmount(amountMinor: number, currency: string) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  }).format(amountMinor / 100);
}

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  };

  return (
    <button
      onClick={onCopy}
      className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
      title="Copy link"
    >
      {copied ? <FiCheck className="h-3.5 w-3.5 text-green-600" /> : <FiCopy className="h-3.5 w-3.5" />}
      {copied ? "Copied!" : "Copy"}
    </button>
  );
}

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

const STOREFRONT_BASE = process.env.NEXT_PUBLIC_CLIENT_URL ?? "";

export function PaymentLinksClient() {
  const { data: session } = useSession();
  const { activeStoreId } = useStoreScope();
  const { list, create, deactivate, activate, remove } = usePaymentLinks();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState<CreateFormState>(defaultForm);
  const [submitting, setSubmitting] = useState(false);

  if (!session || list.isLoading) return <Loading />;

  const links = list.data ?? [];

  const filtered = links.filter((l) => {
    if (statusFilter === "active") return l.status === "active";
    if (statusFilter === "inactive") return l.status === "inactive";
    return true;
  });

  const handleCreate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!activeStoreId) return;

    const amountMajor = parseFloat(form.amount);
    if (isNaN(amountMajor) || amountMajor <= 0) return;

    const dto: CreatePaymentLinkPayload = {
      storeId: activeStoreId,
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

  const getPayUrl = (token: string) =>
    `${STOREFRONT_BASE}/pay/${token}`;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Payment Links"
        description="Create shareable links customers can use to pay you directly."
      >
        <Button onClick={() => setCreateOpen(true)} className="gap-1.5">
          <FiPlus className="h-4 w-4" />
          New Link
        </Button>
      </PageHeader>

      <div className="mt-10 space-y-4">
        <FilterChips
          value={statusFilter}
          onChange={setStatusFilter}
          chips={[
            { value: "all", label: "All", count: links.length },
            {
              value: "active",
              label: "Active",
              count: links.filter((l) => l.status === "active").length,
            },
            {
              value: "inactive",
              label: "Inactive",
              count: links.filter((l) => l.status === "inactive").length,
            },
          ]}
        />

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-16 gap-3 text-center">
            <FiLink className="h-8 w-8 text-muted-foreground" />
            <div>
              <p className="font-medium">No payment links yet</p>
              <p className="text-sm text-muted-foreground mt-1">
                Create a link and share it on social media, WhatsApp, or email.
              </p>
            </div>
            <Button onClick={() => setCreateOpen(true)} variant="outline" className="mt-2 gap-1.5">
              <FiPlus className="h-4 w-4" />
              Create your first link
            </Button>
          </div>
        ) : (
          <div className="divide-y rounded-xl border overflow-hidden">
            {filtered.map((link) => {
              const payUrl = getPayUrl(link.token);
              const isActive = link.status === "active";

              return (
                <div key={link.id} className="flex items-start gap-4 px-4 py-4 bg-card hover:bg-muted/30 transition-colors">
                  {/* Status dot */}
                  <div className="mt-1.5 shrink-0">
                    <span
                      className={cn(
                        "inline-block w-2 h-2 rounded-full",
                        isActive ? "bg-green-500" : "bg-gray-300",
                      )}
                    />
                  </div>

                  {/* Main content */}
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-medium text-sm truncate">{link.title}</p>
                      <span
                        className={cn(
                          "text-[11px] px-1.5 py-0.5 rounded font-medium",
                          isActive
                            ? "bg-green-100 text-green-700"
                            : "bg-gray-100 text-gray-500",
                        )}
                      >
                        {isActive ? "Active" : "Inactive"}
                      </span>
                    </div>

                    {link.description && (
                      <p className="text-xs text-muted-foreground line-clamp-1">
                        {link.description}
                      </p>
                    )}

                    <div className="flex items-center gap-3 flex-wrap">
                      <span className="text-sm font-semibold tabular-nums">
                        {formatAmount(link.amountMinor, link.currency)}
                      </span>
                      {link.maxUses != null && (
                        <span className="text-xs text-muted-foreground">
                          {link.usedCount}/{link.maxUses} uses
                        </span>
                      )}
                      {link.expiresAt && (
                        <span className="text-xs text-muted-foreground">
                          Expires {new Date(link.expiresAt).toLocaleDateString()}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 pt-0.5">
                      <span className="text-xs text-muted-foreground truncate max-w-xs">
                        {payUrl}
                      </span>
                      <CopyButton value={payUrl} />
                      <a
                        href={payUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
                      >
                        <FiExternalLink className="h-3.5 w-3.5" />
                        Preview
                      </a>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      title={isActive ? "Deactivate" : "Activate"}
                      onClick={() =>
                        isActive
                          ? deactivate.mutate(link.id)
                          : activate.mutate(link.id)
                      }
                    >
                      {isActive ? (
                        <FiToggleRight className="h-4 w-4 text-green-600" />
                      ) : (
                        <FiToggleLeft className="h-4 w-4 text-gray-400" />
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      title="Delete"
                      onClick={() => remove.mutate(link.id)}
                    >
                      <FiTrash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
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
            <label className="text-sm font-medium">Title *</label>
            <input
              className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              placeholder="e.g. Deposit for Custom Order"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium">Description</label>
            <textarea
              className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring resize-none"
              placeholder="Optional description shown to the customer"
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Amount *</label>
              <input
                type="number"
                min="0"
                step="0.01"
                className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                placeholder="5000"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium">Currency</label>
              <select
                className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                value={form.currency}
                onChange={(e) => setForm({ ...form, currency: e.target.value })}
              >
                <option value="NGN">NGN</option>
                <option value="USD">USD</option>
                <option value="GBP">GBP</option>
                <option value="EUR">EUR</option>
                <option value="GHS">GHS</option>
                <option value="KES">KES</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Max uses</label>
              <input
                type="number"
                min="1"
                className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                placeholder="Unlimited"
                value={form.maxUses}
                onChange={(e) => setForm({ ...form, maxUses: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium">Expiry date</label>
              <input
                type="date"
                className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                value={form.expiresAt}
                onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
              />
            </div>
          </div>
        </div>
      </FormModal>
    </div>
  );
}
