"use client";

import Link from "next/link";
import type { Route } from "next";
import { CheckCircle2, Circle } from "lucide-react";

import { Card } from "@/shared/ui/Card";
import { Switch } from "@/shared/ui/Switch";
import { Skeleton } from "@/shared/ui/Skeleton";
import { hasCap, useBusiness, useUpdateBusiness } from "@/modules/whatsapp/hooks";
import { CAP } from "@/modules/whatsapp/schemas";
import { useBusinessIdParam } from "@/modules/whatsapp/components/BusinessWorkspaceShell";

interface Step {
  label: string;
  detail: string;
  done: boolean;
  href?: string;
  phase?: number;
}

export default function BusinessOverviewPage() {
  const businessId = useBusinessIdParam();
  const { data: business } = useBusiness(businessId);
  const update = useUpdateBusiness(businessId);

  if (!business) return <Skeleton className="m-6 h-64 rounded-xl" />;

  const isOwner = business.my_role === "owner";
  const base = `/tools/whatsapp/b/${business.id}`;
  const steps: Step[] = [
    { label: "Business details", detail: "Name, time zone, languages and opening hours.", done: true, href: `${base}/settings` },
    {
      label: "Connect a WhatsApp number",
      detail: isOwner
        ? "Connect a WhatsApp account and assign one of its numbers to this business."
        : "The account owner connects the number.",
      done: business.number_count > 0,
      href: isOwner ? "/tools/whatsapp/accounts" : undefined,
      phase: 2,
    },
    { label: "Teach the AI", detail: "Add knowledge, FAQs and the AI's personality.", done: false, href: `${base}/knowledge`, phase: 5 },
    { label: "Set handoff rules", detail: "Decide when a person takes over and who gets alerted.", done: false, href: `${base}/handoff`, phase: 6 },
    {
      label: "Assign your team",
      detail: isOwner ? "Give people access to this chat by email." : "The account owner assigns the team.",
      done: business.member_count > 0,
      href: isOwner ? "/tools/whatsapp/members" : `${base}/team`,
    },
    { label: "Go live", detail: "Switch the AI on so it starts answering customers.", done: business.ai_enabled },
  ];
  const doneCount = steps.filter((s) => s.done).length;

  const canToggleAi = hasCap(business, CAP.toggleAi);
  const noNumber = business.number_count === 0;

  return (
    <div className="grid gap-6 p-4 sm:p-6 lg:grid-cols-[1fr_20rem]">
      <Card className="rounded-xl p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-foreground">Setup checklist</h2>
          <span className="text-xs text-muted-foreground">
            {doneCount} of {steps.length} done
          </span>
        </div>
        <ol className="space-y-3">
          {steps.map((s) => {
            const Icon = s.done ? CheckCircle2 : Circle;
            const body = (
              <div className="flex items-start gap-3">
                <Icon className={s.done ? "mt-0.5 h-5 w-5 shrink-0 text-success" : "mt-0.5 h-5 w-5 shrink-0 text-muted-foreground"} aria-hidden />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">
                    {s.label}
                    {s.phase && !s.done ? <span className="ml-2 text-xs font-normal text-muted-foreground">(Phase {s.phase})</span> : null}
                  </p>
                  <p className="text-xs text-muted-foreground">{s.detail}</p>
                </div>
              </div>
            );
            return (
              <li key={s.label}>
                {s.href ? (
                  <Link href={s.href as Route} className="block rounded-md p-2 -m-2 hover:bg-muted/40">
                    {body}
                  </Link>
                ) : (
                  body
                )}
              </li>
            );
          })}
        </ol>
      </Card>

      <div className="space-y-4">
        <Card className="rounded-xl p-5">
          <h2 className="mb-1 text-base font-semibold text-foreground">AI auto-reply</h2>
          <p className="mb-4 text-xs text-muted-foreground">
            When on, the AI answers customers and hands over to your team when needed.
          </p>
          <Switch
            label={business.ai_enabled ? "AI is on" : "AI is off"}
            checked={business.ai_enabled}
            disabled={!canToggleAi || update.isPending || (noNumber && !business.ai_enabled)}
            onCheckedChange={(checked) => update.mutate({ ai_enabled: checked })}
          />
          {!canToggleAi ? (
            <p className="mt-3 text-xs text-muted-foreground">Only the owner or a manager of all numbers can switch the AI.</p>
          ) : noNumber && !business.ai_enabled ? (
            <p className="mt-3 text-xs text-muted-foreground">Connect a WhatsApp number first.</p>
          ) : null}
        </Card>

        <Card className="rounded-xl p-5 text-sm">
          <h2 className="mb-3 text-base font-semibold text-foreground">At a glance</h2>
          <dl className="grid grid-cols-2 gap-y-2 text-xs">
            <dt className="text-muted-foreground">Numbers</dt>
            <dd className="text-right text-foreground">{business.number_count}</dd>
            <dt className="text-muted-foreground">Members</dt>
            <dd className="text-right text-foreground">{business.member_count}</dd>
            <dt className="text-muted-foreground">Time zone</dt>
            <dd className="truncate text-right text-foreground">{business.timezone}</dd>
            <dt className="text-muted-foreground">Languages</dt>
            <dd className="text-right text-foreground">{business.languages.join(", ")}</dd>
          </dl>
        </Card>
      </div>
    </div>
  );
}
