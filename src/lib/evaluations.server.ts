import { streamResponse } from "@lovable.dev/ai-gateway";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { VERDICTS, type Evaluation } from "./verdicts";

export async function listEvaluations(): Promise<Evaluation[]> {
  const { data, error } = await supabaseAdmin
    .from("evaluations")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw new Error("Could not load evaluations");
  return data;
}

export async function getEvaluation(id: string): Promise<Evaluation | null> {
  const { data, error } = await supabaseAdmin.from("evaluations").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error("Could not load evaluation");
  return data;
}

export async function createEvaluation(input: {
  vendor_name: string;
  product_name: string;
  claim: string;
  reference: string;
}): Promise<string> {
  const { data, error } = await supabaseAdmin.from("evaluations").insert(input).select("id").single();
  if (error) throw new Error("Could not save evaluation");
  return data.id;
}

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["reference_found", "verdict", "article_title", "authors", "publication_year", "excerpt", "rationale"],
  properties: {
    reference_found: { type: "boolean" },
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
  if (!ev) throw new Error("Evaluation not found");

  const prompt = `You are a health technology assessment expert verifying scientific evidence cited by an AI diagnostic software vendor.

Vendor: ${ev.vendor_name}
Product: ${ev.product_name}
Vendor claim: ${ev.claim}
Cited reference: ${ev.reference}

Tasks:
1. Determine whether the cited reference exists as a real, identifiable peer-reviewed publication. Search the web to confirm. If you cannot identify it, set reference_found=false.
2. If found, give its exact title, authors and publication year, and quote or closely paraphrase the most relevant excerpt (results/abstract) about the claim.
3. Judge whether the article supports the vendor claim: "supported", "partially_supported", "not_supported", or "insufficient_evidence" (use this when the reference is not found or does not address the claim).
4. Give a concise rationale (2-4 sentences) for a hospital procurement committee, noting differences in metrics, populations or settings.
Do not include links, markdown or inline source citations in any field; keep author lists to at most six names followed by "et al.". If not found, use empty strings for title/authors/excerpt and null for year. Write article_title exactly as published (original language), but write excerpt and rationale in Spanish (Spain). Respond in JSON.`;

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
    reference_found: boolean;
    verdict: string;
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
      reference_found: r.reference_found,
      verdict: r.verdict,
      article_title: r.article_title || null,
      authors: r.authors || null,
      publication_year: r.publication_year,
      excerpt: r.excerpt || null,
      rationale: r.rationale,
    })
    .eq("id", id);
  if (error) throw new Error("Could not save analysis");
}
