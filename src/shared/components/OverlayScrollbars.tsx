"use client";

import * as React from "react";

/**
 * App-wide overlay scrollbars. Native scrollbars are hidden everywhere
 * (src/styles/scrollbars.css), so they take no width and have no arrows.
 * This listens for scroll events on the whole document and, for whatever
 * element scrolled, floats a thin thumb over its right (or bottom) edge. The
 * thumb fades out shortly after scrolling stops and can be dragged while
 * visible. Elements opt out with `data-no-scrollbar` or a `scrollbar-none` /
 * `[scrollbar-width:none]` class (tab strips, pickers).
 */

const THICKNESS = 5; // px
const INSET = 2; // px from the element's edge
const MIN_THUMB = 28; // px
const HIDE_AFTER_MS = 900;

type Axis = "x" | "y";

interface Track {
  el: Element;
  thumbs: Partial<Record<Axis, HTMLDivElement>>;
  lastTop: number;
  lastLeft: number;
  hideTimer: ReturnType<typeof setTimeout> | null;
  hovered: boolean;
  dragging: boolean;
}

function isRoot(el: Element) {
  return el === document.scrollingElement || el === document.documentElement || el === document.body;
}

function optedOut(el: Element) {
  if (isRoot(el)) return false;
  if (el.closest("[data-no-scrollbar]")) return true;
  const cls = typeof el.className === "string" ? el.className : "";
  return cls.includes("scrollbar-none") || cls.includes("[scrollbar-width:none]");
}

/** Viewport box of the scroll area (the window for the page scroller). */
function boxOf(el: Element) {
  if (isRoot(el)) return { top: 0, left: 0, width: window.innerWidth, height: window.innerHeight };
  const r = el.getBoundingClientRect();
  // clientWidth/Height exclude borders; offset by the border widths.
  const top = r.top + (el as HTMLElement).clientTop;
  const left = r.left + (el as HTMLElement).clientLeft;
  return { top, left, width: el.clientWidth, height: el.clientHeight };
}

function metrics(el: Element) {
  const root = isRoot(el);
  return {
    scrollTop: el.scrollTop,
    scrollLeft: el.scrollLeft,
    scrollHeight: el.scrollHeight,
    scrollWidth: el.scrollWidth,
    clientHeight: root ? window.innerHeight : el.clientHeight,
    clientWidth: root ? window.innerWidth : el.clientWidth,
  };
}

export function OverlayScrollbars() {
  React.useEffect(() => {
    const tracks = new Map<Element, Track>();

    const position = (t: Track) => {
      const m = metrics(t.el);
      const box = boxOf(t.el);
      // Clamp to the visible viewport so partly off-screen areas look right.
      const top = Math.max(box.top, 0);
      const bottom = Math.min(box.top + box.height, window.innerHeight);
      const left = Math.max(box.left, 0);
      const right = Math.min(box.left + box.width, window.innerWidth);

      const y = t.thumbs.y;
      if (y) {
        const track = bottom - top - INSET * 2;
        const size = Math.max(MIN_THUMB, (m.clientHeight / m.scrollHeight) * track);
        const max = m.scrollHeight - m.clientHeight;
        const offset = max > 0 ? (m.scrollTop / max) * (track - size) : 0;
        y.style.top = `${top + INSET + offset}px`;
        y.style.left = `${right - INSET - THICKNESS}px`;
        y.style.height = `${size}px`;
        y.style.width = `${THICKNESS}px`;
      }
      const x = t.thumbs.x;
      if (x) {
        const track = right - left - INSET * 2;
        const size = Math.max(MIN_THUMB, (m.clientWidth / m.scrollWidth) * track);
        const max = m.scrollWidth - m.clientWidth;
        const offset = max > 0 ? (m.scrollLeft / max) * (track - size) : 0;
        x.style.left = `${left + INSET + offset}px`;
        x.style.top = `${bottom - INSET - THICKNESS}px`;
        x.style.width = `${size}px`;
        x.style.height = `${THICKNESS}px`;
      }
    };

    const remove = (t: Track) => {
      if (t.hideTimer) clearTimeout(t.hideTimer);
      for (const thumb of Object.values(t.thumbs)) thumb?.remove();
      tracks.delete(t.el);
    };

    const scheduleHide = (t: Track) => {
      if (t.hideTimer) clearTimeout(t.hideTimer);
      t.hideTimer = setTimeout(() => {
        if (t.hovered || t.dragging) return;
        for (const thumb of Object.values(t.thumbs)) thumb?.setAttribute("data-visible", "false");
        // Drop the nodes once faded so removed scroll areas leave nothing behind.
        t.hideTimer = setTimeout(() => {
          if (!t.hovered && !t.dragging) remove(t);
        }, 250);
      }, HIDE_AFTER_MS);
    };

    const makeThumb = (t: Track, axis: Axis) => {
      const thumb = document.createElement("div");
      thumb.className = "overlay-scrollbar";
      thumb.dataset.axis = axis;
      thumb.setAttribute("aria-hidden", "true");

      thumb.addEventListener("pointerenter", () => {
        t.hovered = true;
        if (t.hideTimer) clearTimeout(t.hideTimer);
      });
      thumb.addEventListener("pointerleave", () => {
        t.hovered = false;
        scheduleHide(t);
      });
      thumb.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        e.stopPropagation();
        thumb.setPointerCapture(e.pointerId);
        t.dragging = true;
        thumb.dataset.dragging = "true";
        const start = axis === "y" ? e.clientY : e.clientX;
        const m = metrics(t.el);
        const startScroll = axis === "y" ? m.scrollTop : m.scrollLeft;
        const box = boxOf(t.el);
        const trackLen = (axis === "y" ? box.height : box.width) - INSET * 2;
        const thumbLen = axis === "y" ? thumb.offsetHeight : thumb.offsetWidth;
        const scrollMax =
          axis === "y" ? m.scrollHeight - m.clientHeight : m.scrollWidth - m.clientWidth;
        const ratio = trackLen - thumbLen > 0 ? scrollMax / (trackLen - thumbLen) : 0;

        const onMove = (ev: PointerEvent) => {
          const delta = ((axis === "y" ? ev.clientY : ev.clientX) - start) * ratio;
          if (axis === "y") t.el.scrollTop = startScroll + delta;
          else t.el.scrollLeft = startScroll + delta;
        };
        const onUp = () => {
          t.dragging = false;
          thumb.dataset.dragging = "false";
          thumb.removeEventListener("pointermove", onMove);
          thumb.removeEventListener("pointerup", onUp);
          thumb.removeEventListener("pointercancel", onUp);
          scheduleHide(t);
        };
        thumb.addEventListener("pointermove", onMove);
        thumb.addEventListener("pointerup", onUp);
        thumb.addEventListener("pointercancel", onUp);
      });

      document.body.appendChild(thumb);
      t.thumbs[axis] = thumb;
      return thumb;
    };

    const onScroll = (event: Event) => {
      const target = event.target;
      const el =
        target === document || target === window
          ? document.scrollingElement
          : target instanceof Element
            ? target
            : null;
      if (!el || optedOut(el)) return;

      let t = tracks.get(el);
      if (!t) {
        t = {
          el,
          thumbs: {},
          lastTop: el.scrollTop,
          lastLeft: el.scrollLeft,
          hideTimer: null,
          hovered: false,
          dragging: false,
        };
        tracks.set(el, t);
      }

      const m = metrics(el);
      // Show only the axis that moved.
      const movedY = el.scrollTop !== t.lastTop;
      const movedX = el.scrollLeft !== t.lastLeft;
      t.lastTop = el.scrollTop;
      t.lastLeft = el.scrollLeft;

      const show = (axis: Axis) => {
        const thumb = t.thumbs[axis] ?? makeThumb(t, axis);
        thumb.setAttribute("data-visible", "true");
      };
      if (movedY && m.scrollHeight > m.clientHeight + 1) show("y");
      if (movedX && m.scrollWidth > m.clientWidth + 1) show("x");
      if (!t.thumbs.x && !t.thumbs.y) {
        tracks.delete(el);
        return;
      }

      position(t);
      scheduleHide(t);
    };

    // Keep visible thumbs aligned when the layout shifts.
    const onResize = () => tracks.forEach(position);

    document.addEventListener("scroll", onScroll, { capture: true, passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      document.removeEventListener("scroll", onScroll, { capture: true });
      window.removeEventListener("resize", onResize);
      tracks.forEach(remove);
    };
  }, []);

  return null;
}
