import { Link } from "@tanstack/react-router";
import { ShieldCheck } from "lucide-react";

export function AppHeader() {
  const link = "rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground";
  return (
    <header className="no-print border-b bg-card">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link to="/" className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <span className="text-lg font-semibold tracking-tight">
            EvidenceCheck <span className="text-primary">AI</span>
          </span>
        </Link>
        <nav className="flex items-center gap-1">
          <Link to="/" className={link} activeOptions={{ exact: true }} activeProps={{ className: "text-primary bg-accent" }}>
            Dashboard
          </Link>
          <Link to="/new" className={link} activeProps={{ className: "text-primary bg-accent" }}>
            New evaluation
          </Link>
        </nav>
      </div>
    </header>
  );
}
