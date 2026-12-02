"use client";

import { useEffect } from "react";
import { hydrateTheme } from "@/store/theme";

export function ThemeHydrate() {
  useEffect(() => {
    hydrateTheme();
  }, []);
  return null;
}
