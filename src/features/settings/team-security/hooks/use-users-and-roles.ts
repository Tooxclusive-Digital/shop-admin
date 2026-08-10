"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchUsers, removeUser, restoreUser } from "../api/users.api";
import { User } from "../types/user.type";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useSession } from "next-auth/react";
import { toast } from "sonner";

export function useUsersAndRoles() {
  const axios = useAxiosAuth();
  const { data: session } = useSession();
  const queryClient = useQueryClient();

  const { data, isLoading, isError, error } = useQuery<User[]>({
    queryKey: ["users"],
    queryFn: async () => fetchUsers(axios),
    enabled: !!session?.backendTokens.accessToken,
    refetchOnMount: true,
  });

  const users = data ?? [];

  const [removingUser, setRemovingUser] = useState<User | null>(null);

  const removeMutation = useMutation({
    mutationFn: (userId: string) => removeUser(axios, userId),
    onSuccess: () => {
      toast.success("User removed.");
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
    onError: (err: any) => {
      toast.error(
        err?.response?.data?.error?.message ?? "Could not remove user.",
      );
    },
  });

  const restoreMutation = useMutation({
    mutationFn: (userId: string) => restoreUser(axios, userId),
    onSuccess: () => {
      toast.success("User restored.");
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
    onError: (err: any) => {
      toast.error(
        err?.response?.data?.error?.message ?? "Could not restore user.",
      );
    },
  });

  const confirmRemove = async () => {
    if (!removingUser) return;
    await removeMutation.mutateAsync(removingUser.id);
    setRemovingUser(null);
  };

  // modal state
  const [isOpen, setIsOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  const openInvite = () => {
    setIsEditing(false);
    setSelectedUser(null);
    setIsOpen(true);
  };

  const openEdit = (user: User) => {
    setIsEditing(true);
    setSelectedUser(user);
    setIsOpen(true);
  };

  const closeModal = () => setIsOpen(false);

  const fetchError =
    error instanceof Error ? error.message : error ? String(error) : null;

  // role label mapper (reusable)
  const roleLabel = useMemo(
    () => (role?: string) => {
      switch (role) {
        case "owner":
          return "Owner";
        case "manager":
          return "Manager";
        case "staff":
          return "Staff";
        case "support":
          return "Support";
        default:
          return "Unknown";
      }
    },
    []
  );

  return {
    users,
    isLoading,
    isError,
    fetchError,

    isOpen,
    isEditing,
    selectedUser,

    openInvite,
    openEdit,
    closeModal,

    roleLabel,

    removingUser,
    setRemovingUser,
    confirmRemove,
    isRemoving: removeMutation.isPending,

    restoreUser: (user: User) => restoreMutation.mutate(user.id),
    isRestoring: restoreMutation.isPending,
  };
}
