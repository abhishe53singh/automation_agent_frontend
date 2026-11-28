"use client";

import * as React from "react";
import { Building2, PlusCircle, Search } from "lucide-react";

import { Button } from "@/shared/ui/Button";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Input } from "@/shared/ui/Input";
import { Skeleton } from "@/shared/ui/Skeleton";
import { ErrorNotice } from "@/shared/ui/AsyncBoundary";
import { useBusinesses, useMyChats } from "@/modules/whatsapp/hooks";
import { BusinessCard } from "@/modules/whatsapp/components/BusinessCard";
import { CreateBusinessDialog } from "@/modules/whatsapp/components/CreateBusinessDialog";

export default function WhatsAppBusinessesPage() {
  const { data: businesses, isLoading, error, refetch } = useBusinesses();
  const { data: me } = useMyChats();
  const isOwner = me?.is_owner ?? false;
  const [search, setSearch] = React.useState("");
  const [creating, setCreating] = React.useState(false);

  const q = search.trim().toLowerCase();
  const filtered = (businesses ?? []).filter(
    (b) => !q || b.name.toLowerCase().includes(q) || (b.industry ?? "").toLowerCase().includes(q),
  );

  return (
    <div className="flex-1 space-y-6 p-4 sm:p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {isOwner ? "Businesses" : "My chats"}
          </h1>
          <p className="text-sm text-muted-foreground">
            {isOwner
              ? "Every business you run WhatsApp for. Open one to set up its number, AI agent and team."
              : "The business chats the owner assigned to you."}
          </p>
        </div>
        {isOwner ? (
          <Button className="gap-2" onClick={() => setCreating(true)}>
            <PlusCircle className="h-4 w-4" />
            Add business
          </Button>
        ) : null}
      </div>

      {(businesses?.length ?? 0) > 3 ? (
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" aria-hidden />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search businesses…"
            className="pl-9"
            aria-label="Search businesses"
          />
        </div>
      ) : null}

      {error ? (
        <ErrorNotice error={error} onRetry={() => void refetch()} />
      ) : isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-40 rounded-xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Building2 className="h-10 w-10 text-muted-foreground" />}
          title={q ? "No businesses match your search" : isOwner ? "No businesses yet" : "No chats assigned to you"}
          description={
            q
              ? "Try a different name."
              : isOwner
                ? "Add your first business, then connect its WhatsApp number and switch on the AI."
                : "Ask the account owner to assign you to a business chat."
          }
          action={
            isOwner && !q ? (
              <Button className="gap-2" onClick={() => setCreating(true)}>
                <PlusCircle className="h-4 w-4" />
                Add business
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((b) => (
            <BusinessCard key={b.id} business={b} />
          ))}
        </div>
      )}

      <CreateBusinessDialog open={creating} onOpenChange={setCreating} />
    </div>
  );
}
