import { AxiosInstance } from "axios";
import type {
  Expense,
  ExpenseCategory,
  ExpenseInput,
  ExpenseListResponse,
  Supplier,
} from "../types/expense.type";

export type ExpenseFilters = {
  from?: string;
  to?: string;
  categoryId?: string;
  supplierId?: string;
  /** The active store. Omitted shows every store's spending. */
  storeId?: string;
  limit?: number;
  offset?: number;
};

export async function fetchExpenses(
  axios: AxiosInstance,
  filters: ExpenseFilters,
): Promise<ExpenseListResponse> {
  const res = await axios.get("/api/expenses", { params: filters });
  return res.data.data;
}

export async function createExpenseApi(
  axios: AxiosInstance,
  payload: ExpenseInput,
): Promise<Expense> {
  const res = await axios.post("/api/expenses", payload);
  return res.data.data;
}

export async function updateExpenseApi(
  axios: AxiosInstance,
  expenseId: string,
  payload: Partial<ExpenseInput>,
): Promise<Expense> {
  const res = await axios.patch(`/api/expenses/${expenseId}`, payload);
  return res.data.data;
}

export async function deleteExpenseApi(
  axios: AxiosInstance,
  expenseId: string,
): Promise<void> {
  await axios.delete(`/api/expenses/${expenseId}`);
}

export async function fetchCategories(
  axios: AxiosInstance,
): Promise<ExpenseCategory[]> {
  const res = await axios.get("/api/expenses/categories");
  return res.data.data;
}

export async function createCategoryApi(
  axios: AxiosInstance,
  name: string,
): Promise<ExpenseCategory> {
  const res = await axios.post("/api/expenses/categories", { name });
  return res.data.data;
}

export async function fetchSuppliers(
  axios: AxiosInstance,
): Promise<Supplier[]> {
  const res = await axios.get("/api/expenses/suppliers");
  return res.data.data;
}

export async function createSupplierApi(
  axios: AxiosInstance,
  name: string,
): Promise<Supplier> {
  const res = await axios.post("/api/expenses/suppliers", { name });
  return res.data.data;
}

/**
 * Uploads a receipt straight to S3 and returns the key to store.
 *
 * Two steps rather than posting the file through the API: the browser
 * PUTs to a presigned URL, so a large photo never passes through the
 * server. The key is what the expense holds — the file itself is private
 * and read back through a short-lived signed URL.
 */
export async function uploadReceipt(
  axios: AxiosInstance,
  file: File,
): Promise<string> {
  const res = await axios.post("/api/expenses/receipt-upload-url", {
    fileName: file.name,
    contentType: file.type || "application/octet-stream",
  });
  const { key, uploadUrl } = res.data.data as {
    key: string;
    uploadUrl: string;
  };

  // Plain fetch, not the authed axios instance: this goes to S3, and
  // sending an Authorization header would break the presigned signature.
  const put = await fetch(uploadUrl, {
    method: "PUT",
    body: file,
    headers: { "Content-Type": file.type || "application/octet-stream" },
  });
  if (!put.ok) throw new Error("Could not upload that receipt");

  return key;
}
