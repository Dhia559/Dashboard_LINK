import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex flex-col items-start gap-3 py-16">
      <h1 className="text-2xl font-semibold tracking-tight">This page doesn&apos;t exist</h1>
      <p className="text-muted-foreground">Check the address, or go back to the overview.</p>
      <Button asChild>
        <Link href="/">Go to overview</Link>
      </Button>
    </div>
  );
}
