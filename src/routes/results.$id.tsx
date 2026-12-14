import { createFileRoute, Link, notFound, type ErrorComponentProps } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { CheckCircle2, FileText, Loader2, XCircle } from "lucide-react";
import { evaluationQuery, runAnalysis } from "@/lib/evaluations.functions";
import { VerdictBadge } from "@/components/VerdictBadge";
import { EvaluationNotFound } from "@/components/EvaluationNotFound";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/results/$id")({
  head: () => ({
    meta: [
      { title: "Resultados del análisis — EvidenceCheck AI" },
      { name: "description", content: "Verificación de la referencia y evaluación del respaldo de la afirmación." },
      { property: "og:title", content: "Resultados del análisis — EvidenceCheck AI" },
      { property: "og:description", content: "Verificación de la referencia y evaluación del respaldo de la afirmación." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: async ({ context, params }) => {
    const ev = await context.queryClient.ensureQueryData(evaluationQuery(params.id)).catch(() => null);
    if (!ev) throw notFound();
  },
  component: Results,
  notFoundComponent: EvaluationNotFound,
  errorComponent: ({ error }: ErrorComponentProps) => <p className="py-16 text-center text-muted-foreground">{error instanceof Error ? error.message : "Algo ha fallado"}</p>,
});

function Results() {
  const { id } = Route.useParams();
  const { data: ev } = useSuspenseQuery(evaluationQuery(id));
  const qc = useQueryClient();
  const analyze = useServerFn(runAnalysis);
  const m = useMutation({
    mutationFn: () => analyze({ data: { id } }),
    onSuccess: async (r) => { if (!r.ok) toast.error(r.error); await qc.invalidateQueries({ queryKey: ["evaluations"] }); },
  });
  if (!ev) return <EvaluationNotFound />;
  const analyzed = ev.status === "analyzed";

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-primary">Resultados del análisis</p>
          <h1 className="truncate text-2xl font-semibold tracking-tight sm:text-3xl">{ev.vendor_name} · {ev.product_name}</h1>
        </div>
        {analyzed && <Button asChild><Link to="/report/$id" params={{ id }}><FileText className="h-4 w-4" />Informe final</Link></Button>}
      </div>

      <section className="rounded-xl border bg-card p-6 shadow-xs">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Afirmación del proveedor</h2>
        <p className="mt-2 text-lg">{ev.claim}</p>
        <h2 className="mt-5 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Referencia citada</h2>
        <p className="mt-2 text-sm">{ev.reference}</p>
      </section>

      {!analyzed ? (
        <section className="rounded-xl border bg-card p-8 text-center shadow-xs">
          <p className="text-muted-foreground">Esta evaluación aún no se ha analizado.</p>
          <Button className="mt-4" onClick={() => m.mutate()} disabled={m.isPending}>
            {m.isPending ? (<><Loader2 className="h-4 w-4 animate-spin" />Analizando…</>) : "Analizar evidencia"}
          </Button>
        </section>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border bg-card p-5 shadow-xs">
              <div className="text-sm text-muted-foreground">Referencia</div>
              <div className="mt-2 flex items-center gap-2 text-lg font-semibold">
                {ev.reference_found ? <><CheckCircle2 className="h-5 w-5 text-success" />Referencia encontrada</> : <><XCircle className="h-5 w-5 text-destructive" />Referencia no encontrada</>}
              </div>
            </div>
            <div className="rounded-xl border bg-card p-5 shadow-xs">
              <div className="text-sm text-muted-foreground">Evaluación de la afirmación</div>
              <div className="mt-2"><VerdictBadge verdict={ev.verdict} status={ev.status} /></div>
            </div>
          </div>

          {ev.reference_found && (
            <section className="rounded-xl border bg-card p-6 shadow-xs">
              <h2 className="font-semibold">Datos del artículo</h2>
              <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-[11rem_minmax(0,1fr)]">
                <dt className="text-muted-foreground">Título</dt><dd className="font-medium">{ev.article_title ?? "—"}</dd>
                <dt className="text-muted-foreground">Autores</dt><dd>{ev.authors ?? "—"}</dd>
                <dt className="text-muted-foreground">Año de publicación</dt><dd>{ev.publication_year ?? "—"}</dd>
              </dl>
              {ev.excerpt && <blockquote className="mt-5 border-l-4 border-primary bg-brand-soft p-4 text-sm italic">"{ev.excerpt}"</blockquote>}
            </section>
          )}

          <section className="rounded-xl border bg-card p-6 shadow-xs">
            <h2 className="font-semibold">Justificación</h2>
            <p className="mt-2 text-sm leading-relaxed">{ev.rationale}</p>
          </section>
        </>
      )}
    </div>
  );
}
