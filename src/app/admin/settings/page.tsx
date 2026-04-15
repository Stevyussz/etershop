/**
 * @file src/app/admin/settings/page.tsx
 * @description Admin Site Settings Page — with custom banners, popup, promo bar management.
 */

import prisma from "@/lib/prisma";
import { updateSiteSettings } from "../actions";
import SettingsClient from "./SettingsClient";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  let settings: any = null;
  try {
    settings = await prisma.siteSettings.findUnique({ where: { id: "main" } });
  } catch {
    // DB unavailable
  }

  return <SettingsClient settings={settings} action={updateSiteSettings} />;
}
