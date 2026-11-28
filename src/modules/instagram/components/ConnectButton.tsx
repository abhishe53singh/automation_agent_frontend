"use client";

import * as React from "react";
import { Camera } from "lucide-react";

import { Button } from "@/shared/ui/Button";
import { useSetupStatus, useStartConnect } from "../hooks";

/** Starts Facebook Login. Disabled until the person has a Meta app to log in through. */
export function ConnectButton({
  label = "Connect Instagram",
  variant = "primary",
  size = "md",
}: {
  label?: string;
  variant?: "primary" | "outline";
  size?: "sm" | "md";
}) {
  const { data: setup } = useSetupStatus();
  const start = useStartConnect();
  const disabled = setup ? setup.active_source === "none" : false;
  const { reset } = start;

  // Coming back from Facebook with the browser's Back button restores this
  // page from the back/forward cache with the mutation still "success",
  // which left the button stuck on "Opening Facebook…".
  React.useEffect(() => {
    const onShow = (event: PageTransitionEvent) => {
      if (event.persisted) reset();
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, [reset]);

  return (
    <Button
      variant={variant}
      size={size}
      className="gap-2"
      disabled={disabled || start.isPending || start.isSuccess}
      title={disabled ? "Add your Meta app on the Accounts page first" : undefined}
      onClick={() => start.mutate()}
    >
      <Camera className="h-4 w-4" />
      {start.isPending || start.isSuccess ? "Opening Facebook…" : label}
    </Button>
  );
}
