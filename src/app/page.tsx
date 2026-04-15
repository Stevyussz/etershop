import { redirect } from "next/navigation";

// Landing page now redirects directly to /topup for a streamlined UX
export default function Home() {
  redirect("/topup");
}
