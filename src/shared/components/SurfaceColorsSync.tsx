"use client";

import * as React from "react";

import { useMe } from "@/modules/users/hooks";
import { cacheSurfaceColors, sanitizeSurfaceColors } from "@/shared/lib/surfaceColors";

/**
 * Applies the signed-in account's page/card colors and refreshes the local
 * pre-paint cache whenever /users/me changes (sign-in, another device saved
 * new colors, a different user on this browser). Renders nothing.
 */
export function SurfaceColorsSync() {
  const me = useMe();
  const colors = me.data?.surface_colors;
  const loaded = me.isSuccess;

  React.useEffect(() => {
    if (!loaded) return;
    cacheSurfaceColors(sanitizeSurfaceColors(colors));
  }, [loaded, colors]);

  return null;
}
