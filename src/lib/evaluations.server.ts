import { streamResponse } from "@lovable.dev/ai-gateway";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { VERDICTS, MATCHES, finalVerdict, type Evaluation, type HistoryEntry } from "./verdicts";

export async function listEvaluations(): Promise<Evaluation[]> {
  const { data, error } = await supabaseAdmin
    .from("evaluations")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw new Error("No se han podido cargar las evaluaciones");
  return data;
}

export async function getEvaluation(id: string): Promise<Evaluation | null> {
  const { data, error } = await supabaseAdmin.from("evaluations").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error("No se ha podido cargar la evaluación");
  return data;
}

export async function listVendorEvaluations(vendor: string): Promise<Evaluation[]> {
  const { data, error } = await supabaseAdmin
    .from("evaluations")
    .select("*")
    .eq("vendor_name", vendor)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw new Error("No se han podido cargar las evaluaciones");
  return data;
}

async function addHistory(entry: {
  evaluation_id: string;
  action: "analyzed" | "confirmed" | "modified";
  previous_verdict?: string | null;
  new_verdict?: string | null;
  reviewer_name?: string | null;
  comment?: string | null;
}) {
  const { error } = await supabaseAdmin.from("evaluation_history").insert(entry);
  if (error) throw new Error("No se ha podido guardar el historial");
}

export async function listHistory(evaluationId: string): Promise<HistoryEntry[]> {
  const { data, error } = await supabaseAdmin
    .from("evaluation_history")
    .select("*")
    .eq("evaluation_id", evaluationId)
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw new Error("No se ha podido cargar el historial");
  return data;
}

export async function listVendorHistory(vendor: string): Promise<HistoryEntry[]> {
  const evs = await listVendorEvaluations(vendor);
  if (evs.length === 0) return [];
  const { data, error } = await supabaseAdmin
    .from("evaluation_history")
    .select("*")
    .in("evaluation_id", evs.map((e) => e.id))
    .order("created_at", { ascending: true })
    .limit(1000);
  if (error) throw new Error("No se ha podido cargar el historial");
  return data;
}

export async function validateEvaluation(input: { id: string; human_verdict: string; reviewer_name: string; reviewer_comments: string }) {
  const ev = await getEvaluation(input.id);
  if (!ev) throw new Error("Evaluación no encontrada");
  const { error } = await supabaseAdmin
    .from("evaluations")
    .update({
      human_verdict: input.human_verdict,
      reviewer_comments: input.reviewer_comments || null,
      validated_at: new Date().toISOString(),
      status: "validated",
    })
    .eq("id", input.id);
  if (error) throw new Error("No se ha podido guardar la validación");
  await addHistory({
    evaluation_id: input.id,
    action: input.human_verdict === ev.verdict ? "confirmed" : "modified",
    previous_verdict: finalVerdict(ev),
    new_verdict: input.human_verdict,
    reviewer_name: input.reviewer_name,
    comment: input.reviewer_comments || null,
  });
}

export async function createEvaluation(input: {
  vendor_name: string;
  product_name: string;
  claim: string;
  reference: string;
}): Promise<string> {
  const { data, error } = await supabaseAdmin.from("evaluations").insert(input).select("id").single();
  if (error) throw new Error("No se ha podido guardar la evaluación");
  return data.id;
}

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["reference_match", "verdict", "article_title", "authors", "publication_year", "journal", "study_type", "sample_size", "study_summary", "excerpt", "rationale", "confidence"],
  properties: {
    reference_match: { type: "string", enum: [...MATCHES] },
    journal: { type: "string" },
    study_type: { type: "string" },
    sample_size: { type: "string" },
    study_summary: { type: "string" },
    confidence: { type: "integer" },
    verdict: { type: "string", enum: [...VERDICTS] },
    article_title: { type: "string" },
    authors: { type: "string" },
    publication_year: { type: ["integer", "null"] },
    excerpt: { type: "string" },
    rationale: { type: "string" },
  },
} as const;

export async function analyzeEvaluation(id: string): Promise<void> {
  const ev = await getEvaluation(id);
  if (!ev) throw new Error("Evaluación no encontrada");

  const prompt = `You are a health technology assessment expert verifying scientific evidence cited by an AI diagnostic software vendor.

Vendor: ${ev.vendor_name}
Product: ${ev.product_name}
Vendor claim: ${ev.claim}
Cited reference: ${ev.reference}

Tasks:
1. Determine whether the cited reference exists. Search the web to confirm. reference_match: "found" if it matches a real publication, "partial" if a similar publication exists but details (title, authors, journal, year) differ, "not_found" if you cannot identify it.
2. If found or partial, give the actual article's title (as published), authors (max six, then "et al."), year, journal, study type (in Spanish, e.g. "Estudio retrospectivo multicéntrico"), sample size (in Spanish, e.g. "1.200 pacientes"), a simplified 2-3 sentence summary of the study, and the excerpt used to justify the verdict.
   excerpt rules: copy ONE OR TWO SENTENCES VERBATIM from the article's abstract, in the abstract's original language (usually English), exactly as published, without translating, summarising or paraphrasing. Do not add quotation marks, labels or commentary. If you cannot see the exact wording of the abstract, return an empty string instead of a paraphrase.
3. verdict: "supported", "partially_supported", "not_supported", or "insufficient_evidence" (use this when the reference is not found or does not address the claim).
4. rationale: brief explanation (2-4 sentences) for a hospital procurement committee of why this verdict was reached.
5. confidence: 0-100, your confidence in the verdict. Be conservative: you usually only see the abstract, so reserve values of 80 or more for clear cases where the reference is found and fully supports or clearly contradicts the claim. Use lower values when the reference only partially matches, when the evidence is insufficient or when the wording of the claim is ambiguous.
Do not include links, URLs, markdown or inline source citations (such as "([site](url))") in any field. If not found, use empty strings for text fields and null for year. Write study_type, sample_size, study_summary, excerpt and rationale in Spanish (Spain). Respond in JSON.`;

  const stream = await streamResponse({
    model: "openai/gpt-6-astra",
    input: prompt,
    tools: [{ type: "web_search" }],
    text: { format: { type: "json_schema", name: "evidence_assessment", schema: SCHEMA, strict: true } },
  });
  let text = "";
  for await (const event of stream) {
    if (event.type === "response.output_text.delta") text += event.delta;
  }
  const r = JSON.parse(text) as {
    reference_match: string;
    verdict: string;
    journal: string;
    study_type: string;
    sample_size: string;
    study_summary: string;
    confidence: number;
    article_title: string;
    authors: string;
    publication_year: number | null;
    excerpt: string;
    rationale: string;
  };
  const { error } = await supabaseAdmin
    .from("evaluations")
    .update({
      status: "analyzed",
      reference_found: r.reference_match !== "not_found",
      reference_match: r.reference_match,
      journal: r.journal || null,
      study_type: r.study_type || null,
      sample_size: r.sample_size || null,
      study_summary: r.study_summary || null,
      confidence: Math.max(0, Math.min(100, Math.round(r.confidence))),
      human_verdict: null,
      reviewer_comments: null,
      validated_at: null,
      verdict: r.verdict,
      article_title: r.article_title || null,
      authors: r.authors || null,
      publication_year: r.publication_year,
      excerpt: r.excerpt || null,
      rationale: r.rationale,
    })
    .eq("id", id);
  if (error) throw new Error("No se ha podido guardar el análisis");
  await addHistory({
    evaluation_id: id,
    action: "analyzed",
    previous_verdict: ev.status === "pending" ? null : finalVerdict(ev),
    new_verdict: r.verdict,
  });
}
