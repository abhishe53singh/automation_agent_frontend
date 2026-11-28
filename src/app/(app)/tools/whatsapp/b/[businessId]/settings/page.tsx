"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import type { Route } from "next";

import { Button } from "@/shared/ui/Button";
import { Card } from "@/shared/ui/Card";
import { ConfirmDialog } from "@/shared/ui/ConfirmDialog";
import { Input } from "@/shared/ui/Input";
import { Select } from "@/shared/ui/Select";
import { Skeleton } from "@/shared/ui/Skeleton";
import { hasCap, useBusiness, useDeleteBusiness, useUpdateBusiness } from "@/modules/whatsapp/hooks";
import { CAP, type Business, type BusinessHours } from "@/modules/whatsapp/schemas";
import { parseLanguages, timezoneOptions } from "@/modules/whatsapp/timezones";
import { BusinessHoursEditor } from "@/modules/whatsapp/components/BusinessHoursEditor";
import { useBusinessIdParam } from "@/modules/whatsapp/components/BusinessWorkspaceShell";

const STATUSES: { value: Business["status"]; label: string }[] = [
  { value: "setup", label: "Setting up" },
  { value: "active", label: "Live" },
  { value: "paused", label: "Paused" },
  { value: "archived", label: "Archived" },
];

function hoursValid(hours: BusinessHours | null): boolean {
  if (!hours) return true;
  return Object.values(hours).every((ranges) => (ranges ?? []).every(([a, b]) => a && b && a < b));
}

export default function BusinessSettingsPage() {
  const businessId = useBusinessIdParam();
  const { data: business } = useBusiness(businessId);
  if (!business) return <Skeleton className="m-6 h-96 rounded-xl" />;
  return <SettingsForm key={business.updated_at} business={business} />;
}

function SettingsForm({ business }: { business: Business }) {
  const router = useRouter();
  const update = useUpdateBusiness(business.id);
  const remove = useDeleteBusiness();
  const zones = React.useMemo(() => timezoneOptions(), []);
  const canEdit = hasCap(business, CAP.editBusinessSettings);
  const isOwner = business.my_role === "owner";

  const [name, setName] = React.useState(business.name);
  const [industry, setIndustry] = React.useState(business.industry ?? "");
  const [timezone, setTimezone] = React.useState(business.timezone);
  const [languages, setLanguages] = React.useState(business.languages.join(", "));
  const [hours, setHours] = React.useState<BusinessHours | null>(
    (business.business_hours as BusinessHours | null) ?? null,
  );
  const [confirmDelete, setConfirmDelete] = React.useState(false);

  const langs = parseLanguages(languages);
  const valid = name.trim().length > 0 && langs.length > 0 && hoursValid(hours);

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    update.mutate({
      name: name.trim(),
      industry: industry.trim() || null,
      timezone,
      languages: langs,
      business_hours: hours,
    });
  };

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 p-4 sm:p-6">
      <form onSubmit={save}>
        <Card className="space-y-4 rounded-xl p-5">
          <div>
            <h2 className="text-base font-semibold text-foreground">Business details</h2>
            {!canEdit ? (
              <p className="text-xs text-muted-foreground">Only the owner or a manager of all numbers can edit these.</p>
            ) : null}
          </div>
          <fieldset disabled={!canEdit} className="space-y-4">
            <Input label="Business name" value={name} onChange={(e) => setName(e.target.value)} maxLength={150} required />
            <Input label="Industry" value={industry} onChange={(e) => setIndustry(e.target.value)} maxLength={100} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Select label="Time zone" value={timezone} onChange={(e) => setTimezone(e.target.value)}>
                {zones.map((z) => (
                  <option key={z} value={z}>
                    {z}
                  </option>
                ))}
              </Select>
              <Input
                label="Customer languages"
                hint="e.g. en, hi"
                value={languages}
                onChange={(e) => setLanguages(e.target.value)}
                error={langs.length === 0 ? "Add at least one language" : undefined}
              />
            </div>
          </fieldset>
          <div className="space-y-2">
            <h3 className="text-sm font-medium text-foreground">Opening hours</h3>
            <p className="text-xs text-muted-foreground">
              Outside these hours the AI tells customers when your team is back (Phase 6).
            </p>
            <BusinessHoursEditor value={hours} onChange={setHours} disabled={!canEdit} />
            {!hoursValid(hours) ? (
              <p className="text-xs text-destructive">Each closing time must be after its opening time.</p>
            ) : null}
          </div>
          {canEdit ? (
            <div className="flex justify-end">
              <Button type="submit" disabled={!valid} loading={update.isPending}>
                Save changes
              </Button>
            </div>
          ) : null}
        </Card>
      </form>

      <Card className="space-y-3 rounded-xl p-5">
        <h2 className="text-base font-semibold text-foreground">Numbers</h2>
        <p className="text-xs text-muted-foreground">
          {business.number_count === 0
            ? "No WhatsApp number is assigned yet."
            : `${business.number_count} number(s) assigned.`}{" "}
          Connecting accounts and assigning numbers arrives in Phase 2.
        </p>
      </Card>

      {isOwner ? (
        <Card className="space-y-4 rounded-xl border-destructive/40 p-5">
          <h2 className="text-base font-semibold text-foreground">Owner controls</h2>
          <div className="max-w-xs">
            <Select
              label="Status"
              value={business.status}
              disabled={update.isPending}
              onChange={(e) => update.mutate({ status: e.target.value as Business["status"] })}
            >
              {STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex flex-col gap-2 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted-foreground">
              Deleting removes this business and its team assignments. Its numbers become unassigned.
            </p>
            <Button variant="destructive" size="sm" onClick={() => setConfirmDelete(true)}>
              Delete business
            </Button>
          </div>
        </Card>
      ) : null}

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={`Delete "${business.name}"?`}
        description="This can't be undone. Team members lose access to this chat immediately."
        confirmLabel="Delete business"
        variant="destructive"
        loading={remove.isPending}
        onConfirm={async () => {
          const ok = await remove.mutateAsync(business.id).then(() => true, () => false);
          setConfirmDelete(false);
          if (ok) router.push("/tools/whatsapp" as Route);
        }}
      />
    </div>
  );
}
