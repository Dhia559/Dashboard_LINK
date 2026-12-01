import type { Metadata } from "next";
import { ParticipationsView } from "@/components/views/participations-view";

export const metadata: Metadata = { title: "Participations" };

export default function ParticipationsPage() {
  return <ParticipationsView />;
}
