"use client";

import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import * as XLSX from "xlsx";
import {
  UploadCloud,
  FileText,
  AlertTriangle,
  ArrowLeft,
  Download,
} from "lucide-react";
import Modal from "@/shared/ui/modal";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import { toast } from "sonner";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";

/** Pulls the server's message out of an axios error, whatever its shape. */
function errorMessage(err: unknown, fallback: string): string {
  const res = (err as { response?: { data?: unknown } })?.response?.data as
    { error?: { message?: string }; message?: string } | undefined;
  return res?.error?.message ?? res?.message ?? fallback;
}

type PlanEntry = {
  handle: string;
  title: string;
  status: "draft" | "active";
  variantCount: number;
  optionNames: string[];
};

type Skip = { handle: string; title: string; reason: string };

type Warning = {
  handle: string;
  kind: string;
  detail: string;
};

type ImportPlan = {
  storeId: string;
  willImport: PlanEntry[];
  skipped: Skip[];
  warnings: Warning[];
  totals: {
    productsInFile: number;
    productsToImport: number;
    variantsToImport: number;
    productsSkipped: number;
    imageOnlyRowsIgnored: number;
  };
};

interface Props {
  isOpen: boolean;
  onClose: () => void;
  /** The store the admin is currently scoped to; products import into it. */
  storeId: string;
  onSuccess?: () => void;
}

type Step = "upload" | "review";

const WARNING_LABELS: Record<string, string> = {
  "zero-price": "Priced at zero",
  "mojibake-title": "Title repaired",
  "option-name-drift": "Inconsistent option name",
  "no-variants": "No variants found",
  "missing-title": "No title",
};

export function ProductImportModal({
  isOpen,
  onClose,
  storeId,
  onSuccess,
}: Props) {
  const axios = useAxiosAuth();

  const [step, setStep] = useState<Step>("upload");
  const [file, setFile] = useState<File | null>(null);
  const [plan, setPlan] = useState<ImportPlan | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reset = () => {
    setStep("upload");
    setFile(null);
    setPlan(null);
    setError(null);
    setIsLoading(false);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  /**
   * The file is sent as-is rather than parsed here: the backend needs
   * Shopify's original columns to rebuild products from the repeated
   * Handle rows, so re-shaping it client-side would throw away the very
   * structure the importer reads.
   */
  const send = useCallback(
    async (target: File, dryRun: boolean) => {
      const formData = new FormData();
      formData.append("file", target);

      const { data } = await axios.post(
        `/api/catalog/products/import/${storeId}${dryRun ? "/dry-run" : ""}`,
        formData,
        { headers: { "Content-Type": "multipart/form-data" } },
      );
      return data;
    },
    [axios, storeId],
  );

  /**
   * A file in the shape the importer reads.
   *
   * Two products, one of them with variants, because the structure people
   * get wrong is the repeated Handle: a variable product is several rows
   * sharing a handle, with the title and option *names* only on the first
   * and the option *values* on every one. A single-row example would
   * teach the wrong thing.
   */
  const downloadTemplate = () => {
    const rows = [
      {
        Handle: "ankara-tote-bag",
        Title: "Ankara Tote Bag",
        Vendor: "House of Ada",
        Published: "TRUE",
        "Option1 Name": "Colour",
        "Option1 Value": "Indigo",
        "Variant SKU": "TOTE-IND",
        "Variant Price": "18500",
        "Variant Grams": "400",
        "Variant Taxable": "TRUE",
        "Variant Requires Shipping": "TRUE",
      },
      {
        Handle: "ankara-tote-bag",
        Title: "",
        Vendor: "",
        Published: "",
        "Option1 Name": "",
        "Option1 Value": "Rust",
        "Variant SKU": "TOTE-RST",
        "Variant Price": "18500",
        "Variant Grams": "400",
        "Variant Taxable": "TRUE",
        "Variant Requires Shipping": "TRUE",
      },
      {
        Handle: "leather-belt",
        Title: "Leather Belt",
        Vendor: "House of Ada",
        Published: "TRUE",
        "Option1 Name": "Title",
        "Option1 Value": "Default Title",
        "Variant SKU": "BELT-01",
        "Variant Price": "16500",
        "Variant Grams": "200",
        "Variant Taxable": "TRUE",
        "Variant Requires Shipping": "TRUE",
      },
    ];
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Products");
    XLSX.writeFile(wb, "products-template.xlsx");
  };

  const onDrop = useCallback(
    async (accepted: File[]) => {
      const f = accepted[0];
      if (!f) return;

      setError(null);
      setFile(f);
      setIsLoading(true);

      try {
        const result = await send(f, true);
        // The API response may be wrapped by the standard envelope.
        const parsed: ImportPlan = result?.data ?? result;

        if (!parsed?.totals?.productsInFile) {
          setError(
            "No products found in this file. Export your products from Shopify as CSV and try again.",
          );
          setFile(null);
          return;
        }

        setPlan(parsed);
        setStep("review");
      } catch (err: unknown) {
        setError(errorMessage(err, "Could not read that file."));
        setFile(null);
      } finally {
        setIsLoading(false);
      }
    },
    [send],
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: false,
    disabled: isLoading,
    accept: {
      "text/csv": [".csv"],
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [
        ".xlsx",
      ],
    },
  });

  const handleImport = async () => {
    if (!file) return;
    setIsLoading(true);
    setError(null);

    try {
      const result = await send(file, false);
      const r = result?.data ?? result;

      const failed = r?.failures?.length ?? 0;
      if (failed) {
        toast.warning(
          `Imported ${r.importedProducts} product(s); ${failed} could not be imported.`,
        );
      } else {
        toast.success(
          `Imported ${r.importedProducts} product(s) and ${r.importedVariants} variant(s).`,
        );
      }

      onSuccess?.();
      handleClose();
    } catch (err: unknown) {
      setError(errorMessage(err, "Import failed."));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Import products"
      confirmText="Import"
      cancelText="Cancel"
      onConfirm={step === "review" ? handleImport : undefined}
      isLoading={isLoading}
      disableConfirm={
        step !== "review" || !plan?.totals.productsToImport || isLoading
      }
    >
      {error && (
        <div className="mb-4 flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {step === "upload" && (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Upload a Shopify product export (CSV). Products, variants and prices
            come across — images and stock levels are added afterwards.
          </p>

          <div
            {...getRootProps()}
            className={[
              "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-8 text-center transition-colors",
              isDragActive
                ? "border-primary bg-primary/5"
                : "border-muted-foreground/25 hover:border-muted-foreground/40",
              isLoading ? "pointer-events-none opacity-60" : "",
            ].join(" ")}
          >
            <input {...getInputProps()} />
            <UploadCloud className="size-8 text-muted-foreground" />
            <p className="text-sm font-medium">
              {isLoading
                ? "Reading file…"
                : isDragActive
                  ? "Drop the file here"
                  : "Drag a CSV here, or click to choose"}
            </p>
            <p className="text-xs text-muted-foreground">CSV or XLSX</p>
          </div>

          {/* Not everyone importing has a Shopify export to hand — a
              merchant typing their catalogue needs to know the shape,
              and the repeated-Handle structure is hard to describe in a
              sentence. */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-full"
            onClick={downloadTemplate}
          >
            <Download size={14} className="mr-2" />
            Download example template
          </Button>
        </div>
      )}

      {step === "review" && plan && (
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <FileText className="size-4 shrink-0 text-muted-foreground" />
              <span className="truncate font-medium">{file?.name}</span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={reset}
              disabled={isLoading}
            >
              <ArrowLeft className="mr-1 size-3.5" />
              Change file
            </Button>
          </div>

          {/* Counts first: the row count of a Shopify export is never the
              number of products, so this is the number that matters. */}
          <div className="grid grid-cols-3 gap-3">
            <Stat
              value={plan.totals.productsToImport}
              label="Products"
              emphasis
            />
            <Stat value={plan.totals.variantsToImport} label="Variants" />
            <Stat value={plan.totals.productsSkipped} label="Skipped" />
          </div>

          {plan.willImport.length > 0 && (
            <section className="space-y-2">
              <h3 className="text-sm font-medium">Will be imported</h3>
              <div className="max-h-56 overflow-y-auto rounded-md border">
                {plan.willImport.map((p) => (
                  <div
                    key={p.handle}
                    className="flex items-center justify-between gap-3 border-b px-3 py-2 text-sm last:border-b-0"
                  >
                    <span className="min-w-0 flex-1 truncate">{p.title}</span>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {p.variantCount}{" "}
                      {p.variantCount === 1 ? "variant" : "variants"}
                    </span>
                    <Badge
                      variant={p.status === "active" ? "default" : "secondary"}
                      className="shrink-0"
                    >
                      {p.status === "active" ? "Published" : "Draft"}
                    </Badge>
                  </div>
                ))}
              </div>
              {/* Explains the Draft badges above, which would otherwise look
                  like a mistake on products that are active in Shopify. */}
              <p className="text-xs text-muted-foreground">
                Products hidden from your Shopify storefront come in as drafts,
                so nothing goes live that was not already live.
              </p>
            </section>
          )}

          {plan.skipped.length > 0 && (
            <section className="space-y-2">
              <h3 className="text-sm font-medium">
                Skipped ({plan.skipped.length})
              </h3>
              <div className="max-h-32 overflow-y-auto rounded-md border bg-muted/30">
                {plan.skipped.map((s) => (
                  <div
                    key={s.handle}
                    className="flex items-center justify-between gap-3 border-b px-3 py-1.5 text-xs last:border-b-0"
                  >
                    <span className="min-w-0 flex-1 truncate text-muted-foreground">
                      {s.title || s.handle}
                    </span>
                    <span className="shrink-0 text-muted-foreground">
                      {s.reason}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {plan.warnings.length > 0 && (
            <section className="space-y-2">
              <h3 className="flex items-center gap-1.5 text-sm font-medium">
                <AlertTriangle className="size-3.5 text-amber-500" />
                Worth checking ({plan.warnings.length})
              </h3>
              <div className="max-h-32 overflow-y-auto rounded-md border border-amber-200 bg-amber-50 dark:border-amber-900/40 dark:bg-amber-950/20">
                {plan.warnings.map((w, i) => (
                  <div
                    key={`${w.handle}-${i}`}
                    className="border-b border-amber-200/60 px-3 py-1.5 text-xs last:border-b-0 dark:border-amber-900/30"
                  >
                    <span className="font-medium">
                      {WARNING_LABELS[w.kind] ?? w.kind}
                    </span>
                    <span className="text-muted-foreground"> — {w.detail}</span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </Modal>
  );
}

function Stat({
  value,
  label,
  emphasis,
}: {
  value: number;
  label: string;
  emphasis?: boolean;
}) {
  return (
    <div className="rounded-md border p-3 text-center">
      <div
        className={[
          "text-xl font-semibold tabular-nums",
          emphasis ? "text-foreground" : "text-muted-foreground",
        ].join(" ")}
      >
        {value}
      </div>
      <div className="text-xs text-muted-foreground">{label}</div>
    </div>
  );
}
