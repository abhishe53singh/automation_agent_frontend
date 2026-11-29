"use client";

import * as React from "react";

import { cn } from "@/shared/lib/cn";

/** Rows the expanded input shows before it scrolls. */
const MAX_VISIBLE_ROWS = 3;

export interface ChatInputRowProps
  extends Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "rows"> {
  value: string;
  /** Left end of the row (the "+" menu). */
  leading?: React.ReactNode;
  /** Right end of the row (Stop / Send). */
  trailing?: React.ReactNode;
}

/**
 * The chat input line: `[+] [input……] [Send]` on one row.
 *
 * While the text fits on one line, the input fills the space between the two
 * ends. As soon as it wraps (or has a newline), the input moves to its own
 * full-width line ABOVE the buttons and grows a line at a time. It shows up to
 * three rows, then scrolls. When the text is cleared (for example after Send),
 * it returns to the single row.
 *
 * It is one <textarea> placed by CSS grid, never re-mounted, so focus and the
 * caret survive the layout switch.
 */
export const ChatInputRow = React.forwardRef<HTMLTextAreaElement, ChatInputRowProps>(
  function ChatInputRow({ value, leading, trailing, className, ...textareaProps }, ref) {
    const innerRef = React.useRef<HTMLTextAreaElement | null>(null);
    React.useImperativeHandle(ref, () => innerRef.current as HTMLTextAreaElement);

    const [expanded, setExpanded] = React.useState(false);
    // Cleared (sent): back to the single row. Once expanded, it stays expanded
    // while there is text, so it never flickers between the two layouts.
    if (expanded && value.length === 0) setExpanded(false);

    React.useLayoutEffect(() => {
      const el = innerRef.current;
      if (!el) return;
      const style = window.getComputedStyle(el);
      const line = parseFloat(style.lineHeight) || 20;
      const padding = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
      const border = parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth);

      el.style.height = "auto";
      const needed = el.scrollHeight; // content + padding
      if (!expanded && needed > line + padding + 1) {
        setExpanded(true);
        return;
      }
      el.style.height = `${Math.min(needed, MAX_VISIBLE_ROWS * line + padding) + border}px`;
    }, [value, expanded]);

    return (
      <div
        className={cn(
          // The whole row (+, input, Send) sits in one rounded bordered box;
          // the box shows the focus ring instead of the bare textarea.
          "grid grid-cols-[auto_minmax(0,1fr)_auto] gap-2 rounded-2xl border border-input bg-background p-1.5 shadow-sm transition-colors",
          "focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/30",
          expanded ? "items-center gap-y-2" : "items-end",
        )}
      >
        <div className={cn("col-start-1 flex items-center", expanded ? "row-start-2" : "row-start-1")}>
          {leading}
        </div>
        <textarea
          ref={innerRef}
          rows={1}
          value={value}
          className={cn(
            "w-full resize-none overflow-y-auto rounded-md border-0 bg-transparent px-2 py-1.5 text-sm leading-5 text-foreground",
            "placeholder:text-muted-foreground focus-visible:outline-none",
            "disabled:cursor-not-allowed disabled:opacity-50",
            expanded ? "col-span-3 col-start-1 row-start-1" : "col-start-2 row-start-1",
            className,
          )}
          {...textareaProps}
        />
        <div
          className={cn(
            "col-start-3 flex items-center justify-end gap-2",
            expanded ? "row-start-2" : "row-start-1",
          )}
        >
          {trailing}
        </div>
      </div>
    );
  },
);
