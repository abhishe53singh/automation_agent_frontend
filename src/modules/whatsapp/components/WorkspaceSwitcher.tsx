"use client";

import { Building2 } from "lucide-react";

import { useActiveWorkspace } from "../hooks";

/** Shown only when the viewer can act in more than one workspace. */
export function WorkspaceSwitcher() {
  const { workspace, workspaces, select } = useActiveWorkspace();
  if (workspaces.length < 2 || !workspace) return null;

  return (
    <label className="flex items-center gap-2 text-xs text-muted-foreground">
      <Building2 className="h-4 w-4 shrink-0" aria-hidden />
      <span className="sr-only">Workspace</span>
      <select
        value={workspace.tenant_id}
        onChange={(e) => select(e.target.value)}
        className="h-8 max-w-[14rem] truncate rounded-md border border-border bg-background px-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
      >
        {workspaces.map((w) => (
          <option key={w.tenant_id} value={w.tenant_id}>
            {w.is_owner ? "My workspace" : `${w.owner_name || w.owner_email || "Workspace"} (member)`}
          </option>
        ))}
      </select>
    </label>
  );
}
