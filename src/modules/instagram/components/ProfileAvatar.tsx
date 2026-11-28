"use client";

import * as React from "react";

import { cn } from "@/shared/lib/cn";
import { Avatar } from "@/shared/ui/Avatar";

const SIZES = { sm: "h-7 w-7", md: "h-9 w-9", lg: "h-12 w-12" } as const;

/** Instagram profile picture with an initials fallback (CDN links expire). */
export function ProfileAvatar({
  src,
  name,
  size = "md",
  className,
}: {
  src: string | null | undefined;
  name: string;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  const [failed, setFailed] = React.useState(false);
  if (!src || failed) {
    return <Avatar name={name} size={size === "lg" ? "lg" : size} className={cn(SIZES[size], className)} />;
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- Instagram CDN URL, not optimisable
    <img
      src={src}
      alt=""
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={cn("shrink-0 rounded-full object-cover", SIZES[size], className)}
    />
  );
}
