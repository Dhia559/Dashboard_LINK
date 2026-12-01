import { OverviewView } from "@/components/views/overview-view";

// Server Component page: it only places the client view.
// The data lives in the browser (localStorage) for this prototype.
export default function OverviewPage() {
  return <OverviewView />;
}
