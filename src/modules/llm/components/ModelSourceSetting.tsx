"use client";

import Link from "next/link";
import { toast } from "sonner";

import { useMe, useUpdateModelSource } from "@/modules/users/hooks";
import { isApiError } from "@/shared/lib/api";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Checkbox,
  Skeleton,
} from "@/shared/ui";

/**
 * Per-account model source. Unchecked = the platform's models (managed by
 * admins, read-only for everyone else). Checked = only the providers and
 * models this user adds, with their own API keys. Each account has its own
 * setting and its own list; nobody else ever sees or uses it.
 */
export function ModelSourceSetting() {
  const me = useMe();
  const update = useUpdateModelSource();

  const personal = me.data?.model_source === "personal";
  const pending = update.isPending;

  function onChange(checked: boolean) {
    const next = checked ? "personal" : "platform";
    update.mutate(next, {
      onSuccess: () =>
        toast.success(
          next === "personal"
            ? "Using your own models. Add a provider and models to start chatting."
            : "Using platform models.",
        ),
      onError: (error) =>
        toast.error(isApiError(error) ? error.message : "Could not change the model source."),
    });
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center gap-2">
          <CardTitle>Model source</CardTitle>
          {me.data ? (
            <Badge variant={personal ? "info" : "neutral"}>
              {personal ? "Your own models" : "Platform models"}
            </Badge>
          ) : null}
        </div>
        <CardDescription>
          Choose whether chats, agents, widgets and campaigns run on the models the platform
          provides, or on providers and models you add with your own API keys.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {me.isPending ? (
          <Skeleton className="h-5 w-72" />
        ) : me.error ? (
          <p className="text-sm text-muted-foreground">
            Could not load your settings.{" "}
            <button
              type="button"
              onClick={() => void me.refetch()}
              className="text-primary hover:underline"
            >
              Try again
            </button>
          </p>
        ) : (
          <Checkbox
            label="Use my own models and providers"
            checked={personal}
            disabled={pending}
            onCheckedChange={(value) => onChange(value === true)}
          />
        )}
        <p className="text-xs text-muted-foreground">
          {personal
            ? "Only the providers and models you add are listed and used. They belong to your account alone."
            : "The platform's model list is used. You can view it, but only administrators can change it."}{" "}
          Chats keep their history when you switch; models from the other source just cannot be
          used until you switch back.
        </p>
        <Link href="/settings/llm" className="inline-block text-sm text-primary hover:underline">
          {personal ? "Manage your models and providers" : "View available models"}
        </Link>
      </CardContent>
    </Card>
  );
}
