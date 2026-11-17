/**
 * Internal preview of the four popup templates with sample data. ENABLE_MOCKUPS=1 only; 404 in production.
 */
import { notFound } from "next/navigation";
import PopupsPreview from "./PopupsPreview";

export const dynamic = "force-dynamic";
export default function Page() {
  if (process.env.ENABLE_MOCKUPS !== "1") notFound();
  return <PopupsPreview />;
}
