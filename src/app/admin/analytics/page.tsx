import { getStats, type Stats } from "@/lib/analytics";
import { AnalyticsView, RANGES } from "./AnalyticsView";

export const dynamic = "force-dynamic";

export default async function AnalyticsPage(props: { searchParams: Promise<{ d?: string }> }) {
  const { d } = await props.searchParams;
  const days = RANGES.includes(Number(d)) ? Number(d) : 30;
  let s: Stats | null = null;
  try { s = await getStats(days); } catch (e) { console.error("[analytics page]", e); }
  return <AnalyticsView s={s} days={days} />;
}
