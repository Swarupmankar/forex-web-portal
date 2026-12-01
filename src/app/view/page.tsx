import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ViewAccountPage } from "@/components/demo/ViewAccountPage";

export const metadata: Metadata = { title: "View an account | Movement Markets" };

// Read-only sign-in (Xnoma plan §3.3). Until the backend adds POST /users/trading/read-only-session,
// the page exists only with the demo switch on and signs in against mock data.
export default function ViewPage() {
  if (process.env.NEXT_PUBLIC_DEMO_FEATURES !== "true") notFound();
  return <ViewAccountPage />;
}
