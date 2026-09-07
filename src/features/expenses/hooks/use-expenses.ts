"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import {
  createCategoryApi,
  createExpenseApi,
  createSupplierApi,
  deleteExpenseApi,
  fetchCategories,
  fetchExpenses,
  fetchSuppliers,
  updateExpenseApi,
  type ExpenseFilters,
} from "../api/expenses.api";
import type { ExpenseInput } from "../types/expense.type";

/** The backend's message, not axios's "Request failed with status 400". */
function apiMessage(err: unknown, fallback: string): string {
  return (
    (err as { response?: { data?: { error?: { message?: string } } } })
      ?.response?.data?.error?.message ?? fallback
  );
}

export function useExpenses(filters: ExpenseFilters) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  const listKey = ["expenses", "list", filters];

  const expensesQuery = useQuery({
    queryKey: listKey,
    enabled: !!session?.backendTokens?.accessToken,
    queryFn: () => fetchExpenses(axios, filters),
  });

  // Every mutation invalidates the whole "expenses" prefix rather than
  // one filtered key: an expense's date or category can move it between
  // filters, so the list it left has to refetch as well as the one it
  // joined.
  const invalidate = () =>
    qc.invalidateQueries({ queryKey: ["expenses"] });

  const createExpense = useMutation({
    mutationFn: (payload: ExpenseInput) => createExpenseApi(axios, payload),
    onSuccess: () => {
      toast.success("Expense recorded");
      invalidate();
    },
    onError: (err) => toast.error(apiMessage(err, "Could not save")),
  });

  const updateExpense = useMutation({
    mutationFn: (args: { id: string; payload: Partial<ExpenseInput> }) =>
      updateExpenseApi(axios, args.id, args.payload),
    onSuccess: invalidate,
    onError: (err) => toast.error(apiMessage(err, "Could not save")),
  });

  const deleteExpense = useMutation({
    mutationFn: (id: string) => deleteExpenseApi(axios, id),
    onSuccess: () => {
      toast.success("Expense deleted");
      invalidate();
    },
    onError: (err) => toast.error(apiMessage(err, "Could not delete")),
  });

  return {
    expenses: expensesQuery.data?.data ?? [],
    total: expensesQuery.data?.total ?? 0,
    totalAmount: expensesQuery.data?.totalAmount ?? 0,
    isLoading: expensesQuery.isLoading,
    createExpense,
    updateExpense,
    deleteExpense,
  };
}

/**
 * Categories and suppliers.
 *
 * Both create methods reuse an existing row of the same name on the
 * backend, so calling create with a name that already exists is safe —
 * which is what lets the combobox create inline without checking first.
 */
export function useExpenseLookups() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  const enabled = !!session?.backendTokens?.accessToken;

  const categoriesQuery = useQuery({
    queryKey: ["expenses", "categories"],
    enabled,
    queryFn: () => fetchCategories(axios),
  });

  const suppliersQuery = useQuery({
    queryKey: ["expenses", "suppliers"],
    enabled,
    queryFn: () => fetchSuppliers(axios),
  });

  const createCategory = useMutation({
    mutationFn: (name: string) => createCategoryApi(axios, name),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["expenses", "categories"] }),
    onError: (err) =>
      toast.error(apiMessage(err, "Could not create that category")),
  });

  const createSupplier = useMutation({
    mutationFn: (name: string) => createSupplierApi(axios, name),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["expenses", "suppliers"] }),
    onError: (err) =>
      toast.error(apiMessage(err, "Could not create that supplier")),
  });

  return {
    categories: categoriesQuery.data ?? [],
    suppliers: suppliersQuery.data ?? [],
    isLoading: categoriesQuery.isLoading || suppliersQuery.isLoading,
    createCategory,
    createSupplier,
  };
}
