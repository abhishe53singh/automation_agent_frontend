"use client";

import { X } from "lucide-react";
import * as React from "react";

import { cn } from "@/shared/lib/cn";

/**
 * Smooth inner scrolling: an OPAQUE scroller (bg-card) lets Chrome scroll it on
 * the compositor instead of repainting every frame; thin themed scrollbar.
 */
const DIALOG_SCROLL =
  "overflow-y-auto overscroll-contain bg-card [contain:paint] [scrollbar-width:thin] [scrollbar-color:var(--color-border)_transparent]";

export interface DialogProps {
  open: boolean;
  onClose?: () => void;
  onOpenChange?: (open: boolean) => void;
  title?: string;
  description?: string;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  /** Extra controls in the title row, just left of the close (X) button. */
  headerActions?: React.ReactNode;
  className?: string;
}

/**
 * Universal modal dialog supporting both prop-based and compound sub-component patterns.
 */
export function Dialog({
  open,
  onClose,
  onOpenChange,
  title,
  description,
  children,
  footer,
  headerActions,
  className,
}: DialogProps) {
  const panelRef = React.useRef<HTMLDivElement>(null);
  const handleClose = React.useCallback(() => {
    if (onClose) onClose();
    if (onOpenChange) onOpenChange(false);
  }, [onClose, onOpenChange]);

  const onCloseRef = React.useRef(handleClose);
  React.useEffect(() => {
    onCloseRef.current = handleClose;
  });

  React.useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseRef.current();
    };
    document.addEventListener("keydown", onKeyDown);

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panelRef.current?.focus();

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  if (!open) return null;

  return (
    // The panel never exceeds the viewport and scrolls INSIDE itself: a tall
    // dialog in a scrolling overlay got its top clipped by flex centering, and
    // scrolling the overlay repainted the full-screen backdrop blur every frame.
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        // Opaque overlay, no backdrop-filter: a full-screen blur is recomposited
        // on every scroll frame inside the dialog and made scrolling stutter.
        className="fixed inset-0 bg-background/90"
        aria-hidden
        onClick={handleClose}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title || "Dialog"}
        tabIndex={-1}
        className={cn(
          "relative z-10 max-h-[calc(100dvh-2rem)] w-full max-w-lg rounded-lg border border-border bg-card p-6 shadow-lg",
          title ? "flex flex-col" : DIALOG_SCROLL,
          className,
        )}
      >
        {title ? (
          <>
            <div className="flex shrink-0 items-start justify-between gap-4">
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-foreground">{title}</h2>
                {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {headerActions}
                <button
                  type="button"
                  onClick={handleClose}
                  aria-label="Close dialog"
                  className="rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>
            {children ? (
              <div className={cn("-mx-1 mt-4 min-h-0 flex-1 space-y-4 px-1 pb-1", DIALOG_SCROLL)}>
                {children}
              </div>
            ) : null}
            {footer ? <div className="mt-6 flex shrink-0 justify-end gap-2">{footer}</div> : null}
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close dialog"
              className="absolute right-4 top-4 rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-accent-foreground z-20"
            >
              <X className="size-4" />
            </button>
            {children}
          </>
        )}
      </div>
    </div>
  );
}

export function DialogContent({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("space-y-4", className)} {...props}>
      {children}
    </div>
  );
}

export function DialogHeader({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("flex flex-col space-y-1.5 text-left pr-6", className)} {...props}>
      {children}
    </div>
  );
}

export function DialogTitle({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h2 className={cn("text-base font-semibold leading-none tracking-tight text-foreground", className)} {...props}>
      {children}
    </h2>
  );
}

export function DialogDescription({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p className={cn("text-sm text-muted-foreground", className)} {...props}>
      {children}
    </p>
  );
}

export function DialogFooter({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("mt-6 flex items-center justify-end gap-2", className)} {...props}>
      {children}
    </div>
  );
}
