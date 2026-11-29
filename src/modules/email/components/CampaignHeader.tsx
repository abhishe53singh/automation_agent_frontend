"use client";

import Link from "next/link";
import * as React from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  PauseCircle,
  PencilLine,
  Play,
  Pause,
  RotateCcw,
  SendHorizontal,
  Sparkles,
  Square,
  XCircle,
} from "lucide-react";
import { Button } from "@/shared/ui/Button";
import { Hint, TooltipProvider } from "@/shared/ui/Tooltip";
import { ConfirmDialog } from "@/shared/ui/ConfirmDialog";
import { useModels } from "@/modules/llm/hooks";
import {
  useCancelEmailCampaign,
  useEmailCampaign,
  usePauseEmailCampaign,
  useResumeEmailCampaign,
  useStartEmailCampaign,
  useUpdateEmailCampaign,
} from "../hooks";
import { CampaignSubTabs } from "./CampaignSubTabs";

/** Status shown as an icon only; the tooltip adds the icon + its name. */
const STATUS_META: Record<string, { label: string; Icon: typeof Clock; className: string }> = {
  draft: { label: "Draft", Icon: PencilLine, className: "text-muted-foreground" },
  scheduled: { label: "Scheduled", Icon: Clock, className: "text-amber-600 dark:text-amber-400" },
  sending: { label: "Sending", Icon: SendHorizontal, className: "text-emerald-600 dark:text-emerald-400" },
  paused: { label: "Paused", Icon: PauseCircle, className: "text-orange-600 dark:text-orange-400" },
  completed: { label: "Completed", Icon: CheckCircle2, className: "text-blue-600 dark:text-blue-400" },
  cancelled: { label: "Cancelled", Icon: XCircle, className: "text-destructive" },
};

function statusMeta(status: string) {
  const key = status.toLowerCase();
  return (
    STATUS_META[key] ?? {
      label: key.charAt(0).toUpperCase() + key.slice(1),
      Icon: PencilLine,
      className: "text-muted-foreground",
    }
  );
}

/** Campaign names in the bar: at most 30 characters, then an ellipsis. */
const NAME_MAX_CHARS = 30;
const shortName = (value: string) =>
  value.length > NAME_MAX_CHARS ? `${value.slice(0, NAME_MAX_CHARS).trimEnd()}…` : value;

/**
 * The model that writes this campaign's AI-written sequence steps. Saved on
 * change; a model that was deactivated since shows as "(unavailable)".
 */
function CampaignAiModelPicker({ campaignId, value }: { campaignId: string; value: string | null }) {
  const { data: models, isPending } = useModels();
  const update = useUpdateEmailCampaign(campaignId);
  const active = (models ?? []).filter((m) => m.selectable);
  const current = (models ?? []).find((m) => m.id === value);
  const label = (m: { display_name?: string | null; name: string }) => m.display_name?.trim() || m.name;

  return (
    <label
      className="flex items-center gap-2 text-xs text-muted-foreground"
      title="Writes the emails of sequence steps with “AI-written” switched on"
    >
      <Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden />
      <span className="hidden sm:inline">AI</span>
      <select
        aria-label="AI model for AI-written emails"
        value={value ?? ""}
        disabled={isPending || update.isPending}
        onChange={(e) => update.mutate({ ai_model_id: e.target.value || null })}
        className="h-8 w-56 truncate rounded-md border border-input bg-background px-2 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
      >
        <option value="">{isPending ? "Loading models…" : "No AI model"}</option>
        {value && current && !current.selectable ? (
          <option value={value}>{label(current)} (unavailable)</option>
        ) : null}
        {active.map((m) => (
          <option key={m.id} value={m.id} title={label(m)}>
            {label(m)}
          </option>
        ))}
      </select>
    </label>
  );
}

interface CampaignHeaderProps {
  id: string;
  name?: string;
  status?: string;
  onStart?: () => void;
  onPause?: () => void;
  isStarting?: boolean;
  isPausing?: boolean;
}

export function CampaignHeader({
  id,
  name: nameProp,
  status: statusProp,
  onStart: onStartProp,
  onPause: onPauseProp,
  isStarting: isStartingProp,
  isPausing: isPausingProp,
}: CampaignHeaderProps) {
  // Load the campaign so the header shows its real name/status (the layout only knows the id)
  const { data: campaign } = useEmailCampaign(id);
  const startMutation = useStartEmailCampaign(id);
  const pauseMutation = usePauseEmailCampaign(id);
  const resumeMutation = useResumeEmailCampaign(id);
  const cancelMutation = useCancelEmailCampaign(id);
  const [confirmStop, setConfirmStop] = React.useState(false);

  const name = nameProp ?? campaign?.name ?? "Campaign Workspace";
  const status = statusProp ?? campaign?.status ?? "draft";
  const onStart =
    onStartProp ??
    (() => (status === "paused" ? resumeMutation.mutate() : startMutation.mutate()));
  const onPause = onPauseProp ?? (() => pauseMutation.mutate());
  const isStarting = isStartingProp ?? (startMutation.isPending || resumeMutation.isPending);
  const isPausing = isPausingProp ?? pauseMutation.isPending;
  const meta = statusMeta(status);

  // One row: Back | <campaign name (Overview tab)> Leads Sequence ... | actions, AI model.
  return (
    <CampaignSubTabs
      campaignId={id}
      leading={
        <>
          <Button asChild variant="ghost" size="sm" className="-ml-4 gap-1.5 text-muted-foreground hover:text-foreground">
            <Link href="/tools/email">
              <ArrowLeft className="h-4 w-4" />
              <span>Back</span>
            </Link>
          </Button>
          <div className="h-5 w-px bg-border/60" />
        </>
      }
      overviewLabel={
        <TooltipProvider delayDuration={200}>
          <span className="flex items-center gap-2">
            <Hint label={name} side="bottom">
              <span className="font-semibold">{shortName(name)}</span>
            </Hint>
            <Hint label={meta.label} icon={<meta.Icon />} side="bottom">
              <span
                role="img"
                aria-label={`Status: ${meta.label}`}
                className={`inline-flex ${meta.className}`}
              >
                <meta.Icon className="h-4 w-4" />
              </span>
            </Hint>
          </span>
        </TooltipProvider>
      }
      trailing={
        <>
          {/* Controls for every status (the backend allows starting from any
              status once mailbox, steps and leads are set; it re-validates). */}
          {(status === "sending" || status === "scheduled") && (
            <Button
              variant="outline"
              size="sm"
              onClick={onPause}
              disabled={isPausing}
              className="gap-1.5 text-amber-600 dark:text-amber-400"
            >
              <Pause className="h-4 w-4" />
              <span>Pause</span>
            </Button>
          )}
          {(status === "draft" || status === "paused") && (
            <Button
              variant="primary"
              size="sm"
              onClick={onStart}
              disabled={isStarting}
              className="gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              <Play className="h-4 w-4" />
              <span>{status === "paused" ? "Resume" : "Start Sending"}</span>
            </Button>
          )}
          {(status === "completed" || status === "cancelled") && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => startMutation.mutate()}
              disabled={startMutation.isPending}
              title="Send again: leads still due an email (new leads, pending follow-ups) get it"
              className="gap-1.5 text-emerald-600 dark:text-emerald-400"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Start again</span>
            </Button>
          )}
          {(status === "sending" || status === "scheduled" || status === "paused") && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setConfirmStop(true)}
              disabled={cancelMutation.isPending}
              className="gap-1.5 text-destructive"
            >
              <Square className="h-4 w-4" />
              <span>Stop</span>
            </Button>
          )}
          {/* Rightmost: the model that writes AI emails. */}
          <CampaignAiModelPicker campaignId={id} value={campaign?.ai_model_id ?? null} />
          <ConfirmDialog
            open={confirmStop}
            onOpenChange={setConfirmStop}
            title="Stop this campaign?"
            description="Sending stops right away and the campaign is marked Cancelled: no more emails or follow-ups go out. Emails already sent stay in the logs. “Start again” later picks up where it left off."
            confirmLabel="Stop campaign"
            variant="destructive"
            loading={cancelMutation.isPending}
            onConfirm={() => cancelMutation.mutate(undefined, { onSettled: () => setConfirmStop(false) })}
          />
        </>
      }
    />
  );
}
