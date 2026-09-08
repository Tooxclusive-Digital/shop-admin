"use client";

import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import * as XLSX from "xlsx";
import { AlertCircle, Check, Download, UploadCloud } from "lucide-react";
import { toast } from "sonner";

import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import Modal from "@/shared/ui/modal";
import { Button } from "@/shared/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";

/** What the import endpoint reads off each row. */
const TARGET_FIELDS = [
  { key: "spentAt", label: "Date", required: true },
  { key: "amount", label: "Amount", required: true },
  { key: "category", label: "Category", required: true },
  { key: "supplier", label: "Supplier", required: false },
  { key: "note", label: "Note", required: false },
  { key: "coversFrom", label: "Covers from", required: false },
  { key: "coversTo", label: "Covers to", required: false },
] as const;

type TargetKey = (typeof TARGET_FIELDS)[number]["key"];

/** Headers a merchant's own spreadsheet is likely to use. */
const ALIASES: Record<string, TargetKey> = {
  date: "spentAt",
  spentat: "spentAt",
  datespent: "spentAt",
  transactiondate: "spentAt",
  amount: "amount",
  cost: "amount",
  value: "amount",
  total: "amount",
  category: "category",
  expensecategory: "category",
  type: "category",
  supplier: "supplier",
  vendor: "supplier",
  paidto: "supplier",
  payee: "supplier",
  note: "note",
  notes: "note",
  description: "note",
  memo: "note",
  coversfrom: "coversFrom",
  periodstart: "coversFrom",
  coversto: "coversTo",
  periodend: "coversTo",
};

function buildAutoMapping(headers: string[]): Record<string, string> {
  const mapping: Record<string, string> = {};
  for (const h of headers) {
    const norm = h.toLowerCase().replace(/[\s_\-.]/g, "");
    const match = ALIASES[norm];
    if (match && !Object.values(mapping).includes(match)) mapping[h] = match;
  }
  return mapping;
}

async function parseFile(file: File): Promise<{
  headers: string[];
  rows: Record<string, string>[];
}> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: "array" });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  // raw:false so dates come through as the text the merchant typed rather
  // than Excel serials — the backend reads both, but text is what the
  // per-row error message can quote back to them.
  const raw = XLSX.utils.sheet_to_json<Record<string, string>>(sheet, {
    defval: "",
    raw: false,
  });

  if (!raw.length) return { headers: [], rows: [] };
  return { headers: Object.keys(raw[0]), rows: raw };
}

function transformRows(
  rows: Record<string, string>[],
  mapping: Record<string, string>,
) {
  return rows.map((row) => {
    const out: Record<string, string> = {};
    for (const [col, field] of Object.entries(mapping)) {
      if (!field) continue;
      const val = String(row[col] ?? "").trim();
      if (val) out[field] = val;
    }
    return out;
  });
}

type ImportResult = {
  imported: number;
  skipped: number;
  errors: Array<{ row: number; message: string }>;
  createdCategories: string[];
  createdSuppliers: string[];
};

const UNSET = "__none__";
type Step = "upload" | "mapping" | "result";

/**
 * Importing a spreadsheet of expenses.
 *
 * Three steps rather than two: the backend validates per row and reports
 * what it skipped, so the result is worth showing rather than collapsing
 * into a toast. A merchant who imports 300 rows and loses 4 needs to know
 * which 4 and why.
 */
export function ExpenseBulkUploadModal({
  isOpen,
  onClose,
  storeId,
  onSuccess,
}: {
  isOpen: boolean;
  onClose: () => void;
  storeId?: string | null;
  onSuccess?: () => void;
}) {
  const axios = useAxiosAuth();

  const [step, setStep] = useState<Step>("upload");
  const [rows, setRows] = useState<Record<string, string>[]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [result, setResult] = useState<ImportResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reset = () => {
    setStep("upload");
    setRows([]);
    setHeaders([]);
    setMapping({});
    setResult(null);
    setError(null);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const onDrop = useCallback(async (accepted: File[]) => {
    const f = accepted[0];
    if (!f) return;
    setError(null);

    try {
      const parsed = await parseFile(f);
      if (!parsed.headers.length) {
        setError("That file looks empty.");
        return;
      }
      setHeaders(parsed.headers);
      setRows(parsed.rows);
      setMapping(buildAutoMapping(parsed.headers));
      setStep("mapping");
    } catch {
      setError("Could not read that file. It needs to be a CSV or Excel file.");
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "text/csv": [".csv"],
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [
        ".xlsx",
      ],
      "application/vnd.ms-excel": [".xls"],
    },
    multiple: false,
  });

  const mapped = new Set(Object.values(mapping).filter(Boolean));
  const missingRequired = TARGET_FIELDS.filter(
    (f) => f.required && !mapped.has(f.key),
  );

  const handleUpload = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const transformed = transformRows(rows, mapping);
      const ws = XLSX.utils.json_to_sheet(transformed);
      const csv = XLSX.utils.sheet_to_csv(ws);
      const form = new FormData();
      form.append(
        "file",
        new Blob([csv], { type: "text/csv" }),
        "expenses.csv",
      );

      const res = await axios.post<{ data: ImportResult }>(
        `/api/expenses/bulk${storeId ? `?storeId=${storeId}` : ""}`,
        form,
        { headers: { "Content-Type": "multipart/form-data" } },
      );

      const data = res.data?.data ?? (res.data as unknown as ImportResult);

      if (data.imported) {
        toast.success(
          `${data.imported} expense${data.imported === 1 ? "" : "s"} imported`,
        );
        onSuccess?.();
      }

      // A clean import needs no summary — the toast says it and the rows
      // are on the page behind. The result screen is for the case where
      // something was left out and the merchant has to know which rows
      // and why, which a toast cannot carry.
      if (!data.errors.length) {
        handleClose();
        return;
      }

      setResult(data);
      setStep("result");
    } catch (err: unknown) {
      const e = err as {
        response?: {
          data?: { error?: { message?: string }; message?: string };
        };
      };
      setError(
        e?.response?.data?.error?.message ??
          e?.response?.data?.message ??
          "That import failed. Try again.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * A file with the right headers, so a merchant can start from it.
   *
   * Two rows on purpose. The first is an ordinary expense with the period
   * columns blank, which says "optional" better than any instruction; the
   * second is rent paid a year upfront, which is the case most likely to
   * be recorded wrongly here and the reason those columns exist.
   */
  const downloadTemplate = () => {
    const ws = XLSX.utils.json_to_sheet([
      {
        Date: "05/09/2026",
        Amount: "30000",
        Category: "Transport",
        Supplier: "",
        Note: "Fuel for deliveries",
        "Covers from": "",
        "Covers to": "",
      },
      {
        Date: "01/09/2026",
        Amount: "2400000",
        Category: "Rent",
        Supplier: "Landlord",
        Note: "Annual shop rent",
        "Covers from": "01/09/2026",
        "Covers to": "31/08/2027",
      },
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Expenses");
    XLSX.writeFile(wb, "expenses-template.xlsx");
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Import expenses"
      confirmText={step === "mapping" ? "Import" : undefined}
      onConfirm={step === "mapping" ? handleUpload : undefined}
      isLoading={isLoading}
    >
      <div className="space-y-4">
        {step === "upload" && (
          <div className="space-y-4">
            <div
              {...getRootProps()}
              className={`flex cursor-pointer flex-col items-center rounded-lg border border-dashed px-6 py-10 text-center transition-colors hover:border-primary/50 hover:bg-muted/30 ${
                isDragActive ? "border-primary bg-muted/30" : ""
              }`}
            >
              <input {...getInputProps()} />
              <UploadCloud className="mb-3 size-9 text-muted-foreground" />
              <p className="text-sm font-medium">
                Drop a spreadsheet, or click to choose one
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                CSV or Excel, up to 2,000 rows
              </p>
            </div>

            <div className="rounded-md border bg-muted/30 px-4 py-3">
              <p className="text-sm font-medium">What it needs</p>
              <p className="mt-1 text-xs text-muted-foreground">
                A date, an amount and a category on every row. Supplier and note
                are optional. Categories and suppliers that do not exist yet are
                created for you. Receipts cannot come from a spreadsheet —
                attach those by editing the expense.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={downloadTemplate}
              >
                <Download className="size-4" />
                Download a template
              </Button>
            </div>
          </div>
        )}

        {step === "mapping" && (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              {rows.length} row{rows.length === 1 ? "" : "s"} found. Check the
              columns line up.
            </p>

            <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
              {headers.map((h) => (
                <div
                  key={h}
                  className="grid grid-cols-2 items-center gap-3 text-sm"
                >
                  <span className="truncate text-muted-foreground" title={h}>
                    {h}
                  </span>
                  <Select
                    value={mapping[h] || UNSET}
                    onValueChange={(v) =>
                      setMapping((m) => ({ ...m, [h]: v === UNSET ? "" : v }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Ignore this column" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={UNSET}>Ignore this column</SelectItem>
                      {TARGET_FIELDS.map((f) => (
                        <SelectItem key={f.key} value={f.key}>
                          {f.label}
                          {f.required ? " *" : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ))}
            </div>

            {missingRequired.length ? (
              <p className="flex items-start gap-2 text-sm text-destructive">
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                Still needs a column for{" "}
                {missingRequired.map((f) => f.label).join(", ")}.
              </p>
            ) : null}
          </div>
        )}

        {step === "result" && result && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-sm">
              <Check className="size-4 text-emerald-600" />
              <span className="font-medium">{result.imported} imported</span>
              <span className="text-muted-foreground">
                · {result.skipped} left out
              </span>
            </div>

            {result.createdCategories.length ? (
              <p className="text-xs text-muted-foreground">
                New categories created: {result.createdCategories.join(", ")}
              </p>
            ) : null}
            {result.createdSuppliers.length ? (
              <p className="text-xs text-muted-foreground">
                New suppliers created: {result.createdSuppliers.join(", ")}
              </p>
            ) : null}

            {result.errors.length ? (
              <div className="space-y-1.5">
                <p className="text-sm font-medium">These rows were left out</p>
                <div className="max-h-48 space-y-1 overflow-y-auto rounded-md border p-3">
                  {result.errors.map((e) => (
                    <p key={e.row} className="text-xs text-muted-foreground">
                      <span className="font-medium text-foreground">
                        Row {e.row}
                      </span>{" "}
                      — {e.message}
                    </p>
                  ))}
                </div>
              </div>
            ) : null}

            <Button type="button" onClick={handleClose} className="w-full">
              Done
            </Button>
          </div>
        )}

        {error ? (
          <p className="flex items-start gap-2 text-sm text-destructive">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            {error}
          </p>
        ) : null}
      </div>
    </Modal>
  );
}
