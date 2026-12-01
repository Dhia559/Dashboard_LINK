import { redirect } from "next/navigation";

// "Visits" from the first draft are tracked as event participations.
export default function VisitsPage() {
  redirect("/participations");
}
