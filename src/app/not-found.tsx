import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--color-bg-base)] px-4 text-center">
      <p className="font-mono text-xs uppercase tracking-wider text-[var(--color-accent)]">404</p>
      <h1 className="mt-2 font-display text-3xl font-bold">Page not found</h1>
      <p className="mt-2 text-sm text-[var(--color-text-muted)]">
        That route isn’t mapped on ModGrid yet.
      </p>
      <Button asChild className="mt-6">
        <Link href="/">Back to ModGrid</Link>
      </Button>
    </div>
  );
}
