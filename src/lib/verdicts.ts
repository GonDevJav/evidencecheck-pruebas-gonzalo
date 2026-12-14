export const VERDICTS = ["supported", "partially_supported", "insufficient_evidence", "not_supported"] as const;
export type Verdict = (typeof VERDICTS)[number];

export const VERDICT_LABEL: Record<Verdict, string> = {
  supported: "Respaldado",
  partially_supported: "Parcialmente respaldado",
  insufficient_evidence: "Evidencia insuficiente",
  not_supported: "No respaldado",
};

export const VERDICT_CLASS: Record<Verdict, string> = {
  supported: "bg-success/15 text-success border-success/30",
  partially_supported: "bg-warning/20 text-warning-foreground border-warning/50",
  insufficient_evidence: "bg-caution/15 text-caution border-caution/40",
  not_supported: "bg-destructive/10 text-destructive border-destructive/30",
};

export const VERDICT_DOT: Record<Verdict, string> = {
  supported: "bg-success",
  partially_supported: "bg-warning",
  insufficient_evidence: "bg-caution",
  not_supported: "bg-destructive",
};

export const MATCHES = ["found", "partial", "not_found"] as const;
export type Match = (typeof MATCHES)[number];
export const MATCH_LABEL: Record<Match, string> = {
  found: "Referencia localizada",
  partial: "Referencia parcialmente coincidente",
  not_found: "Referencia no localizada",
};

export function asVerdict(v: string | null | undefined): Verdict | null {
  return VERDICTS.find((x) => x === v) ?? null;
}
export function asMatch(v: string | null | undefined): Match | null {
  return MATCHES.find((x) => x === v) ?? null;
}

export type Evaluation = {
  id: string;
  vendor_name: string;
  product_name: string;
  claim: string;
  reference: string;
  status: string;
  reference_found: boolean | null;
  reference_match: string | null;
  verdict: string | null;
  article_title: string | null;
  authors: string | null;
  publication_year: number | null;
  journal: string | null;
  study_type: string | null;
  sample_size: string | null;
  study_summary: string | null;
  excerpt: string | null;
  rationale: string | null;
  confidence: number | null;
  human_verdict: string | null;
  reviewer_comments: string | null;
  validated_at: string | null;
  created_at: string;
};

/** The human reviewer's verdict, when given, overrides the automatic one. */
export function finalVerdict(ev: Pick<Evaluation, "verdict" | "human_verdict">): Verdict | null {
  return asVerdict(ev.human_verdict) ?? asVerdict(ev.verdict);
}

export const STATUS_LABEL: Record<string, string> = {
  pending: "Sin analizar",
  analyzed: "Pendiente de validación",
  validated: "Validada",
};
