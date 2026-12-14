import { createFileRoute, Link, notFound, type ErrorComponentProps } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Download, Printer } from "lucide-react";
import { evaluationQuery } from "@/lib/evaluations.functions";
import { asVerdict, VERDICT_LABEL, type Evaluation } from "@/lib/verdicts";
import { VerdictBadge } from "@/components/VerdictBadge";
import { EvaluationNotFound } from "@/components/EvaluationNotFound";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/report/$id")({
  head: () => ({
    meta: [
      { title: "Final report — EvidenceCheck AI" },
      { name: "description", content: "Evidence assessment report for a vendor's AI diagnostic claim." },
      { property: "og:title", content: "Final report — EvidenceCheck AI" },
      { property: "og:description", content: "Evidence assessment report for a vendor's AI diagnostic claim." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: async ({ context, params }) => {
    const ev = await context.queryClient.ensureQueryData(evaluationQuery(params.id)).catch(() => null);
    if (!ev) throw notFound();
  },
  component: Report,
  notFoundComponent: EvaluationNotFound,
  errorComponent: ({ error }: ErrorComponentProps) => <p className="py-16 text-center text-muted-foreground">{error instanceof Error ? error.message : "Something went wrong"}</p>,
});

const RECOMMENDATION: Record<string, string> = {
  supported: "The cited evidence supports the vendor claim. The committee may accept this claim, subject to local validation.",
  partially_supported: "The cited evidence only partially supports the claim. Request clarification or additional studies from the vendor.",
  not_supported: "The cited evidence does not support the claim. The claim should not be relied upon in procurement decisions.",
  insufficient_evidence: "Evidence is insufficient to assess the claim. Request a verifiable peer-reviewed reference from the vendor.",
};

function downloadText(ev: Evaluation) {
  const v = asVerdict(ev.verdict);
  const lines = [
    "EVIDENCECHECK AI — FINAL EVIDENCE REPORT",
    `Generated: ${new Date().toLocaleString()}`,
    "",
    `Vendor: ${ev.vendor_name}`,
    `Product: ${ev.product_name}`,
    `Claim: ${ev.claim}`,
    `Cited reference: ${ev.reference}`,
    "",
    `Reference: ${ev.reference_found ? "Found" : "Not found"}`,
    `Assessment: ${v ? VERDICT_LABEL[v] : "Pending"}`,
    `Article title: ${ev.article_title ?? "—"}`,
    `Authors: ${ev.authors ?? "—"}`,
    `Year: ${ev.publication_year ?? "—"}`,
    `Relevant excerpt: ${ev.excerpt ?? "—"}`,
    "",
    `Rationale: ${ev.rationale ?? "—"}`,
    `Recommendation: ${v ? RECOMMENDATION[v] : "—"}`,
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/plain" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `evidence-report-${ev.vendor_name.replace(/\W+/g, "-").toLowerCase()}.txt`;
  a.click();
  URL.revokeObjectURL(a.href);
}

function Report() {
  const { id } = Route.useParams();
  const { data: ev } = useSuspenseQuery(evaluationQuery(id));
  if (!ev) return <EvaluationNotFound />;
  const v = asVerdict(ev.verdict);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link to="/results/$id" params={{ id }} className="text-sm text-primary hover:underline">← Back to results</Link>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => downloadText(ev)}><Download className="h-4 w-4" />Download</Button>
          <Button onClick={() => window.print()}><Printer className="h-4 w-4" />Export PDF</Button>
        </div>
      </div>

      <article className="space-y-8 rounded-xl border bg-card p-8 shadow-xs">
        <header className="border-b pb-6">
          <p className="text-sm font-semibold uppercase tracking-wide text-primary">EvidenceCheck AI · Final report</p>
          <h1 className="mt-2 text-2xl font-semibold">{ev.vendor_name} — {ev.product_name}</h1>
          <p className="mt-1 text-sm text-muted-foreground">Evaluated {new Date(ev.created_at).toLocaleDateString()}</p>
        </header>

        <section>
          <h2 className="text-lg font-semibold">Summary</h2>
          <p className="mt-2 text-sm leading-relaxed">
            The vendor claims: <em>"{ev.claim}"</em>. The cited reference was{" "}
            <strong>{ev.reference_found ? "found" : "not found"}</strong>, and the claim was assessed as{" "}
            <strong>{v ? VERDICT_LABEL[v].toLowerCase() : "pending"}</strong>.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold">Evidence assessment</h2>
          <table className="mt-3 w-full text-sm">
            <tbody className="divide-y">
              <tr><td className="w-40 py-2 text-muted-foreground">Cited reference</td><td className="py-2">{ev.reference}</td></tr>
              <tr><td className="py-2 text-muted-foreground">Reference status</td><td className="py-2">{ev.reference_found ? "Found" : "Not found"}</td></tr>
              <tr><td className="py-2 text-muted-foreground">Article title</td><td className="py-2">{ev.article_title ?? "—"}</td></tr>
              <tr><td className="py-2 text-muted-foreground">Authors</td><td className="py-2">{ev.authors ?? "—"}</td></tr>
              <tr><td className="py-2 text-muted-foreground">Year</td><td className="py-2">{ev.publication_year ?? "—"}</td></tr>
              <tr><td className="py-2 text-muted-foreground">Assessment</td><td className="py-2"><VerdictBadge verdict={ev.verdict} status={ev.status} /></td></tr>
            </tbody>
          </table>
          {ev.excerpt && <blockquote className="mt-4 border-l-4 border-primary bg-brand-soft p-4 text-sm italic">"{ev.excerpt}"</blockquote>}
          <p className="mt-4 text-sm leading-relaxed">{ev.rationale}</p>
        </section>

        <section className="rounded-lg bg-brand-soft p-5">
          <h2 className="font-semibold">Committee recommendation</h2>
          <p className="mt-1 text-sm">{v ? RECOMMENDATION[v] : "Analysis pending."}</p>
        </section>

        <p className="text-xs text-muted-foreground">This report was generated with AI assistance and should be reviewed by a qualified assessor before procurement decisions.</p>
      </article>
    </div>
  );
}
