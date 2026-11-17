/** Internal preview of the QRIS payment body in its three states. 404 unless ENABLE_MOCKUPS=1. */
import { notFound } from "next/navigation";
import { QrisPreview } from "./QrisPreview";

export const dynamic = "force-dynamic";

export default function Page() {
  if (process.env.ENABLE_MOCKUPS !== "1") notFound();
  return <QrisPreview />;
}
