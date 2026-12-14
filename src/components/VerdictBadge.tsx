import { finalVerdict, STATUS_LABEL, VERDICT_CLASS, VERDICT_DOT, VERDICT_LABEL } from "@/lib/verdicts";
import { cn } from "@/lib/utils";

export function VerdictBadge({ verdict, human_verdict = null, size = "sm" }: { verdict: string | null; human_verdict?: string | null; size?: "sm" | "lg" }) {
  const v = finalVerdict({ verdict, human_verdict });
  if (!v) return <span className="inline-flex rounded-full border bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">Sin veredicto</span>;
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full border font-medium", size === "lg" ? "px-4 py-1.5 text-base" : "px-2.5 py-0.5 text-xs", VERDICT_CLASS[v])}>
      <span className={cn("rounded-full", size === "lg" ? "h-3 w-3" : "h-2 w-2", VERDICT_DOT[v])} />
      {VERDICT_LABEL[v]}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const cls = status === "validated" ? "border-success/30 bg-success/10 text-success" : status === "analyzed" ? "border-primary/30 bg-brand-soft text-primary" : "border-border bg-muted text-muted-foreground";
  return <span className={cn("inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium", cls)}>{STATUS_LABEL[status] ?? status}</span>;
}
