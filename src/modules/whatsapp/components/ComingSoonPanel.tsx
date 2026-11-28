import { Hammer } from "lucide-react";

import { Badge } from "@/shared/ui/Badge";

interface ComingSoonPanelProps {
  title: string;
  phase: number;
  description: string;
  points?: string[];
}

/** Placeholder for screens whose build phase hasn't landed yet (see whatsapp_bot_phase_plan.md). */
export function ComingSoonPanel({ title, phase, description, points = [] }: ComingSoonPanelProps) {
  return (
    <div className="mx-auto w-full max-w-3xl p-4 sm:p-6">
      <div className="rounded-xl border border-dashed border-border bg-muted/20 p-6">
        <div className="flex items-start gap-3">
          <div className="rounded-md bg-primary/10 p-2 text-primary">
            <Hammer className="h-5 w-5" aria-hidden />
          </div>
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold text-foreground">{title}</h2>
              <Badge variant="info">Phase {phase}</Badge>
            </div>
            <p className="text-sm text-muted-foreground">{description}</p>
            {points.length ? (
              <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                {points.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
