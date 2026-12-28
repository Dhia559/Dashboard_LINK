import type { Metadata } from "next";
import { RequestsView } from "@/components/views/requests-view";

export const metadata: Metadata = { title: "Event requests" };

export default function Page() {
  return <RequestsView />;
}
