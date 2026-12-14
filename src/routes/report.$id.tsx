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
      { title: "Informe final — EvidenceCheck AI" },
      { name: "description", content: "Informe de evaluación de la evidencia de una afirmación de diagnóstico con IA." },
      { property: "og:title", content: "Informe final — EvidenceCheck AI" },
      { property: "og:description", content: "Informe de evaluación de la evidencia de una afirmación de diagnóstico con IA." },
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
  errorComponent: ({ error }: ErrorComponentProps) => <p className="py-16 text-center text-muted-foreground">{error instanceof Error ? error.message : "Algo ha fallado"}</p>,
});

const RECOMMENDATION: Record<string, string> = {
  supported: "La evidencia citada respalda la afirmación del proveedor. El comité puede aceptarla, sujeta a validación local.",
  partially_supported: "La evidencia citada respalda la afirmación solo parcialmente. Solicite aclaraciones o estudios adicionales al proveedor.",
  not_supported: "La evidencia citada no respalda la afirmación. No debe tenerse en cuenta en las decisiones de compra.",
  insufficient_evidence: "La evidencia es insuficiente para evaluar la afirmación. Solicite al proveedor una referencia revisada por pares y verificable.",
};

function downloadText(ev: Evaluation) {
  const v = asVerdict(ev.verdict);
  const lines = [
    "EVIDENCECHECK AI — INFORME FINAL DE EVIDENCIA",
    `Generado: ${new Date().toLocaleString("es-ES")}`,
    "",
    `Proveedor: ${ev.vendor_name}`,
    `Producto: ${ev.product_name}`,
    `Afirmación: ${ev.claim}`,
    `Referencia citada: ${ev.reference}`,
    "",
    `Referencia: ${ev.reference_found ? "Encontrada" : "No encontrada"}`,
    `Evaluación: ${v ? VERDICT_LABEL[v] : "Pendiente"}`,
    `Título del artículo: ${ev.article_title ?? "—"}`,
    `Autores: ${ev.authors ?? "—"}`,
    `Año: ${ev.publication_year ?? "—"}`,
    `Extracto relevante: ${ev.excerpt ?? "—"}`,
    "",
    `Justificación: ${ev.rationale ?? "—"}`,
    `Recomendación: ${v ? RECOMMENDATION[v] : "—"}`,
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/plain" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `informe-evidencia-${ev.vendor_name.replace(/\W+/g, "-").toLowerCase()}.txt`;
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
        <Link to="/results/$id" params={{ id }} className="text-sm text-primary hover:underline">← Volver a los resultados</Link>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => downloadText(ev)}><Download className="h-4 w-4" />Descargar</Button>
          <Button onClick={() => window.print()}><Printer className="h-4 w-4" />Exportar PDF</Button>
        </div>
      </div>

      <article className="space-y-8 rounded-xl border bg-card p-8 shadow-xs">
        <header className="border-b pb-6">
          <p className="text-sm font-semibold uppercase tracking-wide text-primary">EvidenceCheck AI · Informe final</p>
          <h1 className="mt-2 text-2xl font-semibold">{ev.vendor_name} — {ev.product_name}</h1>
          <p className="mt-1 text-sm text-muted-foreground">Evaluado el {new Date(ev.created_at).toLocaleDateString("es-ES")}</p>
        </header>

        <section>
          <h2 className="text-lg font-semibold">Resumen</h2>
          <p className="mt-2 text-sm leading-relaxed">
            El proveedor afirma: <em>"{ev.claim}"</em>. La referencia citada{" "}
            <strong>{ev.reference_found ? "se encontró" : "no se encontró"}</strong> y la afirmación se evaluó como{" "}
            <strong>{v ? VERDICT_LABEL[v].toLowerCase() : "pendiente"}</strong>.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold">Evaluación de la evidencia</h2>
          <table className="mt-3 w-full text-sm">
            <tbody className="divide-y">
              <tr><td className="w-48 py-2 text-muted-foreground">Referencia citada</td><td className="py-2">{ev.reference}</td></tr>
              <tr><td className="py-2 text-muted-foreground">Estado de la referencia</td><td className="py-2">{ev.reference_found ? "Encontrada" : "No encontrada"}</td></tr>
              <tr><td className="py-2 text-muted-foreground">Título del artículo</td><td className="py-2">{ev.article_title ?? "—"}</td></tr>
              <tr><td className="py-2 text-muted-foreground">Autores</td><td className="py-2">{ev.authors ?? "—"}</td></tr>
              <tr><td className="py-2 text-muted-foreground">Año</td><td className="py-2">{ev.publication_year ?? "—"}</td></tr>
              <tr><td className="py-2 text-muted-foreground">Evaluación</td><td className="py-2"><VerdictBadge verdict={ev.verdict} status={ev.status} /></td></tr>
            </tbody>
          </table>
          {ev.excerpt && <blockquote className="mt-4 border-l-4 border-primary bg-brand-soft p-4 text-sm italic">"{ev.excerpt}"</blockquote>}
          <p className="mt-4 text-sm leading-relaxed">{ev.rationale}</p>
        </section>

        <section className="rounded-lg bg-brand-soft p-5">
          <h2 className="font-semibold">Recomendación para el comité</h2>
          <p className="mt-1 text-sm">{v ? RECOMMENDATION[v] : "Análisis pendiente."}</p>
        </section>

        <p className="text-xs text-muted-foreground">Este informe se ha generado con ayuda de IA y debe ser revisado por un evaluador cualificado antes de tomar decisiones de compra.</p>
      </article>
    </div>
  );
}
