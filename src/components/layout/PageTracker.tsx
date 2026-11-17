"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { track } from "@/lib/track";

/** Records one pageview per route change. */
export function PageTracker() {
  const path = usePathname();
  useEffect(() => { if (path) track("pageview", { path }); }, [path]);
  return null;
}
