"use client";

import { useEffect } from "react";

/**
 * Development-only React Scan render profiler overlay.
 * Dynamically imported only in development so production bundles ship zero extra bytes.
 */
export function ReactScan() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "development") return;
    let active = true;
    void import("react-scan").then(({ scan }) => {
      if (active) {
        scan({
          enabled: true,
          log: false,
        });
      }
    });
    return () => {
      active = false;
    };
  }, []);

  return null;
}
