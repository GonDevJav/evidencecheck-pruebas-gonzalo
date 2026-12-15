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
  publication_status?: string | null;
  retraction_date?: string | null;
  retraction_note?: string | null;
  population?: string | null;
  study_setting?: string | null;
  product_match?: string | null;
  product_match_note?: string | null;
};

export const PUBLICATION_STATUSES = ["current", "retracted", "unknown"] as const;
export type PublicationStatus = (typeof PUBLICATION_STATUSES)[number];
export const PUBLICATION_LABEL: Record<PublicationStatus, string> = {
  current: "Publicación vigente",
  retracted: "Artículo retractado",
  unknown: "Estado de publicación no comprobado",
};
export const PUBLICATION_CLASS: Record<PublicationStatus, string> = {
  current: "border-success/30 bg-success/10 text-success",
  retracted: "border-destructive/40 bg-destructive/10 text-destructive",
  unknown: "border-border bg-muted text-muted-foreground",
};
export function asPublicationStatus(v: string | null | undefined): PublicationStatus | null {
  return PUBLICATION_STATUSES.find((x) => x === v) ?? null;
}

export const PRODUCT_MATCHES = ["same_product", "other_version", "other_product", "general_ai", "unclear"] as const;
export type ProductMatch = (typeof PRODUCT_MATCHES)[number];
export const PRODUCT_MATCH_LABEL: Record<ProductMatch, string> = {
  same_product: "Evalúa el mismo producto",
  other_version: "Evalúa otra versión del producto",
  other_product: "Evalúa otro producto",
  general_ai: "Trata la IA en general, no este producto",
  unclear: "No queda claro qué producto evalúa",
};
/** Coincidencias con el producto que deben revisarse antes de dar por buena la evidencia. */
export const PRODUCT_MATCH_WARNING: ProductMatch[] = ["other_version", "other_product", "general_ai", "unclear"];
export function asProductMatch(v: string | null | undefined): ProductMatch | null {
  return PRODUCT_MATCHES.find((x) => x === v) ?? null;
}

/** The human reviewer's verdict, when given, overrides the automatic one. */
export function finalVerdict(ev: Pick<Evaluation, "verdict" | "human_verdict">): Verdict | null {
  return asVerdict(ev.human_verdict) ?? asVerdict(ev.verdict);
}

export const STATUS_LABEL: Record<string, string> = {
  pending: "Sin analizar",
  analyzed: "Pendiente de validación",
  validated: "Validada",
  completed: "Completado",
  processing: "Analizando",
  failed: "Error en el análisis",
};

/** Etiqueta en castellano para cualquier estado; nunca muestra el valor interno en inglés. */
export function statusLabel(status: string): string {
  return STATUS_LABEL[status] ?? "Desconocido";
}

const MD_LINK = /\[([^\]]*)\]\((https?:\/\/[^)\s]+)\)/g;
const URL_RE = /https?:\/\/[^\s)\]]+/g;

/**
 * Quita de un texto los enlaces en formato markdown y las URL sueltas que a veces
 * añade la búsqueda web, como "([europepmc.org](https://...))".
 */
export function cleanText(text: string | null | undefined): string {
  if (!text) return "";
  return text
    .replace(/\(\s*\[[^\]]*\]\(https?:\/\/[^)\s]+\)\s*\)/g, "")
    .replace(MD_LINK, "$1")
    .replace(/\(\s*https?:\/\/[^)\s]+\s*\)/g, "")
    .replace(URL_RE, "")
    .replace(/\s+([.,;:])/g, "$1")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/** Enlace al artículo: la primera URL que citó el análisis o, si no hay, una búsqueda del título en PubMed. */
export function articleLink(ev: Pick<Evaluation, "article_title" | "excerpt" | "rationale" | "study_summary">): { href: string; label: string } | null {
  const texts = [ev.excerpt, ev.study_summary, ev.rationale].filter(Boolean).join(" ");
  const urls = texts.match(URL_RE) ?? [];
  const direct = urls.find((u) => /pubmed|ncbi\.nlm\.nih\.gov|europepmc|doi\.org/i.test(u));
  // En Europe PMC, "MED/<número>" es el identificador de PubMed: enlazamos directamente a PubMed.
  const pmid = direct?.match(/europepmc\.org\/(?:article|abstract)\/MED\/(\d+)/i)?.[1];
  if (pmid) return { href: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`, label: "Ver artículo en PubMed" };
  if (direct) return { href: direct, label: /pubmed|ncbi/i.test(direct) ? "Ver artículo en PubMed" : "Ver artículo original" };
  if (ev.article_title) return { href: `https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(ev.article_title)}`, label: "Buscar el artículo en PubMed" };
  return null;
}

/** Indica si el fragmento guardado es en realidad una paráfrasis y no una cita literal. */
export function isParaphrase(excerpt: string | null | undefined): boolean {
  return !!excerpt && /par[aá]frasis|paraphras/i.test(excerpt);
}

export type ConfidenceLevel = { level: "Alta" | "Media" | "Baja"; note: string };

/**
 * Convierte la confianza numérica en un nivel con explicación. Si el resultado no es
 * un respaldo completo, el nivel no puede ser alto.
 */
export function confidenceLevel(ev: Pick<Evaluation, "confidence" | "verdict" | "reference_match" | "publication_status">): ConfidenceLevel {
  const c = ev.confidence ?? 0;
  let level: ConfidenceLevel["level"] = c >= 80 ? "Alta" : c >= 50 ? "Media" : "Baja";
  const notes = ["Se basa en el resumen del estudio y en la información pública localizada, no en el texto completo del artículo."];
  const v = asVerdict(ev.verdict);
  if (level === "Alta" && (v === "partially_supported" || v === "insufficient_evidence")) {
    level = "Media";
    notes.push("Se limita a media porque el resultado no es un respaldo completo de la afirmación.");
  }
  if (ev.publication_status === "retracted") {
    notes.push("El artículo está retractado: no debe usarse como evidencia.");
  }
  if (ev.reference_match === "not_found") {
    level = "Baja";
    notes.push("No se ha localizado la referencia, así que el resultado es solo orientativo.");
  } else if (ev.reference_match === "partial" && level === "Alta") {
    level = "Media";
    notes.push("Algunos datos de la referencia citada no coinciden con la publicación encontrada.");
  }
  if (level === "Baja") notes.push("Revise el artículo original con especial atención.");
  return { level, note: notes.join(" ") };
}

export type HistoryEntry = {
  id: string;
  evaluation_id: string;
  action: string;
  previous_verdict: string | null;
  new_verdict: string | null;
  reviewer_name: string | null;
  comment: string | null;
  created_at: string;
};

export const HISTORY_ACTION_LABEL: Record<string, string> = {
  analyzed: "Análisis automático",
  confirmed: "Resultado confirmado",
  modified: "Resultado modificado",
};

export function verdictLabel(v: string | null | undefined): string {
  const x = asVerdict(v);
  return x ? VERDICT_LABEL[x] : "Sin veredicto";
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

/** Afirmación con algún aviso: resultado distinto de "Respaldado", referencia que no coincide del todo, artículo retractado o estudio que no es del mismo producto. */
export function hasAlert(
  ev: Pick<Evaluation, "status" | "verdict" | "human_verdict" | "reference_match" | "publication_status" | "product_match">,
): boolean {
  if (ev.status === "pending") return false;
  const v = finalVerdict(ev);
  const pm = asProductMatch(ev.product_match);
  return (
    v !== "supported" ||
    ev.reference_match === "not_found" ||
    ev.reference_match === "partial" ||
    ev.publication_status === "retracted" ||
    (pm !== null && PRODUCT_MATCH_WARNING.includes(pm))
  );
}

export type Dossier = {
  key: string;
  vendor_name: string;
  product_name: string;
  items: Evaluation[];
  alerts: number;
  pendingValidation: number;
  notAnalyzed: number;
  lastDate: string;
  status: "pending" | "analyzed" | "validated";
};

/** Agrupa las afirmaciones en expedientes por proveedor y herramienta. */
export function groupDossiers(evs: Evaluation[]): Dossier[] {
  const map = new Map<string, Evaluation[]>();
  for (const e of evs) {
    const key = `${normalizeName(e.vendor_name)}::${normalizeName(e.product_name)}`;
    map.set(key, [...(map.get(key) ?? []), e]);
  }
  return [...map.entries()]
    .map(([key, items]) => {
      const first = items[0] as Evaluation;
      const notAnalyzed = items.filter((e) => e.status === "pending").length;
      const pendingValidation = items.filter((e) => e.status === "analyzed").length;
      return {
        key,
        vendor_name: first.vendor_name,
        product_name: first.product_name,
        items,
        alerts: items.filter(hasAlert).length,
        pendingValidation,
        notAnalyzed,
        lastDate: items.reduce((d, e) => (e.created_at > d ? e.created_at : d), first.created_at),
        status: notAnalyzed ? "pending" : pendingValidation ? "analyzed" : "validated",
      } satisfies Dossier;
    })
    .sort((a, b) => b.lastDate.localeCompare(a.lastDate));
}

/** Normaliza un nombre para compararlo: minúsculas, sin tildes, espacios ni signos. */
export function normalizeName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function editDistance(a: string, b: string): number {
  const prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0] as number;
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j] as number;
      prev[j] = Math.min(tmp + 1, (prev[j - 1] as number) + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = tmp;
    }
  }
  return prev[b.length] as number;
}

/**
 * Busca un nombre ya registrado que se parezca al escrito pero no sea idéntico
 * (por ejemplo "Radi Assist" frente a "RadiAssist", o una errata de una o dos letras).
 */
export function similarName(input: string, existing: string[]): string | null {
  const n = normalizeName(input);
  if (n.length < 3 || existing.includes(input.trim())) return null;
  for (const name of existing) {
    const m = normalizeName(name);
    if (!m) continue;
    if (m === n) return name;
    const maxDist = Math.min(n.length, m.length) >= 8 ? 2 : 1;
    if (Math.min(n.length, m.length) >= 4 && editDistance(n, m) <= maxDist) return name;
  }
  return null;
}
