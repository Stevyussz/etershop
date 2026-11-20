import { permanentRedirect } from "next/navigation";

export default async function LegacyTrackRedirectPage(props: {
  searchParams: Promise<{ orderId?: string; code?: string }>;
}) {
  const { orderId, code } = await props.searchParams;
  const q = (code || orderId || "").trim();
  permanentRedirect(q ? `/lacak?code=${encodeURIComponent(q)}` : "/lacak");
}
