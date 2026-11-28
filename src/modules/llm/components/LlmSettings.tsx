"use client";

import type { Route } from "next";
import Link from "next/link";

import { useMe } from "@/modules/users/hooks";
import { ProviderList } from "./ProviderList";
import { ModelList } from "./ModelList";
import { RegistryTransfer } from "./RegistryTransfer";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Skeleton,
} from "@/shared/ui";

/**
 * The /settings/llm screen (item 25): the whole LLM registry in one place —
 * providers, their models, the cost fields and the 409 conflict UX.
 */
export function LlmSettings() {
  const me = useMe();

  if (me.isPending) {
    return (
      <div className="max-w-4xl space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  const personal = me.data?.model_source === "personal";
  // Own models: always editable. Platform models: admins only.
  const readOnly = !personal && !me.data?.is_admin;

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-semibold text-foreground">Models &amp; providers</h1>
          <Badge variant={personal ? "info" : "neutral"}>
            {personal ? "Your own models" : "Platform models"}
          </Badge>
          {readOnly ? <Badge variant="neutral">View only</Badge> : null}
        </div>
        <p className="text-sm text-muted-foreground">
          {personal
            ? "Providers and models you added. Only your account sees and uses them. API keys are write-only: the registry only ever reports whether a key exists."
            : readOnly
              ? "The models the platform provides for your chats. Administrators manage this list."
              : "The platform registry shared by every user on platform models. API keys are write-only: the registry only ever reports whether a key exists."}{" "}
          <Link href={"/settings/preferences" as Route} className="text-primary hover:underline">
            {personal ? "Switch to platform models" : "Use your own models instead"}
          </Link>
        </p>
      </div>

      {readOnly ? null : <RegistryTransfer />}

      <ProviderList readOnly={readOnly} />
      <ModelList readOnly={readOnly} />

      {readOnly ? null : (
      <Card>
        <CardHeader>
          <CardTitle>Archive vs. delete</CardTitle>
          <CardDescription>
            Nothing is ever erased from the registry, so chat history always stays intact.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p>
            <strong className="text-foreground">Archive</strong> hides a model or provider from new
            chats. Chats that already use it keep working. Unarchive it from the Archived tab.
          </p>
          <p>
            <strong className="text-foreground">Delete</strong> removes it from every model
            selection, including chats that used it: their messages stay, but they must pick another
            model to continue. Restore it from the Deleted tab.
          </p>
          <p>
            Archiving or deleting a provider does the same for all of its models, without changing
            them; restoring the provider brings them back.
          </p>
        </CardContent>
      </Card>
      )}
    </div>
  );
}
