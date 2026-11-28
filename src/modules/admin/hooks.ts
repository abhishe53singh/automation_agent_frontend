"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { isApiError } from "@/shared/lib/api";

import {
  adminKeys,
  getOverview,
  listAdminUsers,
  setUserRole,
  type AdminRange,
  type AdminUserQuery,
} from "./api";

export function useAdminOverview(range: AdminRange) {
  return useQuery({
    queryKey: adminKeys.overview(range),
    queryFn: ({ signal }) => getOverview(range, signal),
    staleTime: 60_000,
    placeholderData: keepPreviousData,
    meta: { redirectOnDenied: true },
  });
}

export function useAdminUsers(query: AdminUserQuery) {
  return useQuery({
    queryKey: adminKeys.users(query),
    queryFn: ({ signal }) => listAdminUsers(query, signal),
    staleTime: 30_000,
    placeholderData: keepPreviousData,
    meta: { redirectOnDenied: true },
  });
}

export function useSetUserRole() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { redirectOnDenied: true },
    mutationFn: ({ userId, role }: { userId: string; role: "USER" | "ADMIN" }) =>
      setUserRole(userId, role),
    onSuccess: (user) => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.all });
      toast.success(`${user.username} is now ${user.role === "ADMIN" ? "an ADMIN" : "a USER"}.`);
    },
    onError: (error) => {
      // Lost access is handled by a redirect (see guard.ts), not a toast.
      if (isApiError(error) && (error.code === "forbidden" || error.code === "unauthorized")) return;
      toast.error(isApiError(error) ? error.message : "Could not change the user type.");
    },
  });
}
