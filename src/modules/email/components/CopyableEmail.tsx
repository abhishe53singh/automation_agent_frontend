"use client";

import * as React from "react";

import { cn } from "@/shared/lib/cn";

const EMAIL_IN_ANGLE = /^(.*?)<\s*([^<>\s]+@[^<>\s]+)\s*>\s*$/;

/**
 * An email address that copies itself to the clipboard on click and shows a
 * brief "Copied" tooltip. Only the bare address is copied, never the name.
 */
export function CopyableEmail({ email, className }: { email: string; className?: string }) {
  const [copied, setCopied] = React.useState(false);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  React.useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const copy = async (event: React.MouseEvent) => {
    event.stopPropagation();
    try {
      await navigator.clipboard.writeText(email);
    } catch {
      return; // Clipboard blocked (insecure context): no false "Copied".
    }
    setCopied(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1500);
  };

  return (
    <button
      type="button"
      onClick={copy}
      title="Click to copy"
      aria-label={`Copy ${email}`}
      className={cn(
        "relative inline cursor-copy rounded-sm text-left hover:text-primary hover:underline focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
        className,
      )}
    >
      {email}
      {copied ? (
        <span
          role="status"
          className="pointer-events-none absolute -top-7 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-md bg-foreground px-2 py-0.5 text-[11px] font-medium text-background shadow"
        >
          Copied
        </span>
      ) : null}
    </button>
  );
}

/**
 * "Name <a@b.com>" or "a@b.com", with the address part copyable. Anything
 * that does not look like an address renders as plain text.
 */
export function CopyableAddress({ value }: { value: string }) {
  const match = EMAIL_IN_ANGLE.exec(value);
  if (match) {
    const name = match[1].trim();
    return (
      <span>
        {name ? `${name} <` : "<"}
        <CopyableEmail email={match[2]} />
        {">"}
      </span>
    );
  }
  if (/^[^\s@]+@[^\s@]+$/.test(value.trim())) return <CopyableEmail email={value.trim()} />;
  return <span>{value}</span>;
}

/** A comma-separated list of addresses, each copyable. */
export function CopyableAddressList({ values }: { values: string[] }) {
  if (values.length === 0) return <span>—</span>;
  return (
    <>
      {values.map((value, index) => (
        <React.Fragment key={`${value}-${index}`}>
          {index > 0 ? ", " : null}
          <CopyableAddress value={value} />
        </React.Fragment>
      ))}
    </>
  );
}
