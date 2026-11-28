"use client";

import * as React from "react";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Search } from "lucide-react";

import type { AdminRange, AdminUserQuery, AdminUserSort } from "../api";
import { formatCost, formatTokens, formatWhen, RANGE_LABEL } from "../format";
import { useAdminDeniedRedirect } from "../guard";
import { useAdminUsers, useSetUserRole } from "../hooks";
import { useMe } from "@/modules/users/hooks";
import { cn } from "@/shared/lib/cn";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Skeleton } from "@/shared/ui";

const PAGE_SIZE = 25;

function useDebounced<T>(value: T, ms = 300): T {
  const [debounced, setDebounced] = React.useState(value);
  React.useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return debounced;
}

function SortHeader({
  label,
  column,
  sort,
  order,
  onSort,
  align = "right",
}: {
  label: string;
  column: AdminUserSort;
  sort: AdminUserSort;
  order: "asc" | "desc";
  onSort: (column: AdminUserSort) => void;
  align?: "left" | "right";
}) {
  const activeSort = sort === column;
  const Icon = order === "desc" ? ArrowDown : ArrowUp;
  return (
    <th
      scope="col"
      aria-sort={activeSort ? (order === "desc" ? "descending" : "ascending") : "none"}
      className={cn("pb-2 pr-4 font-medium", align === "right" && "text-right")}
    >
      <button
        type="button"
        onClick={() => onSort(column)}
        className={cn(
          "inline-flex items-center gap-1 uppercase hover:text-foreground",
          activeSort && "text-foreground",
        )}
      >
        {label}
        {activeSort ? <Icon className="h-3 w-3" aria-hidden /> : null}
      </button>
    </th>
  );
}

export function AdminUsersTable({ range }: { range: AdminRange }) {
  const me = useMe();
  const [search, setSearch] = React.useState("");
  const [role, setRole] = React.useState<"" | "USER" | "ADMIN">("");
  const [sort, setSort] = React.useState<AdminUserSort>("tokens");
  const [order, setOrder] = React.useState<"asc" | "desc">("desc");
  const debouncedSearch = useDebounced(search);

  // The page belongs to one filter combination: any filter change is page 1.
  const filterKey = JSON.stringify([debouncedSearch, role, range, sort, order]);
  const [paging, setPaging] = React.useState({ key: filterKey, page: 1 });
  const page = paging.key === filterKey ? paging.page : 1;
  const setPage = (next: (current: number) => number) =>
    setPaging({ key: filterKey, page: next(page) });

  const query: AdminUserQuery = {
    range,
    search: debouncedSearch,
    role: role || undefined,
    sort,
    order,
    page,
    pageSize: PAGE_SIZE,
  };
  const users = useAdminUsers(query);
  const setUserRole = useSetUserRole();
  const data = users.data;
  const pages = data ? Math.max(1, Math.ceil(data.total / data.page_size)) : 1;
  const period = RANGE_LABEL[range].toLowerCase();
  const denied = useAdminDeniedRedirect(users.error ?? setUserRole.error);

  function onSort(column: AdminUserSort) {
    if (column === sort) {
      setOrder((current) => (current === "desc" ? "asc" : "desc"));
    } else {
      setSort(column);
      setOrder(column === "username" ? "asc" : "desc");
    }
  }

  if (denied) return null;

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5">
            <CardTitle>Users</CardTitle>
            <CardDescription>
              Token use, cost and chats started in the {period}. Change a user&apos;s type to give
              or remove admin rights.
            </CardDescription>
          </div>
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <label className="relative flex-1 sm:w-64 sm:flex-none">
              <span className="sr-only">Search users</span>
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search name or email"
                className="h-9 w-full rounded-md border border-input bg-background pl-8 pr-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </label>
            <label>
              <span className="sr-only">User type</span>
              <select
                value={role}
                onChange={(event) => setRole(event.target.value as "" | "USER" | "ADMIN")}
                className="h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="">All types</option>
                <option value="USER">USER</option>
                <option value="ADMIN">ADMIN</option>
              </select>
            </label>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {users.error ? (
          <p className="text-sm text-muted-foreground">
            Could not load users.{" "}
            <button type="button" className="text-primary hover:underline" onClick={() => void users.refetch()}>
              Try again
            </button>
          </p>
        ) : (
          <div className={cn("overflow-x-auto", users.isPlaceholderData && "opacity-70")}>
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase text-muted-foreground">
                <tr>
                  <SortHeader label="User" column="username" sort={sort} order={order} onSort={onSort} align="left" />
                  <th scope="col" className="pb-2 pr-4 font-medium">Type</th>
                  <SortHeader label="Tokens" column="tokens" sort={sort} order={order} onSort={onSort} />
                  <SortHeader label="Cost" column="cost" sort={sort} order={order} onSort={onSort} />
                  <SortHeader label="Chats" column="chats" sort={sort} order={order} onSort={onSort} />
                  <SortHeader label="Last active" column="last_active" sort={sort} order={order} onSort={onSort} />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {users.isPending
                  ? Array.from({ length: 6 }, (_, index) => (
                      <tr key={index}>
                        <td colSpan={6} className="py-2">
                          <Skeleton className="h-8 w-full" />
                        </td>
                      </tr>
                    ))
                  : null}
                {data && data.items.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-muted-foreground">
                      No users match.
                    </td>
                  </tr>
                ) : null}
                {data?.items.map((user) => {
                  const isMe = user.id === me.data?.id;
                  return (
                    <tr key={user.id}>
                      <td className="py-2.5 pr-4">
                        <p className="font-medium text-foreground">
                          {user.username}
                          {isMe ? <span className="ml-1 text-xs text-muted-foreground">(you)</span> : null}
                          {!user.is_active ? (
                            <Badge variant="neutral" className="ml-2 align-middle">Inactive</Badge>
                          ) : null}
                        </p>
                        <p className="text-xs text-muted-foreground">{user.email}</p>
                      </td>
                      <td className="py-2.5 pr-4">
                        <label>
                          <span className="sr-only">User type for {user.username}</span>
                          <select
                            value={user.role}
                            disabled={isMe || setUserRole.isPending}
                            title={isMe ? "You cannot change your own user type" : undefined}
                            onChange={(event) =>
                              setUserRole.mutate({
                                userId: user.id,
                                role: event.target.value as "USER" | "ADMIN",
                              })
                            }
                            className="h-8 rounded-md border border-input bg-background px-2 text-xs text-foreground disabled:opacity-60"
                          >
                            <option value="USER">USER</option>
                            <option value="ADMIN">ADMIN</option>
                          </select>
                        </label>
                      </td>
                      <td className="py-2.5 pr-4 text-right tabular-nums text-foreground">
                        {formatTokens(user.tokens)}
                      </td>
                      <td className="py-2.5 pr-4 text-right tabular-nums text-foreground">
                        {formatCost(user.cost)}
                      </td>
                      <td className="py-2.5 pr-4 text-right tabular-nums text-foreground">
                        {formatTokens(user.chats_started)}
                      </td>
                      <td className="py-2.5 pr-4 text-right text-muted-foreground">
                        {formatWhen(user.last_active_at)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {data ? (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>
              {data.total === 0
                ? "0 users"
                : `${(data.page - 1) * data.page_size + 1}–${Math.min(data.page * data.page_size, data.total)} of ${formatTokens(data.total)} users`}
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                <ChevronLeft aria-hidden />
                Previous
              </Button>
              <span>
                Page {page} of {pages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= pages}
                onClick={() => setPage((current) => Math.min(pages, current + 1))}
              >
                Next
                <ChevronRight aria-hidden />
              </Button>
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
