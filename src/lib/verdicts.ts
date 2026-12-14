export const VERDICTS = ["supported", "partially_supported", "not_supported", "insufficient_evidence"] as const;
export type Verdict = (typeof VERDICTS)[number];

export const VERDICT_LABEL: Record<Verdict, string> = {
  supported: "Afirmación respaldada",
  partially_supported: "Parcialmente respaldada",
  not_supported: "No respaldada",
  insufficient_evidence: "Evidencia insuficiente",
};

export const VERDICT_CLASS: Record<Verdict, string> = {
  supported: "bg-success/15 text-success border-success/30",
  partially_supported: "bg-warning/15 text-warning-foreground border-warning/40",
  not_supported: "bg-destructive/10 text-destructive border-destructive/30",
  insufficient_evidence: "bg-muted text-muted-foreground border-border",
};

export function asVerdict(v: string | null | undefined): Verdict | null {
  return VERDICTS.find((x) => x === v) ?? null;
}

export type Evaluation = {
  id: string;
  vendor_name: string;
  product_name: string;
  claim: string;
  reference: string;
  status: string;
  reference_found: boolean | null;
  verdict: string | null;
  article_title: string | null;
  authors: string | null;
  publication_year: number | null;
  excerpt: string | null;
  rationale: string | null;
  created_at: string;
};
