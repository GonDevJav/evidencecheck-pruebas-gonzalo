import { asVerdict, VERDICT_CLASS, VERDICT_LABEL } from "@/lib/verdicts";
import { cn } from "@/lib/utils";

export function VerdictBadge({ verdict, status }: { verdict: string | null; status: string }) {
  const v = asVerdict(verdict);
  if (status !== "analyzed" || !v)
    return <span className="inline-flex rounded-full border border-primary/30 bg-brand-soft px-2.5 py-0.5 text-xs font-medium text-primary">Pendiente de revisión</span>;
  return <span className={cn("inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium", VERDICT_CLASS[v])}>{VERDICT_LABEL[v]}</span>;
}
