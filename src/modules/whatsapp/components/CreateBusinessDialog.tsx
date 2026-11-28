"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import type { Route } from "next";

import { Button } from "@/shared/ui/Button";
import { Dialog } from "@/shared/ui/Dialog";
import { Input } from "@/shared/ui/Input";
import { Select } from "@/shared/ui/Select";
import { useCreateBusiness } from "../hooks";
import { browserTimezone, parseLanguages, timezoneOptions } from "../timezones";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Owner-only: step 1 of setup. Numbers, AI and members come next (overview checklist). */
export function CreateBusinessDialog({ open, onOpenChange }: Props) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Add a business"
      description="Each business gets its own AI agent, knowledge, team and inbox. You'll connect its WhatsApp number next."
    >
      {/* Mounted only while open, so every opening starts with a fresh form. */}
      {open ? <CreateBusinessForm onClose={() => onOpenChange(false)} /> : null}
    </Dialog>
  );
}

function CreateBusinessForm({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const create = useCreateBusiness();
  const zones = React.useMemo(() => timezoneOptions(), []);
  const [name, setName] = React.useState("");
  const [industry, setIndustry] = React.useState("");
  const [timezone, setTimezone] = React.useState(browserTimezone);
  const [languages, setLanguages] = React.useState("en");

  const langs = parseLanguages(languages);
  const canSubmit = name.trim().length > 0 && langs.length > 0 && !create.isPending;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    const row = await create
      .mutateAsync({
        name: name.trim(),
        industry: industry.trim() || null,
        timezone,
        languages: langs,
      })
      .catch(() => null);
    if (row) {
      onClose();
      router.push(`/tools/whatsapp/b/${row.id}/overview` as Route);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <Input
        label="Business name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        maxLength={150}
        autoFocus
        required
      />
      <Input
        label="Industry"
        hint="Optional — e.g. Dental clinic, Gym, Car dealer"
        value={industry}
        onChange={(e) => setIndustry(e.target.value)}
        maxLength={100}
      />
      <Select label="Time zone" value={timezone} onChange={(e) => setTimezone(e.target.value)}>
        {zones.map((z) => (
          <option key={z} value={z}>
            {z}
          </option>
        ))}
      </Select>
      <Input
        label="Customer languages"
        hint="Language codes, comma separated — e.g. en, hi"
        value={languages}
        onChange={(e) => setLanguages(e.target.value)}
        error={langs.length === 0 ? "Add at least one language" : undefined}
      />
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={!canSubmit} loading={create.isPending}>
          Create business
        </Button>
      </div>
    </form>
  );
}
